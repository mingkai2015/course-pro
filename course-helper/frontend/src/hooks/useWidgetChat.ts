import { useCallback, useEffect, useRef, useState } from "react";
import { streamMessage, submitFeedback } from "../services/api";

export interface WidgetMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  runId?: string;
  feedback?: 1 | 0 | null;
}

const STORAGE_KEY = "ef_widget";

interface StoredData {
  visitorId: string;
  sessionId: string;
  messages: Omit<WidgetMessage, "isStreaming">[];
}

function generateId(): string {
  return `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function loadStorage(): StoredData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupted */ }
  return { visitorId: generateId(), sessionId: "", messages: [] };
}

function saveStorage(data: StoredData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch { /* quota */ }
}

let counter = 0;
const nextId = () => `wm-${++counter}-${Date.now()}`;

export function useWidgetChat(getAuthToken?: () => string | null | undefined) {
  const stored = useRef(loadStorage());
  const [messages, setMessages] = useState<WidgetMessage[]>(
    () => stored.current.messages.map((m) => ({ ...m, isStreaming: false })),
  );
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const sessionIdRef = useRef(stored.current.sessionId);

  useEffect(() => {
    const data = stored.current;
    if (!data.visitorId) {
      data.visitorId = generateId();
      saveStorage(data);
    }
  }, []);

  const persistMessages = useCallback((msgs: WidgetMessage[]) => {
    const toStore = msgs
      .filter((m) => !m.isStreaming && m.content)
      .map(({ isStreaming: _, ...rest }) => rest);
    stored.current.messages = toStore;
    stored.current.sessionId = sessionIdRef.current;
    saveStorage(stored.current);
  }, []);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;
    setSuggestions([]);

    const now = Date.now();
    const userMsg: WidgetMessage = { id: nextId(), role: "user", content: text, timestamp: now };
    const assistantId = nextId();
    const assistantMsg: WidgetMessage = {
      id: assistantId, role: "assistant", content: "", timestamp: now, isStreaming: true,
    };

    const updated = [...messages, userMsg, assistantMsg];
    setMessages(updated);
    setIsLoading(true);

    let finalMessages = updated;

    try {
      const auth = getAuthToken?.() ?? null;
      for await (const evt of streamMessage(text, sessionIdRef.current, auth)) {
        if (evt.type === "token") {
          const piece = typeof evt.data === "string" ? evt.data : "";
          setMessages((prev) => {
            const next = prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + piece } : m,
            );
            finalMessages = next;
            return next;
          });
        } else if (evt.type === "done") {
          sessionIdRef.current = evt.data;
          setMessages((prev) => {
            const next = prev.map((m) =>
              m.id === assistantId
                ? { ...m, isStreaming: false, runId: evt.runId, timestamp: Date.now() }
                : m,
            );
            finalMessages = next;
            return next;
          });
          if (evt.suggestions?.length) setSuggestions(evt.suggestions);
        } else if (evt.type === "suggestions") {
          if (evt.suggestions?.length) setSuggestions(evt.suggestions);
        } else if (evt.type === "error") {
          setMessages((prev) => {
            const next = prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: "Sorry, something went wrong. Please try again.", isStreaming: false, timestamp: Date.now() }
                : m,
            );
            finalMessages = next;
            return next;
          });
        }
      }
    } catch (err) {
      console.warn("[widget] /api/chat/stream failed", err);
      const hint = err instanceof Error ? err.message : String(err);
      const isHttp = /^\d{3}:/.test(hint) || /^\d{3}$/.test(hint);
      const host = typeof window !== "undefined" ? window.location.hostname : "localhost";
      const content = isHttp
        ? `Assistant service error: ${hint}\nEnsure the helper backend is running on ${host}:8000  (same host as this page) with CORS enabled.`
        : `Cannot reach the assistant (${hint}). Ensure it is running on ${host}:8000 ; run ./local_start.sh from course-helper if needed.`;
      setMessages((prev) => {
        const next = prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content,
                isStreaming: false,
                timestamp: Date.now(),
              }
            : m,
        );
        finalMessages = next;
        return next;
      });
    } finally {
      setIsLoading(false);
      persistMessages(finalMessages);
    }
  }, [getAuthToken, isLoading, messages, persistMessages]);

  const sendFeedback = useCallback(async (messageId: string, score: 0 | 1) => {
    let runId: string | undefined;
    setMessages((prev) => {
      const target = prev.find((m) => m.id === messageId);
      runId = target?.runId;
      return prev.map((m) => (m.id === messageId ? { ...m, feedback: score } : m));
    });
    if (runId) {
      try {
        await submitFeedback(runId, score);
      } catch { /* */ }
    }
  }, []);

  const newConversation = useCallback(() => {
    setMessages([]);
    setSuggestions([]);
    sessionIdRef.current = "";
    stored.current.messages = [];
    stored.current.sessionId = "";
    saveStorage(stored.current);
  }, []);

  const clearAll = useCallback(() => {
    newConversation();
    localStorage.removeItem(STORAGE_KEY);
    stored.current = { visitorId: generateId(), sessionId: "", messages: [] };
    saveStorage(stored.current);
  }, [newConversation]);

  return {
    messages,
    isLoading,
    suggestions,
    hasHistory: messages.length > 0,
    send,
    sendFeedback,
    newConversation,
    clearAll,
  };
}
