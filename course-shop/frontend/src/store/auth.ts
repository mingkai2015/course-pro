import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type AuthState = {
  token: string | null;
  email: string | null;
  role: string | null;  // USER | INSTRUCTOR | ADMIN
  setAuth: (token: string, email: string, role?: string) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      email: null,
      role: null,
      setAuth: (token, email, role) => set({ token, email, role: role ?? null }),
      clear: () => set({ token: null, email: null, role: null }),
    }),
    { name: 'course-shop-auth' },
  ),
);
