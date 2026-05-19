export const QUESTIONS = [
  { emoji: "📚", text: "有哪些课程？" },
  { emoji: "🏫", text: "校区在哪里？" },
  { emoji: "✏️", text: "怎么报名试听课？" },
  { emoji: "💰", text: "课程费用是多少？" },
  { emoji: "🎓", text: "OSSD毕业需要多少学分？" },
  { emoji: "🏆", text: "有什么竞赛课程？" },
  { emoji: "👨‍🏫", text: "师资力量怎么样？" },
  { emoji: "📝", text: "有AP课程吗？" },
];

interface Props {
  onSelect: (question: string) => void;
}

export default function QuickQuestions({ onSelect }: Props) {
  return (
    <div className="flex flex-col items-center py-8 sm:py-16 px-4 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mb-5 shadow-lg shadow-brand-500/25">
        <span className="text-white text-2xl font-bold font-display">卓</span>
      </div>

      <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-2 text-center">
        你好！我是卓越未来智能客服 👋
      </h2>
      <p className="text-sm text-gray-500 mb-8 text-center max-w-md">
        我可以帮您了解课程信息、校区详情、报名流程等。有任何问题都可以问我！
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

