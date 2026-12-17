import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ArrowLeft, Ban, Check, ChevronRight, CircleAlert, LoaderCircle, LockKeyhole,
  MessageCircle, Send, Shield, ShieldAlert, Smile, Wifi, WifiOff, X
} from "lucide-react";
import { api, getErrorMessage } from "../services/api.js";
import { useChatStore } from "../stores/chatStore.js";

const reportReasons = [
  ["harassment", "Harassment"],
  ["abusive-language", "Abusive language"],
  ["spam", "Spam"],
  ["sexual-content", "Sexual content"],
  ["scam", "Scam or fraud"],
  ["threats", "Threatening behavior"],
  ["other", "Other"]
];

function formatTime(date) {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(date));
}

export default function ChatPage() {
  const navigate = useNavigate();
  const store = useChatStore();
  const [status, setStatus] = useState("connecting");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("harassment");
  const [reportDescription, setReportDescription] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const inputRef = useRef(null);
  const bottomRef = useRef(null);
  const roomStarted = useRef(null);

  const handleEnd = useCallback((reason) => {
    useChatStore.getState().clearMessages();
    useChatStore.getState().set({ matching: false, typing: false });
    setStatus(reason === "reported" ? "reported" : "idle");
    roomStarted.current = null;
  }, []);

  useEffect(() => {
    let active = true;
    let socket;
    let autoStartMatching = false;

    async function connect() {
      if (sessionStorage.getItem("adult-confirmed") !== "true") {
        navigate("/");
        return;
      }
      try {
        let session;
        try {
          const response = await api.get("/sessions/me");
          session = response.data?.data;
        } catch (sessionError) {
          if (sessionError.response?.status !== 401) throw sessionError;
          const response = await api.post("/sessions/guest", { adultConfirmed: true });
          session = response.data?.data;
        }
        if (!session?.sessionId) {
          throw new Error("The API returned an unexpected session response. Check the VITE_API_URL setting.");
        }
        if (!active) return;

        const statusResponse = await api.get("/matching/status");
        if (!active) return;
        const matchStatus = statusResponse.data?.data?.status;
        if (!["available", "waiting", "active", "banned"].includes(matchStatus)) {
          throw new Error("The API returned an unexpected matching status. Set VITE_API_URL to your backend URL ending in /api/v1.");
        }
        const shouldResume = ["active", "waiting"].includes(matchStatus);
        autoStartMatching = sessionStorage.getItem("start-chat-search") === "true" && matchStatus === "available";
        sessionStorage.removeItem("start-chat-search");
        store.set({ sessionId: session.sessionId });

        socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
          withCredentials: true,
          reconnection: true,
          reconnectionAttempts: 8
        });
        store.set({ socket });
        socket.on("connect", () => {
          if (!active) return;
          setStatus("idle");
          store.set({ connection: "connected" });
          if (shouldResume) {
            setStatus("matching");
            store.set({ matching: true });
            socket.emit("matching:start");
          } else if (matchStatus === "banned") {
            setStatus("error");
            setError("This guest session is restricted from chatting.");
          } else if (autoStartMatching) {
            autoStartMatching = false;
            setStatus("matching");
            store.set({ matching: true });
            socket.emit("matching:start", {}, (response) => {
              if (!active || response?.success) return;
              setError(response?.error?.message || "Could not start matching");
              setStatus("idle");
              store.set({ matching: false });
            });
          }
        });
        socket.on("disconnect", () => {
          if (!active) return;
          store.set({ connection: "disconnected" });
          setStatus((current) => current === "connected" ? "idle" : current);
        });
        socket.on("connect_error", (socketError) => {
          if (active) setError(socketError.message || "Could not connect to the chat server");
        });
        socket.on("session:ready", () => store.set({ connection: "connected" }));
        socket.on("matching:waiting", () => {
          setStatus("matching");
          store.set({ matching: true });
        });
        socket.on("matching:found", ({ roomId }) => {
          store.clearMessages();
          store.set({ roomId, matching: false, typing: false });
          setStatus("connected");
          roomStarted.current = Date.now();
          setElapsed(0);
          setError("");
          inputRef.current?.focus();
        });
        socket.on("matching:cancelled", () => {
          setStatus("idle");
          store.set({ matching: false });
        });
        socket.on("chat:message", (message) => store.addMessage(message));
        socket.on("chat:typing", ({ isTyping }) => store.set({ typing: isTyping }));
        socket.on("room:ended", ({ reason }) => handleEnd(reason));
        socket.on("error:occurred", (event) => setError(event.message));
      } catch (connectError) {
        if (active) {
          setError(getErrorMessage(connectError));
          setStatus("error");
        }
      }
    }

    connect();
    return () => {
      active = false;
      socket?.disconnect();
      store.set({ socket: null, connection: "disconnected" });
    };
  }, [handleEnd, navigate]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [store.messages, store.typing]);

  useEffect(() => {
    if (!roomStarted.current) return undefined;
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - roomStarted.current) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [store.roomId]);

  const startMatching = () => {
    if (!store.socket?.connected) {
      setError("Reconnecting to the chat server. Try again in a moment.");
      return;
    }
    setError("");
    setStatus("matching");
    store.set({ matching: true });
    store.socket.emit("matching:start", {}, (response) => {
      if (!response?.success) {
        setError(response?.error?.message || "Could not start matching");
        setStatus("idle");
        store.set({ matching: false });
      }
    });
  };

  const sendMessage = (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !store.roomId || content.length > 1000) return;
    store.socket.emit("chat:send", {
      clientMessageId: crypto.randomUUID(),
      content
    }, (response) => {
      if (!response?.success) setError(response?.error?.message || "Message could not be sent");
    });
    setDraft("");
    store.socket.emit("chat:stop_typing", { roomId: store.roomId });
  };

  const changeDraft = (value) => {
    setDraft(value.slice(0, 1000));
    if (!store.roomId) return;
    store.socket.emit(value ? "chat:typing" : "chat:stop_typing", { roomId: store.roomId });
  };

  const cancelMatching = () => {
    store.socket?.emit("matching:cancel");
    setStatus("idle");
    store.set({ matching: false });
  };

  const nextStranger = () => {
    if (!store.socket?.connected) return;
    store.clearMessages();
    setStatus("matching");
    store.set({ matching: true });
    store.socket.emit("user:next", {}, (response) => {
      if (!response?.success) {
        setError(response?.error?.message || "Could not find another stranger");
        setStatus("idle");
      }
    });
  };

  const leaveChat = () => {
    if (store.roomId) store.socket?.emit("room:leave", { roomId: store.roomId });
    else if (status === "matching") store.socket?.emit("matching:cancel");
    navigate("/");
  };

  const blockStranger = () => {
    if (!store.roomId) return;
    store.socket?.emit("user:block", { roomId: store.roomId }, (response) => {
      if (response?.success) setStatus("blocked");
      else setError(response?.error?.message || "Could not block this person");
    });
  };

  const submitReport = (event) => {
    event.preventDefault();
    if (!store.roomId) return;
    store.socket?.emit("user:report", {
      roomId: store.roomId,
      reason: reportReason,
      description: reportDescription
    }, (response) => {
      if (response?.success) {
        setReportOpen(false);
        setStatus("reported");
        setError("");
      } else {
        setError(response?.error?.message || "Report could not be submitted");
      }
    });
  };

  const timeLabel = `${Math.floor(elapsed / 60).toString().padStart(2, "0")}:${(elapsed % 60).toString().padStart(2, "0")}`;

  return (
    <main className="flex min-h-screen flex-col bg-[#f4f7f8] text-slate-900">
      <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 font-bold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0b2031] text-[#50d6e8]"><MessageCircle size={18} /></span>
          <span>OtherSide<span className="text-[#00a9c8]">.</span></span>
        </Link>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          {store.connection === "connected" ? <Wifi size={15} className="text-emerald-500" /> : <WifiOff size={15} className="text-amber-500" />}
          {store.connection === "connected" ? "Secure connection" : "Reconnecting"}
        </div>
        <Link to="/" className="flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft size={16} /><span className="hidden sm:inline">Home</span></Link>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 py-4 sm:px-6 sm:py-7">
        <section className="flex min-h-[min(760px,calc(100vh-120px))] flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_20px_70px_-45px_rgba(15,35,55,.35)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <span className={`grid h-11 w-11 place-items-center rounded-full ${status === "connected" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"}`}><MessageCircle size={20} /></span>
              <div>
                <h1 className="font-semibold">{status === "connected" ? "You’re connected" : status === "matching" ? "Finding your person" : "Your next conversation"}</h1>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                  <span className={`h-1.5 w-1.5 rounded-full ${status === "connected" ? "bg-emerald-500" : "bg-slate-300"}`} />
                  {status === "connected" ? `Stranger · ${timeLabel}` : status === "matching" ? "Pairing you with someone new" : "One-to-one · Anonymous"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {status === "connected" && <>
                <button onClick={() => setReportOpen(true)} title="Report" className="rounded-xl p-2.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700"><ShieldAlert size={18} /></button>
                <button onClick={blockStranger} title="Block" className="rounded-xl p-2.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Ban size={18} /></button>
              </>}
              <button onClick={leaveChat} title="Leave chat" className="rounded-xl p-2.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"><X size={18} /></button>
            </div>
          </div>

          {error && <div role="alert" className="mx-4 mt-4 flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-7"><CircleAlert size={17} className="mt-0.5 shrink-0" />{error}</div>}

          <div className="relative flex flex-1 flex-col overflow-y-auto bg-[radial-gradient(ellipse_at_top,_#f3fbfc_0%,_#fff_55%)] px-4 py-5 sm:px-8">
            {store.messages.length > 0 ? (
              <div className="mt-auto space-y-4">
                <div className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px] text-slate-400 shadow-sm"><LockKeyhole size={12} /> Conversation is private</div>
                {store.messages.map((message) => (
                  <div key={message.id} className={`message-enter flex ${message.isOwn ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[82%] sm:max-w-[70%] ${message.isOwn ? "rounded-2xl rounded-br-md bg-[#073b4c] text-white" : "rounded-2xl rounded-bl-md bg-white text-slate-700 shadow-sm ring-1 ring-slate-100"} px-4 py-3`}>
                      <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.content}</p>
                      <p className={`mt-1 text-right text-[10px] ${message.isOwn ? "text-white/55" : "text-slate-400"}`}>{formatTime(message.sentAt)}</p>
                    </div>
                  </div>
                ))}
                {store.typing && <div className="w-fit rounded-2xl bg-white px-4 py-3 text-sm text-slate-400 shadow-sm">Stranger is typing…</div>}
                <div ref={bottomRef} />
              </div>
            ) : (
              <div className="m-auto flex max-w-md flex-col items-center px-4 py-12 text-center">
                <span className="grid h-16 w-16 place-items-center rounded-3xl bg-[#e6f7f8] text-[#009db8]"><MessageCircle size={27} /></span>
                {status === "matching" ? <><h2 className="mt-6 text-xl font-semibold">Finding someone to talk to</h2><p className="mt-2 text-sm leading-6 text-slate-500">This can take a moment. We’ll connect you as soon as someone is ready.</p><LoaderCircle className="mt-6 animate-spin text-[#00a9c8]" size={22} /></>
                  : status === "connected" ? <><h2 className="mt-6 text-xl font-semibold">A fresh start</h2><p className="mt-2 text-sm leading-6 text-slate-500">Say hello, ask a question, or share what’s on your mind.</p></>
                    : status === "reported" || status === "blocked" ? <><h2 className="mt-6 text-xl font-semibold">{status === "reported" ? "Thanks for helping keep this safe" : "Stranger blocked"}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{status === "reported" ? "Your report was sent to our moderation team." : "This stranger won’t be matched with you again."}</p></>
                      : status === "error" ? <><h2 className="mt-6 text-xl font-semibold">Couldn’t connect</h2><p className="mt-2 text-sm leading-6 text-slate-500">Check your internet connection and try again.</p></>
                        : <><h2 className="mt-6 text-xl font-semibold">There’s someone out there</h2><p className="mt-2 text-sm leading-6 text-slate-500">Start matching and meet a stranger for a one-to-one conversation.</p></>}
              </div>
            )}
          </div>

          {status === "connected" ? (
            <div className="border-t border-slate-100 bg-white p-3 sm:px-6 sm:py-4">
              <form onSubmit={sendMessage} className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-[#6ccfdb] focus-within:ring-4 focus-within:ring-[#00a9c8]/10">
                <button type="button" onClick={() => inputRef.current?.focus()} title="Message" className="mb-1 hidden rounded-xl p-2 text-slate-400 sm:block"><Smile size={19} /></button>
                <textarea
                  ref={inputRef}
                  value={draft}
                  onChange={(event) => changeDraft(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(event); } }}
                  maxLength={1000}
                  rows={1}
                  placeholder="Write a message…"
                  aria-label="Message"
                  className="max-h-32 min-h-11 flex-1 resize-y bg-transparent px-2 py-3 text-sm outline-none placeholder:text-slate-400"
                />
                <span className="mb-1 self-center text-[10px] text-slate-400">{draft.length}/1000</span>
                <button type="submit" disabled={!draft.trim()} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#0b2031] text-white transition hover:bg-[#00a9c8] disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send message"><Send size={17} /></button>
              </form>
              <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-slate-400">
                <span>Enter to send · Shift + Enter for a new line</span>
                <button onClick={nextStranger} className="flex items-center gap-1 font-semibold text-[#008da7] hover:text-[#006f83]">Next stranger <ChevronRight size={14} /></button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-4 sm:flex-row sm:px-7">
              <p className="flex items-center gap-2 text-xs text-slate-400"><Shield size={15} /> Be kind. Don’t share personal details.</p>
              <div className="flex w-full gap-2 sm:w-auto">
                {status === "matching" ? <button onClick={cancelMatching} className="flex-1 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:flex-none">Cancel search</button>
                  : <button onClick={startMatching} disabled={store.connection !== "connected"} className="flex-1 rounded-xl bg-[#00a9c8] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#008da7] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none">{status === "reported" || status === "blocked" ? "Find someone new" : "Start chatting"} <ChevronRight className="ml-1 inline" size={16} /></button>}
                <button onClick={leaveChat} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">Leave</button>
              </div>
            </div>
          )}
        </section>
        <p className="mx-auto mt-4 flex items-center gap-1.5 text-[11px] text-slate-400"><Check size={12} /> Messages aren’t stored as conversation history. Reports may retain limited evidence.</p>
      </div>

      {reportOpen && <div className="fixed inset-0 z-30 grid place-items-center bg-slate-950/40 p-4" role="presentation">
        <form onSubmit={submitReport} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="report-title">
          <div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-amber-600">Safety report</p><h2 id="report-title" className="mt-2 text-xl font-semibold">What happened?</h2></div><button type="button" onClick={() => setReportOpen(false)} aria-label="Close report" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>
          <p className="mt-2 text-sm leading-6 text-slate-500">We’ll end this chat and send a limited amount of recent message evidence to the moderators.</p>
          <label className="mt-5 block text-sm font-medium">Reason
            <select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">
              {reportReasons.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label className="mt-4 block text-sm font-medium">Anything else? <span className="font-normal text-slate-400">Optional</span>
            <textarea value={reportDescription} onChange={(event) => setReportDescription(event.target.value.slice(0, 500))} rows={3} maxLength={500} className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#00a9c8]" placeholder="Share helpful context (up to 500 characters)" />
          </label>
          <button type="submit" className="mt-5 w-full rounded-xl bg-amber-600 px-4 py-3 font-semibold text-white hover:bg-amber-700">Submit report and leave</button>
        </form>
      </div>}
    </main>
  );
}
