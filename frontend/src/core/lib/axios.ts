import { API_BASE } from "./api-url";
import axios from "axios";
import { isSignInPath } from "./sign-in";

export const axiosInstance = axios.create({
  baseURL: API_BASE,
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

axiosInstance.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.endsWith("/auth/login")) {
      const stored = localStorage.getItem("auth_token");
      // A late refusal of an earlier sign-in's request says nothing about the token stored now.
      if (stored && error.config?.headers?.Authorization !== `Bearer ${stored}`) return Promise.reject(error);
      localStorage.removeItem("auth_token");
      const base = import.meta.env.BASE_URL;
      const path = `/${window.location.pathname.slice(base.length)}`;
      if (!isSignInPath(path)) {
        window.location.href = `${base}autentificare?next=${encodeURIComponent(path + window.location.search)}`;
      }
    }
    return Promise.reject(error);
  },
);
