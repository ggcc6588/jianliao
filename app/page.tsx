"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Users, Compass, UserRound, Plus, Search, Phone, Video, Paperclip, Smile, Mic, ArrowLeft, MoreHorizontal, Send, Image as ImageIcon, Bell, Shield, ChevronRight, LogOut } from "lucide-react";
import { supabase } from "../lib/supabase";

type Message = { id: number; text: string; mine: boolean; time: string };
type Chat = { id: number; name: string; avatar: string; color: string; preview: string; time: string; unread?: number; messages: Message[] };

const initialChats: Chat[] = [
  { id: 1, name: "小林", avatar: "林", color: "#d9eadf", preview: "晚上一起聊天吗？", time: "14:32", unread: 2, messages: [
    { id: 1, text: "嗨，在吗？", mine: false, time: "14:28" },
    { id: 2, text: "在呀，怎么啦？", mine: true, time: "14:29" },
    { id: 3, text: "晚上一起聊天吗？", mine: false, time: "14:32" }
  ]},
  { id: 2, name: "动漫交流群", avatar: "漫", color: "#f0e3c9", preview: "阿宁：发了一张图片", time: "13:45", messages: [
    { id: 1, text: "欢迎大家加入群聊！", mine: false, time: "13:40" },
    { id: 2, text: "阿宁：发了一张图片", mine: false, time: "13:45" }
  ]},
  { id: 3, name: "阿宁", avatar: "宁", color: "#e5dff2", preview: "收到啦！", time: "昨天", messages: [
    { id: 1, text: "文件我发给你了。", mine: true, time: "昨天" },
    { id: 2, text: "收到啦！", mine: false, time: "昨天" }
  ]},
  { id: 4, name: "周周", avatar: "周", color: "#dce8f5", preview: "好哒，回头见", time: "周一", messages: [
    { id: 1, text: "周末有空吗？", mine: false, time: "周一" },
    { id: 2, text: "好哒，回头见", mine: true, time: "周一" }
  ]}
];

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
      // Supabase email/password auth needs an email-shaped identifier.
      // The nickname is converted to an internal alias; users never enter an email.
      const nicknameCode = Array.from(normalizedNickname.toLowerCase()).map(ch => ch.codePointAt(0)!.toString(16)).join("");
      const internalEmail = `u${nicknameCode}@gmail.com`;
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: internalEmail, password, options: { data: { nickname: normalizedNickname } } });
        if (error) throw error;
        if (data.session) {
          setSession(data.session);
        } else {
          setAuthNotice("注册申请已提交。若未自动登录，请检查 Supabase 的邮箱确认是否已关闭。");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: internalEmail, password });
        if (error) throw error;
        setSession(data.session);
      }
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
  const [chats, setChats] = useState(initialChats);
  const [activeId, setActiveId] = useState(1);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [mobileConversation, setMobileConversation] = useState(false);
  const active = chats.find(c => c.id === activeId) ?? chats[0];
  const visibleChats = useMemo(() => chats.filter(c => c.name.toLowerCase().includes(query.toLowerCase())), [chats, query]);

  function sendMessage() {
    const value = draft.trim();
    if (!value || !active) return;
    const now = new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    setChats(old => old.map(c => c.id === activeId ? {
      ...c, preview: value, time: now,
      messages: [...c.messages, { id: Date.now(), text: value, mine: true, time: now }]
    } : c));
    setDraft("");
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileConversation ? "mobile-hidden" : ""}`}>
        <header className="list-header">
          <div><div className="eyebrow">JIANLIAO</div><h1>{tabs.find(t => t.key === tab)?.label}</h1></div>
          <button className="icon-button" aria-label="更多"><Plus size={21}/></button>
        </header>
        {tab === "chat" && <>
          <label className="search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索好友、聊天记录"/></label>
          <div className="chat-list">
            {visibleChats.map(chat => <button key={chat.id} className={`chat-row ${activeId === chat.id ? "selected" : ""}`} onClick={() => { setActiveId(chat.id); setMobileConversation(true); }}>
              <div className="avatar" style={{ background: chat.color }}>{chat.avatar}</div>
              <div className="chat-meta"><div className="chat-top"><strong>{chat.name}</strong><time>{chat.time}</time></div><div className="chat-bottom"><span>{chat.preview}</span>{chat.unread ? <i>{chat.unread}</i> : null}</div></div>
            </button>)}
            {visibleChats.length === 0 && <div className="empty">没有找到相关聊天</div>}
          </div>
        </>}
        {tab === "contacts" && <section className="simple-list"><button>＋　新的朋友 <ChevronRight/></button><button>▦　群聊 <ChevronRight/></button><div className="section-caption">我的好友</div>{["小林","阿宁","周周"].map(n=><button key={n}><span className="mini-avatar">{n[0]}</span>{n}<ChevronRight/></button>)}</section>}
        {tab === "discover" && <section className="simple-list"><button><Compass/>　扫一扫 <ChevronRight/></button><button><Users/>　群聊广场 <ChevronRight/></button></section>}
        {tab === "me" && <section className="profile-card"><div className="avatar big">简</div><h2>简聊用户</h2><p>账号：{session.user.user_metadata?.nickname ?? "已登录"}</p><div className="simple-list"><button><UserRound/>　个人资料 <ChevronRight/></button><button><Bell/>　消息通知 <ChevronRight/></button><button><Shield/>　账号与安全 <ChevronRight/></button><button onClick={signOut}><LogOut/>　退出登录 <ChevronRight/></button></div></section>}
        <nav className="bottom-nav">{tabs.map(({key,label,Icon})=><button key={key} className={tab===key?"active":""} onClick={()=>{setTab(key);setMobileConversation(false);}}><Icon size={21}/><span>{label}</span></button>)}</nav>
      </aside>

      <section className={`conversation ${mobileConversation ? "mobile-visible" : ""}`}>
        {tab === "chat" ? <>
          <header className="conversation-header">
            <button className="back-button" onClick={()=>setMobileConversation(false)}><ArrowLeft size={20}/></button>
            <div><strong>{active?.name ?? "聊天"}</strong><small>{active?.id === 2 ? "群聊 · 3 位成员" : "在线聊天"}</small></div>
            <div className="header-actions"><button title="语音通话"><Phone size={19}/></button><button title="视频通话"><Video size={19}/></button><button title="更多"><MoreHorizontal size={21}/></button></div>
          </header>
          <div className="message-area">
            <div className="date-pill">今天</div>
            {active?.messages.map(msg=><div key={msg.id} className={`message-line ${msg.mine?"mine":""}`}>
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
          <div className="prototype-note">聊天界面仍在开发中，当前消息为演示内容</div>
        </> : <div className="placeholder"><div className="avatar big">简</div><h2>{tabs.find(t=>t.key===tab)?.label}</h2><p>这里将继续完善，接入真实账号和数据后即可使用。</p></div>}
      </section>
    </main>
  );
}
