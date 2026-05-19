import { API_ROOT } from "./apiRoot";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResponse {
  answer: string;
  intent: string;
  sources: { source: string; category: string; header_path: string }[];
  session_id: string;
}

function authHeaders(authToken?: string | null): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken) h.Authorization = `Bearer ${authToken}`;
  return h;
}

export async function sendMessage(
  message: string,
  sessionId: string,
  authToken?: string | null,
): Promise<ChatResponse> {
  const res = await fetch(`${API_ROOT}/chat`, {
    method: "POST",
    headers: authHeaders(authToken),
    body: JSON.stringify({ message, session_id: sessionId }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function* streamMessage(
  message: string,
  sessionId: string,
  authToken?: string | null,
): AsyncGenerator<{ type: "token" | "done" | "error" | "suggestions"; data: string; runId?: string; suggestions?: string[] }> {
  const res = await fetch(`${API_ROOT}/chat/stream`, {
    method: "POST",
    headers: authHeaders(authToken),
    body: JSON.stringify({ message, session_id: sessionId }),
  });

  if (!res.ok) {
    let detail = String(res.status);
    try {
      const text = await res.text();
      if (text) {
        try {
          const j = JSON.parse(text) as { detail?: unknown };
          if (typeof j.detail === "string") {
            detail = `${res.status}: ${j.detail}`;
          } else if (j.detail != null) {
            detail = `${res.status}: ${JSON.stringify(j.detail)}`;
          } else {
            detail = `${res.status}: ${text.slice(0, 240)}`;
          }
        } catch {
          detail = `${res.status}: ${text.slice(0, 240)}`;
        }
      }
    } catch {
      /* keep detail */
    }
    throw new Error(detail);
  }
  if (!res.body) throw new Error("No response body");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("event:")) {
        currentEvent = line.slice(6).trim();
        continue;
      }
      if (line.startsWith("data:")) {
        const raw = line.slice(5).trim();
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);

          if (currentEvent === "suggestions" || (parsed.suggestions !== undefined && parsed.session_id === undefined)) {
            yield { type: "suggestions", data: "", suggestions: parsed.suggestions || [] };
          } else if (parsed.token !== undefined) {
            yield { type: "token", data: parsed.token };
          } else if (parsed.session_id !== undefined) {
            yield { type: "done", data: parsed.session_id, runId: parsed.run_id || "", suggestions: parsed.suggestions || [] };
          } else if (parsed.error !== undefined) {
            yield { type: "error", data: parsed.error };
          }
        } catch {
          // skip malformed JSON
        }
        currentEvent = "";
      }
    }
  }
}

export async function submitFeedback(
  runId: string,
  score: number,
  comment: string = "",
): Promise<void> {
  const res = await fetch(`${API_ROOT}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ run_id: runId, score, comment }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function indexDocuments(
  reset = true,
): Promise<{ documents_loaded: number; chunks_created: number; elapsed_seconds: number }> {
  const res = await fetch(`${API_ROOT}/index`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reset }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
