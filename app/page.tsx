"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Users, Compass, UserRound, Plus, Search, Phone, Video, Paperclip, Smile, Mic, ArrowLeft, MoreHorizontal, Send, Image as ImageIcon, Bell, Shield, ChevronRight, LogOut } from "lucide-react";
import { supabase } from "../lib/supabase";

type Message = { id: string; text: string; mine: boolean; time: string };
type Chat = { id: string; name: string; avatar: string; color: string; preview: string; time: string; messages: Message[] };

const tabs = [
  { key: "chat", label: "微信", Icon: MessageCircle },
  { key: "contacts", label: "通讯录", Icon: Users },
  { key: "discover", label: "发现", Icon: Compass },
  { key: "me", label: "我的", Icon: UserRound }
];

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function submitAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthError("");
    setAuthNotice("");
    const normalizedNickname = nickname.trim();
    if (!normalizedNickname || normalizedNickname.length > 30) {
      setAuthError("请输入 1 到 30 个字符的昵称。");
      return;
    }
    if (password.length < 6) {
      setAuthError("密码至少需要 6 位。");
      return;
    }
    setAuthBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("nickname-auth", {
        body: { mode: authMode, nickname: normalizedNickname, password }
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (!data?.session) throw new Error("登录服务暂时没有返回会话，请稍后重试。");
      const { error: sessionError } = await supabase.auth.setSession(data.session);
      if (sessionError) throw sessionError;
      setSession(data.session);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "操作失败，请稍后重试。");
    } finally {
      setAuthBusy(false);
    }
  }

  if (authLoading) return <main className="auth-screen"><div className="auth-card"><div className="auth-logo">简</div><p>正在连接简聊…</p></div></main>;

  if (!session) return (
    <main className="auth-screen">
      <form className="auth-card" onSubmit={submitAuth}>
        <div className="auth-logo">简</div>
        <h1>欢迎使用简聊</h1>
        <p className="auth-subtitle">简单、轻快地和朋友保持联系</p>
        <div className="auth-switch">
          <button type="button" className={authMode === "login" ? "chosen" : ""} onClick={() => { setAuthMode("login"); setAuthError(""); setAuthNotice(""); }}>登录</button>
          <button type="button" className={authMode === "signup" ? "chosen" : ""} onClick={() => { setAuthMode("signup"); setAuthError(""); setAuthNotice(""); }}>注册</button>
        </div>
        <label className="auth-label">昵称</label>
        <input className="auth-input" type="text" autoComplete="username" placeholder="请输入昵称" value={nickname} onChange={e => setNickname(e.target.value)} />
        <label className="auth-label">密码</label>
        <input className="auth-input" type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} placeholder="至少 6 位" value={password} onChange={e => setPassword(e.target.value)} />
        {authError && <p className="auth-error">{authError}</p>}
        {authNotice && <p className="auth-notice">{authNotice}</p>}
        <button className="auth-submit" type="submit" disabled={authBusy}>{authBusy ? "请稍候…" : authMode === "login" ? "登录简聊" : "创建账号"}</button>
        <p className="auth-footnote">只需要昵称和密码，无需填写邮箱或手机号。昵称注册后作为登录账号使用。</p>
      </form>
    </main>
  );

  return <ChatApp session={session} />;
}

