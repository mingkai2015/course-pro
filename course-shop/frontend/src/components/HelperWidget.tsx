import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useAuthStore } from '../store/auth';

function helperOrigin(): string {
  const fromEnv = (import.meta.env.VITE_HELPER_ORIGIN as string | undefined)?.trim();
  if (fromEnv) {
    return fromEnv.replace(/\/$/, '');
  }
  /** Dev：与当前页同主机名，避免电脑用局域网 IP 打开商城时 iframe 仍指向 localhost 导致手机/跨机失败 */
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:5174`;
  }
  return '';
}

/**
 * course-helper 的 /widget 嵌入：与 WidgetChat 约定 postMessage
 * - 父 → 子: { type: 'shop-auth-token', token: string }
 * - 子 → 父: { type: 'widget-close' }、{ type: 'widget-ready' }
 */
export function HelperWidget() {
  const origin = helperOrigin();
  const token = useAuthStore((s) => s.token);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [open, setOpen] = useState(false);

  const pushToken = useCallback(
    (t: string | null) => {
      const win = iframeRef.current?.contentWindow;
      if (!win || !origin) return;
      win.postMessage({ type: 'shop-auth-token', token: t ?? '' }, origin);
    },
    [origin],
  );

  useEffect(() => {
    if (!origin) return;
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== origin) return;
      if (e.data?.type === 'widget-close') {
        setOpen(false);
      }
      if (e.data?.type === 'widget-ready') {
        pushToken(token);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [origin, token, pushToken]);

  useEffect(() => {
    if (open) {
      pushToken(token);
    }
  }, [token, open, pushToken]);

  const onIframeLoad = () => {
    pushToken(token);
  };

  if (!origin) {
    return null;
  }

  return (
    <>
      {open ? (
        <div
          className={[
            'fixed z-[60] flex flex-col overflow-hidden border border-stone-200 bg-[#fdfcf9] shadow-2xl',
            'max-md:inset-0 max-md:h-dvh max-md:w-full max-md:rounded-none',
            'md:bottom-24 md:right-6 md:h-[min(560px,calc(100dvh-120px))] md:w-[380px] md:max-h-[85vh] md:rounded-2xl',
          ].join(' ')}
          role="dialog"
          aria-label="AI 助手"
        >
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-stone-200 bg-white/95 px-3 backdrop-blur-sm">
            <span className="text-sm font-semibold text-stone-900">AI 助手</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
              aria-label="关闭助手"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <iframe
            ref={iframeRef}
            title="卓越未来智能客服"
            src={`${origin}/widget`}
            onLoad={onIframeLoad}
            className="min-h-0 w-full flex-1 border-0 bg-[#fdfcf9]"
            allow="microphone"
          />
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={[
          'fixed bottom-6 right-4 z-[61] flex h-14 w-14 items-center justify-center rounded-full',
          'bg-gradient-to-br from-emerald-700 to-emerald-900 text-white shadow-lg shadow-emerald-900/25',
          'transition hover:scale-105 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2',
          'md:bottom-6 md:right-6',
          open ? 'max-md:hidden' : '',
        ].join(' ')}
        aria-expanded={open}
        aria-label={open ? '收起 AI 助手' : '打开 AI 助手'}
      >
        {open ? <X className="h-7 w-7" strokeWidth={2} /> : <MessageCircle className="h-7 w-7" strokeWidth={2} />}
      </button>
    </>
  );
}
