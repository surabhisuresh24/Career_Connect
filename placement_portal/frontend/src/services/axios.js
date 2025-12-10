// frontend/src/services/axios.js
import axios from "axios";

// --- Axios instance ---
const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000/api",
});

// --- Token helpers ---
const getTokens = () => {
  const access = localStorage.getItem("access");
  const refresh = localStorage.getItem("refresh");
  return { access, refresh };
};

const setTokens = ({ access, refresh }) => {
  if (access) localStorage.setItem("access", access);
  if (refresh) localStorage.setItem("refresh", refresh);
};

const clearTokens = () => {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
};

// --- Request interceptor ---
api.interceptors.request.use((config) => {
  // Skip adding token for public endpoints
  if (config.skipAuth) return config;

  const { access } = getTokens();
  if (access) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

// --- Response interceptor (auto refresh) ---
let isRefreshing = false;
let waiters = [];

const notifyWaiters = (newAccess) => {
  waiters.forEach((resolve) => resolve(newAccess));
  waiters = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;

      // Don’t try to refresh on refresh endpoint itself
      if (original.url.includes("/token/refresh/")) {
        clearTokens();
        window.location.href = "/login";
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue calls until refresh finishes
        return new Promise((resolve) => {
          waiters.push((newAccess) => {
            if (newAccess) original.headers.Authorization = `Bearer ${newAccess}`;
            resolve(api(original));
          });
        });
      }

      try {
        isRefreshing = true;
        const { refresh } = getTokens();
        if (!refresh) throw new Error("No refresh token");

        const resp = await axios.post(`${api.defaults.baseURL}/token/refresh/`, { refresh });
        const newAccess = resp.data.access;
        const newRefresh = resp.data.refresh; // needed if rotation is on

        setTokens({ access: newAccess, refresh: newRefresh });
        notifyWaiters(newAccess);

        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch (err) {
        clearTokens();
        notifyWaiters(null);
        window.location.href = "/login";
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
