/**
 * Central application config, sourced from Vite environment variables.
 * See `.env.example` for the available variables and their defaults.
 */

const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, '');

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const rawSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim();

/** Base URL for API requests (relative path proxied in dev, or full URL). */
const apiBaseUrl = trimTrailingSlash(rawApiBaseUrl || '/api') || '/api';

/**
 * Origin of an absolute API base URL, or undefined when the base is relative
 * (i.e. same-origin, served through the dev proxy).
 */
const apiOrigin = (() => {
  try {
    return new URL(apiBaseUrl).origin;
  } catch {
    return undefined;
  }
})();

export const config = {
  apiBaseUrl,
  /**
   * Socket.IO server URL. Defaults to the API origin — Socket.IO wants the
   * bare origin, not the `/api` prefix — so a frontend pointed at a remote API
   * also streams from that API instead of its own (static) origin. Undefined
   * only when the API is same-origin too.
   */
  socketUrl: rawSocketUrl || apiOrigin,
} as const;

// A static deployment (Vercel, Netlify, S3, …) has no `/api` of its own: every
// request falls through to the host's catch-all 404. Say that once, plainly,
// instead of leaving a wall of opaque 404s in the network tab.
if (import.meta.env.PROD && !apiOrigin) {
  console.warn(
    `[config] VITE_API_BASE_URL is "${apiBaseUrl}", which resolves against this ` +
      'site\'s own origin. That only works if the API is served from this same host. ' +
      'Set VITE_API_BASE_URL to the backend URL (e.g. https://api.example.com/api) ' +
      'in your hosting provider\'s environment variables and redeploy.',
  );
}
