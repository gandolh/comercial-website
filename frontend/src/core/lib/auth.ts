import { create } from "zustand";
import { axiosInstance } from "./axios";

export interface User {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  phone: string | null;
  phone_verified: boolean;
  ward_linked?: boolean;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  /** The person could not be loaded, for a reason that says nothing about the token, which is kept. */
  startFailed: boolean;
  logout: () => void;
  hydrate: () => Promise<void>;
  setUser: (user: User) => void;
}

const STALE = 401;
const RETRY_DELAYS_MS = [1000, 3000];

function okOrStale(status: number): boolean {
  return (status >= 200 && status < 300) || status === STALE;
}

async function signedInUser(): Promise<User | "stale" | "failed"> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await axiosInstance.get<User>("/users/me", { validateStatus: okOrStale });
      return response.status === STALE ? "stale" : response.data;
    } catch {
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined) return "failed";
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

const SIGNED_OUT = { user: null, isAuthenticated: false, isHydrating: false, startFailed: false };

export const useAuth = create<AuthState>((set, get) => ({
  ...SIGNED_OUT,
  logout: () => {
    localStorage.removeItem("auth_token");
    set(SIGNED_OUT);
  },
  hydrate: async () => {
    if (!localStorage.getItem("auth_token")) {
      set({ isHydrating: false, startFailed: false });
      return;
    }

    // A reload of someone already signed in keeps the pages as they are, without a loader over them.
    set({ isHydrating: !get().user, startFailed: false });
    const answer = await signedInUser();
    // Signed out while the answer was on its way.
    if (!localStorage.getItem("auth_token")) {
      set(SIGNED_OUT);
    } else if (answer === "failed") {
      set({ isHydrating: false, startFailed: true });
    } else if (answer === "stale") {
      localStorage.removeItem("auth_token");
      set(SIGNED_OUT);
    } else {
      set({ user: answer, isAuthenticated: true, isHydrating: false, startFailed: false });
    }
  },
  setUser: (user) => {
    set({ user });
  },
}));
