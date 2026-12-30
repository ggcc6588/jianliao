"use client";

import { useMemo, useState } from "react";
import { MessageCircle, Users, Compass, UserRound, Plus, Search, Phone, Video, Paperclip, Smile, Mic, ArrowLeft, MoreHorizontal, Send, Image as ImageIcon, Bell, Shield, ChevronRight } from "lucide-react";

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
        {tab === "contacts" && <section className="simple-list"><button>＋　新的朋友 <ChevronRight/></button><button>▦　群聊 <ChevronRight/></button><div className="section-caption">我的好友</div>{["小林","阿宁","周周"].map((n,i)=><button key={n}><span className="mini-avatar">{n[0]}</span>{n}<ChevronRight/></button>)}</section>}
        {tab === "discover" && <section className="simple-list"><button><Compass/>　扫一扫 <ChevronRight/></button><button><Users/>　群聊广场 <ChevronRight/></button></section>}
        {tab === "me" && <section className="profile-card"><div className="avatar big">简</div><h2>简聊用户</h2><p>账号：尚未登录</p><div className="simple-list"><button><UserRound/>　个人资料 <ChevronRight/></button><button><Bell/>　消息通知 <ChevronRight/></button><button><Shield/>　账号与安全 <ChevronRight/></button></div></section>}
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
          <div className="prototype-note">界面原型 · 消息仅在当前页面临时演示</div>
        </> : <div className="placeholder"><div className="avatar big">简</div><h2>{tabs.find(t=>t.key===tab)?.label}</h2><p>这里将继续完善，接入真实账号和数据后即可使用。</p></div>}
      </section>
    </main>
  );
}
