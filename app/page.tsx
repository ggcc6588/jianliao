"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Users, Compass, UserRound, Plus, Search, Phone, Video, Paperclip, Smile, Mic, ArrowLeft, MoreHorizontal, Send, Image as ImageIcon, Bell, Shield, ChevronRight, LogOut } from "lucide-react";
import { supabase } from "../lib/supabase";

type Message = { id: string; text: string; type: string; replyTo?: string | null; fileName?: string; mine: boolean; recalled: boolean; deleted: boolean; time: string; readCount?: number; reactions?: Array<{ reaction: string; count: number; mine: boolean }>; favorite?: boolean };
type Chat = { id: string; name: string; avatar: string; avatar_url: string | null; color: string; preview: string; time: string; type: string; created_by: string | null; messages: Message[] };

const tabs = [
  { key: "chat", label: "消息", Icon: MessageCircle },
  { key: "contacts", label: "通讯录", Icon: Users },
  { key: "discover", label: "发现", Icon: Compass },
  { key: "me", label: "我的", Icon: UserRound }
];

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [splashDone, setSplashDone] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setSplashDone(true), 650); return () => window.clearTimeout(timer); }, []);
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

  if (!splashDone) return <main className="splash-screen"><div className="splash-stars"/><div className="splash-core"><div className="splash-eye"><span className="splash-orbit splash-orbit-one"/><span className="splash-orbit splash-orbit-two"/><svg viewBox="0 0 512 512" aria-hidden="true"><path d="M52 256C105 171 174 128 256 128s151 43 204 128c-53 85-122 128-204 128S105 341 52 256Z" fill="none" stroke="currentColor" strokeWidth="22"/><circle cx="256" cy="256" r="66" fill="currentColor"/></svg></div><div className="splash-word">简聊</div><div className="splash-sub">连接 · 从这里开始</div></div><div className="splash-progress"><span/></div></main>;

  if (authLoading) return <main className="auth-screen"><div className="auth-card"><div className="auth-logo" aria-label="简聊标志">◉</div><p>正在连接简聊…</p></div></main>;

  if (!session) return (
    <main className="auth-screen">
      <form className="auth-card" onSubmit={submitAuth}>
        <div className="auth-logo"><svg viewBox="0 0 512 512" aria-hidden="true"><path d="M52 256C105 171 174 128 256 128s151 43 204 128c-53 85-122 128-204 128S105 341 52 256Z" fill="none" stroke="currentColor" strokeWidth="22"/><circle cx="256" cy="256" r="66" fill="currentColor"/></svg></div>
        <h1>欢迎使用简聊</h1>
        <p className="auth-subtitle">让每一次连接，都简洁而自在</p>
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
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  useEffect(() => { try { setTheme(window.localStorage.getItem("jianliao-theme") === "light" ? "light" : "dark"); } catch {} }, []);
  useEffect(() => { try { window.localStorage.setItem("jianliao-theme", theme); } catch {} }, [theme]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [unreadReady, setUnreadReady] = useState(false);
  const [pinnedChatIds, setPinnedChatIds] = useState<string[]>([]);
  const [mutedChatIds, setMutedChatIds] = useState<string[]>([]);
  const activeIdRef = useRef(activeId);
  const loadChatsRequestRef = useRef(0);
  const readMarkedRef = useRef<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [people, setPeople] = useState<any[]>([]);
  const [peopleBusy, setPeopleBusy] = useState(false);
  const [friendRequests, setFriendRequests] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [myFollowStats, setMyFollowStats] = useState({ followers: 0, following: 0 });
  const [followListType, setFollowListType] = useState<"followers" | "following" | null>(null);
  const [followList, setFollowList] = useState<any[]>([]);
  const [followListBusy, setFollowListBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [typingText, setTypingText] = useState("");
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [searchJumpId, setSearchJumpId] = useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [reactionPickerId, setReactionPickerId] = useState<string | null>(null);
  const [chatBackgrounds, setChatBackgrounds] = useState<Record<string, string>>({});
  const [backgroundsReady, setBackgroundsReady] = useState(false);
  const [backgroundPickerOpen, setBackgroundPickerOpen] = useState(false);
  const [forwardViewer, setForwardViewer] = useState<any | null>(null);
  const [favoriteMessageIds, setFavoriteMessageIds] = useState<string[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [securityBusy, setSecurityBusy] = useState(false);
  const [securityMessage, setSecurityMessage] = useState("");

  const [recording, setRecording] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [callStatus, setCallStatus] = useState<"idle" | "incoming" | "calling" | "active">("idle");
  const [callMode, setCallMode] = useState<"audio" | "video">("audio");
  const [callError, setCallError] = useState("");
  const [micMuted, setMicMuted] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [speakerOutput, setSpeakerOutput] = useState<"default" | "speaker" | "earpiece">("default");
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const groupCallActiveRef = useRef(false);
  const groupPeersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const groupPendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const [groupRemoteStreams, setGroupRemoteStreams] = useState<Array<{ id: string; stream: MediaStream }>>([]);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const callChannelRef = useRef<any>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const incomingOfferRef = useRef<any>(null);
  const callModeRef = useRef<"audio" | "video">("audio");
  const callChannelReadyRef = useRef(false);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const voiceChunks = useRef<Blob[]>([]);
  const chatImageInput = useRef<HTMLInputElement>(null);
  const chatFileInput = useRef<HTMLInputElement>(null);
  const [mobileConversation, setMobileConversation] = useState(false);
  const [loadingChats, setLoadingChats] = useState(true);
  const [chatError, setChatError] = useState("");
  const [myProfile, setMyProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postFiles, setPostFiles] = useState<File[]>([]);
  const [postBusy, setPostBusy] = useState(false);
  const [postImageViewer, setPostImageViewer] = useState<string | null>(null);
  const postFileInput = useRef<HTMLInputElement>(null);
  const backupFileInput = useRef<HTMLInputElement>(null);
  const userId = session.user.id;
  useEffect(() => {
    if (!activeId) { setDraft(""); return; }
    try { setDraft(window.localStorage.getItem("jianliao-draft-" + userId + "-" + activeId) ?? ""); } catch { setDraft(""); }
  }, [activeId, userId]);
  const active = chats.find(c => c.id === activeId) ?? (activeId ? undefined : chats[0]);
  useEffect(() => { activeIdRef.current = activeId; }, [activeId]);
  useEffect(() => {
    if (!activeId) return;
    const unread = chats.find(chat => chat.id === activeId)?.messages.filter(message => !message.mine && !message.recalled && !readMarkedRef.current.has(message.id)) ?? [];
    if (!unread.length) return;
    const ids = unread.map(message => message.id);
    supabase.from("message_reads").upsert(ids.map(message_id => ({ message_id, user_id: userId })), { onConflict: "message_id,user_id", ignoreDuplicates: true })
      .then(({ error }) => { if (!error) ids.forEach(id => readMarkedRef.current.add(id)); });
  }, [activeId, chats, userId]);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("jianliao-backgrounds-" + userId);
      if (saved) setChatBackgrounds(JSON.parse(saved));
    } catch {}
    setBackgroundsReady(true);
  }, [userId]);
  useEffect(() => {
    if (!backgroundsReady) return;
    try { window.localStorage.setItem("jianliao-backgrounds-" + userId, JSON.stringify(chatBackgrounds)); } catch {}
  }, [chatBackgrounds, backgroundsReady, userId]);
  function setActiveChatBackground(background: string) {
    if (!active) return;
    setChatBackgrounds(current => {
      const next = { ...current };
      if (background) next[active.id] = background;
      else delete next[active.id];
      return next;
    });
    setBackgroundPickerOpen(false);
  }
  const backgroundChoices = [
    { label: "默认", value: "" },
    { label: "薄荷", value: "linear-gradient(135deg,#eaf8ef,#f4fbf6)" },
    { label: "天空", value: "linear-gradient(135deg,#eaf3ff,#f5f8ff)" },
    { label: "奶油", value: "linear-gradient(135deg,#fff5e8,#fffaf3)" },
    { label: "薰衣草", value: "linear-gradient(135deg,#f1edff,#faf7ff)" },
    { label: "浅灰", value: "#f0f2f3" }
  ];
  useEffect(() => {
    try {
      const savedPins = window.localStorage.getItem("jianliao-pinned-" + userId);
      if (savedPins) setPinnedChatIds(JSON.parse(savedPins));
    } catch {}
  }, [userId]);
  useEffect(() => {
    try { window.localStorage.setItem("jianliao-pinned-" + userId, JSON.stringify(pinnedChatIds)); } catch {}
  }, [pinnedChatIds, userId]);
  function toggleChatPin(chatId: string) {
    setPinnedChatIds(current => current.includes(chatId) ? current.filter(id => id !== chatId) : [chatId, ...current]);
  }
  useEffect(() => {
    try {
      const savedMutes = window.localStorage.getItem("jianliao-muted-" + userId);
      if (savedMutes) setMutedChatIds(JSON.parse(savedMutes));
    } catch {}
  }, [userId]);
  useEffect(() => {
    try { window.localStorage.setItem("jianliao-muted-" + userId, JSON.stringify(mutedChatIds)); } catch {}
  }, [mutedChatIds, userId]);
  function toggleChatMute(chatId: string) {
    setMutedChatIds(current => current.includes(chatId) ? current.filter(id => id !== chatId) : [...current, chatId]);
  }
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("jianliao-unread-" + userId);
      if (saved) setUnreadCounts(JSON.parse(saved));
    } catch {}
    setUnreadReady(true);
  }, [userId]);
  useEffect(() => {
    if (unreadReady) {
      try { window.localStorage.setItem("jianliao-unread-" + userId, JSON.stringify(unreadCounts)); } catch {}
    }
  }, [unreadCounts, unreadReady, userId]);
  useEffect(() => {
    if (!searchJumpId || !active || active.id !== activeId) return;
    const timer = window.setTimeout(() => {
      const element = document.querySelector(`[data-message-id="${searchJumpId}"]`);
      if (element) element.scrollIntoView({ behavior: "smooth", block: "center" });
      const clearTimer = window.setTimeout(() => setSearchJumpId(null), 2200);
      return () => window.clearTimeout(clearTimer);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [searchJumpId, activeId, active?.messages.length]);

  const visibleChats = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const filtered = !keyword ? chats : chats.filter(chat => chat.name.toLowerCase().includes(keyword) || chat.messages.some(message => !message.recalled && message.text.toLowerCase().includes(keyword)));
    return [...filtered].sort((a, b) => Number(pinnedChatIds.includes(b.id)) - Number(pinnedChatIds.includes(a.id)));
  }, [chats, query, pinnedChatIds]);
  async function copyMessageText(message: Message) {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedMessageId(message.id);
      window.setTimeout(() => setCopiedMessageId(current => current === message.id ? null : current), 1600);
    } catch {
      window.alert("复制失败，请检查浏览器剪贴板权限。");
    }
  }

  async function broadcastCallSignal(payload: any) {
    const channel = callChannelRef.current;
    if (!channel) throw new Error("通话信令尚未连接，请稍后重试。");
    for (let attempt = 0; !callChannelReadyRef.current && attempt < 100; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (!callChannelReadyRef.current) throw new Error("通话信令连接超时，请重新进入聊天后再试。");
    const result = await channel.send({ type: "broadcast", event: "signal", payload });
    if (result !== "ok") throw new Error("通话信令发送失败，请检查网络后重试。");
  }

  async function applyRemoteDescription(description: RTCSessionDescriptionInit) {
    const pc = peerConnectionRef.current;
    if (!pc) return;
    await pc.setRemoteDescription(new RTCSessionDescription(description));
    const queued = pendingIceCandidatesRef.current.splice(0);
    for (const candidate of queued) await pc.addIceCandidate(new RTCIceCandidate(candidate));
  }

  function closeCall(sendHangup = false) {
    if (sendHangup) broadcastCallSignal({ type: groupCallActiveRef.current ? "group-hangup" : "hangup", from: userId }).catch(() => {});
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;
    groupCallActiveRef.current = false;
    groupPeersRef.current.forEach(pc => pc.close());
    groupPeersRef.current.clear();
    groupPendingIceRef.current.clear();
    setGroupRemoteStreams([]);
    pendingIceCandidatesRef.current = [];
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    setMicMuted(false);
    setCameraEnabled(true);
    setSpeakerOutput("default");
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    incomingOfferRef.current = null;
    setCallStatus("idle");
    setCallError("");
  }

  function makePeerConnection(mode: "audio" | "video") {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }]
    });
    peerConnectionRef.current = pc;
    pc.onicecandidate = event => {
      if (event.candidate) broadcastCallSignal({ type: "candidate", candidate: event.candidate }).catch(() => {});
    };
    pc.ontrack = event => {
      const stream = event.streams[0];
      if (remoteVideoRef.current && stream) {
        remoteVideoRef.current.srcObject = stream;
        remoteVideoRef.current.play().catch(() => {});
      }
      if (mode === "audio" && remoteAudioRef.current && stream) {
        remoteAudioRef.current.srcObject = stream;
        remoteAudioRef.current.play().catch(() => {});
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") setCallStatus("active");
      if (["failed", "disconnected", "closed"].includes(pc.connectionState)) {
        if (pc.connectionState === "failed") setCallError("网络连接失败，可能需要 TURN 中继服务。");
        if (pc.connectionState === "closed") setCallStatus("idle");
      }
    };
    return pc;
  }

  async function createGroupPeer(remoteId: string, mode: "audio" | "video", stream: MediaStream) {
    if (groupPeersRef.current.has(remoteId)) return;
    const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] });
    groupPeersRef.current.set(remoteId, pc);
    stream.getTracks().forEach(track => pc.addTrack(track, stream));
    pc.onicecandidate = event => {
      if (event.candidate) broadcastCallSignal({ type: "group-candidate", from: userId, to: remoteId, candidate: event.candidate }).catch(() => {});
    };
    pc.ontrack = event => {
      const remoteStream = event.streams[0];
      if (remoteStream) setGroupRemoteStreams(current => [...current.filter(item => item.id !== remoteId), { id: remoteId, stream: remoteStream }]);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setCallStatus("active");
        setCallError("");
      }
      if (pc.connectionState === "disconnected") {
        setCallError("群通话中有成员网络暂时中断，正在尝试恢复连接。");
      }
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        if (groupPeersRef.current.get(remoteId) === pc) groupPeersRef.current.delete(remoteId);
        groupPendingIceRef.current.delete(remoteId);
        setGroupRemoteStreams(current => current.filter(item => item.id !== remoteId));
        if (pc.connectionState === "failed") setCallError("群通话中有成员连接失败，请检查网络后重试。");
      }
    };
    return pc;
  }

  async function joinGroupCall(mode: "audio" | "video") {
    if (!active || active.type !== "group") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === "video" });
      localStreamRef.current = stream;
      groupCallActiveRef.current = true;
      setCallMode(mode);
      setCallStatus("calling");
      setGroupRemoteStreams([]);
      await broadcastCallSignal({ type: "group-join", from: userId, mode });
    } catch (error) {
      closeCall();
      setCallError(error instanceof Error ? error.message : "加入群通话失败，请检查设备权限。");
    }
  }

  async function startCall(mode: "audio" | "video") {
    if (!active || callStatus !== "idle") {
      setCallError("请先进入一个空闲聊天再发起通话。");
      return;
    }
    if (active.type === "group") {
      try {
        setCallError("");
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === "video" });
        localStreamRef.current = stream;
        groupCallActiveRef.current = true;
        setCallMode(mode);
        setCallStatus("calling");
        await broadcastCallSignal({ type: "group-invite", from: userId, mode });
      } catch (error) {
        closeCall();
        setCallError(error instanceof Error ? error.message : "发起群通话失败，请检查设备权限。");
      }
      return;
    }
    if (active.type !== "direct") return;
    try {
      setCallError("");
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
      callModeRef.current = mode;
      setCallMode(mode);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === "video" });
      localStreamRef.current = stream;
      if (localVideoRef.current && mode === "video") localVideoRef.current.srcObject = stream;
      const pc = makePeerConnection(mode);
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
      setCallStatus("calling");
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await broadcastCallSignal({ type: "offer", offer, mode });
    } catch (error) {
      closeCall();
      setCallError(error instanceof Error ? error.message : "无法发起通话，请检查麦克风和摄像头权限。");
    }
  }

  function toggleMicrophone() {
    const next = !micMuted;
    localStreamRef.current?.getAudioTracks().forEach(track => { track.enabled = !next; });
    setMicMuted(next);
  }

  function toggleCamera() {
    const next = !cameraEnabled;
    localStreamRef.current?.getVideoTracks().forEach(track => { track.enabled = next; });
    setCameraEnabled(next);
  }

  async function toggleSpeakerOutput() {
    const media = remoteVideoRef.current || remoteAudioRef.current;
    if (!media || typeof (media as any).setSinkId !== "function") {
      setCallError("当前浏览器不支持切换扬声器，请使用手机系统的通话音频输出设置。");
      return;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const outputs = devices.filter(device => device.kind === "audiooutput");
      const target = speakerOutput === "speaker"
        ? outputs.find(device => /earpiece|听筒/i.test(device.label))
        : outputs.find(device => /speaker|扬声器/i.test(device.label));
      if (!target) {
        setCallError("浏览器没有提供可切换的扬声器或听筒设备，请使用手机系统音频设置。");
        return;
      }
      await (media as any).setSinkId(target.deviceId);
      setSpeakerOutput(speakerOutput === "speaker" ? "earpiece" : "speaker");
      setCallError("");
    } catch {
      setCallError("切换音频输出失败，请检查浏览器设备权限。");
    }
  }

  async function acceptCall() {
    const offerData = incomingOfferRef.current;
    if (!offerData) return;
    if (offerData.type === "group-invite") {
      await joinGroupCall(offerData.mode === "video" ? "video" : "audio");
      incomingOfferRef.current = null;
      return;
    }
    try {
      callModeRef.current = offerData.mode === "video" ? "video" : "audio";
      setCallMode(callModeRef.current);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: callModeRef.current === "video" });
      localStreamRef.current = stream;
      if (localVideoRef.current && callModeRef.current === "video") localVideoRef.current.srcObject = stream;
      const pc = makePeerConnection(callModeRef.current);
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
      await applyRemoteDescription(offerData.offer);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await broadcastCallSignal({ type: "answer", answer });
      setCallStatus("calling");
    } catch (error) {
      closeCall(true);
      setCallError(error instanceof Error ? error.message : "接听失败，请检查设备权限。");
    }
  }

  useEffect(() => {
    const otherChats = chats.filter(chat => chat.type === "direct" && chat.id !== activeId);
    if (!otherChats.length) return;
    const channels = otherChats.map(chat => {
      const channel = supabase.channel("jianliao-call-" + chat.id, { config: { broadcast: { self: false } } });
      channel.on("broadcast", { event: "signal" }, ({ payload }: any) => {
        if (payload?.type !== "offer" || callStatus !== "idle" || incomingOfferRef.current) return;
        incomingOfferRef.current = payload;
        setCallMode(payload.mode === "video" ? "video" : "audio");
        setCallStatus("incoming");
        setActiveId(chat.id);
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          const notice = new Notification(chat.name + " 发起了" + (payload.mode === "video" ? "视频" : "语音") + "通话", { body: "点击返回简聊接听" });
          notice.onclick = () => { window.focus(); setActiveId(chat.id); notice.close(); };
        }
      }).subscribe();
      return channel;
    });
    return () => { channels.forEach(channel => supabase.removeChannel(channel)); };
  }, [chats, activeId, callStatus]);

  useEffect(() => {
    if (!activeId) return;
    const channel = supabase.channel("jianliao-call-" + activeId, { config: { broadcast: { self: false } } });
    callChannelRef.current = channel;
    callChannelReadyRef.current = false;
    channel.on("broadcast", { event: "signal" }, async ({ payload }: any) => {
      try {
        if (payload?.type === "typing" && payload.from !== userId) {
          setTypingText((active?.type === "group" ? (payload.nickname || "群成员") : "对方") + "正在输入…");
          if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
          typingTimerRef.current = setTimeout(() => setTypingText(""), 1800);
        } else if (payload?.type === "group-invite" && payload.from !== userId && callStatus === "idle") {
          incomingOfferRef.current = payload;
          setCallMode(payload.mode === "video" ? "video" : "audio");
          setCallStatus("incoming");
        } else if (payload?.type === "group-join" && payload.from !== userId && groupCallActiveRef.current && localStreamRef.current) {
          const pc = await createGroupPeer(payload.from, payload.mode === "video" ? "video" : "audio", localStreamRef.current);
          if (pc) {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await broadcastCallSignal({ type: "group-offer", from: userId, to: payload.from, offer });
          }
        } else if (payload?.type === "group-offer" && payload.to === userId && groupCallActiveRef.current && localStreamRef.current) {
          const pc = await createGroupPeer(payload.from, callMode, localStreamRef.current);
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.offer));
            const queuedCandidates = groupPendingIceRef.current.get(payload.from) ?? [];
            groupPendingIceRef.current.delete(payload.from);
            for (const candidate of queuedCandidates) await pc.addIceCandidate(new RTCIceCandidate(candidate));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await broadcastCallSignal({ type: "group-answer", from: userId, to: payload.from, answer });
          }
        } else if (payload?.type === "group-answer" && payload.to === userId) {
          const pc = groupPeersRef.current.get(payload.from);
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.answer));
            const queuedCandidates = groupPendingIceRef.current.get(payload.from) ?? [];
            groupPendingIceRef.current.delete(payload.from);
            for (const candidate of queuedCandidates) await pc.addIceCandidate(new RTCIceCandidate(candidate));
          }
        } else if (payload?.type === "group-candidate" && payload.to === userId && payload.candidate) {
          const pc = groupPeersRef.current.get(payload.from);
          if (pc && pc.remoteDescription) await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          else groupPendingIceRef.current.set(payload.from, [...(groupPendingIceRef.current.get(payload.from) ?? []), payload.candidate]);
        } else if (payload?.type === "group-hangup" && payload.from !== userId) {
          const pc = groupPeersRef.current.get(payload.from);
          pc?.close();
          groupPeersRef.current.delete(payload.from);
          setGroupRemoteStreams(current => current.filter(item => item.id !== payload.from));
        } else if (payload?.type === "offer" && callStatus === "idle") {
          incomingOfferRef.current = payload;
          setCallMode(payload.mode === "video" ? "video" : "audio");
          setCallStatus("incoming");
        } else if (payload?.type === "answer" && peerConnectionRef.current) {
          await applyRemoteDescription(payload.answer);
        } else if (payload?.type === "candidate" && payload.candidate) {
          if (peerConnectionRef.current?.remoteDescription) {
            await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } else {
            pendingIceCandidatesRef.current.push(payload.candidate);
          }
        } else if (payload?.type === "hangup") {
          closeCall(false);
        }
      } catch (error) {
        setCallError(error instanceof Error ? error.message : "通话信令处理失败。");
      }
    }).subscribe((status: string) => {
      callChannelReadyRef.current = status === "SUBSCRIBED";
    });
    return () => {
      callChannelReadyRef.current = false;
      if (callChannelRef.current === channel) callChannelRef.current = null;
      supabase.removeChannel(channel);
      closeCall();
    };
  }, [activeId]);

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current && callMode === "video") localVideoRef.current.srcObject = localStreamRef.current;
  }, [callStatus, callMode]);


  useEffect(() => {
    supabase.from("profiles").select("id,display_name,bio,avatar_url").eq("id", userId).maybeSingle()
      .then(({ data }) => { if (data) setMyProfile(data); });
  }, [userId]);

  useEffect(() => {
    async function loadFollowStats() {
      const [{ count: followers }, { count: following }] = await Promise.all([
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", userId),
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", userId)
      ]);
      setMyFollowStats({ followers: followers ?? 0, following: following ?? 0 });
    }
    loadFollowStats();
  }, [userId]);

  async function openFollowList(type: "followers" | "following") {
    setFollowListType(type);
    setFollowList([]);
    setFollowListBusy(true);
    const column = type === "followers" ? "following_id" : "follower_id";
    const targetColumn = type === "followers" ? "follower_id" : "following_id";
    const { data: relations, error } = await supabase.from("follows")
      .select("follower_id,following_id").eq(column, userId).order("created_at", { ascending: false });
    if (error) { setChatError(error.message); setFollowListBusy(false); return; }
    const ids = (relations ?? []).map((row: any) => row[targetColumn]);
    if (!ids.length) { setFollowListBusy(false); return; }
    const { data: profiles, error: profileError } = await supabase.from("profiles")
      .select("id,display_name,avatar_url,bio").in("id", ids);
    if (profileError) { setChatError(profileError.message); setFollowListBusy(false); return; }
    const profileMap = new Map((profiles ?? []).map((profile: any) => [profile.id, profile]));
    setFollowList(ids.map((id: string) => profileMap.get(id)).filter(Boolean));
    setFollowListBusy(false);
  }

  function urlBase64ToUint8Array(value: string) {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = window.atob(base64);
    return Uint8Array.from([...raw].map(char => char.charCodeAt(0)));
  }

  async function enablePushNotifications() {
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        window.alert("当前浏览器暂不支持网页推送通知。");
        return;
      }
      const publicKey = "BMkBWlKUEK2MiuhlV9Ozt3h8LwsXWQ7XcgGEQvPdw7s20XJSDUlagYLQPbYj8Im1iJ3LswJ6cVKLH9oPYKqPErI";
      if (!publicKey) {
        window.alert("推送服务还在配置中，暂时不能开启。");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        window.alert("你没有允许通知权限。");
        return;
      }
      const registration = await navigator.serviceWorker.register("/jianliao/jianliao-sw.js", { scope: "/jianliao/" });
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });
      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) throw new Error("浏览器没有返回完整的推送订阅信息。");
      const { error } = await supabase.from("push_subscriptions").upsert({
        user_id: userId,
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        updated_at: new Date().toISOString()
      }, { onConflict: "endpoint" });
      if (error) throw error;
      window.alert("通知订阅已保存。后台推送发送服务配置完成后即可收到新消息提醒。");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "开启通知失败，请稍后重试。");
    }
  }


  async function disablePushNotifications() {
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        window.alert("当前浏览器不支持网页推送通知。");
        return;
      }
      const registration = await navigator.serviceWorker.getRegistration("/jianliao/");
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) {
        window.alert("这台设备目前没有开启简聊消息通知。");
        return;
      }
      const endpoint = subscription.endpoint;
      const { error } = await supabase.from("push_subscriptions").delete()
        .eq("user_id", userId).eq("endpoint", endpoint);
      if (error) throw error;
      const unsubscribed = await subscription.unsubscribe();
      if (!unsubscribed) throw new Error("浏览器未能取消通知订阅，请在浏览器设置中关闭通知。");
      window.alert("已关闭这台设备的简聊消息通知。");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "关闭通知失败，请稍后重试。");
    }
  }

  async function chooseProfileAvatar() {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/jpeg,image/png,image/webp,image/gif";
    picker.onchange = async () => {
      const file = picker.files?.[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) { setChatError("头像不能超过 5 MB。"); return; }
      if (!file.type.startsWith("image/")) { setChatError("请选择图片文件。"); return; }
      const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = "avatars/" + userId + "/" + Date.now() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, { contentType: file.type, upsert: true });
      if (uploadError) { setChatError("头像上传失败：" + uploadError.message); return; }
      const { data: publicUrl } = supabase.storage.from("post-images").getPublicUrl(path);
      const { data, error } = await supabase.from("profiles").update({ avatar_url: publicUrl.publicUrl }).eq("id", userId)
        .select("id,display_name,bio,avatar_url").maybeSingle();
      if (error || !data) { setChatError("头像保存失败：" + (error?.message || "请检查个人资料权限。")); return; }
      setMyProfile(data);
      setChatError("头像已更新。");
    };
    picker.click();
  }

  async function editProfile() {
    const currentName = myProfile?.display_name || session.user.user_metadata?.nickname || "";
    const name = window.prompt("设置公开昵称（不会改变登录时使用的昵称）", currentName);
    if (name === null) return;
    if (!name.trim() || name.trim().length > 30) { setChatError("公开昵称需为 1 到 30 个字符。"); return; }
    const bio = window.prompt("填写个人简介（可留空）", myProfile?.bio || "");
    if (bio === null) return;

    const saveProfile = async (avatarUrl: string | null | undefined) => {
      const updates: { display_name: string; bio: string; avatar_url?: string | null } = {
        display_name: name.trim(), bio: bio.trim()
      };
      if (avatarUrl !== undefined) updates.avatar_url = avatarUrl;
      const { data, error } = await supabase.from("profiles").update(updates).eq("id", userId)
        .select("id,display_name,bio,avatar_url").maybeSingle();
      if (error) { setChatError("资料保存失败：" + error.message); return; }
      if (!data) { setChatError("资料没有更新成功，请检查个人资料表的更新权限。"); return; }
      setMyProfile(data);
      setChatError("个人资料已更新。");
    };

    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/jpeg,image/png,image/webp,image/gif";
    picker.onchange = async () => {
      const file = picker.files?.[0];
      if (!file) { await saveProfile(undefined); return; }
      if (file.size > 5 * 1024 * 1024) { setChatError("头像不能超过 5 MB。"); return; }
      if (!file.type.startsWith("image/")) { setChatError("请选择图片文件。"); return; }
      const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = "avatars/" + userId + "/" + Date.now() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, {
        contentType: file.type, upsert: true
      });
      if (uploadError) { setChatError("头像上传失败：" + uploadError.message); return; }
      const { data: publicUrl } = supabase.storage.from("post-images").getPublicUrl(path);
      await saveProfile(publicUrl.publicUrl);
    };
    picker.click();
  }

  async function loadPosts() {
    setPostsLoading(true);
    const { data, error } = await supabase.from("posts")
      .select("id,user_id,content,visibility,created_at").order("created_at", { ascending: false }).limit(50);
    if (error) { setChatError(error.message); setPostsLoading(false); return; }
    const postIds = (data ?? []).map((p: any) => p.id);
    const { data: imageRows } = postIds.length
      ? await supabase.from("post_images").select("id,post_id,image_url").in("post_id", postIds)
      : { data: [] as any[] };
    const imageMap = new Map<string, any[]>();
    for (const row of imageRows ?? []) {
      const marker = "/storage/v1/object/public/post-images/";
      const markerIndex = row.image_url.indexOf(marker);
      const storagePath = markerIndex >= 0
        ? decodeURIComponent(row.image_url.slice(markerIndex + marker.length))
        : "";
      let displayUrl = row.image_url;
      if (storagePath) {
        const { data: signed, error: signedError } = await supabase.storage
          .from("post-images").createSignedUrl(storagePath, 60 * 60);
        if (!signedError && signed?.signedUrl) displayUrl = signed.signedUrl;
      }
      imageMap.set(row.post_id, [...(imageMap.get(row.post_id) ?? []), { ...row, image_url: displayUrl }]);
    }
    const ids = [...new Set((data ?? []).map((p: any) => p.user_id))];
    const { data: profiles } = ids.length
      ? await supabase.from("profiles").select("id,display_name,avatar_url").in("id", ids)
      : { data: [] as any[] };
    const profileMap = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    const { data: likeRows, error: likesError } = postIds.length
      ? await supabase.from("post_likes").select("post_id,user_id").in("post_id", postIds)
      : { data: [] as any[], error: null as any };
    const { data: commentRows, error: commentsError } = postIds.length
      ? await supabase.from("post_comments").select("id,post_id,user_id,content,created_at").in("post_id", postIds).order("created_at", { ascending: true })
      : { data: [] as any[], error: null as any };
    if (likesError || commentsError) {
      setChatError(likesError?.message ?? commentsError?.message ?? "加载互动失败。");
    }
    const commenterIds = [...new Set((commentRows ?? []).map((c: any) => c.user_id))];
    const missingProfileIds = commenterIds.filter(id => !profileMap.has(id));
    const { data: commenterProfiles } = missingProfileIds.length
      ? await supabase.from("profiles").select("id,display_name,avatar_url").in("id", missingProfileIds)
      : { data: [] as any[] };
    (commenterProfiles ?? []).forEach((p: any) => profileMap.set(p.id, p));
    setPosts((data ?? []).map((p: any) => ({
      ...p,
      author: profileMap.get(p.user_id),
      images: imageMap.get(p.id) ?? [],
      likes: (likeRows ?? []).filter((like: any) => like.post_id === p.id),
      comments: (commentRows ?? []).filter((comment: any) => comment.post_id === p.id)
        .map((comment: any) => ({ ...comment, author: profileMap.get(comment.user_id) }))
    })));
    setPostsLoading(false);
  }

  async function createPost() {
    const body = window.prompt("写下你想分享的内容（纯图片动态可留空）", "");
    if (body === null) return;
    if (!body.trim() && postFiles.length === 0) { setChatError("请写点内容或至少选择一张图片。"); return; }
    const privacyChoice = window.prompt("选择动态可见范围：\n1 = 公开\n2 = 仅关注我的人可见\n3 = 仅好友可见\n4 = 仅自己可见", "1");
    if (privacyChoice === null) return;
    const visibilityMap: Record<string, string> = {
      "1": "public", "2": "followers", "3": "friends", "4": "private"
    };
    const visibility = visibilityMap[privacyChoice.trim()];
    if (!visibility) { setChatError("请输入 1、2、3 或 4。"); return; }
    setPostBusy(true);
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setChatError("登录身份验证失败，请退出后重新登录。");
      setPostBusy(false);
      return;
    }
    const verifiedUserId = authData.user.id;
    if (verifiedUserId !== userId) {
      setChatError("登录身份已更新，请刷新页面后再发布。");
      setPostBusy(false);
      return;
    }
    const { data: postId, error } = await supabase.rpc("create_post", {
      post_content: body.trim(),
      post_visibility: visibility
    });
    if (error || !postId) { setChatError(error?.message ?? "发布动态失败。"); setPostBusy(false); return; }
    const post = { id: postId };
    const imageRecords: any[] = [];
    for (const file of postFiles) {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = userId + "/" + post.id + "/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, {
        contentType: file.type, upsert: false
      });
      if (uploadError) {
        setChatError("文字动态已发布，但图片上传失败：" + uploadError.message);
        setPostBusy(false);
        setPostFiles([]);
        await loadPosts();
        return;
      }
      const { data: publicUrl } = supabase.storage.from("post-images").getPublicUrl(path);
      imageRecords.push({ post_id: post.id, user_id: userId, image_url: publicUrl.publicUrl });
    }
    if (imageRecords.length) {
      const { error: imageError } = await supabase.from("post_images").insert(imageRecords);
      if (imageError) {
        setChatError("动态已发布，但图片记录保存失败：" + imageError.message);
        setPostBusy(false);
        setPostFiles([]);
        await loadPosts();
        return;
      }
    }
    setPostFiles([]);
    setPostBusy(false);
    await loadPosts();
    setChatError("动态发布成功。");
  }



  async function editPost(post: any) {
    if (post.user_id !== userId) return;
    const content = window.prompt("修改动态文字（留空可保留为空）", post.content ?? "");
    if (content === null) return;
    const { error } = await supabase.from("posts").update({ content: content.trim() }).eq("id", post.id).eq("user_id", userId);
    if (error) { setChatError("修改动态失败：" + error.message); return; }
    setPosts(current => current.map(item => item.id === post.id ? { ...item, content: content.trim() } : item));
  }

  async function deletePost(post: any) {
    if (post.user_id !== userId) return;
    if (!window.confirm("确定删除这条动态吗？删除后无法恢复。")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id).eq("user_id", userId);
    if (error) { setChatError("删除动态失败：" + error.message); return; }
    setPosts(current => current.filter(item => item.id !== post.id));
    setChatError("动态已删除。");
  }



  async function editPostComment(post: any, comment: any) {
    if (comment.user_id !== userId) return;
    const content = window.prompt("修改评论内容", comment.content ?? "");
    if (content === null) return;
    if (!content.trim()) { setChatError("评论内容不能为空。"); return; }
    const { error } = await supabase.from("post_comments").update({ content: content.trim() }).eq("id", comment.id).eq("user_id", userId);
    if (error) { setChatError("修改评论失败：" + error.message); return; }
    setPosts(current => current.map(item => item.id === post.id
      ? { ...item, comments: (item.comments ?? []).map((entry: any) => entry.id === comment.id ? { ...entry, content: content.trim() } : entry) }
      : item));
  }

  async function deletePostComment(post: any, comment: any) {
    if (comment.user_id !== userId) return;
    if (!window.confirm("确定删除这条评论吗？")) return;
    const { error } = await supabase.from("post_comments").delete().eq("id", comment.id).eq("user_id", userId);
    if (error) { setChatError("删除评论失败：" + error.message); return; }
    setPosts(current => current.map(item => item.id === post.id
      ? { ...item, comments: (item.comments ?? []).filter((entry: any) => entry.id !== comment.id) }
      : item));
  }

  async function togglePostLike(post: any) {
    const mine = (post.likes ?? []).some((like: any) => like.user_id === userId);
    const result = mine
      ? await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", userId)
      : await supabase.from("post_likes").insert({ post_id: post.id, user_id: userId });
    if (result.error) { setChatError(result.error.message); return; }
    await loadPosts();
  }

  async function addPostComment(post: any) {
    const content = window.prompt("写下评论");
    if (content === null) return;
    const trimmed = content.trim();
    if (!trimmed) { setChatError("评论内容不能为空。"); return; }
    if (trimmed.length > 2000) { setChatError("评论不能超过 2000 个字符。"); return; }
    setChatError("");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user || authData.user.id !== userId) {
      setChatError("登录状态已失效，请重新登录后评论。");
      return;
    }
    const { error } = await supabase.from("post_comments").insert({
      post_id: post.id, user_id: authData.user.id, content: trimmed
    });
    if (error) {
      setChatError("评论发送失败：" + error.message);
      return;
    }
    await loadPosts();
    setChatError("评论已发表。");
  }

  function choosePostFiles(files: FileList | null) {
    if (!files) return;
    const picked = Array.from(files);
    if (picked.length > 9) { setChatError("一条动态最多选择 9 张图片。"); return; }
    if (picked.some(file => !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type))) {
      setChatError("图片只支持 JPG、PNG、WEBP 或 GIF 格式。"); return;
    }
    if (picked.some(file => file.size > 5 * 1024 * 1024)) {
      setChatError("每张图片不能超过 5MB。"); return;
    }
    setPostFiles(picked);
    setChatError("");
  }

  useEffect(() => {
    if (tab === "discover") loadPosts();
  }, [tab]);

  async function exportChatBackup() {
    setChatError("");
    const { data: memberships, error: memberError } = await supabase.from("conversation_members").select("conversation_id").eq("user_id", userId);
    if (memberError) { setChatError("备份失败：" + memberError.message); return; }
    const ids = (memberships ?? []).map((row: any) => row.conversation_id);
    const { data: conversations, error: conversationError } = ids.length
      ? await supabase.from("conversations").select("id,type,name,avatar_url,created_at,created_by").in("id", ids)
      : { data: [], error: null as any };
    if (conversationError) { setChatError("备份失败：" + conversationError.message); return; }
    const { data: messages, error: messageError } = ids.length
      ? await supabase.from("messages").select("id,conversation_id,sender_id,content,message_type,created_at,recalled_at,deleted_at,reply_to").in("conversation_id", ids).order("created_at", { ascending: true })
      : { data: [], error: null as any };
    if (messageError) { setChatError("备份失败：" + messageError.message); return; }
    const backup = { app: "jianliao", version: 1, exportedAt: new Date().toISOString(), userId, conversations, messages };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "jianliao-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
    URL.revokeObjectURL(url);
    setChatError("聊天记录备份已导出。");
  }

  async function importChatBackup(file: File) {
    setChatError("");
    try {
      const backup = JSON.parse(await file.text());
      if (backup?.app !== "jianliao" || backup?.version !== 1 || backup?.userId !== userId || !Array.isArray(backup.messages)) {
        throw new Error("备份文件无效，或不是当前账号导出的文件。");
      }
      const { data: memberships, error: memberError } = await supabase.from("conversation_members").select("conversation_id").eq("user_id", userId);
      if (memberError) throw memberError;
      const allowed = new Set((memberships ?? []).map((row: any) => row.conversation_id));
      const { data: existing, error: existingError } = await supabase.from("messages").select("id").in("conversation_id", [...allowed]);
      if (existingError) throw existingError;
      const existingIds = new Set((existing ?? []).map((row: any) => row.id));
      const recoverable = backup.messages.filter((message: any) =>
        message.sender_id === userId && allowed.has(message.conversation_id) && !existingIds.has(message.id)
      ).map((message: any) => ({
        id: message.id, conversation_id: message.conversation_id, sender_id: userId,
        content: message.content, message_type: message.message_type, created_at: message.created_at,
        recalled_at: message.recalled_at, deleted_at: message.deleted_at, reply_to: message.reply_to
      }));
      if (!recoverable.length) {
        setChatError("没有可恢复的本人消息。对方发送的消息不能由当前账号代替恢复。");
        return;
      }
      let restored = 0;
      for (let index = 0; index < recoverable.length; index += 100) {
        const batch = recoverable.slice(index, index + 100);
        const { error } = await supabase.from("messages").insert(batch);
        if (error) throw error;
        restored += batch.length;
      }
      await loadChats();
      setChatError("恢复完成：补回了 " + restored + " 条你发送的消息。对方发送的消息无法由当前账号代替恢复。");
    } catch (error) {
      setChatError("恢复失败：" + (error instanceof Error ? error.message : "文件读取失败"));
    } finally {
      if (backupFileInput.current) backupFileInput.current.value = "";
    }
  }

  async function loadChats() {
    const requestId = ++loadChatsRequestRef.current;
    setChatError("");
    const { data: memberships, error: memberError } = await supabase
      .from("conversation_members").select("conversation_id").eq("user_id", userId);
    if (memberError) { if (requestId === loadChatsRequestRef.current) { setChatError(memberError.message); setLoadingChats(false); } return; }
    const ids = (memberships ?? []).map((m: any) => m.conversation_id);
    if (!ids.length) {
      if (requestId === loadChatsRequestRef.current) {
        // Preserve a just-opened local chat shell while membership visibility catches up.
        if (!activeIdRef.current) { setChats([]); setActiveId(""); }
        setLoadingChats(false);
      }
      return;
    }
    const { data: conversations, error: convError } = await supabase
      .from("conversations").select("id,type,name,avatar_url,created_at,created_by").in("id", ids).order("created_at", { ascending: false });
    if (convError) { if (requestId === loadChatsRequestRef.current) { setChatError(convError.message); setLoadingChats(false); } return; }
    const { data: memberRows } = await supabase.from("conversation_members")
      .select("conversation_id,user_id").in("conversation_id", ids);
    const otherIds = [...new Set((memberRows ?? []).map((m: any) => m.user_id).filter((id: string) => id !== userId))];
    const { data: profiles } = otherIds.length
      ? await supabase.from("profiles").select("id,display_name,avatar_url").in("id", otherIds)
      : { data: [] as any[] };
    const profileMap = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    const { data: rows, error: messageError } = await supabase.from("messages")
      .select("id,conversation_id,sender_id,content,message_type,created_at,recalled_at,deleted_at,reply_to")
      .in("conversation_id", ids).order("created_at", { ascending: true });
    if (messageError) { if (requestId === loadChatsRequestRef.current) { setChatError(messageError.message); setLoadingChats(false); } return; }
    const ownMessageIds = (rows ?? []).filter((row: any) => row.sender_id === userId).map((row: any) => row.id);
    const { data: readRows } = ownMessageIds.length
      ? await supabase.from("message_reads").select("message_id,user_id").in("message_id", ownMessageIds)
      : { data: [] as any[] };
    const messageIds = (rows ?? []).map((row: any) => row.id);
    const { data: favoriteRows, error: favoriteError } = await supabase.from("message_favorites").select("message_id").eq("user_id", userId);
    if (favoriteError) setChatError(favoriteError.message);
    const favoriteSet = new Set((favoriteRows ?? []).map((row: any) => row.message_id));
    setFavoriteMessageIds([...favoriteSet]);
    const { data: reactionRows } = messageIds.length
      ? await supabase.from("message_reactions").select("message_id,user_id,reaction").in("message_id", messageIds)
      : { data: [] as any[] };
    const reactionMap = new Map<string, Array<{ reaction: string; count: number; mine: boolean }>>();
    (reactionRows ?? []).forEach((row: any) => {
      const list = reactionMap.get(row.message_id) ?? [];
      const existing = list.find(item => item.reaction === row.reaction);
      if (existing) { existing.count += 1; existing.mine = existing.mine || row.user_id === userId; }
      else list.push({ reaction: row.reaction, count: 1, mine: row.user_id === userId });
      reactionMap.set(row.message_id, list);
    });
    const readCountMap = new Map<string, number>();
    (readRows ?? []).forEach((read: any) => readCountMap.set(read.message_id, (readCountMap.get(read.message_id) ?? 0) + 1));
    const imageUrls = new Map<string, string>();
    const attachmentRows = (rows ?? []).filter((row: any) =>
      (row.message_type === "image" || row.message_type === "voice" || row.message_type === "file") && row.content
    );

    const nextChats: Chat[] = (conversations ?? []).map((conv: any) => {
      const members = (memberRows ?? []).filter((m: any) => m.conversation_id === conv.id && m.user_id !== userId);
      const peer = profileMap.get(members[0]?.user_id) as any;
      const name = conv.name || peer?.display_name || "新聊天";
      const msgs = (rows ?? []).filter((m: any) => m.conversation_id === conv.id);
      const last = msgs[msgs.length - 1];
      const color = "#dce8f5";
      return {
        id: conv.id, name, avatar: (name || "简").slice(0, 1), avatar_url: conv.avatar_url ?? null, color, type: conv.type, created_by: conv.created_by ?? null,
        preview: last ? (last.recalled_at ? "消息已撤回" : last.message_type === "image" ? "[图片]" : last.message_type === "voice" ? "[语音]" : last.message_type === "file" ? "[文件]" : last.message_type === "forward" ? "[聊天记录]" : last.content || "新消息") : "开始聊天吧",
        time: last ? new Date(last.created_at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : "",
        messages: msgs.map((m: any) => ({
          id: m.id, text: m.deleted_at ? "这条消息已删除" : m.recalled_at ? "消息已撤回" : ((m.message_type === "image" || m.message_type === "voice" || m.message_type === "file" || m.message_type === "forward") ? (imageUrls.get(m.id) ?? "") : (m.content ?? "")),
          type: m.message_type ?? "text",
          replyTo: m.reply_to ?? null,
          fileName: m.message_type === "file" ? decodeURIComponent((m.content ?? "").split("/").pop()?.replace(/^file-[0-9a-f-]{36}-/, "") ?? "") : undefined,
          mine: m.sender_id === userId,
          recalled: Boolean(m.recalled_at),
          deleted: Boolean(m.deleted_at),
          readCount: readCountMap.get(m.id) ?? 0,
          reactions: reactionMap.get(m.id) ?? [],
          favorite: favoriteSet.has(m.id),
          time: new Date(m.created_at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
        }))
      };
    });
    if (requestId !== loadChatsRequestRef.current) return;
    setChats(current => {
      // A selected friend conversation must never disappear just because a
      // background refresh temporarily returns an incomplete membership list.
      const selectedId = activeIdRef.current;
      const selectedChat = selectedId ? current.find(chat => chat.id === selectedId) : undefined;
      if (selectedChat && !nextChats.some(chat => chat.id === selectedId)) {
        return [selectedChat, ...nextChats];
      }
      return nextChats;
    });
    setActiveId(current => current && !nextChats.some(c => c.id === current)
      ? current
      : (current || nextChats[0]?.id || ""));
    setLoadingChats(false);
    // Load private attachment URLs after the chat list is already visible.
    void Promise.all(attachmentRows.map(async (row: any) => {
      const { data: signed } = await supabase.storage.from("post-images").createSignedUrl(
        row.content, 60 * 60, row.message_type === "file" ? { download: true } : undefined
      );
      return { id: row.id, url: signed?.signedUrl };
    })).then(results => {
      const urls = new Map(results.filter(item => item.url).map(item => [item.id, item.url as string]));
      if (!urls.size) return;
      setChats(current => current.map(chat => ({
        ...chat,
        messages: chat.messages.map(message => urls.has(message.id) ? { ...message, text: urls.get(message.id)! } : message)
      })));
    }).catch(() => {});
  }

  useEffect(() => {
    loadChats();
    loadFriends();
    const messageChannel = supabase.channel("jianliao-messages-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, (payload: any) => {
        const message = payload.new;
        if (payload.eventType === "INSERT" && message?.sender_id !== userId && message?.conversation_id && message.conversation_id !== activeIdRef.current) {
          setUnreadCounts(current => ({ ...current, [message.conversation_id]: (current[message.conversation_id] ?? 0) + 1 }));
        }
        loadChats();
      })
      .subscribe();
    const readChannel = supabase.channel("jianliao-message-reads-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reads" }, () => { loadChats(); })
      .subscribe();
    const reactionChannel = supabase.channel("jianliao-message-reactions-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, () => { loadChats(); })
      .subscribe();
    const friendRequestChannel = supabase.channel("jianliao-friend-requests-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "friend_requests" }, () => { loadFriends(); loadChats(); })
      .subscribe();
    return () => {
      supabase.removeChannel(messageChannel);
      supabase.removeChannel(readChannel);
      supabase.removeChannel(reactionChannel);
      supabase.removeChannel(friendRequestChannel);
    };
  }, [userId]);

  function toggleMessageSelection(messageId: string) {
    setSelectedMessageIds(current => current.includes(messageId)
      ? current.filter(id => id !== messageId)
      : [...current, messageId]);
  }

  async function forwardSelectedMessages() {
    if (!active || selectedMessageIds.length === 0) return;
    const targets = chats.filter(chat => chat.id !== active.id);
    if (!targets.length) { setChatError("还没有其他聊天可以转发。"); return; }
    const choices = targets.map((chat, index) => (index + 1) + ". " + chat.name).join("\n");
    const answer = window.prompt("选择转发到哪个聊天？输入序号：\n" + choices);
    if (!answer) return;
    const target = targets[Number(answer) - 1];
    if (!target) { setChatError("序号无效，请重新选择。"); return; }
    const selected = active.messages.filter(message => selectedMessageIds.includes(message.id));
    const payload = {
      title: "聊天记录",
      items: selected.map(message => ({
        sender: message.mine ? "我" : active.name,
        type: message.type,
        text: message.recalled ? "消息已撤回" :
          message.type === "image" ? "[图片]" :
          message.type === "voice" ? "[语音]" :
          message.type === "file" ? "[文件] " + (message.fileName || "") :
          message.text,
        time: message.time
      }))
    };
    const { error } = await supabase.from("messages").insert({
      conversation_id: target.id,
      sender_id: userId,
      message_type: "forward",
      content: JSON.stringify(payload)
    });
    if (error) { setChatError("转发失败：" + error.message); return; }
    setSelectionMode(false);
    setSelectedMessageIds([]);
    await loadChats();
    setChatError("已合并转发到 " + target.name);
  }

  function readForwardPayload(raw: string) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && Array.isArray(parsed.items) ? parsed : null;
    } catch { return null; }
  }

  async function recallMessage(messageId: string) {
    const message = active?.messages.find(m => m.id === messageId);
    if (!message?.mine || message.recalled || !active) return;
    if (!window.confirm("确定撤回这条消息吗？")) return;
    const { error } = await supabase.from("messages").update({ recalled_at: new Date().toISOString() })
      .eq("id", messageId).eq("sender_id", userId).is("recalled_at", null);
    if (error) { setChatError(error.message); return; }
    await loadChats();
    setChatError("消息已撤回。");
  }

  async function editMessage(messageId: string) {
    const message = active?.messages.find(m => m.id === messageId);
    if (!message?.mine || message.type !== "text" || message.recalled || message.deleted) return;
    const value = window.prompt("修改消息内容：", message.text);
    if (value === null) return;
    const content = value.trim();
    if (!content) { setChatError("消息内容不能为空。"); return; }
    if (content === message.text) return;
    const { error } = await supabase.from("messages").update({ content })
      .eq("id", messageId).eq("sender_id", userId).is("recalled_at", null).is("deleted_at", null);
    if (error) { setChatError(error.message); return; }
    await loadChats();
    setChatError("消息已修改。");
  }

  async function deleteMessage(messageId: string) {
    const message = active?.messages.find(m => m.id === messageId);
    if (!message?.mine || message.recalled || message.deleted) return;
    if (!window.confirm("确定删除这条消息吗？删除后聊天双方都看不到原内容。")) return;
    const { error } = await supabase.from("messages").update({ deleted_at: new Date().toISOString() })
      .eq("id", messageId).eq("sender_id", userId).is("deleted_at", null);
    if (error) { setChatError(error.message); return; }
    await loadChats();
    setChatError("消息已删除。");
  }

  async function toggleMessageReaction(messageId: string, reaction: string) {
    if (!active) return;
    const message = active.messages.find(item => item.id === messageId);
    if (!message || message.deleted || message.recalled) return;
    const current = message.reactions?.find(item => item.mine);
    const { data: existing, error: lookupError } = await supabase.from("message_reactions")
      .select("reaction").eq("message_id", messageId).eq("user_id", userId).maybeSingle();
    if (lookupError) { setChatError(lookupError.message); return; }
    if (existing?.reaction === reaction) {
      const { error } = await supabase.from("message_reactions").delete().eq("message_id", messageId).eq("user_id", userId);
      if (error) { setChatError(error.message); return; }
    } else if (existing) {
      const { error } = await supabase.from("message_reactions").update({ reaction }).eq("message_id", messageId).eq("user_id", userId);
      if (error) { setChatError(error.message); return; }
    } else {
      const { error } = await supabase.from("message_reactions").insert({ message_id: messageId, user_id: userId, conversation_id: active.id, reaction });
      if (error) { setChatError(error.message); return; }
    }
    setReactionPickerId(null);
    await loadChats();
  }

  async function toggleMessageFavorite(messageId: string) {
    const isFavorite = favoriteMessageIds.includes(messageId);
    if (isFavorite) {
      const { error } = await supabase.from("message_favorites").delete().eq("user_id", userId).eq("message_id", messageId);
      if (error) { setChatError(error.message); return; }
      setFavoriteMessageIds(current => current.filter(id => id !== messageId));
      setChats(current => current.map(chat => ({ ...chat, messages: chat.messages.map(message => message.id === messageId ? { ...message, favorite: false } : message) })));
    } else {
      const { error } = await supabase.from("message_favorites").insert({ user_id: userId, message_id: messageId });
      if (error) { setChatError(error.message); return; }
      setFavoriteMessageIds(current => [...current, messageId]);
      setChats(current => current.map(chat => ({ ...chat, messages: chat.messages.map(message => message.id === messageId ? { ...message, favorite: true } : message) })));
    }
  }

  function announceTyping() {
    if (!active) return;
    broadcastCallSignal({ type: "typing", from: userId, nickname: myProfile?.display_name || myProfile?.nickname || "好友" }).catch(() => {});
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    if (activeId) {
      try {
        const key = "jianliao-draft-" + userId + "-" + activeId;
        if (value) window.localStorage.setItem(key, value);
        else window.localStorage.removeItem(key);
      } catch {}
    }
    if (value.trim()) announceTyping();
  }

  async function sendMessage() {
    const value = draft.trim();
    if (!value || !active) return;
    const quotedMessageId = replyToId;
    setDraft("");
    setReplyToId(null);
    try { window.localStorage.removeItem("jianliao-draft-" + userId + "-" + active.id); } catch {}
    const { error } = await supabase.from("messages").insert({
      conversation_id: active.id, sender_id: userId, message_type: "text", content: value, reply_to: quotedMessageId
    });
    if (error) {
      setDraft(value);
      setReplyToId(quotedMessageId);
      try { window.localStorage.setItem("jianliao-draft-" + userId + "-" + active.id, value); } catch {}
      setChatError(error.message);
      return;
    }
    await loadChats();
  }

  async function startVoiceRecording() {
    if (!active || recording || voiceBusy) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setChatError("当前浏览器不支持录音，请使用最新版 Chrome。");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferred = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
      const mimeType = preferred.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      voiceChunks.current = [];
      recorder.ondataavailable = event => { if (event.data.size) voiceChunks.current.push(event.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const blob = new Blob(voiceChunks.current, { type: recorder.mimeType || "audio/webm" });
        voiceChunks.current = [];
        if (blob.size > 10 * 1024 * 1024) { setChatError("语音消息不能超过 10MB。"); return; }
        if (blob.size < 1000) { setChatError("录音时间太短，请重新录制。"); return; }
        setVoiceBusy(true);
        const extension = blob.type.includes("ogg") ? "ogg" : blob.type.includes("mp4") ? "m4a" : "webm";
        const path = userId + "/chat/voice-" + crypto.randomUUID() + "." + extension;
        const { error: uploadError } = await supabase.storage.from("post-images").upload(path, blob, {
          contentType: blob.type || "audio/webm", upsert: false
        });
        if (uploadError) { setChatError("语音上传失败：" + uploadError.message); setVoiceBusy(false); return; }
        const { error: messageError } = await supabase.from("messages").insert({
          conversation_id: active.id, sender_id: userId, message_type: "voice", content: path
        });
        if (messageError) {
          await supabase.storage.from("post-images").remove([path]);
          setChatError("语音发送失败：" + messageError.message);
          setVoiceBusy(false);
          return;
        }
        await loadChats();
        setVoiceBusy(false);
      };
      mediaRecorder.current = recorder;
      recorder.start();
      setRecording(true);
      setChatError("正在录音，再点一次麦克风结束并发送。");
    } catch (error) {
      setChatError(error instanceof Error ? "无法开始录音：" + error.message : "无法访问麦克风，请检查浏览器权限。");
    }
  }

  function stopVoiceRecording() {
    if (!mediaRecorder.current || mediaRecorder.current.state === "inactive") return;
    mediaRecorder.current.stop();
    mediaRecorder.current = null;
    setRecording(false);
    setChatError("正在发送语音…");
  }

  async function sendChatFile(file?: File) {
    if (!file || !active) return;
    if (file.size > 20 * 1024 * 1024) { setChatError("文件不能超过 20MB。"); return; }
    setFileBusy(true); setChatError("");
    const safeName = encodeURIComponent(file.name.slice(0, 60)) || "attachment";
    const path = userId + "/chat/file-" + crypto.randomUUID() + "-" + safeName;
    const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, {
      contentType: file.type || "application/octet-stream", upsert: false
    });
    if (uploadError) { setChatError("文件上传失败：" + uploadError.message); setFileBusy(false); return; }
    const { error: messageError } = await supabase.from("messages").insert({
      conversation_id: active.id, sender_id: userId, message_type: "file", content: path
    });
    if (messageError) {
      await supabase.storage.from("post-images").remove([path]);
      setChatError("文件发送失败：" + messageError.message);
      setFileBusy(false);
      return;
    }
    await loadChats();
    setFileBusy(false);
  }

  async function sendChatImage(file?: File) {
    if (!file || !active) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) { setChatError("聊天图片只支持 JPG、PNG、WEBP 或 GIF。"); return; }
    if (file.size > 5 * 1024 * 1024) { setChatError("图片不能超过 5MB。"); return; }
    setImageBusy(true); setChatError("");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = userId + "/chat/" + crypto.randomUUID() + "-" + safeName;
    const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) { setChatError(uploadError.message); setImageBusy(false); return; }
    const { error: messageError } = await supabase.from("messages").insert({ conversation_id: active.id, sender_id: userId, message_type: "image", content: path });
    if (messageError) { await supabase.storage.from("post-images").remove([path]); setChatError(messageError.message); setImageBusy(false); return; }
    await loadChats(); setImageBusy(false);
  }

  async function loadFriends() {
    const { data: requests, error: requestError } = await supabase.from("friend_requests")
      .select("id,requester_id,recipient_id,status,created_at")
      .eq("recipient_id", userId).eq("status", "pending").order("created_at", { ascending: false });
    if (requestError) { setChatError(requestError.message); return; }
    const { data: accepted, error: acceptedError } = await supabase.from("friend_requests")
      .select("id,requester_id,recipient_id,status")
      .eq("status", "accepted").or(`requester_id.eq.${userId},recipient_id.eq.${userId}`);
    if (acceptedError) { setChatError(acceptedError.message); return; }
    const profileIds = [...new Set([...(requests ?? []).map((r: any) => r.requester_id), ...(accepted ?? []).map((r: any) => r.requester_id === userId ? r.recipient_id : r.requester_id)])];
    const { data: profiles, error: profileError } = profileIds.length
      ? await supabase.from("profiles").select("id,display_name,avatar_url").in("id", profileIds)
      : { data: [], error: null as any };
    if (profileError) { setChatError(profileError.message); return; }
    const profileMap = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    setFriendRequests((requests ?? []).map((r: any) => ({ ...r, person: profileMap.get(r.requester_id) })));
    setFriends((accepted ?? []).map((r: any) => {
      const friendId = r.requester_id === userId ? r.recipient_id : r.requester_id;
      return { ...r, person: profileMap.get(friendId) };
    }).filter((r: any) => r.person));
  }

  async function sendFriendRequest(person: any) {
    const { data: existing, error: existingError } = await supabase.from("friend_requests")
      .select("id,status").or(`and(requester_id.eq.${userId},recipient_id.eq.${person.id}),and(requester_id.eq.${person.id},recipient_id.eq.${userId})`).limit(1);
    if (existingError) { setChatError(existingError.message); return; }
    if (existing?.some((r: any) => r.status === "pending" || r.status === "accepted")) {
      setChatError(existing.some((r: any) => r.status === "accepted") ? "你们已经是好友了。" : "好友申请已存在，请等待对方处理。");
      return;
    }
    const { error } = await supabase.from("friend_requests").insert({ requester_id: userId, recipient_id: person.id, status: "pending" });
    if (error) { setChatError(error.message); return; }
    setChatError("好友申请已发送。");
    await loadFriends();
  }

  async function acceptFriendRequest(requestId: string) {
    const { data: request, error } = await supabase.from("friend_requests")
      .update({ status: "accepted" }).eq("id", requestId).eq("recipient_id", userId)
      .select("requester_id,recipient_id").single();
    if (error || !request) { setChatError(error?.message ?? "接受好友申请失败。"); return; }
    const friendId = request.requester_id;
    const { data: mine, error: mineError } = await supabase.from("conversation_members")
      .select("conversation_id").eq("user_id", userId);
    if (mineError) { setChatError(mineError.message); await loadFriends(); return; }
    const ids = (mine ?? []).map((row: any) => row.conversation_id);
    let exists = false;
    if (ids.length) {
      const { data: shared, error: sharedError } = await supabase.from("conversation_members")
        .select("conversation_id").eq("user_id", friendId).in("conversation_id", ids).limit(1);
      if (sharedError) { setChatError(sharedError.message); await loadFriends(); return; }
      exists = !!shared?.length;
    }
    if (!exists) {
      const { data: conversation, error: createError } = await supabase.from("conversations")
        .insert({ type: "direct", created_by: userId }).select("id").single();
      if (createError || !conversation) { setChatError(createError?.message ?? "好友已通过，但聊天创建失败。"); await loadFriends(); return; }
      const { error: memberError } = await supabase.from("conversation_members").insert([
        { conversation_id: conversation.id, user_id: userId },
        { conversation_id: conversation.id, user_id: friendId }
      ]);
      if (memberError) { setChatError(memberError.message); await loadFriends(); return; }
    }
    await Promise.all([loadFriends(), loadChats()]);
    setChatError("已通过好友申请，好友已加入消息列表。");
  }

  async function searchPeople() {
    const value = peopleQuery.trim();
    if (!value) { setPeople([]); return; }
    setPeopleBusy(true); setChatError("");
    // Nickname supports partial matching; account ID supports exact UUID lookup.
    const nicknameResult = await supabase.from("profiles").select("id,display_name,avatar_url,bio")
      .ilike("display_name", `%${value}%`).limit(20);
    if (nicknameResult.error) { setChatError(nicknameResult.error.message); setPeopleBusy(false); return; }
    const isAccountId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    let matches = nicknameResult.data ?? [];
    if (isAccountId) {
      const idResult = await supabase.from("profiles").select("id,display_name,avatar_url,bio").eq("id", value).limit(1);
      if (idResult.error) { setChatError(idResult.error.message); setPeopleBusy(false); return; }
      matches = [...matches, ...(idResult.data ?? [])];
    }
    const data = [...new Map(matches.map((person: any) => [person.id, person])).values()];
    const ids = data.map((person: any) => person.id);
    const { data: relations, error: relationError } = ids.length
      ? await supabase.from("follows").select("follower_id,following_id").or("follower_id.in.(" + ids.join(",") + "),following_id.in.(" + ids.join(",") + ")")
      : { data: [] as any[], error: null as any };
    if (relationError) setChatError(relationError.message);
    const mine = (relations ?? []).filter((row: any) => row.follower_id === userId).map((row: any) => row.following_id);
    setFollowingIds(current => [...new Set([...current.filter(id => !ids.includes(id)), ...mine])]);
    setPeople(data.map((person: any) => ({
      ...person,
      isFollowing: mine.includes(person.id),
      followersCount: (relations ?? []).filter((row: any) => row.following_id === person.id).length,
      followingCount: (relations ?? []).filter((row: any) => row.follower_id === person.id).length
    })));
    setPeopleBusy(false);
  }

  async function toggleFollow(person: any) {
    const isFollowing = followingIds.includes(person.id);
    const result = isFollowing
      ? await supabase.from("follows").delete().eq("follower_id", userId).eq("following_id", person.id)
      : await supabase.from("follows").insert({ follower_id: userId, following_id: person.id });
    if (result.error) { setChatError(result.error.message); return; }
    setFollowingIds(current => isFollowing ? current.filter(id => id !== person.id) : [...current, person.id]);
    setPeople(current => current.map(item => item.id === person.id ? {
      ...item,
      isFollowing: !isFollowing,
      followersCount: Math.max(0, (item.followersCount ?? 0) + (isFollowing ? -1 : 1))
    } : item));
    setChatError(isFollowing ? "已取消关注。" : "关注成功。");
  }

  async function openPersonChat(person: any) {
    if (!person?.id || person.id === userId) return;
    setChatError("");
    setTab("chat");
    // Stay on the friend list until a real conversation is ready. This avoids
    // switching to the empty-state screen while the database lookup is pending.
    setMobileConversation(false);
    try {
      const { data: mine, error: mineError } = await supabase.from("conversation_members")
        .select("conversation_id").eq("user_id", userId);
      if (mineError) throw mineError;
      const mineIds = (mine ?? []).map((row: any) => row.conversation_id);

      let conversationId = "";
      if (mineIds.length) {
        const { data: shared, error: sharedError } = await supabase.from("conversation_members")
          .select("conversation_id").eq("user_id", person.id).in("conversation_id", mineIds);
        if (sharedError) throw sharedError;
        const sharedIds = [...new Set((shared ?? []).map((row: any) => row.conversation_id))];
        if (sharedIds.length) {
          const { data: directRows, error: directError } = await supabase.from("conversations")
            .select("id").in("id", sharedIds).eq("type", "direct").order("created_at", { ascending: false }).limit(1);
          if (directError) throw directError;
          conversationId = directRows?.[0]?.id ?? "";
        }
      }

      // Older accepted friends may not have a direct conversation yet. Create
      // one and add both members before navigating to the conversation screen.
      if (!conversationId) {
        const { data: conversation, error: createError } = await supabase.from("conversations")
          .insert({ type: "direct", created_by: userId }).select("id").single();
        if (createError || !conversation?.id) throw createError ?? new Error("无法创建聊天会话。");
        const { error: memberError } = await supabase.from("conversation_members").insert([
          { conversation_id: conversation.id, user_id: userId },
          { conversation_id: conversation.id, user_id: person.id }
        ]);
        if (memberError) throw memberError;
        conversationId = conversation.id;
      }

      // Confirm both participants are attached. Do not open a dead-end screen.
      const { data: confirmedMembers, error: confirmError } = await supabase.from("conversation_members")
        .select("user_id").eq("conversation_id", conversationId).in("user_id", [userId, person.id]);
      if (confirmError) throw confirmError;
      const confirmedIds = new Set((confirmedMembers ?? []).map((row: any) => row.user_id));
      if (!confirmedIds.has(userId) || !confirmedIds.has(person.id)) {
        throw new Error("聊天成员信息尚未完整保存，请再试一次。");
      }

      const displayName = person.display_name || "好友";
      const fallbackChat: Chat = {
        id: conversationId,
        name: displayName,
        avatar: displayName.slice(0, 1),
        avatar_url: person.avatar_url ?? null,
        color: "#dce8f5",
        preview: "开始聊天吧",
        time: "",
        type: "direct",
        created_by: userId,
        messages: []
      };
      // Insert a local conversation immediately so the chat window has a
      // valid active object even before the full message-list refresh completes.
      setChats(current => [fallbackChat, ...current.filter(chat => chat.id !== conversationId)]);
      activeIdRef.current = conversationId;
      setActiveId(conversationId);
      setMobileConversation(true);
      void loadChats();
    } catch (error) {
      setMobileConversation(false);
      setChatError("打开聊天失败：" + (error instanceof Error ? error.message : "请稍后重试"));
    }
  }

  async function createGroup() {
    const groupName = window.prompt("请输入群聊名称");
    if (!groupName?.trim()) return;
    const namesText = window.prompt("请输入要邀请的好友昵称，多个昵称用中文逗号或英文逗号分隔");
    if (!namesText?.trim()) return;
    const names = [...new Set(namesText.split(/[,，、]/).map((name: string) => name.trim()).filter(Boolean))];
    const { data: profiles, error: profileError } = await supabase.from("profiles")
      .select("id,display_name").in("display_name", names);
    if (profileError) { setChatError(profileError.message); return; }
    const found = (profiles ?? []).filter((p: any) => p.id !== userId);
    const foundNames = new Set(found.map((p: any) => p.display_name));
    const missing = names.filter(name => !foundNames.has(name));
    if (missing.length) { setChatError("没有找到这些昵称：" + missing.join("、")); return; }
    if (!found.length) { setChatError("至少邀请一位其他用户。"); return; }
    const { data: conv, error: createError } = await supabase.from("conversations")
      .insert({ type: "group", name: groupName.trim(), created_by: userId }).select("id").single();
    if (createError || !conv) { setChatError(createError?.message ?? "创建群聊失败"); return; }
    const members = [{ conversation_id: conv.id, user_id: userId }, ...found.map((p: any) => ({ conversation_id: conv.id, user_id: p.id }))];
    const { error: memberError } = await supabase.from("conversation_members").insert(members);
    if (memberError) { setChatError(memberError.message); return; }
    await loadChats();
    setActiveId(conv.id);
    setTab("chat");
    setMobileConversation(true);
    setChatError("群聊已创建。");
  }

  async function manageGroup() {
    if (!active || active.type !== "group") {
      setChatError("当前聊天不是群聊。");
      return;
    }
    const { data: conversation, error: conversationError } = await supabase.from("conversations")
      .select("id,created_by").eq("id", active.id).single();
    if (conversationError || !conversation) { setChatError(conversationError?.message ?? "读取群聊信息失败"); return; }
    const { data: members, error: membersError } = await supabase.from("conversation_members")
      .select("user_id").eq("conversation_id", active.id);
    if (membersError) { setChatError(membersError.message); return; }
    const memberIds = (members ?? []).map((m: any) => m.user_id);
    const { data: profiles, error: profilesError } = await supabase.from("profiles")
      .select("id,display_name").in("id", memberIds);
    if (profilesError) { setChatError(profilesError.message); return; }
    const names = (profiles ?? []).map((p: any) => p.id === userId ? (p.display_name || "我") : (p.display_name || "用户"));
    const isOwner = conversation.created_by === userId;
    const action = window.prompt(
      "群成员（" + names.join("、") + "）\\n" +
      (isOwner ? "输入 +昵称 邀请成员；输入 -昵称 移除成员；输入 leave 退出群聊。" : "输入 leave 退出群聊。")
    );
    if (!action?.trim()) return;
    const command = action.trim();
    if (command.toLowerCase() === "leave") {
      if (isOwner && memberIds.length > 1) {
        setChatError("群主请先转让群主身份或移除其他成员后再退出。");
        return;
      }
      const { error } = await supabase.from("conversation_members").delete()
        .eq("conversation_id", active.id).eq("user_id", userId);
      if (error) { setChatError(error.message); return; }
      await loadChats();
      setMobileConversation(false);
      setChatError("已退出群聊。");
      return;
    }
    if (!isOwner) { setChatError("只有群主可以邀请或移除成员。"); return; }
    if (command.startsWith("+")) {
      const nickname = command.slice(1).trim();
      if (!nickname) { setChatError("请输入要邀请的用户昵称。"); return; }
      const { data: person, error: personError } = await supabase.from("profiles")
        .select("id,display_name").eq("display_name", nickname).neq("id", userId).limit(1).maybeSingle();
      if (personError || !person) { setChatError(personError?.message ?? "没有找到该昵称对应的用户。"); return; }
      if (memberIds.includes(person.id)) { setChatError("该用户已经在群聊中。"); return; }
      const { error } = await supabase.from("conversation_members").insert({ conversation_id: active.id, user_id: person.id });
      if (error) { setChatError(error.message); return; }
      await loadChats();
      setChatError("已邀请 " + nickname + " 加入群聊。");
      return;
    }
    if (command.startsWith("-")) {
      const nickname = command.slice(1).trim();
      const person = (profiles ?? []).find((p: any) => p.display_name === nickname && p.id !== userId);
      if (!person) { setChatError("群内没有找到该昵称的成员，或不能移除群主。"); return; }
      const { error } = await supabase.from("conversation_members").delete()
        .eq("conversation_id", active.id).eq("user_id", person.id);
      if (error) { setChatError(error.message); return; }
      await loadChats();
      setChatError("已将 " + nickname + " 移出群聊。");
      return;
    }
    setChatError("指令格式不正确。邀请用 +昵称，移除用 -昵称，退出输入 leave。");
  }


  async function editGroup() {
    if (!active || active.type !== "group") { setChatError("当前聊天不是群聊。"); return; }
    if (active.created_by !== userId) { setChatError("只有群主可以修改群聊资料。"); return; }
    const { data: conversation, error: readError } = await supabase.from("conversations")
      .select("name,avatar_url").eq("id", active.id).single();
    if (readError || !conversation) { setChatError(readError?.message ?? "读取群聊资料失败"); return; }
    const name = window.prompt("修改群聊名称", conversation.name ?? active.name);
    if (name === null) return;
    if (!name.trim()) { setChatError("群聊名称不能为空。"); return; }
    const avatarUrl = window.prompt("请输入群头像图片网址（留空则不修改）", conversation.avatar_url ?? "");
    if (avatarUrl === null) return;
    const updates: any = { name: name.trim() };
    if (avatarUrl.trim()) updates.avatar_url = avatarUrl.trim();
    const { error } = await supabase.from("conversations").update(updates).eq("id", active.id);
    if (error) { setChatError(error.message); return; }
    await loadChats();
    setChatError("群聊资料已更新。");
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

  async function updateAccountPassword() {
    setSecurityMessage("");
    if (newPassword.length < 6) { setSecurityMessage("新密码至少需要 6 位。"); return; }
    if (newPassword !== confirmPassword) { setSecurityMessage("两次输入的新密码不一致。"); return; }
    setSecurityBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSecurityBusy(false);
    if (error) { setSecurityMessage("修改失败：" + error.message); return; }
    setNewPassword("");
    setConfirmPassword("");
    setSecurityMessage("密码已修改成功。");
  }

  async function signOutAllDevices() {
    if (!window.confirm("确定退出所有设备吗？其他设备上的简聊账号也会被退出。")) return;
    setSecurityBusy(true);
    const { error } = await supabase.auth.signOut({ scope: "global" });
    setSecurityBusy(false);
    if (error) setSecurityMessage("操作失败：" + error.message);
  }

  async function signOut() { await supabase.auth.signOut(); }

  return (
    <main className={`app-shell theme-${theme}`}>
      <aside className={`sidebar ${mobileConversation ? "mobile-hidden" : ""}`}>
        <header className="list-header">
          <div><div className="eyebrow">JIANLIAO</div><h1>{tabs.find(t => t.key === tab)?.label}</h1></div>
          <div className="header-actions">{tab === "chat" && Object.values(unreadCounts).some(count => count > 0) && <button className="icon-button" aria-label="全部标为已读" title="全部标为已读" onClick={() => setUnreadCounts({})} style={{fontSize:12,width:"auto",padding:"0 8px"}}>全部已读</button>}<button className="icon-button" aria-label="创建群聊" title="创建群聊" onClick={createGroup}><Users size={19}/></button><button className="icon-button" aria-label="发起聊天" title="发起聊天" onClick={createChat}><Plus size={21}/></button></div>
        </header>
        {tab === "chat" && <>
          <label className="search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索好友或聊天内容"/></label>
          <div className="chat-list">
            {loadingChats && <div className="empty">正在加载真实聊天…</div>}
            {!loadingChats && visibleChats.map(chat => <button type="button" key={chat.id} className={`chat-row ${activeId === chat.id ? "selected" : ""}`} onClick={(event) => { event.preventDefault(); const keyword = query.trim().toLowerCase(); const match = keyword ? chat.messages.find(message => !message.recalled && message.text.toLowerCase().includes(keyword)) : null; setTab("chat"); setSearchJumpId(match?.id ?? null); setActiveId(chat.id); setUnreadCounts(current => ({ ...current, [chat.id]: 0 })); setMobileConversation(true); }}>
              <div className="avatar" style={{ background: chat.color }}>{chat.avatar_url ? <img src={chat.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"inherit"}}/> : chat.avatar}</div>
              <div className="chat-meta"><div className="chat-top"><strong>{pinnedChatIds.includes(chat.id) && <span style={{color:"#07a45b",fontSize:12,marginRight:5}}>📌</span>}{chat.name}</strong><span style={{display:"flex",alignItems:"center",gap:8}}><span role="button" tabIndex={0} title={pinnedChatIds.includes(chat.id) ? "取消置顶" : "置顶聊天"} onClick={event => { event.stopPropagation(); toggleChatPin(chat.id); }} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); toggleChatPin(chat.id); } }} style={{fontSize:11,color:pinnedChatIds.includes(chat.id) ? "#07a45b" : "#89938d",padding:"3px 4px"}}>{pinnedChatIds.includes(chat.id) ? "取消置顶" : "置顶"}</span><span role="button" tabIndex={0} title={mutedChatIds.includes(chat.id) ? "取消免打扰" : "开启免打扰"} onClick={event => { event.stopPropagation(); toggleChatMute(chat.id); }} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); toggleChatMute(chat.id); } }} style={{fontSize:11,color:mutedChatIds.includes(chat.id) ? "#07a45b" : "#89938d",padding:"3px 4px"}}>{mutedChatIds.includes(chat.id) ? "🔕" : "免打扰"}</span>{!mutedChatIds.includes(chat.id) && (unreadCounts[chat.id] ?? 0) > 0 && <span style={{minWidth:18,height:18,padding:"0 5px",borderRadius:10,background:"#e5484d",color:"#fff",fontSize:11,lineHeight:"18px",textAlign:"center"}}>{(unreadCounts[chat.id] ?? 0) > 99 ? "99+" : unreadCounts[chat.id]}</span>}<time>{chat.time}</time></span></div><div className="chat-bottom"><span>{query.trim() && !chat.name.toLowerCase().includes(query.trim().toLowerCase()) ? `匹配到 ${chat.messages.filter(message => !message.recalled && message.text.toLowerCase().includes(query.trim().toLowerCase())).length} 条聊天记录` : chat.preview}</span></div></div>
            </button>)}
            {!loadingChats && friends.filter(f => f.person && !chats.some(chat => chat.type === "direct" && chat.name === f.person.display_name) && (!query.trim() || (f.person.display_name || "").toLowerCase().includes(query.trim().toLowerCase()))).map(f => <button type="button" key={"friend-"+f.id} className="chat-row friend-chat-row" onClick={(event) => { event.preventDefault(); event.stopPropagation(); void openPersonChat(f.person); }}><div className="avatar">{(f.person.display_name || "简").slice(0,1)}</div><div className="chat-meta"><div className="chat-top"><strong>{f.person.display_name || "好友"}</strong><time>好友</time></div><div className="chat-bottom"><span>点击开始聊天</span></div></div></button>)}
            {!loadingChats && visibleChats.length === 0 && friends.length === 0 && <div className="empty">还没有聊天，添加好友后会显示在这里</div>}
          </div>
        </>}
        {tab === "contacts" && <section className="simple-list"><div className="section-caption">新的好友申请</div>{friendRequests.map(r=><div className="friend-row" key={r.id}><span className="mini-avatar">{(r.person?.display_name||"简").slice(0,1)}</span><span>{r.person?.display_name||"用户"}<small>　请求添加你为好友</small></span><button onClick={()=>acceptFriendRequest(r.id)}>接受</button></div>)}{friendRequests.length===0 && <div className="empty">暂无新的好友申请</div>}<div className="section-caption">我的好友（{friends.length}）</div>{friends.map(f=><button type="button" className="contact-friend" key={f.id} onClick={()=>openPersonChat(f.person)} disabled={!f.person}><span className="mini-avatar">{(f.person?.display_name||"简").slice(0,1)}</span><span className="contact-friend-name">{f.person?.display_name||"好友"}</span><span className="contact-friend-action">发消息 <ChevronRight/></span></button>)}<div className="section-caption">搜索并添加好友</div><label className="search"><Search size={17}/><input value={peopleQuery} onChange={e=>setPeopleQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")searchPeople();}} placeholder="搜索用户昵称"/></label><button onClick={searchPeople}><Search size={17}/>　搜索用户</button>{peopleBusy && <div className="empty">正在搜索…</div>}{people.map(person=><div className="friend-row" key={person.id}><span className="mini-avatar">{(person.display_name||"简").slice(0,1)}</span><span>{person.display_name||"未设置昵称"}{person.id===userId ? <small>　这是你自己的账号</small> : person.bio ? <small>　{person.bio}</small> : null}{person.id!==userId && <small>　粉丝 {person.followersCount ?? 0} · 关注 {person.followingCount ?? 0}</small>}</span>{person.id===userId ? <small>我的账号</small> : <><button onClick={()=>toggleFollow(person)}>{followingIds.includes(person.id)?"已关注":"关注"}</button><button onClick={()=>sendFriendRequest(person)}>加好友</button><button onClick={()=>openPersonChat(person)}>发消息</button></>}</div>)}{!peopleBusy && peopleQuery.trim() && people.length===0 && <div className="empty">没有找到用户，试试完整昵称。</div>}<div className="section-caption">最近聊天</div>{chats.map(c=><button key={c.id} onClick={()=>{setTab("chat");setActiveId(c.id);setMobileConversation(true);}}><span className="mini-avatar">{c.avatar}</span>{c.name}<ChevronRight/></button>)}</section>}
        {tab === "discover" && <section className="moments-feed">
          <div className="moments-cover"><div className="moments-cover-copy"><span>JIANLIAO · MOMENTS</span><strong>朋友圈</strong><small>记录生活，分享此刻</small></div><div className="moments-cover-avatar">{myProfile?.avatar_url ? <img src={myProfile.avatar_url} alt=""/> : (myProfile?.display_name || "简").slice(0,1)}</div></div>
          <div className="moments-toolbar"><strong>好友动态</strong>
            <div style={{display:"flex",gap:8}}>
              <button className="moments-refresh" onClick={loadPosts} disabled={postsLoading}>{postsLoading ? "刷新中…" : "刷新"}</button>
              <button className="moments-photo" onClick={() => postFileInput.current?.click()} disabled={postBusy}>＋ 图片</button>
              <button className="moments-publish" onClick={createPost} disabled={postBusy}>{postBusy ? "发布中…" : "＋ 发布"}</button>
            </div>
            <input ref={postFileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={e => choosePostFiles(e.target.files)} />
          </div>
          {postFiles.length > 0 && <div style={{padding:"0 16px 12px"}}>
            <div style={{fontSize:13,color:"#68736d",marginBottom:8}}>已选 {postFiles.length} 张图片（每张不超过 5MB）</div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {postFiles.map((file,index)=><img key={index} src={URL.createObjectURL(file)} alt="待发布图片" style={{width:76,height:76,objectFit:"cover",borderRadius:10}} />)}
              <button onClick={()=>setPostFiles([])} style={{border:0,background:"#f3f4f5",borderRadius:10,padding:"8px 12px"}}>清除图片</button>
            </div>
          </div>}
          {postsLoading && <div className="empty">正在加载动态…</div>}
          {!postsLoading && posts.length===0 && <div className="empty">还没有动态，来发布第一条吧。</div>}
          {posts.map(post=><article className="moment-card" key={post.id}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
              <div className="mini-avatar" style={{overflow:"hidden",flexShrink:0}}>{post.author?.avatar_url ? <img src={post.author.avatar_url} alt="" loading="lazy" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : (post.author?.display_name || "简").slice(0,1)}</div>
              <div style={{flex:1,minWidth:0}}><strong>{post.author?.display_name || "简聊用户"}</strong><div style={{fontSize:12,color:"#999"}}>{post.visibility === "public" ? "公开动态" : post.visibility === "followers" ? "仅关注者可见" : post.visibility === "friends" ? "仅好友可见" : post.visibility === "private" ? "仅自己可见" : "简聊动态"}</div></div>{post.user_id === userId && <div style={{display:"flex",gap:10}}><button onClick={()=>editPost(post)} style={{border:0,background:"transparent",color:"#667085",fontSize:12,padding:"6px 2px"}}>编辑</button><button onClick={()=>deletePost(post)} style={{border:0,background:"transparent",color:"#9a6262",fontSize:12,padding:"6px 2px"}}>删除</button></div>}
            </div>
            {post.content && <p style={{margin:"0 0 8px",lineHeight:1.7,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{post.content}</p>}
            {post.images?.length > 0 && <div style={{display:"grid",gridTemplateColumns:post.images.length===1?"minmax(0,1fr)":"repeat(3,minmax(0,1fr))",gap:5,marginBottom:12,maxWidth:post.images.length===1?360:420}}>
              {post.images.map((image: any)=><img key={image.id} src={image.image_url} alt="动态图片，点击查看大图" loading="lazy" onClick={()=>setPostImageViewer(image.image_url)} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:8,cursor:"zoom-in"}} />)}
            </div>}
            <div style={{display:"flex",alignItems:"center",gap:18,padding:"10px 0",borderTop:"1px solid #f0f1f2"}}>
              <button onClick={()=>togglePostLike(post)} style={{border:0,background:"transparent",color:post.likes?.some((like: any)=>like.user_id===userId)?"#e05b70":"#667085",padding:"5px 0"}}>{post.likes?.some((like: any)=>like.user_id===userId)?"♥ 已赞":"♡ 点赞"} · {post.likes?.length ?? 0}</button>
              <button onClick={()=>addPostComment(post)} style={{border:0,background:"transparent",color:"#667085",padding:"5px 0"}}>评论 · {post.comments?.length ?? 0}</button>
              <span style={{marginLeft:"auto",fontSize:12,color:"#9aa0a6"}}>{new Date(post.created_at).toLocaleString()}</span>
            </div>
            {post.comments?.length > 0 && <div style={{background:"#f7f8f9",borderRadius:9,padding:"9px 11px",fontSize:13,lineHeight:1.7}}>
              {post.comments.map((comment: any)=><div key={comment.id} style={{display:"flex",alignItems:"flex-start",gap:8}}><div style={{flex:1,minWidth:0}}><span style={{display:"inline-flex",alignItems:"center",gap:5,marginRight:4}}>{comment.author?.avatar_url ? <img src={comment.author.avatar_url} alt="" loading="lazy" style={{width:18,height:18,borderRadius:"50%",objectFit:"cover",verticalAlign:"middle"}}/> : null}<strong style={{color:"#4b78a8"}}>{comment.author?.display_name || "简聊用户"}：</strong></span>{comment.content}</div>{comment.user_id === userId && <div style={{display:"flex",gap:8}}><button onClick={()=>editPostComment(post,comment)} style={{border:0,background:"transparent",color:"#667085",fontSize:11,padding:"2px 0"}}>编辑</button><button onClick={()=>deletePostComment(post,comment)} style={{border:0,background:"transparent",color:"#9a6262",fontSize:11,padding:"2px 0"}}>删除</button></div>}</div>)}
            </div>}
          </article>)}
        </section>}
        {tab === "me" && <section className="profile-card"><div className="avatar big">{myProfile?.avatar_url ? <img src={myProfile.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"inherit"}}/> : (myProfile?.display_name || "简").slice(0,1)}</div><button type="button" onClick={chooseProfileAvatar} style={{marginTop:10,padding:"8px 14px",border:"1px solid #777",background:"transparent",color:"inherit",borderRadius:4,fontSize:12}}>更换头像</button><h2>{myProfile?.display_name || session.user.user_metadata?.nickname || "简聊用户"}</h2><p>账号：{session.user.user_metadata?.nickname ?? "已登录"}</p><div style={{display:"flex",justifyContent:"center",gap:34,margin:"14px 0 18px"}}><button onClick={()=>openFollowList("following")} style={{textAlign:"center",border:0,background:"transparent",padding:4}}><strong style={{fontSize:20}}>{myFollowStats.following}</strong><div style={{fontSize:12,color:"#8a9299"}}>关注</div></button><button onClick={()=>openFollowList("followers")} style={{textAlign:"center",border:0,background:"transparent",padding:4}}><strong style={{fontSize:20}}>{myFollowStats.followers}</strong><div style={{fontSize:12,color:"#8a9299"}}>粉丝</div></button></div>{followListType && <div style={{margin:"0 16px 16px",padding:12,borderRadius:12,background:"#f7f8f9"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}><strong>{followListType==="following"?"我的关注":"我的粉丝"}</strong><button onClick={()=>setFollowListType(null)} style={{border:0,background:"transparent",color:"#667085"}}>关闭</button></div>{followListBusy ? <div className="empty">正在加载…</div> : followList.length===0 ? <div className="empty">暂时没有{followListType==="following"?"关注的人":"粉丝"}</div> : followList.map((person:any)=><div key={person.id} className="friend-row"><span className="mini-avatar">{(person.display_name||"简").slice(0,1)}</span><span>{person.display_name||"简聊用户"}{person.bio ? <small>　{person.bio}</small> : null}</span><button onClick={()=>openPersonChat(person)}>发消息</button></div>)}</div>}{myProfile?.bio && <p>{myProfile.bio}</p>}<div className="simple-list"><button onClick={()=>setTheme(current => current === "dark" ? "light" : "dark")}>{theme === "dark" ? "☀　切换日间模式" : "☾　切换夜间模式"} <ChevronRight/></button><button onClick={()=>setShowFavorites(true)}>★　我的收藏 <ChevronRight/></button><button onClick={editProfile}><UserRound/>　编辑个人资料 <ChevronRight/></button><button onClick={exportChatBackup}>↓　备份聊天记录 <ChevronRight/></button><button onClick={()=>backupFileInput.current?.click()}>↑　恢复聊天记录 <ChevronRight/></button><input ref={backupFileInput} type="file" accept="application/json,.json" hidden onChange={event=>{const file=event.target.files?.[0];if(file) importChatBackup(file);}}/><button onClick={enablePushNotifications}><Bell/>　开启消息通知 <ChevronRight/></button><button onClick={disablePushNotifications}><Bell/>　关闭这台设备的消息通知 <ChevronRight/></button><button onClick={()=>{setShowSecurity(true);setSecurityMessage("");}}><Shield/>　账号与安全 <ChevronRight/></button><button onClick={signOut}><LogOut/>　退出登录 <ChevronRight/></button></div></section>}
        {postImageViewer && <div onClick={()=>setPostImageViewer(null)} style={{position:"fixed",inset:0,zIndex:180,background:"#08090bed",display:"flex",alignItems:"center",justifyContent:"center",padding:12}}><button onClick={()=>setPostImageViewer(null)} aria-label="关闭大图" style={{position:"absolute",top:18,right:20,border:0,background:"#ffffff22",color:"#fff",borderRadius:20,width:38,height:38,fontSize:24}}>×</button><img src={postImageViewer} alt="动态大图" onClick={event=>event.stopPropagation()} style={{maxWidth:"100%",maxHeight:"88vh",objectFit:"contain",borderRadius:8}}/></div>}
        {showFavorites && <div onClick={()=>setShowFavorites(false)} style={{position:"fixed",inset:0,zIndex:120,background:"#0008",display:"flex",alignItems:"center",justifyContent:"center",padding:16}}><div onClick={event=>event.stopPropagation()} style={{width:"min(480px,100%)",maxHeight:"82vh",background:"#fff",borderRadius:16,display:"flex",flexDirection:"column",overflow:"hidden"}}><div style={{padding:15,borderBottom:"1px solid #eee",display:"flex",justifyContent:"space-between",alignItems:"center"}}><strong>我的收藏</strong><button onClick={()=>setShowFavorites(false)} style={{border:0,background:"transparent",fontSize:20}}>×</button></div><div style={{padding:14,overflowY:"auto"}}>{chats.flatMap(chat=>chat.messages.filter(message=>favoriteMessageIds.includes(message.id)).map(message=>({chat,message}))).length===0 ? <div className="empty">还没有收藏的消息</div> : chats.flatMap(chat=>chat.messages.filter(message=>favoriteMessageIds.includes(message.id)).map(message=>({chat,message}))).map(({chat,message})=><div key={message.id} style={{padding:"10px 4px",borderBottom:"1px solid #f0f1f2"}}><div style={{fontSize:11,color:"#8a9299",marginBottom:5}}>{chat.name} · {message.time}</div><div style={{fontSize:14,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{message.deleted?"这条消息已删除":message.recalled?"消息已撤回":message.type==="image"?"[图片]":message.type==="voice"?"[语音]":message.type==="file"?"[文件]":message.text}</div><div style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:7}}><button onClick={()=>{setTab("chat");setActiveId(chat.id);setMobileConversation(true);setShowFavorites(false);setSearchJumpId(message.id);}} style={{border:0,background:"transparent",color:"#168b56",fontSize:12}}>查看原消息</button><button onClick={()=>toggleMessageFavorite(message.id)} style={{border:0,background:"transparent",color:"#87918b",fontSize:12}}>取消收藏</button></div></div>)}</div></div></div>}{showSecurity && <div onClick={()=>setShowSecurity(false)} style={{position:"fixed",inset:0,zIndex:130,background:"#0008",display:"flex",alignItems:"center",justifyContent:"center",padding:16}}><div onClick={event=>event.stopPropagation()} style={{width:"min(420px,100%)",background:"var(--panel,#fff)",color:"var(--text,#202522)",borderRadius:16,padding:20,boxShadow:"0 18px 60px #0003"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><strong>账号与安全</strong><button onClick={()=>setShowSecurity(false)} style={{border:0,background:"transparent",fontSize:22}}>×</button></div><div style={{fontSize:13,color:"var(--muted,#7b8580)",marginBottom:14}}>修改当前账号的登录密码</div><input type="password" autoComplete="new-password" placeholder="输入新密码（至少 6 位）" value={newPassword} onChange={event=>setNewPassword(event.target.value)} style={{width:"100%",boxSizing:"border-box",padding:12,border:"1px solid var(--line,#e5e8e6)",borderRadius:10,marginBottom:10,background:"transparent",color:"inherit"}}/><input type="password" autoComplete="new-password" placeholder="再次输入新密码" value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)} style={{width:"100%",boxSizing:"border-box",padding:12,border:"1px solid var(--line,#e5e8e6)",borderRadius:10,background:"transparent",color:"inherit"}}/>{securityMessage && <div style={{fontSize:13,marginTop:10,color:securityMessage.includes("成功")?"#168b56":"#c34b4b"}}>{securityMessage}</div>}<button disabled={securityBusy} onClick={updateAccountPassword} style={{width:"100%",marginTop:16,padding:12,border:0,borderRadius:10,background:"#202923",color:"#fff",fontWeight:600}}>{securityBusy?"正在保存…":"确认修改密码"}</button><button disabled={securityBusy} onClick={signOutAllDevices} style={{width:"100%",marginTop:10,padding:12,border:"1px solid #d7aaa5",borderRadius:10,background:"transparent",color:"#b34b43",fontWeight:600}}>退出所有设备</button></div></div>}<nav className="bottom-nav">{tabs.map(({key,label,Icon})=><button key={key} className={tab===key?"active":""} onClick={()=>{setTab(key);setMobileConversation(false);}}><Icon size={21}/><span>{label}</span></button>)}</nav>
      </aside>

      <section className={`conversation ${mobileConversation ? "mobile-visible" : ""}`}>
        {tab === "chat" ? active ? <>
          <header className="conversation-header">
            <button className="back-button" onClick={()=>setMobileConversation(false)}><ArrowLeft size={20}/></button>
            <div><strong>{active.name}</strong><small>实时消息</small></div>
            <div className="header-actions"><button title="聊天背景" onClick={()=>setBackgroundPickerOpen(open=>!open)}>背景</button><button title={selectionMode ? "取消选择" : "选择消息"} onClick={() => { setSelectionMode(!selectionMode); setSelectedMessageIds([]); }}>{selectionMode ? "取消" : "选择"}</button>{active.type === "group" && <button title="群成员管理" onClick={manageGroup}><Users size={19}/></button>}<button title="语音通话" onClick={()=>startCall("audio")}><Phone size={19}/></button><button title="视频通话" onClick={()=>startCall("video")}><Video size={19}/></button><button title="群聊设置" onClick={editGroup}><MoreHorizontal size={21}/></button></div>
          </header>
          {callStatus !== "idle" && <div style={{background:"#17231d",color:"#fff",padding:14,display:"flex",flexDirection:"column",gap:10,alignItems:"center",zIndex:3}}><strong>{callStatus === "incoming" ? (incomingOfferRef.current?.type === "group-invite" ? "收到群通话邀请" : (callMode === "video" ? "收到视频通话" : "收到语音通话")) : callStatus === "active" ? "通话已接通" : "正在连接通话…"}</strong>{active.type === "group" && callStatus !== "incoming" && <small>群通话成员：{groupRemoteStreams.length + 1} 人（包含自己）</small>}<audio ref={remoteAudioRef} autoPlay/>{groupRemoteStreams.map(item => <audio key={"audio-" + item.id} autoPlay ref={element => { if (element && element.srcObject !== item.stream) element.srcObject = item.stream; }} />)}<>{callMode === "video" && <div style={{display:"flex",gap:8,width:"100%",justifyContent:"center",flexWrap:"wrap"}}><video ref={remoteVideoRef} autoPlay playsInline style={{width:"48%",maxHeight:180,background:"#000",borderRadius:10}}/><video ref={localVideoRef} autoPlay muted playsInline style={{width:"30%",maxHeight:130,background:"#000",borderRadius:10}}/>{groupRemoteStreams.map(item => <video key={item.id} autoPlay playsInline ref={element => { if (element && element.srcObject !== item.stream) element.srcObject = item.stream; }} style={{width:"30%",maxHeight:130,background:"#000",borderRadius:10}}/>)}</div>}</>{callStatus === "incoming" && <button onClick={acceptCall} style={{border:0,borderRadius:20,padding:"9px 22px",background:"#16a36a",color:"#fff"}}>接听</button>}{callStatus !== "incoming" && <div style={{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"center"}}><button onClick={toggleMicrophone} style={{border:0,borderRadius:18,padding:"8px 12px"}}>{micMuted ? "开启麦克风" : "静音麦克风"}</button>{callMode === "video" && <button onClick={toggleCamera} style={{border:0,borderRadius:18,padding:"8px 12px"}}>{cameraEnabled ? "关闭摄像头" : "开启摄像头"}</button>}<button onClick={toggleSpeakerOutput} style={{border:0,borderRadius:18,padding:"8px 12px"}}>{speakerOutput === "speaker" ? "切换听筒" : "切换扬声器"}</button></div>}<button onClick={()=>closeCall(true)} style={{border:0,borderRadius:20,padding:"9px 22px",background:"#e5484d",color:"#fff"}}>{callStatus === "incoming" ? "拒绝" : "挂断"}</button>{callError && <small>{callError}</small>}</div>}
          {backgroundPickerOpen && <div style={{position:"absolute",top:66,right:14,zIndex:30,width:"min(280px,80vw)",background:"#fff",border:"1px solid #e7ebe8",borderRadius:14,padding:12,boxShadow:"0 8px 28px #00000018"}}>
            <div style={{fontSize:13,fontWeight:600,color:"#344039",marginBottom:10}}>设置当前聊天背景</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:7}}>
              {backgroundChoices.map(choice=><button key={choice.label} type="button" onClick={()=>setActiveChatBackground(choice.value)} style={{height:54,border:"1px solid "+((chatBackgrounds[active.id]??"")===choice.value?"#16a36a":"#e7ebe8"),borderRadius:9,background:choice.value||"#f7f8fa",color:"#58635d",fontSize:12}}>{choice.label}</button>)}
            </div>
            <button type="button" onClick={()=>setBackgroundPickerOpen(false)} style={{marginTop:9,width:"100%",height:32,border:0,borderRadius:8,background:"#f4f6f5",color:"#68736d",fontSize:12}}>关闭</button>
          </div>}
          <div className="message-area" style={{background:chatBackgrounds[active.id]||undefined}}>
            <div className="date-pill">聊天记录</div>
            {active.messages.map(msg=>{
              const forward = msg.type === "forward" && !msg.recalled && !msg.deleted ? readForwardPayload(msg.text) : null;
              const selected = selectedMessageIds.includes(msg.id);
              return <div key={msg.id} data-message-id={msg.id} className={`message-line ${msg.mine?"mine":""}`} onClick={selectionMode ? () => toggleMessageSelection(msg.id) : undefined} style={{...(selectionMode ? {cursor:"pointer",outline:selected?"2px solid #07c160":"none",borderRadius:10,padding:3} : {}),...(searchJumpId === msg.id ? {outline:"2px solid #07c160",background:"#07c16018",borderRadius:12,transition:"background 0.3s"} : {})}}>
                {!msg.mine && <div className="avatar small" style={{background:active.color}}>{active.avatar_url ? <img src={active.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"inherit"}}/> : active.avatar}</div>}
                <div className="message-content"><div className="bubble">
                  {msg.replyTo && (() => { const quoted = active.messages.find(item => item.id === msg.replyTo); return quoted ? <div onClick={event => { event.stopPropagation(); setSearchJumpId(quoted.id); }} style={{borderLeft:"3px solid #16a36a",background:"#00000008",borderRadius:6,padding:"5px 8px",marginBottom:6,fontSize:12,color:"#758078",cursor:"pointer",maxWidth:"min(260px,65vw)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>引用 {quoted.mine ? "我" : active.name}：{quoted.deleted ? "消息已删除" : quoted.recalled ? "消息已撤回" : quoted.type === "image" ? "[图片]" : quoted.type === "voice" ? "[语音]" : quoted.type === "file" ? "[文件]" : quoted.text}</div> : null; })()}{msg.deleted ? "这条消息已删除" : forward ? <div role="button" tabIndex={0} onClick={event => { event.stopPropagation(); setForwardViewer(forward); }} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.stopPropagation(); setForwardViewer(forward); } }} style={{minWidth:190,maxWidth:"min(260px,65vw)",cursor:"pointer"}}><strong style={{fontSize:14}}>聊天记录</strong><div style={{fontSize:12,color:"#65716a",marginTop:7,lineHeight:1.6}}>{forward.items.slice(0,4).map((item:any,index:number)=><div key={index} style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.sender}：{item.text}</div>)}</div><div style={{borderTop:"1px solid #00000012",marginTop:8,paddingTop:7,fontSize:11,color:"#7b8580"}}>共 {forward.items.length} 条聊天记录</div><div style={{fontSize:11,color:"#07a45b",marginTop:5}}>点击查看完整记录</div></div>
                  : msg.type === "image" && !msg.recalled ? <img src={msg.text} alt="聊天图片" style={{display:"block",maxWidth:"min(220px,60vw)",maxHeight:260,objectFit:"contain",borderRadius:8}}/>
                  : msg.type === "voice" && !msg.recalled ? <audio controls preload="none" src={msg.text} style={{maxWidth:"min(240px,65vw)"}}/>
                  : msg.type === "file" && !msg.recalled ? <a href={msg.text} download style={{color:"inherit",textDecoration:"underline",display:"block",maxWidth:"min(240px,65vw)",overflowWrap:"anywhere"}}>📎 {msg.fileName || "下载文件"}</a>
                  : msg.text}
                </div>{!msg.deleted && !msg.recalled && <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap",marginTop:5}}>
                  {(msg.reactions ?? []).map(item=><button key={item.reaction} type="button" onClick={event=>{event.stopPropagation();toggleMessageReaction(msg.id,item.reaction);}} style={{border:"1px solid "+(item.mine?"#16a36a":"#e5e8e6"),background:item.mine?"#eaf8f0":"#fff",borderRadius:14,padding:"2px 7px",fontSize:12}}>{item.reaction} {item.count}</button>)}
                  <button type="button" title="添加表情回应" onClick={event=>{event.stopPropagation();setReactionPickerId(current=>current===msg.id?null:msg.id);}} style={{border:"1px solid #e5e8e6",background:"#fff",borderRadius:14,padding:"2px 7px",fontSize:12,color:"#77817b"}}>＋</button>
                  {reactionPickerId===msg.id && <span style={{display:"inline-flex",gap:3,background:"#fff",border:"1px solid #e8ece9",borderRadius:16,padding:"3px 5px",boxShadow:"0 3px 12px #00000012"}}>{["👍","❤️","😂","😮","😢","🙏"].map(emoji=><button key={emoji} type="button" onClick={event=>{event.stopPropagation();toggleMessageReaction(msg.id,emoji);}} style={{border:0,background:"transparent",fontSize:17,padding:"2px"}}>{emoji}</button>)}</span>}
                </div>}<time>{msg.time}{msg.mine && !msg.recalled && (msg.readCount ?? 0) > 0 ? (active.type === "group" ? " · 已读 " + msg.readCount : " · 已读") : msg.mine && !msg.recalled ? " · 未读" : ""}{selectionMode ? (selected ? " · 已选择" : " · 点击选择") : msg.mine && !msg.recalled ? " · 点击消息可撤回" : ""}</time>{!selectionMode && !msg.recalled && !msg.deleted && msg.mine && <><button type="button" onClick={event => { event.stopPropagation(); if (msg.type === "text") editMessage(msg.id); }} disabled={msg.type !== "text"} style={{marginLeft:8,border:0,background:"transparent",color:msg.type === "text" ? "#07a45b" : "#aab2ad",fontSize:11,padding:"2px 4px"}}>编辑</button><button type="button" onClick={event => { event.stopPropagation(); deleteMessage(msg.id); }} style={{marginLeft:5,border:0,background:"transparent",color:"#e05a5a",fontSize:11,padding:"2px 4px"}}>删除</button></>}{!selectionMode && !msg.recalled && !msg.deleted && <button type="button" onClick={event => { event.stopPropagation(); toggleMessageFavorite(msg.id); }} style={{marginLeft:8,border:0,background:"transparent",color:msg.favorite?"#d69b28":"#87918b",fontSize:11,padding:"2px 4px"}}>{msg.favorite ? "★ 已收藏" : "☆ 收藏"}</button>}{!selectionMode && !msg.recalled && !msg.deleted && msg.type === "text" && <button type="button" onClick={event => { event.stopPropagation(); copyMessageText(msg); }} style={{marginLeft:8,border:0,background:"transparent",color:copiedMessageId === msg.id ? "#07a45b" : "#87918b",fontSize:11,padding:"2px 4px"}}>{copiedMessageId === msg.id ? "已复制" : "复制"}</button>}</div>
                {msg.mine && <div className="avatar small self">我</div>}
              </div>;
            })}
          </div>
          {forwardViewer && <div onClick={() => setForwardViewer(null)} style={{position:"fixed",inset:0,zIndex:100,background:"#0008",display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
            <div onClick={event => event.stopPropagation()} style={{width:"min(440px,100%)",maxHeight:"80vh",background:"#fff",borderRadius:16,display:"flex",flexDirection:"column",overflow:"hidden",boxShadow:"0 12px 40px #0003"}}>
              <div style={{padding:"15px 17px",borderBottom:"1px solid #eee",display:"flex",alignItems:"center",justifyContent:"space-between"}}><strong>聊天记录（{forwardViewer.items.length} 条）</strong><button onClick={() => setForwardViewer(null)} style={{border:0,background:"transparent",fontSize:20}}>×</button></div>
              <div style={{padding:16,overflowY:"auto",display:"flex",flexDirection:"column",gap:12}}>{forwardViewer.items.map((item:any,index:number)=><div key={index} style={{background:"#f5f7f6",borderRadius:10,padding:"10px 12px"}}><div style={{fontSize:12,color:"#748078",marginBottom:5}}>{item.sender} · {item.time}</div><div style={{fontSize:14,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{item.text}</div></div>)}</div>
            </div>
          </div>}
          {typingText && <div style={{padding:"3px 16px 8px",fontSize:12,color:"#8b929b",background:"#fff"}}>{typingText}</div>}
          {selectionMode && <div style={{background:"#fff",borderTop:"1px solid #eceef0",padding:"9px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}><span style={{fontSize:13,color:"#667085"}}>已选择 {selectedMessageIds.length} 条</span><button onClick={forwardSelectedMessages} disabled={!selectedMessageIds.length} style={{border:0,borderRadius:8,background:selectedMessageIds.length?"#07c160":"#d9e6de",color:"#fff",padding:"9px 15px"}}>合并转发</button></div>}<>{replyToId && active.messages.find(item => item.id === replyToId) && <div style={{background:"#f4f8f5",borderTop:"1px solid #e5eee8",padding:"8px 14px",display:"flex",alignItems:"center",gap:8}}><div style={{flex:1,minWidth:0,fontSize:12,color:"#68756d",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>回复 {active.messages.find(item => item.id === replyToId)?.mine ? "我" : active.name}：{active.messages.find(item => item.id === replyToId)?.text}</div><button type="button" onClick={()=>setReplyToId(null)} style={{border:0,background:"transparent",fontSize:18,color:"#87918b"}}>×</button></div>}<footer className="composer" style={{position:"relative"}}>
            {emojiOpen && <div style={{position:"absolute",right:58,bottom:"calc(100% + 8px)",zIndex:20,width:"min(300px,82vw)",background:"#fff",border:"1px solid #e8eaec",borderRadius:14,boxShadow:"0 8px 28px #00000018",padding:10,display:"grid",gridTemplateColumns:"repeat(8,1fr)",gap:4}}>{["😀","😃","😄","😁","😆","😅","😂","🤣","🥹","😊","😍","🥰","😘","😗","😚","😋","😛","😜","🤪","🤔","🤗","🤭","😎","🥳","😭","😢","😤","😡","👍","👎","👏","🙏","❤️","💕","💔","💯","🎉","🔥","🌹","☀️","🌙","🍀","🐱","🐶","🌈","✨","💐","🤝"].map((emoji,index)=><button key={index} type="button" onClick={()=>{setDraft(value=>value+emoji);setEmojiOpen(false);}} style={{border:0,background:"transparent",fontSize:23,padding:"5px 0",borderRadius:7}}>{emoji}</button>)}</div>}
            <button title={recording ? "结束录音并发送" : "录制语音消息"} onClick={recording ? stopVoiceRecording : startVoiceRecording} disabled={voiceBusy || imageBusy || fileBusy} style={recording ? {color:"#e5484d"} : undefined}><Mic/></button>
            <input value={draft} onChange={e=>handleDraftChange(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")sendMessage();}} placeholder="发送消息…"/>
            <button title="表情" onClick={()=>setEmojiOpen(open=>!open)} aria-expanded={emojiOpen}><Smile/></button><button title="发送图片" onClick={() => chatImageInput.current?.click()} disabled={imageBusy}><ImageIcon/></button><input ref={chatImageInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={e => { const file = e.target.files?.[0]; if (file) sendChatImage(file); e.currentTarget.value = ""; }}/><button title="发送文件" onClick={() => chatFileInput.current?.click()} disabled={fileBusy || imageBusy}><Paperclip/></button><input ref={chatFileInput} type="file" hidden onChange={e => { const file = e.target.files?.[0]; if (file) sendChatFile(file); e.currentTarget.value = ""; }}/>
            <button className="send-button" onClick={sendMessage} disabled={!draft.trim()}><Send size={18}/></button>
          </footer></>
        </> : <div className="placeholder"><div className="avatar big">简</div><h2>{loadingChats ? "正在加载聊天" : "还没有聊天"}</h2><p>好友通过申请后，会自动出现在消息列表。</p></div> : <div className="placeholder"><div className="avatar big">简</div><h2>{tabs.find(t=>t.key===tab)?.label}</h2><p>这里将继续完善。</p></div>}
        {chatError && <div className="auth-error" role="alert">{chatError}</div>}
      </section>
    </main>
  );
}
