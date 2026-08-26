# MBank Frontend

React + TypeScript + Vite single-page app for the MBank customer and manager
portals. It is a **frontend only** — it talks to a separate backend API over
HTTP (`/api/...`) and Socket.IO.

## Local development

```bash
npm install
cp .env.example .env      # then edit if your API is not on localhost:3000
npm run dev
```

With `VITE_API_BASE_URL=/api`, the Vite dev server proxies `/api` and
`/socket.io` to `VITE_API_PROXY_TARGET` (default `http://localhost:3000`), so
the backend can run locally without CORS setup.

Other scripts: `npm run build`, `npm run lint`, `npm run preview`.

## Environment variables

| Variable | Purpose | Dev | Production |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL for all API requests | `/api` (dev proxy) | `https://mbank.api.zinmgmg.site/api` |
| `VITE_SOCKET_URL` | Socket.IO server | blank | blank — derived from `VITE_API_BASE_URL`'s origin |
| `VITE_API_PROXY_TARGET` | Dev-proxy target | `http://localhost:3000` | unused |

These are baked into the bundle at **build** time, not read at runtime, so a
change requires a redeploy.

The production values live in `.env.production`, which is committed on purpose:
the API endpoint is a public URL, not a secret, and keeping it in the repo means
a deploy does not depend on the hosting dashboard being set correctly. A
variable set in the hosting provider still overrides the file, so if a value
looks wrong in a deployed build, check there first for a stale entry.

## Deploying (Vercel)

The frontend talks to the backend directly over HTTPS, so `vercel.json` only
has to keep client-side routing working:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

That sends any path Vercel cannot resolve to a file — `/manager/login` and
friends — to the SPA, so a hard refresh does not 404. Static assets are served
from the filesystem before rewrites are consulted, so they are unaffected.

The socket connects straight to the API's origin, which means real WebSockets
rather than long-polling. Nothing is proxied through Vercel.

### The backend must allow this origin

Because both the API and the socket are cross-origin now, the backend has to
send CORS headers permitting the Vercel origin, including the `Authorization`
header, and Socket.IO needs the same origin in its own `cors` option:

```js
new Server(httpServer, {
  cors: { origin: 'https://mbank-frontend.vercel.app', credentials: true },
});
```

Without it the browser rejects every response and the app looks completely
broken — the API failing, not just live updates.

### Falling back to a proxy

If CORS cannot be configured on the backend, route the API through Vercel
instead. Requests then stay same-origin and no CORS is involved:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://mbank.api.zinmgmg.site/api/:path*" },
    { "source": "/((?!api/).*)", "destination": "/index.html" }
  ]
}
```

Drop `VITE_API_BASE_URL` from `.env.production` so the app uses the relative
`/api` again. Note that Vercel rewrites cannot carry a WebSocket upgrade, so the
socket must still connect directly (`VITE_SOCKET_URL`), and that connection
needs CORS regardless — which is why connecting directly for everything is the
simpler arrangement.

Two things to know if you ever proxy through Vercel again. A destination whose
path segment looks like a filename is resolved as a static asset and 404s before
rewrites are consulted, so `/socket.io/*` never matches and has to be routed
over a dotless prefix. And a `:path*` wildcard drops the trailing slash on an
empty match, which Socket.IO's server requires.
