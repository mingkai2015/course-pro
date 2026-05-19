interface Props {
  onClose: () => void;
}

export default function ContactModal({ onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-[320px] mx-4 p-6 animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-5">
          <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mb-3 shadow-lg">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 0 1-.825-.242m9.345-8.334a2.126 2.126 0 0 0-.476-.095 48.64 48.64 0 0 0-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0 0 11.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900">Contact an advisor</h3>
          <p className="text-sm text-gray-500 mt-1">Our team can help with detailed questions</p>
        </div>

        <div className="space-y-3">
          <a
            href="tel:+16479001234"
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl bg-brand-50 border border-brand-200 hover:bg-brand-100 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-brand-500 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">Phone</p>
              <p className="text-xs text-gray-500">+1 (647) 900-1234</p>
            </div>
          </a>

          <button
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl bg-green-50 border border-green-200 hover:bg-green-100 transition-colors text-left"
          >
            <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.012 2C6.506 2 2.014 6.493 2.014 12c0 2.108.654 4.064 1.77 5.672L2 22l4.465-1.703A9.924 9.924 0 0 0 12.012 22C17.518 22 22 17.507 22 12S17.518 2 12.012 2Zm0 2C16.413 4 20 7.587 20 12s-3.587 8-7.988 8a7.93 7.93 0 0 1-4.265-1.234l-.3-.18-3.106 1.186 1.156-3.012-.2-.317A7.946 7.946 0 0 1 4.014 12c0-4.413 3.574-8 7.998-8Z"/>
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">WeChat</p>
              <p className="text-xs text-gray-500">ID: ExcelFutureEdu</p>
            </div>
          </button>

          <a
            href="mailto:info@excelfuture.ca"
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">Email</p>
              <p className="text-xs text-gray-500">info@excelfuture.ca</p>
            </div>
          </a>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-4 py-2.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          Back to chat
        </button>
      </div>
    </div>
  );
}
