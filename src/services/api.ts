import axios from 'axios';
import { config } from '../config/env';
import { useAppStore } from '../store/useAppStore';

const api = axios.create({
  baseURL: config.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach the current access token.
api.interceptors.request.use(
  (cfg) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      cfg.headers.Authorization = `Bearer ${token}`;
    }
    return cfg;
  },
  (error) => Promise.reject(error),
);

const getRole = (): 'manager' | 'customer' | null => {
  const role = localStorage.getItem('userRole');
  return role === 'manager' || role === 'customer' ? role : null;
};

// Manager and customer tokens refresh at different endpoints; pick by role.
const refreshEndpointForRole = (role: 'manager' | 'customer' | null): string =>
  role === 'manager' ? '/manager/refresh-token' : '/auth/refresh-token';

const loginPathForRole = (role: 'manager' | 'customer' | null): string =>
  role === 'manager' ? '/manager/login' : '/login';

const forceLogout = () => {
  const role = getRole();
  useAppStore.getState().clearAuth();
  const loginPath = loginPathForRole(role);
  if (window.location.pathname !== loginPath) {
    window.location.href = loginPath;
  }
};

// A single in-flight refresh shared by all concurrent 401s, so a burst of
// requests triggers exactly one refresh call rather than one each.
let refreshPromise: Promise<string | null> | null = null;

const runRefresh = async (): Promise<string | null> => {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) {
    return null;
  }

  const endpoint = refreshEndpointForRole(getRole());

  try {
    // Use bare axios (not `api`) so this call skips the interceptors.
    const { data } = await axios.post<unknown>(`${config.apiBaseUrl}${endpoint}`, {
      refreshToken,
    });

    const payload = (data as { data?: Record<string, unknown> })?.data ?? data;
    const newAccessToken = (payload as { accessToken?: unknown })?.accessToken;
    if (typeof newAccessToken !== 'string' || !newAccessToken) {
      return null;
    }

    const rotated = (payload as { refreshToken?: unknown })?.refreshToken;
    const newRefreshToken = typeof rotated === 'string' && rotated ? rotated : refreshToken;

    // Persist to localStorage + store in one place.
    useAppStore.getState().setTokens(newAccessToken, newRefreshToken);
    return newAccessToken;
  } catch {
    return null;
  }
};

// Step-up OTP failures also arrive as 401 ("Invalid step-up OTP" / expired) —
// those are about the OTP, not the session, so they must not trigger a token
// refresh (or, worse, a forced logout for a mistyped code).
const isStepUpOtp401 = (error: { response?: { data?: { error?: unknown } } }): boolean => {
  const text = error.response?.data?.error;
  return typeof text === 'string' && /otp/i.test(text);
};

// Response interceptor — on 401, refresh once and replay the original request.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Any customer-facing 503 means maintenance is on — flip the gate early;
    // the status poll then confirms/clears it.
    if (error.response?.status === 503) {
      useAppStore.getState().setMaintenance(true);
    }

    if (
      error.response?.status === 401
      && originalRequest
      && !originalRequest._retry
      && !isStepUpOtp401(error)
    ) {
      originalRequest._retry = true;

      if (!refreshPromise) {
        refreshPromise = runRefresh().finally(() => {
          refreshPromise = null;
        });
      }

      const newAccessToken = await refreshPromise;

      if (newAccessToken) {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      }

      // Refresh failed / no refresh token — clear session and bounce to login.
      forceLogout();
    }

    return Promise.reject(error);
  },
);

export default api;
