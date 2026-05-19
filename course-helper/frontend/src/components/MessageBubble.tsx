import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "../hooks/useChat";

interface Props {
  message: Message;
  onFeedback?: (score: 0 | 1) => void;
}

const THINKING_STAGES = [
  "Thinking",
  "Searching knowledge base",
  "Preparing answer",
];

function ThinkingIndicator() {
  const [stage, setStage] = useState(0);
  const [dots, setDots] = useState("");

  useEffect(() => {
    const dotTimer = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "" : d + "."));
    }, 500);
    return () => clearInterval(dotTimer);
  }, []);

  useEffect(() => {
    if (stage >= THINKING_STAGES.length - 1) return;
    const delay = stage === 0 ? 5000 : 8000;
    const timer = setTimeout(() => setStage((s) => s + 1), delay);
    return () => clearTimeout(timer);
  }, [stage]);

  return (
    <span className="inline-flex items-center gap-1.5 text-gray-500 text-sm">
      <svg className="w-4 h-4 animate-spin text-brand-500" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <span className="transition-all duration-300">
        {THINKING_STAGES[stage]}{dots}
      </span>
    </span>
  );
}

export function FeedbackButtons({ feedback, onFeedback }: { feedback?: 1 | 0 | null; onFeedback?: (score: 0 | 1) => void }) {
  if (!onFeedback) return null;
  const hasFeedback = feedback === 1 || feedback === 0;

  return (
    <div className="flex items-center gap-1 mt-1.5">
      <button
        onClick={() => onFeedback(1)}
        disabled={hasFeedback}
        className={`p-1 rounded-md transition-colors ${
          feedback === 1
            ? "text-green-600 bg-green-50"
            : hasFeedback
              ? "text-gray-300 cursor-not-allowed"
              : "text-gray-400 hover:text-green-600 hover:bg-green-50"
        }`}
        title="Helpful"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.25c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75a.75.75 0 0 1 .75-.75 2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282m0 0h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23H5.904m10.598-9.75H14.25M5.904 18.5c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 0 1-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 9.953 4.167 9.5 5 9.5h1.053c.472 0 .745.556.5.96a8.958 8.958 0 0 0-1.302 4.665c0 1.194.232 2.333.654 3.375Z" />
        </svg>
      </button>
      <button
        onClick={() => onFeedback(0)}
        disabled={hasFeedback}
        className={`p-1 rounded-md transition-colors ${
          feedback === 0
            ? "text-red-500 bg-red-50"
            : hasFeedback
              ? "text-gray-300 cursor-not-allowed"
              : "text-gray-400 hover:text-red-500 hover:bg-red-50"
        }`}
        title="Not helpful"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.498 15.25H4.372c-1.026 0-1.945-.694-2.054-1.715a12.137 12.137 0 0 1-.068-1.285c0-2.848.992-5.464 2.649-7.521C5.287 4.247 5.886 4 6.504 4h4.016a4.5 4.5 0 0 1 1.423.23l3.114 1.04a4.5 4.5 0 0 0 1.423.23h1.294M7.498 15.25c.618 0 .991.724.725 1.282A7.471 7.471 0 0 0 7.5 19.75 2.25 2.25 0 0 0 9.75 22a.75.75 0 0 0 .75-.75v-.633c0-.573.11-1.14.322-1.672.304-.76.93-1.33 1.653-1.715a9.04 9.04 0 0 0 2.86-2.4c.498-.634 1.226-1.08 2.032-1.08h.384m-10.253 1.5H9.7m8.075-9.75c.083-.205.173-.405.27-.602.197-.4-.078-.898-.523-.898h-.908c-.889 0-1.713.518-1.972 1.368a12 12 0 0 0-.521 3.507c0 1.553.295 3.036.831 4.398.306.774 1.086 1.227 1.918 1.227h1.053c.472 0 .745-.556.5-.96a8.958 8.958 0 0 1-1.302-4.665c0-1.194.232-2.333.654-3.375Z" />
        </svg>
      </button>
    </div>
  );
}

export default function MessageBubble({ message, onFeedback }: Props) {
  const isUser = message.role === "user";
  const showFeedback = !isUser && !message.isStreaming && message.content;

  return (
    <div className={`flex animate-slide-up ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center flex-shrink-0 mr-2.5 mt-0.5 shadow-sm">
          <span className="text-white text-xs font-bold">AI</span>
        </div>
      )}

      <div className="flex flex-col min-w-0 max-w-[85%] sm:max-w-[75%]">
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isUser
              ? "bg-brand-600 text-white rounded-br-md shadow-md shadow-brand-600/20"
              : "bg-white text-gray-800 rounded-bl-md shadow-sm border border-warm-200"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : message.content ? (
            <div className="prose">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          ) : message.isStreaming ? (
            <ThinkingIndicator />
          ) : null}
        </div>
        {showFeedback && (
          <FeedbackButtons feedback={message.feedback} onFeedback={onFeedback} />
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center flex-shrink-0 ml-2.5 mt-0.5 shadow-sm">
          <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
          </svg>
        </div>
      )}
    </div>
  );
}