function ChatApp({ session }: { session: any }) {
  const [tab, setTab] = useState("chat");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [query, setQuery] = useState("");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [people, setPeople] = useState<any[]>([]);
  const [peopleBusy, setPeopleBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [mobileConversation, setMobileConversation] = useState(false);
  const [loadingChats, setLoadingChats] = useState(true);
  const [chatError, setChatError] = useState("");
  const userId = session.user.id;
  const active = chats.find(c => c.id === activeId) ?? chats[0];
  const visibleChats = useMemo(() => chats.filter(c => c.name.toLowerCase().includes(query.toLowerCase())), [chats, query]);

  async function loadChats() {
    setChatError("");
    const { data: memberships, error: memberError } = await supabase
      .from("conversation_members").select("conversation_id").eq("user_id", userId);
    if (memberError) { setChatError(memberError.message); setLoadingChats(false); return; }
    const ids = (memberships ?? []).map((m: any) => m.conversation_id);
    if (!ids.length) { setChats([]); setActiveId(""); setLoadingChats(false); return; }
    const { data: conversations, error: convError } = await supabase
      .from("conversations").select("id,type,name,avatar_url,created_at").in("id", ids).order("created_at", { ascending: false });
    if (convError) { setChatError(convError.message); setLoadingChats(false); return; }
    const { data: memberRows } = await supabase.from("conversation_members")
      .select("conversation_id,user_id").in("conversation_id", ids);
    const otherIds = [...new Set((memberRows ?? []).map((m: any) => m.user_id).filter((id: string) => id !== userId))];
    const { data: profiles } = otherIds.length
      ? await supabase.from("profiles").select("id,display_name,avatar_url").in("id", otherIds)
      : { data: [] as any[] };
    const profileMap = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    const { data: rows, error: messageError } = await supabase.from("messages")
      .select("id,conversation_id,sender_id,content,created_at,recalled_at")
      .in("conversation_id", ids).order("created_at", { ascending: true });
    if (messageError) { setChatError(messageError.message); setLoadingChats(false); return; }
    const nextChats: Chat[] = (conversations ?? []).map((conv: any) => {
      const members = (memberRows ?? []).filter((m: any) => m.conversation_id === conv.id && m.user_id !== userId);
      const peer = profileMap.get(members[0]?.user_id) as any;
      const name = conv.name || peer?.display_name || "新聊天";
      const msgs = (rows ?? []).filter((m: any) => m.conversation_id === conv.id);
      const last = msgs[msgs.length - 1];
      const color = "#dce8f5";
      return {
        id: conv.id, name, avatar: (name || "简").slice(0, 1), color,
        preview: last ? (last.recalled_at ? "消息已撤回" : last.content || "新消息") : "开始聊天吧",
        time: last ? new Date(last.created_at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : "",
        messages: msgs.map((m: any) => ({
          id: m.id, text: m.recalled_at ? "消息已撤回" : (m.content ?? ""),
          mine: m.sender_id === userId,
          time: new Date(m.created_at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
        }))
      };
    });
    setChats(nextChats);
    setActiveId(current => nextChats.some(c => c.id === current) ? current : (nextChats[0]?.id ?? ""));
    setLoadingChats(false);
  }

  useEffect(() => {
    loadChats();
    const channel = supabase.channel("jianliao-messages-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => { loadChats(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  async function sendMessage() {
    const value = draft.trim();
    if (!value || !active) return;
    setDraft("");
    const { error } = await supabase.from("messages").insert({
      conversation_id: active.id, sender_id: userId, message_type: "text", content: value
    });
    if (error) { setDraft(value); setChatError(error.message); return; }
    await loadChats();
  }

  async function searchPeople() {
    const value = peopleQuery.trim();
    if (!value) { setPeople([]); return; }
    setPeopleBusy(true); setChatError("");
    const { data, error } = await supabase.from("profiles").select("id,display_name,avatar_url,bio").ilike("display_name", `%${value}%`).neq("id", userId).limit(20);
    if (error) setChatError(error.message);
    setPeople(data ?? []); setPeopleBusy(false);
  }

  async function openPersonChat(person: any) {
    const { data: mine } = await supabase.from("conversation_members").select("conversation_id").eq("user_id", userId);
    const ids = (mine ?? []).map((r: any) => r.conversation_id);
    if (ids.length) {
      const { data: shared } = await supabase.from("conversation_members").select("conversation_id").eq("user_id", person.id).in("conversation_id", ids).limit(1);
      if (shared?.length) { await loadChats(); setActiveId(shared[0].conversation_id); setTab("chat"); setMobileConversation(true); return; }
    }
    const { data: conv, error } = await supabase.from("conversations").insert({ type: "direct", created_by: userId }).select("id").single();
    if (error || !conv) { setChatError(error?.message ?? "创建聊天失败"); return; }
    const { error: memberError } = await supabase.from("conversation_members").insert([{ conversation_id: conv.id, user_id: userId }, { conversation_id: conv.id, user_id: person.id }]);
    if (memberError) { setChatError(memberError.message); return; }
    await loadChats(); setActiveId(conv.id); setTab("chat"); setMobileConversation(true);
  }

  async function createChat() {
    const name = window.prompt("请输入对方的昵称");
    if (!name?.trim()) return;
    const { data: matches, error: profileError } = await supabase.from("profiles")
      .select("id,display_name").eq("display_name", name.trim()).limit(2);
    if (profileError) { setChatError(profileError.message); return; }
    const target = (matches ?? []).find((p: any) => p.id !== userId);
    if (!target) { setChatError("没有找到这个昵称对应的用户，请确认对方已注册并填写了昵称。"); return; }
    const { data: myRows } = await supabase.from("conversation_members").select("conversation_id").eq("user_id", userId);
    const myIds = (myRows ?? []).map((r: any) => r.conversation_id);
    if (myIds.length) {
      const { data: shared } = await supabase.from("conversation_members")
        .select("conversation_id").eq("user_id", target.id).in("conversation_id", myIds).limit(1);
      if (shared?.length) { await loadChats(); setActiveId(shared[0].conversation_id); setMobileConversation(true); return; }
    }
    const { data: conv, error: createError } = await supabase.from("conversations")
      .insert({ type: "direct", created_by: userId }).select("id").single();
    if (createError || !conv) { setChatError(createError?.message ?? "创建聊天失败"); return; }
    const { error: addError } = await supabase.from("conversation_members")
      .insert([{ conversation_id: conv.id, user_id: userId }, { conversation_id: conv.id, user_id: target.id }]);
    if (addError) { setChatError(addError.message); return; }
    await loadChats();
    setActiveId(conv.id);
    setMobileConversation(true);
  }

  async function signOut() { await supabase.auth.signOut(); }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileConversation ? "mobile-hidden" : ""}`}>
        <header className="list-header">
          <div><div className="eyebrow">JIANLIAO</div><h1>{tabs.find(t => t.key === tab)?.label}</h1></div>
          <button className="icon-button" aria-label="发起聊天" onClick={createChat}><Plus size={21}/></button>
        </header>
        {tab === "chat" && <>
          <label className="search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索好友、聊天记录"/></label>
          <div className="chat-list">
            {loadingChats && <div className="empty">正在加载真实聊天…</div>}
            {!loadingChats && visibleChats.map(chat => <button key={chat.id} className={`chat-row ${activeId === chat.id ? "selected" : ""}`} onClick={() => { setActiveId(chat.id); setMobileConversation(true); }}>
              <div className="avatar" style={{ background: chat.color }}>{chat.avatar}</div>
              <div className="chat-meta"><div className="chat-top"><strong>{chat.name}</strong><time>{chat.time}</time></div><div className="chat-bottom"><span>{chat.preview}</span></div></div>
            </button>)}
            {!loadingChats && visibleChats.length === 0 && <div className="empty">还没有聊天，点右上角 + 输入好友昵称开始聊天</div>}
          </div>
        </>}
        {tab === "contacts" && <section className="simple-list"><label className="search"><Search size={17}/><input value={peopleQuery} onChange={e=>setPeopleQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")searchPeople();}} placeholder="搜索用户昵称"/></label><button onClick={searchPeople}><Search size={17}/>　搜索用户</button>{peopleBusy && <div className="empty">正在搜索…</div>}{people.map(person=><button key={person.id} onClick={()=>openPersonChat(person)}><span className="mini-avatar">{(person.display_name||"简").slice(0,1)}</span><span>{person.display_name||"未设置昵称"}{person.bio ? <small>　{person.bio}</small> : null}</span><span>发消息　<ChevronRight/></span></button>)}{!peopleBusy && peopleQuery.trim() && people.length===0 && <div className="empty">没有找到用户，试试完整昵称。</div>}<div className="section-caption">最近聊天</div>{chats.map(c=><button key={c.id} onClick={()=>{setTab("chat");setActiveId(c.id);setMobileConversation(true);}}><span className="mini-avatar">{c.avatar}</span>{c.name}<ChevronRight/></button>)}</section>}
        {tab === "discover" && <section className="simple-list"><button><Compass/>　扫一扫 <ChevronRight/></button><button><Users/>　群聊广场 <ChevronRight/></button></section>}
        {tab === "me" && <section className="profile-card"><div className="avatar big">简</div><h2>{session.user.user_metadata?.nickname ?? "简聊用户"}</h2><p>账号：{session.user.user_metadata?.nickname ?? "已登录"}</p><div className="simple-list"><button><UserRound/>　个人资料 <ChevronRight/></button><button><Bell/>　消息通知 <ChevronRight/></button><button><Shield/>　账号与安全 <ChevronRight/></button><button onClick={signOut}><LogOut/>　退出登录 <ChevronRight/></button></div></section>}
        <nav className="bottom-nav">{tabs.map(({key,label,Icon})=><button key={key} className={tab===key?"active":""} onClick={()=>{setTab(key);setMobileConversation(false);}}><Icon size={21}/><span>{label}</span></button>)}</nav>
      </aside>

      <section className={`conversation ${mobileConversation ? "mobile-visible" : ""}`}>
        {tab === "chat" ? active ? <>
          <header className="conversation-header">
            <button className="back-button" onClick={()=>setMobileConversation(false)}><ArrowLeft size={20}/></button>
            <div><strong>{active.name}</strong><small>实时消息</small></div>
            <div className="header-actions"><button title="语音通话"><Phone size={19}/></button><button title="视频通话"><Video size={19}/></button><button title="更多"><MoreHorizontal size={21}/></button></div>
          </header>
          <div className="message-area">
            <div className="date-pill">聊天记录</div>
            {active.messages.map(msg=><div key={msg.id} className={`message-line ${msg.mine?"mine":""}`}>
              {!msg.mine && <div className="avatar small" style={{background:active.color}}>{active.avatar}</div>}
              <div className="message-content"><div className="bubble">{msg.text}</div><time>{msg.time}</time></div>
              {msg.mine && <div className="avatar small self">我</div>}
            </div>)}
          </div>
          <footer className="composer">
            <button title="语音消息"><Mic/></button>
            <input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")sendMessage();}} placeholder="发送消息…"/>
            <button title="表情"><Smile/></button><button title="图片"><ImageIcon/></button><button title="文件"><Paperclip/></button>
            <button className="send-button" onClick={sendMessage} disabled={!draft.trim()}><Send size={18}/></button>
          </footer>
        </> : <div className="placeholder"><div className="avatar big">简</div><h2>{loadingChats ? "正在加载聊天" : "还没有聊天"}</h2><p>点击左上方的 +，输入好友昵称即可发起聊天。</p><button className="auth-submit" onClick={createChat}>发起新聊天</button></div> : <div className="placeholder"><div className="avatar big">简</div><h2>{tabs.find(t=>t.key===tab)?.label}</h2><p>这里将继续完善。</p></div>}
        {chatError && <div className="auth-error" role="alert">{chatError}</div>}
      </section>
    </main>
  );
}
