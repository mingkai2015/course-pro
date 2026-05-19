import { useCallback, useEffect, useRef, useState } from "react";
import { streamMessage, submitFeedback } from "../services/api";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
  runId?: string;
  feedback?: 1 | 0 | null;
}

const STORAGE_KEY = "ef_chat";

interface PersistedChat {
  sessionId: string;
  messages: Omit<Message, "isStreaming">[];
}

function loadChat(): PersistedChat {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupted */ }
  return { sessionId: "", messages: [] };
}

function saveChat(data: PersistedChat) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* */ }
}

let msgCounter = 0;
const nextId = () => `msg-${++msgCounter}-${Date.now()}`;

export function useChat() {
  const cached = useRef(loadChat());
  const [messages, setMessages] = useState<Message[]>(
    () => cached.current.messages.map((m) => ({ ...m, isStreaming: false })),
  );
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const sessionIdRef = useRef(cached.current.sessionId);
  const abortRef = useRef<AbortController | null>(null);

  const persist = useCallback((msgs: Message[]) => {
    const toSave = msgs
      .filter((m) => !m.isStreaming && m.content)
      .map(({ isStreaming: _, ...rest }) => rest);
    cached.current = { sessionId: sessionIdRef.current, messages: toSave };
    saveChat(cached.current);
  }, []);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;

    setSuggestions([]);

    const userMsg: Message = { id: nextId(), role: "user", content: text };
    const assistantId = nextId();
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      isStreaming: true,
    };

    const updated = [...messages, userMsg, assistantMsg];
    setMessages(updated);
    setIsLoading(true);

    let finalMessages = updated;

    try {
      for await (const evt of streamMessage(text, sessionIdRef.current)) {
        if (evt.type === "token") {
          setMessages((prev) => {
            const next = prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + evt.data } : m,
            );
            finalMessages = next;
            return next;
          });
        } else if (evt.type === "done") {
          sessionIdRef.current = evt.data;
          setMessages((prev) => {
            const next = prev.map((m) =>
              m.id === assistantId ? { ...m, isStreaming: false, runId: evt.runId } : m,
            );
            finalMessages = next;
            return next;
          });
          if (evt.suggestions && evt.suggestions.length > 0) {
            setSuggestions(evt.suggestions);
          }
        } else if (evt.type === "suggestions") {
          if (evt.suggestions && evt.suggestions.length > 0) {
            setSuggestions(evt.suggestions);
          }
        } else if (evt.type === "error") {
          setMessages((prev) => {
            const next = prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: "Sorry, something went wrong. Please try again.", isStreaming: false }
                : m,
            );
            finalMessages = next;
            return next;
          });
        }
      }
    } catch (err) {
      console.warn("[chat] /api/chat/stream failed", err);
      const hint = err instanceof Error ? err.message : String(err);
      const isHttp = /^\d{3}:/.test(hint) || /^\d{3}$/.test(hint);
      const host = typeof window !== "undefined" ? window.location.hostname : "localhost";
      const content = isHttp
        ? `Assistant service error: ${hint}\nEnsure the backend is running on ${host}:8000.`
        : `Cannot reach the assistant (${hint}). Ensure it is running on ${host}:8000 ; use ./local_start.sh or npm run dev.`;
      setMessages((prev) => {
        const next = prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content,
                isStreaming: false,
              }
            : m,
        );
        finalMessages = next;
        return next;
      });
    } finally {
      setIsLoading(false);
      persist(finalMessages);
    }
  }, [isLoading, messages, persist]);

  const sendFeedback = useCallback(async (messageId: string, score: 0 | 1) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, feedback: score } : m)),
    );
    const msg = messages.find((m) => m.id === messageId);
    if (msg?.runId) {
      try {
        await submitFeedback(msg.runId, score);
      } catch {
        // silently fail
      }
    }
  }, [messages]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setSuggestions([]);
    sessionIdRef.current = "";
    localStorage.removeItem(STORAGE_KEY);
    cached.current = { sessionId: "", messages: [] };
  }, []);

  return { messages, isLoading, suggestions, send, sendFeedback, clearMessages };
}
