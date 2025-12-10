// frontend/src/services/http.js
import axios from "axios";

/**
 * Base URL:
 *  - put REACT_APP_API_BASE_URL=http://127.0.0.1:8000/api in your .env
 *  - falls back to http://127.0.0.1:8000/api if not set
 */
const API_BASE =
  process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000/api";

/**
 * Single Axios instance for the whole app
 */
const http = axios.create({ baseURL: API_BASE });

/** Save tokens after login */
export function setAuthTokens({ access, refresh }) {
  if (access) localStorage.setItem("access_token", access);
  if (refresh) localStorage.setItem("refresh_token", refresh);
}

/** Clear tokens on logout or auth failure */
export function clearAuthTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

/**
 * REQUEST INTERCEPTOR
 * - Adds Authorization header unless config.skipAuth === true
 * - Sets JSON Content-Type when not sending FormData
 */
http.interceptors.request.use(
  (config) => {
    if (!config.skipAuth) {
      const token = localStorage.getItem("access_token");
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }

    const isFormData =
      config.data instanceof FormData ||
      (config.headers && config.headers["Content-Type"] === "multipart/form-data");

    if (!isFormData) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * RESPONSE INTERCEPTOR
 * - Automatically refreshes access token on first 401
 * - Queues concurrent requests during refresh
 */
let isRefreshing = false;
let waiters = [];

const notifyWaiters = (newAccess) => {
  waiters.forEach((resolve) => resolve(newAccess));
  waiters = [];
};

http.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config || {};
    const status = error?.response?.status;

    // If there is no response (network error), just bubble up
    if (!error.response) return Promise.reject(error);

    // Only handle the first 401 for a given request
    if (status !== 401 || original._retry) {
      return Promise.reject(error);
    }
    original._retry = true;

    // Never try to refresh for the refresh endpoint itself
    if ((original.url || "").includes("/token/refresh/")) {
      clearAuthTokens();
      // window.location.href = "/login";
      return Promise.reject(error);
    }

    const refresh = localStorage.getItem("refresh_token");
    if (!refresh) {
      clearAuthTokens();
      // window.location.href = "/login";
      return Promise.reject(error);
    }

    // If a refresh is already running, queue this request
    if (isRefreshing) {
      return new Promise((resolve) => {
        waiters.push((newAccess) => {
          if (newAccess) {
            original.headers = {
              ...(original.headers || {}),
              Authorization: `Bearer ${newAccess}`,
            };
          }
          resolve(http(original));
        });
      });
    }

    // Start refresh
    try {
      isRefreshing = true;

      // IMPORTANT: use the raw axios to avoid interceptor recursion
      const r = await axios.post(`${API_BASE}/token/refresh/`, { refresh });
      const newAccess = r.data?.access;
      const newRefresh = r.data?.refresh; // present if rotation is on

      if (!newAccess) throw new Error("No access token in refresh response");

      localStorage.setItem("access_token", newAccess);
      if (newRefresh) localStorage.setItem("refresh_token", newRefresh);

      // wake queued requests
      notifyWaiters(newAccess);

      // retry the original request
      original.headers = {
        ...(original.headers || {}),
        Authorization: `Bearer ${newAccess}`,
      };
      return http(original);
    } catch (e) {
      // refresh failed -> logout
      clearAuthTokens();
      notifyWaiters(null);
      // window.location.href = "/login";
      return Promise.reject(e);
    } finally {
      isRefreshing = false;
    }
  }
);

export default http;

/* ---------------------------
   Convenience wrappers (optional)
---------------------------- */
export const api = {
  // Public endpoints (skipAuth avoids adding the Bearer header)
  getPublicJobs: () => http.get("/jobs/", { skipAuth: true }),
  getPublicStats: () => http.get("/statistics/", { skipAuth: true }),
  getPublicTestimonials: () => http.get("/testimonials/", { skipAuth: true }),

  // Auth-required examples
  listStudents: () => http.get("/students/"),
  deleteStudent: (id) => http.delete(`/students/${id}/`),

  // Login helper (store tokens after success)
  login: async (username, password) => {
    const { data } = await http.post(
      "/token/",
      { username, password },
      { skipAuth: true }
    );
    setAuthTokens({ access: data.access, refresh: data.refresh });
    return data;
  },
};
