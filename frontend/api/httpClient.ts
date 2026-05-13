import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

interface TokenStore {
  getTokens: () => Tokens | null;
  setTokens: (tokens: Tokens) => void;
  clear: () => void;
}

export function createHttpClient(baseURL: string, tokenStore: TokenStore): AxiosInstance {
  const api = axios.create({
    baseURL,
    timeout: 15000,
    headers: { "Content-Type": "application/json" },
    withCredentials: true,
  });

  let isRefreshing = false;
  let queue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

  const flushQueue = (error: unknown, token?: string) => {
    for (const pending of queue) {
      if (error) pending.reject(error);
      else pending.resolve(token as string);
    }
    queue = [];
  };

  api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const accessToken = tokenStore.getTokens()?.accessToken;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
      const status = error.response?.status;

      if (status !== 401 || originalRequest?._retry || originalRequest?.url?.includes("/auth/refresh")) {
        return Promise.reject(error);
      }

      const current = tokenStore.getTokens();
      if (!current?.refreshToken) {
        tokenStore.clear();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(api(originalRequest));
            },
            reject,
          });
        });
      }

      isRefreshing = true;
      originalRequest._retry = true;

      try {
        const res = await axios.post(`${baseURL}/auth/refresh`, {
          refresh_token: current.refreshToken,
        });

        const nextAccess = res.data?.access_token;
        const nextRefresh = res.data?.refresh_token ?? current.refreshToken;

        tokenStore.setTokens({
          accessToken: nextAccess,
          refreshToken: nextRefresh,
        });

        flushQueue(null, nextAccess);
        originalRequest.headers.Authorization = `Bearer ${nextAccess}`;
        return api(originalRequest);
      } catch (refreshError) {
        flushQueue(refreshError);
        tokenStore.clear();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    },
  );

  return api;
}
