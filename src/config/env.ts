/**
 * Central application config, sourced from Vite environment variables.
 * See `.env.example` for the available variables and their defaults.
 */
export const config = {
  /** Base URL for API requests (relative path proxied in dev, or full URL). */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  /** Socket.IO server URL. Empty/undefined connects same-origin (dev proxy). */
  socketUrl: import.meta.env.VITE_SOCKET_URL || undefined,
} as const;
