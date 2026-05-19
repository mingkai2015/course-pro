import { QUESTIONS } from "./QuickQuestions";

interface Props {
  suggestions: string[];
  onSelect: (question: string) => void;
}

export default function SuggestionChips({ suggestions, onSelect }: Props) {
  const existingTexts = new Set(suggestions);
  const quickExtras = QUESTIONS
    .map((q) => q.text)
    .filter((t) => !existingTexts.has(t))
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-2 pb-1">
      {suggestions.length > 0 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          <span className="flex-shrink-0 text-xs text-gray-400 leading-7">Follow-up</span>
          {suggestions.map((q) => (
            <button
              key={q}
              onClick={() => onSelect(q)}
              className="flex-shrink-0 px-3 py-1.5 rounded-full bg-white border border-brand-200 text-xs text-brand-700 hover:bg-brand-50 hover:border-brand-400 transition-all shadow-sm animate-fade-in"
            >
              {q}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        <span className="flex-shrink-0 text-xs text-gray-400 leading-7">Common</span>
        {quickExtras.map((q) => (
          <button
            key={q}
            onClick={() => onSelect(q)}
            className="flex-shrink-0 px-3 py-1.5 rounded-full bg-white border border-gray-200 text-xs text-gray-500 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
