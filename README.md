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

| Variable | Purpose | Dev | Deployed |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL for all API requests | `/api` | **Full backend URL**, e.g. `https://api.example.com/api` |
| `VITE_SOCKET_URL` | Socket.IO server | blank | blank (derived from `VITE_API_BASE_URL`'s origin) |
| `VITE_API_PROXY_TARGET` | Dev-proxy target | `http://localhost:3000` | unused |

These are baked into the bundle at **build** time, not read at runtime — change
one and you must redeploy for it to take effect.

## Deploying (Vercel)

`vercel.json` does two things:

1. Proxies `/api/*` through to the backend at `http://217.76.60.235:88/api/*`.
2. Rewrites every other path to `/index.html`, so client-side routes such as
   `/manager/login` survive a hard refresh.

`VITE_API_BASE_URL` therefore stays at its default `/api` — no Vercel
environment variable is needed. The browser only ever talks to
`https://mbank-frontend.vercel.app/api/...`; Vercel's edge makes the call to
the backend server-side.

### Why the proxy, and not `VITE_API_BASE_URL=http://217.76.60.235:88/api`

The backend is served over plain HTTP on a bare IP, so pointing the browser
straight at it does not work:

- `http://...` from an HTTPS page is **mixed content** and browsers block it
  outright — the request never leaves the tab.
- `https://217.76.60.235:88` has no valid certificate; public CAs do not issue
  certificates for bare IP addresses, so the browser rejects the connection.

A rewrite sidesteps both: the HTTP hop happens server-to-server between Vercel
and the backend, never in the browser. It also means no CORS configuration is
needed, since from the browser's point of view the API is same-origin.

### If you see `blocked:mixed-content`

That means the browser is calling `http://` straight from the HTTPS page rather
than going through the rewrite, which only happens when `VITE_API_BASE_URL` is
set to an absolute `http://` URL — almost always a leftover value in the Vercel
dashboard. **Delete `VITE_API_BASE_URL` in Vercel → Project → Settings →
Environment Variables** (or set it to `/api`) and redeploy.

As a safety net, `src/config/env.ts` detects this at runtime: on an HTTPS page a
configured `http://` API base is rewritten to its path on the current origin
(`http://host:88/api` becomes `/api`), so requests fall back through the proxy
instead of being blocked, and an explanatory error is logged. A `VITE_SOCKET_URL`
that would be blocked is dropped the same way. Pages served over plain HTTP —
local development — are left alone, since no mixed-content rule applies there.

The fallback keeps the app working, but the env var should still be removed;
relying on it means every request logs an error first.

### If the port gets dropped

Vercel's documented rewrite examples all target default-port HTTPS origins, so
the non-standard `:88` is the one part of this config worth verifying after the
first deploy:

```
curl -i https://mbank-frontend.vercel.app/api/status
```

A response from the backend means it works. Vercel's own 404 body, a 502, or a
connection error to port 80 means the destination's `:88` was consumed as a
route parameter rather than a port — in `path-to-regexp`, which drives rewrite
matching, `:88` is a syntactically valid parameter name.

The legacy `routes` syntax sidesteps that, because it substitutes regex capture
groups (`$1`) instead of `:name` placeholders, so nothing in the destination is
parsed as a parameter. Replace the whole of `vercel.json` with:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "routes": [
    { "src": "/api/(.*)", "dest": "http://217.76.60.235:88/api/$1" },
    { "handle": "filesystem" },
    { "src": "/.*", "dest": "/index.html" }
  ]
}
```

`routes` cannot be combined with `rewrites` or `headers`, which is why it is not
the default here. Note that `dest` also supports environment-variable expansion
(`"dest": "${BACKEND_URL}/api/$1", "env": ["BACKEND_URL"]`), which is a way to
keep the backend address out of the repository.

### Live monitoring over the proxy

The stream is proxied like the API, but over a **dotless `/ws` prefix** rather
than Socket.IO's default `/socket.io`. Vercel reads `socket.io` as a filename
with an `.io` extension and resolves such a path as a static asset — returning
its own `NOT_FOUND` before any rewrite is consulted, which is why a
`/socket.io/*` rewrite silently never matches while `/api/*` works.

So `config/env.ts` sets the client's `path` to `/ws` when the stream goes
through the host proxy, and `vercel.json` maps it back:

```
/ws  and  /ws/   ->  http://217.76.60.235:88/socket.io/
```

Both spellings are mapped to a literal destination rather than a `:path*`
wildcard, because a wildcard drops the trailing slash on the empty match
(`/ws/` compiles to `.../socket.io`) and Socket.IO's server requires its path
prefix to end in `/`. The backend keeps its default mount and needs no change.

Vercel rewrites cannot carry a **WebSocket upgrade**, so `config/env.ts`
restricts the transport to HTTP long-polling whenever the stream is same-origin
on an HTTPS page. Long-polling is ordinary request/response and proxies fine.
Development is unaffected: the page is served over HTTP there, so Socket.IO
keeps its default behaviour of upgrading to a WebSocket through the Vite proxy,
which does handle upgrades.

Treat this as a workaround rather than a fix. Long-polling holds a request open
for ~25s per cycle, and an edge proxy may cut it short; expect higher latency
and occasional reconnects compared with a real WebSocket.

### Fixing that properly: put TLS in front of the backend

Give the backend a domain name and an HTTPS certificate, then real WebSockets
work and the proxy becomes optional. This is the fix worth doing — it removes
both the long-polling workaround and the non-standard-port risk. Two common
routes:

- **Caddy or nginx + Let's Encrypt** on the same host, terminating TLS for a
  domain that points at `217.76.60.235`.
- **Cloudflare** in front of the IP, which terminates TLS and proxies
  WebSockets.

Once the backend answers on `https://your-domain/api`, either keep the rewrite
(updating the destination) or drop it and set, in Vercel → Project → Settings →
Environment Variables:

```
VITE_API_BASE_URL = https://your-domain/api
```

`VITE_SOCKET_URL` can stay blank — the app derives the socket origin from
`VITE_API_BASE_URL`. Going that route, the backend must send CORS headers
allowing the Vercel origin (including the `Authorization` header) and allow the
same origin in its Socket.IO `cors` option.

Note that `VITE_*` variables are baked in at **build** time, not read at
runtime, so changing one requires a redeploy.
