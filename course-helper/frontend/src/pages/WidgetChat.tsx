import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useWidgetChat, type WidgetMessage } from "../hooks/useWidgetChat";
import { FeedbackButtons } from "../components/MessageBubble";
import SuggestionChips from "../components/SuggestionChips";
import { QUESTIONS } from "../components/QuickQuestions";
import ContactModal from "../components/ContactModal";

/* ── Helpers ─────────────────────────────────────────── */

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const check = () => setMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return mobile;
}

function formatTime(ts: number) {
  const d = new Date(ts);
  return d.toLocaleTimeString("en-CA", { hour: "2-digit", minute: "2-digit" });
}

function shouldShowTimestamp(
  msgs: WidgetMessage[],
  idx: number,
): boolean {
  if (idx === 0) return true;
  return msgs[idx].timestamp - msgs[idx - 1].timestamp > 5 * 60 * 1000;
}

/* ── ThinkingIndicator ───────────────────────────────── */

const STAGES = ["Thinking", "Searching", "Preparing answer"];

function ThinkingIndicator() {
  const [stage, setStage] = useState(0);
  const [dots, setDots] = useState("");
  useEffect(() => {
    const t = setInterval(() => setDots((d) => (d.length >= 3 ? "" : d + ".")), 500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (stage >= STAGES.length - 1) return;
    const t = setTimeout(() => setStage((s) => s + 1), stage === 0 ? 5000 : 8000);
    return () => clearTimeout(t);
  }, [stage]);
  return (
    <span className="inline-flex items-center gap-1.5 text-gray-500 text-sm">
      <svg className="w-4 h-4 animate-spin text-brand-500" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <span>{STAGES[stage]}{dots}</span>
    </span>
  );
}

/* ── MessageItem ─────────────────────────────────────── */

function MessageItem({
  msg,
  onFeedback,
}: {
  msg: WidgetMessage;
  onFeedback?: (score: 0 | 1) => void;
}) {
  const isUser = msg.role === "user";
  const showFeedback = !isUser && !msg.isStreaming && !!msg.content && !!onFeedback;

  const bubble = (
    <div
      className={`max-w-full rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
        isUser
          ? "bg-brand-600 text-white rounded-br-md shadow-md shadow-brand-600/20"
          : "bg-white text-gray-800 rounded-bl-md shadow-sm border border-warm-200"
      }`}
    >
      {isUser ? (
        <p className="whitespace-pre-wrap">{msg.content}</p>
      ) : msg.content ? (
        <div className="prose prose-sm">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
        </div>
      ) : msg.isStreaming ? (
        <ThinkingIndicator />
      ) : null}
    </div>
  );

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} animate-slide-up`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5 shadow-sm">
          <span className="text-white text-[10px] font-bold">AI</span>
        </div>
      )}
      <div className={`flex flex-col min-w-0 max-w-[82%] ${isUser ? "items-end" : ""}`}>
        {bubble}
        {showFeedback && (
          <FeedbackButtons feedback={msg.feedback} onFeedback={onFeedback} />
        )}
      </div>
      {isUser && (
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center flex-shrink-0 ml-2 mt-0.5 shadow-sm">
          <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
          </svg>
        </div>
      )}
    </div>
  );
}

/* ── ChatInput (compact) ─────────────────────────────── */

function WidgetInput({
  onSend,
  disabled,
}: {
  onSend: (t: string) => void;
  disabled: boolean;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    const t = value.trim();
    if (!t || disabled) return;
    onSend(t);
    setValue("");
    if (ref.current) ref.current.style.height = "auto";
  };

  return (
    <div className="px-3 py-2 bg-white border-t border-warm-200">
      <div className="flex items-end gap-2 bg-warm-50 border border-warm-200 rounded-xl px-3 py-2 focus-within:border-brand-400 transition-colors">
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          onInput={() => {
            const el = ref.current;
            if (!el) return;
            el.style.height = "auto";
            el.style.height = Math.min(el.scrollHeight, 80) + "px";
          }}
          placeholder="Type your question…"
          rows={1}
          disabled={disabled}
          className="flex-1 resize-none bg-transparent outline-none text-sm text-gray-800 placeholder-gray-400 max-h-[80px] py-0.5 leading-relaxed"
        />
        <button
          onClick={submit}
          disabled={disabled || !value.trim()}
          className="flex-shrink-0 w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function isDevLanParentOrigin(origin: string): boolean {
  if (!import.meta.env.DEV) return false;
  try {
    const u = new URL(origin);
    const h = u.hostname;
    if (h === "localhost" || h === "127.0.0.1") return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    return false;
  } catch {
    return false;
  }
}

/* ── Main Widget ─────────────────────────────────────── */

export default function WidgetChat() {
  const authTokenRef = useRef<string | null>(null);

  const defaultOrigins =
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174';
  useEffect(() => {
    const allowed = (
      import.meta.env.VITE_EMBED_PARENT_ORIGINS as string | undefined
    )?.split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const origins = allowed?.length ? allowed : defaultOrigins.split(",").map((s) => s.trim());

    const onMsg = (ev: MessageEvent) => {
      if (!origins.includes(ev.origin) && !isDevLanParentOrigin(ev.origin)) return;
      if (ev.data?.type === "shop-auth-token") {
        const t = ev.data.token;
        authTokenRef.current = typeof t === "string" && t.length > 0 ? t : null;
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const getAuthToken = useCallback(() => authTokenRef.current, []);

  const {
    messages, isLoading, suggestions, hasHistory,
    send, sendFeedback, newConversation,
  } = useWidgetChat(getAuthToken);

  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(true);
  const [showGreeting, setShowGreeting] = useState(false);
  const [greetingDismissed, setGreetingDismissed] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  /** When embedded in an iframe, the parent page supplies the header. */
  const [embedded] = useState(() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (embedded) {
      window.parent.postMessage({ type: "widget-ready" }, "*");
    }
  }, [embedded]);

  // Smart greeting: show after 5s if no history and not dismissed
  useEffect(() => {
    if (embedded || isOpen || hasHistory || greetingDismissed) return;
    const timer = setTimeout(() => setShowGreeting(true), 5000);
    return () => clearTimeout(timer);
  }, [isOpen, hasHistory, greetingDismissed]);

  // Unread badge when new assistant message arrives while closed
  useEffect(() => {
    if (!isOpen && messages.length > 0) {
      const last = messages[messages.length - 1];
      if (last.role === "assistant" && !last.isStreaming) setHasUnread(true);
    }
  }, [messages, isOpen]);

  // Scroll to bottom
  useEffect(() => {
    if (isOpen) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const openChat = useCallback(() => {
    setIsOpen(true);
    setShowGreeting(false);
    setGreetingDismissed(true);
    setHasUnread(false);
  }, []);

  const closeChat = useCallback(() => {
    if (embedded) {
      try { window.parent.postMessage({ type: "widget-close" }, "*"); } catch { /* */ }
    } else {
      setIsOpen(false);
    }
  }, [embedded]);

  /* ── Floating Bubble ─── */
  if (!isOpen && !embedded) {
    return (
      <div className="fixed bottom-5 right-5 z-50 flex items-end gap-3">
        {/* Greeting bubble */}
        {showGreeting && !greetingDismissed && (
          <div className="animate-fade-in max-w-[220px] bg-white rounded-2xl rounded-br-md shadow-xl border border-gray-100 px-4 py-3 relative">
            <button
              onClick={() => { setShowGreeting(false); setGreetingDismissed(true); }}
              className="absolute -top-2 -right-2 w-5 h-5 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-300 text-xs"
            >
              &times;
            </button>
            <p className="text-sm text-gray-700 leading-snug">
              Questions about courses? Ask me anything.
            </p>
          </div>
        )}

        {/* Bubble button */}
        <button
          onClick={openChat}
          className="relative w-14 h-14 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/30 hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center"
        >
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
          </svg>
          {hasUnread && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full border-2 border-white animate-pulse" />
          )}
        </button>
      </div>
    );
  }

  /* ── Chat Panel ─── */
  const panelClass = isMobile
    ? "fixed inset-0 z-50"
    : embedded
      ? "w-full h-full"
      : "fixed bottom-5 right-5 z-50 w-[380px] h-[600px] max-h-[85vh] rounded-2xl shadow-2xl border border-gray-200 overflow-hidden";

  return (
    <>
      <div className={`${panelClass} flex flex-col bg-warm-50`}>
        {/* Standalone /widget shows header; iframe embed uses parent header */}
        {!embedded && (
          <div className="flex items-center justify-between px-3 py-2.5 bg-white/95 backdrop-blur-md border-b border-warm-200 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-sm">
                <span className="text-white text-xs font-bold">EF</span>
              </div>
              <div>
                <span className="text-sm font-semibold text-gray-800 block leading-tight">Excel Future Assistant</span>
                <span className="text-[10px] text-green-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block" />
                  Online
                </span>
              </div>
            </div>
            <div className="flex items-center gap-0.5">
              {hasHistory && (
                <button
                  type="button"
                  onClick={newConversation}
                  className="text-[11px] text-gray-400 hover:text-gray-600 px-2 py-1 rounded hover:bg-gray-100 transition-colors"
                  title="New chat"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
                  </svg>
                </button>
              )}
              <button
                type="button"
                onClick={closeChat}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded hover:bg-gray-100 transition-colors"
                title="Close"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          <div className="space-y-3">
            {/* Welcome message from assistant (always first) */}
            <div className="flex justify-start animate-slide-up">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5 shadow-sm">
                <span className="text-white text-[10px] font-bold">AI</span>
              </div>
              <div className="flex flex-col min-w-0 max-w-[82%]">
                <div className="rounded-2xl rounded-bl-md px-3.5 py-2 text-sm leading-relaxed bg-white text-gray-800 shadow-sm border border-warm-200">
                  <p>Hi! I&apos;m the Excel Future assistant.</p>
                  <p className="mt-1 text-gray-500 text-xs">Ask about courses, campuses, enrollment, and policies.</p>
                </div>
                {!hasHistory && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {QUESTIONS.slice(0, 6).map((q) => (
                      <button
                        key={q.text}
                        type="button"
                        onClick={() => send(q.text)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-warm-200 text-xs text-gray-600 hover:border-brand-400 hover:text-brand-700 hover:bg-brand-50 transition-all shadow-sm"
                      >
                        <span>{q.emoji}</span>
                        <span>{q.text}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* User & assistant messages */}
            {messages.map((msg, i) => (
              <div key={msg.id}>
                {shouldShowTimestamp(messages, i) && (
                  <p className="text-center text-[10px] text-gray-400 my-2">
                    {formatTime(msg.timestamp)}
                  </p>
                )}
                <MessageItem
                  msg={msg}
                  onFeedback={
                    msg.role === "assistant"
                      ? (score) => void sendFeedback(msg.id, score)
                      : undefined
                  }
                />
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Suggestions (only when AI has responded) */}
        {hasHistory && !isLoading && suggestions.length > 0 && (
          <div className="px-3 pt-1 flex-shrink-0">
            <SuggestionChips suggestions={suggestions} onSelect={send} />
          </div>
        )}

        {/* Input */}
        <div className="flex-shrink-0">
          <WidgetInput onSend={send} disabled={isLoading} />

          {/* Contact human button */}
          <div className="px-3 pb-2 flex justify-center items-center gap-4 flex-wrap">
            {embedded && hasHistory && (
              <button
                type="button"
                onClick={newConversation}
                className="text-[11px] text-gray-400 hover:text-brand-600 transition-colors"
              >
                New chat
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowContact(true)}
              className="text-[11px] text-gray-400 hover:text-brand-600 transition-colors flex items-center gap-1"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
              </svg>
              Contact an advisor
            </button>
          </div>
        </div>
      </div>

      {showContact && <ContactModal onClose={() => setShowContact(false)} />}
    </>
  );
}
