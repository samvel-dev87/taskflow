import axios from "axios";
import type { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_URL = (import.meta.env["VITE_API_URL"] as string | undefined) ?? "/api/v1";

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  // Let the browser set multipart boundary — a bare multipart/form-data header breaks uploads.
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

// ─── Auth endpoints that should never trigger a refresh attempt ───────────────
const NO_REFRESH_URLS = ["/auth/refresh", "/auth/login", "/auth/register", "/auth/me"];

const isAuthPage = () =>
  ["/login", "/register", "/forgot-password", "/reset-password", "/invitations/accept"].some((p) =>
    window.location.pathname.startsWith(p),
  );

let isRefreshing = false;
let failedQueue: Array<{
  resolve: () => void;
  reject: (err: AxiosError) => void;
}> = [];

function processQueue(error: AxiosError | null): void {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve();
  });
  failedQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    const isUnauthorized = error.response?.status === 401;
    const shouldSkip = NO_REFRESH_URLS.some((url) => originalRequest.url?.includes(url));

    // Don't attempt refresh for auth endpoints or if already on an auth page
    if (isUnauthorized && !originalRequest._retry && !shouldSkip && !isAuthPage()) {
      if (isRefreshing) {
        return new Promise<unknown>((resolve, reject) => {
          failedQueue.push({
            resolve: () => resolve(apiClient(originalRequest)),
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await apiClient.post("/auth/refresh");
        processQueue(null);
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as AxiosError);
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);
