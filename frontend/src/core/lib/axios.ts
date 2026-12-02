import { API_BASE } from "./api-url";
import axios from "axios";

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
      localStorage.removeItem("auth_token");
      const base = import.meta.env.BASE_URL;
      const here = `/${window.location.pathname.slice(base.length)}${window.location.search}`;
      window.location.href = `${base}autentificare?next=${encodeURIComponent(here)}`;
    }
    return Promise.reject(error);
  },
);
