import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] md:min-h-screen md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:grid-cols-[minmax(0,1fr)_480px]">
      <aside className="relative hidden md:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-[#001d6c] px-10 py-12 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: `linear-gradient(135deg, transparent 40%, rgba(255,255,255,.35) 50%, transparent 60%)`,
            backgroundSize: '24px 24px',
          }}
        />
        <div className="pointer-events-none absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2 text-white/95 hover:text-white transition-colors">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight">卓越未来教育</span>
          </Link>
          <p className="mt-12 max-w-sm text-lg font-medium leading-relaxed text-white/92">
            专注高中数学、英语、科学课程辅导
          </p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/55">
            紧扣安省教学大纲。账户余额用于缴纳课程学费，Stripe 安全支付。
          </p>
        </div>
        <p className="relative text-xs text-white/35">© {new Date().getFullYear()} 卓越未来教育</p>
      </aside>

      <div className="flex flex-col justify-center bg-gradient-to-b from-stone-50 to-stone-100/90 px-4 py-12 md:py-16 md:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-[400px] rounded-2xl border border-stone-200/90 bg-white p-8 shadow-[0_24px_48px_-12px_rgba(28,25,23,0.12)] md:p-10">
          <div className="mb-8 md:hidden">
            <Link to="/" className="inline-flex items-center gap-2 text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-900 text-white">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="font-semibold text-stone-900">卓越未来教育</span>
            </Link>
          </div>
          <h1 className="text-[1.375rem] font-semibold tracking-tight text-stone-900 md:text-2xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-8 border-t border-stone-100 pt-6 text-center text-sm text-stone-500">{footer}</div>
        </div>
      </div>
    </div>
  );
}
