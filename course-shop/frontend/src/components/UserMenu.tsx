import { LogOut } from 'lucide-react';

interface UserMenuProps {
  email: string | null;
  onLogout: () => void;
}

export function UserMenu({ email, onLogout }: UserMenuProps) {
  return (
    <div className="relative group">
      <button
        type="button"
        className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-100 transition"
      >
        <div className="h-7 w-7 rounded-full bg-emerald-900 flex items-center justify-center">
          <span className="text-white text-xs font-medium">
            {email ? email[0].toUpperCase() : '?'}
          </span>
        </div>
        <span className="hidden sm:inline max-w-[8rem] truncate">{email}</span>
      </button>
      <div className="absolute right-0 top-full mt-1 w-40 rounded-lg border border-stone-200 bg-white shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50 rounded-lg"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}
