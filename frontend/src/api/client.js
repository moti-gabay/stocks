/**
 * Shared API client (axios) — reads REACT_APP_BACKEND_URL and includes a
 * persistent X-User-Id header (random per browser) so watchlists stay scoped.
 */
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

const USER_ID_KEY = "stockwise:user-id";
function getOrCreateUserId() {
  if (typeof window === "undefined") return "default";
  let id = window.localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = "u_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    window.localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}

const client = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

client.interceptors.request.use((config) => {
  config.headers["X-User-Id"] = getOrCreateUserId();
  return config;
});

client.interceptors.response.use(
  (r) => r,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Network error. Please try again.";
    return Promise.reject(new Error(typeof message === "string" ? message : "Request failed"));
  },
);

export default client;
