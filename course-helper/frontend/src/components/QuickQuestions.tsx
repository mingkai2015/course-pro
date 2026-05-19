export const QUESTIONS = [
  { emoji: "📚", text: "What courses do you offer?" },
  { emoji: "🏫", text: "Where are your campuses?" },
  { emoji: "✏️", text: "How do I book a trial class?" },
  { emoji: "💰", text: "What are the tuition fees?" },
  { emoji: "🎓", text: "How many credits for OSSD graduation?" },
  { emoji: "🏆", text: "Do you offer competition prep?" },
  { emoji: "👨‍🏫", text: "Tell me about your instructors." },
  { emoji: "📝", text: "Do you have AP courses?" },
];

interface Props {
  onSelect: (question: string) => void;
}

export default function QuickQuestions({ onSelect }: Props) {
  return (
    <div className="flex flex-col items-center py-8 sm:py-16 px-4 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mb-5 shadow-lg shadow-brand-500/25">
        <span className="text-white text-2xl font-bold font-display">EF</span>
      </div>

      <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-2 text-center">
        Hi! I&apos;m the Excel Future assistant
      </h2>
      <p className="text-sm text-gray-500 mb-8 text-center max-w-md">
        Ask about courses, campuses, enrollment, and policies. Choose a prompt or type your question.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full max-w-lg">
        {QUESTIONS.slice(0, 6).map((q) => (
          <button
            key={q.text}
            onClick={() => onSelect(q.text)}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-warm-200 text-sm text-gray-700 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 transition-all duration-200 shadow-sm hover:shadow-md text-left"
          >
            <span className="text-base">{q.emoji}</span>
            <span>{q.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
