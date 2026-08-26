/**
 * Central application config, sourced from Vite environment variables.
 * See `.env.example` for the available variables and their defaults.
 */

const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, '');

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const rawSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim();

const configuredApiBaseUrl = trimTrailingSlash(rawApiBaseUrl || '/api') || '/api';

const parseAbsolute = (value: string | undefined): URL | undefined => {
  if (!value) {
    return undefined;
  }
  try {
    return new URL(value);
  } catch {
    return undefined; // relative path — same origin as the app
  }
};

const pageIsHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';

/**
 * A page served over HTTPS cannot talk to an `http://` endpoint: the browser
 * blocks it as mixed content before the request leaves the tab. Detect that
 * here so a misconfigured URL degrades to something workable instead of
 * failing every single call.
 */
const isBlockedAsMixedContent = (url: URL | undefined): boolean =>
  pageIsHttps && url?.protocol === 'http:';

const parsedApiBase = parseAbsolute(configuredApiBaseUrl);
const apiBaseBlocked = isBlockedAsMixedContent(parsedApiBase);

/**
 * Base URL for API requests. When the configured URL would be blocked, fall
 * back to its path on this origin — `vercel.json` proxies `/api/*` through to
 * the backend server-side, so the same requests succeed same-origin.
 */
const apiBaseUrl =
  apiBaseBlocked && parsedApiBase
    ? trimTrailingSlash(parsedApiBase.pathname) || '/api'
    : configuredApiBaseUrl;

/** Origin backing the API, or undefined when requests go to this origin. */
const apiOrigin = apiBaseBlocked ? undefined : parsedApiBase?.origin;

const parsedSocketUrl = parseAbsolute(rawSocketUrl);
const socketBlocked = isBlockedAsMixedContent(parsedSocketUrl);

export const config = {
  apiBaseUrl,
  /**
   * Socket.IO server URL. Defaults to the API origin — Socket.IO wants the
   * bare origin, not the `/api` prefix — so a frontend pointed at a remote API
   * also streams from that API instead of its own (static) origin. Undefined
   * when the stream is same-origin, or when the configured URL is unusable.
   */
  socketUrl: socketBlocked ? undefined : rawSocketUrl || apiOrigin,
} as const;

if (apiBaseBlocked) {
  console.error(
    `[config] VITE_API_BASE_URL is "${configuredApiBaseUrl}", which this HTTPS ` +
      `page cannot call — browsers block http:// requests as mixed content. ` +
      `Falling back to "${apiBaseUrl}" on this origin, which vercel.json proxies ` +
      'to the backend. Unset VITE_API_BASE_URL in your hosting provider to use ' +
      'that path directly, or give the backend an HTTPS URL.',
  );
}

if (socketBlocked) {
  console.error(
    `[config] VITE_SOCKET_URL is "${rawSocketUrl}", which this HTTPS page cannot ` +
      'connect to — browsers block ws://-over-http:// as mixed content. Live ' +
      'updates are disabled. Serving the backend over HTTPS re-enables them.',
  );
}
