import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
export const API_BASE_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/, '');
export const SOCKET_URL = (process.env.NEXT_PUBLIC_SOCKET_URL || BACKEND_ORIGIN).trim().replace(/\/+$/, '');

const ACCESS_TOKEN_KEY = 'zestora_access_token';
const REFRESH_TOKEN_KEY = 'zestora_refresh_token';
const SESSION_KEY = 'zestora_auth_session';
const REALM_KEY = 'zestora_auth_realm'; // 'restaurant' | 'platform'

export function isValidObjectId(id?: string | null): boolean {
  return !!id && /^[a-fA-F0-9]{24}$/.test(id.trim());
}

export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  const base = SOCKET_URL.replace(/\/$/, '');
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY) || sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setAuthTokens(accessToken: string, refreshToken?: string | null, realm: 'restaurant' | 'platform' = 'restaurant') {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
  localStorage.setItem(REALM_KEY, realm);
}

export function clearAllAuthData() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(REALM_KEY);
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function forceLogoutAndRedirect() {
  const wasPlatform =
    typeof window !== 'undefined' &&
    (localStorage.getItem(REALM_KEY) === 'platform' ||
      window.location.pathname.startsWith('/super-admin'));
  clearAllAuthData();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('zestora:force-logout'));
    const targetLogin = wasPlatform ? '/super-admin/login' : '/login';
    if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/super-admin/login')) {
      window.location.href = targetLogin;
    }
  }
}

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Public client without auth token for /public/tables/:qrToken endpoints
export const publicApi: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor: attach Authorization: Bearer <accessToken>
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
      if (typeof (config.headers as any).delete === 'function') {
        (config.headers as any).delete('Content-Type');
      }
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Single-flight refresh token handling
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: any) => void;
}> = [];

function processQueue(error: any, token: string | null = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

// Response interceptor: mandatory forceLogout === true handling + token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<any>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;
    const data = error.response?.data;

    // Mandatory Auto-Logout Interceptor Rule (only when an authenticated session/token exists)
    const hasAuthToken = !!getAccessToken();
    if (hasAuthToken && status === 401 && data?.forceLogout === true) {
      forceLogoutAndRedirect();
      return Promise.reject(error);
    }

    // Attempt refresh token on 401 (excluding login/refresh endpoints)
    const reqUrl = originalRequest?.url || '';
    const isAuthEndpoint =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/platform/auth/login') ||
      reqUrl.includes('/auth/refresh');

    if (status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      if (!hasAuthToken) {
        // Offline demo mode or unauthenticated request without token: do not force redirect loop
        return Promise.reject(error);
      }

      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        forceLogoutAndRedirect();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await publicApi.post('/auth/refresh', { refreshToken });
        const newAccessToken = res.data?.accessToken || res.data?.token || res.data?.data?.accessToken;
        const newRefreshToken = res.data?.refreshToken || res.data?.data?.refreshToken || refreshToken;

        if (!newAccessToken) {
          throw new Error('Refresh response did not return accessToken');
        }

        const currentRealm = (typeof window !== 'undefined' && localStorage.getItem(REALM_KEY) === 'platform')
          ? 'platform'
          : 'restaurant';
        setAuthTokens(newAccessToken, newRefreshToken, currentRealm);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        processQueue(null, newAccessToken);
        return api(originalRequest);
      } catch (refreshError: any) {
        processQueue(refreshError, null);
        if (refreshError?.response?.status === 401 || refreshError?.response?.data?.forceLogout) {
          forceLogoutAndRedirect();
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: any, fallback = 'Request failed. Please try again.'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  const data = err?.response?.data;
  if (data?.message) return data.message;
  if (data?.error) return typeof data.error === 'string' ? data.error : data.error?.message || fallback;
  if (err?.message) return err.message;
  return fallback;
}
