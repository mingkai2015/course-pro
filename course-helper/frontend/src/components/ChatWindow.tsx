import { useEffect, useRef } from "react";
import type { Message } from "../hooks/useChat";
import MessageBubble from "./MessageBubble";

interface Props {
  messages: Message[];
  onFeedback?: (messageId: string, score: 0 | 1) => void;
}

export default function ChatWindow({ messages, onFeedback }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
      <div className="max-w-3xl mx-auto space-y-4">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            onFeedback={msg.role === "assistant" ? (score) => onFeedback?.(msg.id, score) : undefined}
          />
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
