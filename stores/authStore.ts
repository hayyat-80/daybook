import { create } from "zustand";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role?: string;
};

type AuthState = {
  hydrated: boolean;
  user: AuthUser | null;
  hydrate: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  clear: () => void;
};

let hydratePromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  hydrated: false,
  user: null,

  hydrate: async () => {
    if (get().hydrated) return;
    if (hydratePromise) return hydratePromise;

    hydratePromise = (async () => {
      try {
        const res = await fetch("/api/auth/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!res.ok) {
          set({ user: null, hydrated: true });
          return;
        }
        const data = (await res.json()) as {
          authenticated?: boolean;
          user?: { id: string; email: string | null; name: string; role?: string };
        };
        if (!data.authenticated || !data.user || !data.user.email) {
          set({ user: null, hydrated: true });
          return;
        }
        set({
          user: {
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
            role: data.user.role,
          },
          hydrated: true,
        });
      } catch {
        set({ user: null, hydrated: true });
      } finally {
        hydratePromise = null;
      }
    })();

    return hydratePromise;
  },

  setUser: (user) => set({ user, hydrated: true }),
  clear: () => set({ user: null, hydrated: true }),
}));
