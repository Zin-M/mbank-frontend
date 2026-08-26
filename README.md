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

`vercel.json` rewrites every non-`/api` path to `/index.html` so client-side
routes such as `/manager/login` load on a hard refresh.

The one thing you must configure yourself is where the API lives. A deployed
frontend has no backend of its own, so leaving `VITE_API_BASE_URL` at `/api`
makes the browser call `https://<your-site>.vercel.app/api/...`, which Vercel
answers with:

```json
{ "error": { "code": "404", "message": "The page could not be found" } }
```

### Recommended: point the app at the backend

In the Vercel dashboard → Project → Settings → Environment Variables, add:

```
VITE_API_BASE_URL = https://your-backend-host/api
```

for the Production (and Preview) environments, then redeploy. The backend must
send CORS headers allowing your Vercel origin — including
`Access-Control-Allow-Credentials` and the `Authorization` header — and, for
Socket.IO, allow the same origin in its `cors` option.

### Alternative: proxy through Vercel (no CORS)

If you cannot enable CORS on the backend, keep `VITE_API_BASE_URL=/api` and let
Vercel forward the calls instead, by adding a rewrite **above** the SPA rule in
`vercel.json`:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://your-backend-host/api/:path*" },
    { "source": "/((?!api/).*)", "destination": "/index.html" }
  ]
}
```

Requests stay same-origin, so no CORS is involved. Note that Vercel rewrites do
**not** proxy WebSocket upgrades — the live monitoring stream still needs
`VITE_SOCKET_URL` set to the backend origin with CORS enabled there.

### Backend not deployed yet?

Then there is nothing for the frontend to talk to and login cannot work from
Vercel. Deploy the API somewhere with a public HTTPS URL (Railway, Render,
Fly.io, a VPS, …) and use that URL above. Vercel itself only serves this
project's static build.
