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
  login: (user: User, token: string) => void;
  logout: () => void;
  hydrate: () => Promise<void>;
  setUser: (user: User) => void;
}

const STALE = 401;

function okOrStale(status: number): boolean {
  return (status >= 200 && status < 300) || status === STALE;
}

async function signedInUser(): Promise<User | null> {
  try {
    const response = await axiosInstance.get<User>("/users/me", { validateStatus: okOrStale });
    return response.status === STALE ? null : response.data;
  } catch {
    return null;
  }
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isHydrating: false,
  login: (user, token) => {
    localStorage.setItem("auth_token", token);
    set({ user, isAuthenticated: true });
  },
  logout: () => {
    localStorage.removeItem("auth_token");
    set({ user: null, isAuthenticated: false });
  },
  hydrate: async () => {
    const token = localStorage.getItem("auth_token");
    if (!token) {
      set({ isHydrating: false });
      return;
    }

    set({ isHydrating: true });
    const user = await signedInUser();
    if (user) {
      set({ user, isAuthenticated: true, isHydrating: false });
      return;
    }
    localStorage.removeItem("auth_token");
    set({ user: null, isAuthenticated: false, isHydrating: false });
  },
  setUser: (user) => {
    set({ user });
  },
}));
