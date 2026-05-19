interface HeaderProps {
  onClear: () => void;
  hasMessages: boolean;
}

export default function Header({ onClear, hasMessages }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-4 sm:px-6 py-3 bg-white/80 backdrop-blur-md border-b border-warm-200 sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-md shadow-brand-500/20">
          <span className="text-white text-lg font-bold">EF</span>
        </div>
        <div>
          <h1 className="text-base sm:text-lg font-semibold text-gray-900 leading-tight">
            Excel Future Education
          </h1>
          <p className="text-xs text-gray-400 hidden sm:flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block" />
            AI assistant online
          </p>
        </div>
      </div>

      {hasMessages && (
        <button
          onClick={onClear}
          className="text-xs text-gray-400 hover:text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-1"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
          </svg>
          New chat
        </button>
      )}
    </header>
  );
}
