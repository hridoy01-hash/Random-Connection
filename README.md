# OtherSide — Anonymous Stranger Chat

A JavaScript ES module monorepo with a React/Vite client and an Express/Socket.IO server. MongoDB stores short-lived guest sessions, room metadata, reports, bans, admins, and audit entries. Conversation messages remain in server memory and are not written to MongoDB.

## Requirements

- Node.js 22 or newer
- A MongoDB Atlas cluster (a replica set is required for atomic matchmaking transactions)

No local Redis, Docker, or Homebrew installation is required.

## Setup

1. In the project root, copy `.env.example` to `.env` if you do not already have `.env`.
2. Set `MONGODB_URI` in `.env` to your MongoDB Atlas connection string. In Atlas, allow your current IP in **Network Access** and create a database user. If the password contains reserved URL characters, percent-encode them.
3. Install all workspace dependencies and run both applications:

```bash
npm install
npm run dev
```

The client is at <http://localhost:5173>; the local API is at <http://localhost:4000>. Check <http://localhost:4000/health> for database connectivity. The local Vite API and Socket.IO proxies target `http://localhost:4000`, so start both processes with the root `npm run dev` command.

On the first server startup, a super-admin account is created using `ADMIN_EMAIL` (default `admin@gmail.com`). Its one-time generated password is printed in the server terminal. Save the password; it is not shown again. Sign in at <http://localhost:5173/admin/login>. An existing bootstrap account still named `admin@localhost` is migrated to the configured `ADMIN_EMAIL` if that address is available; its password is not changed.

Admin password recovery uses a single-use link that expires after 15 minutes. To enable it, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. For Gmail, use an app password rather than your regular account password. Until SMTP is configured, the recovery form returns a clear configuration error.

## Vercel frontend

Import the repository into Vercel and set the project **Root Directory** to `client`. The included `client/vercel.json` sets the install command to `npm install`, the build command to `npm run build`, and the output directory to `dist`. Do not use `npm install --prefix=..`. The checked-in `client/.env.production` points the frontend at the current Render API; update it if the backend hostname changes.

On the server, set `CLIENT_URL` to the Vercel site origin (for example `https://your-site.vercel.app`, without a trailing slash) and configure HTTPS and CORS. The server normalizes a trailing slash automatically. Production cookies use `SameSite=None; Secure` for the separate frontend/API origins; browsers may restrict third-party cookies, so custom frontend/API subdomains on the same site are recommended.

## Useful commands

```bash
npm run build
npm test
npm start
```

## Implemented

- Anonymous guest sessions in HttpOnly cookies, session expiry, and 18+ self-confirmation.
- MongoDB transaction-based one-to-one matching, match cancellation, next, leave, and stale-room cleanup.
- Authenticated Socket.IO text messaging, typing indicators, message validation, and server-side timestamps.
- Temporary in-memory chat messages, reporting with a limited recent-evidence snapshot, and session-level blocking.
- Admin sign-in, role checks, dashboard counts, report review, temporary/permanent bans, audit records, and credential updates that invalidate other admin sessions.
- Request validation, Helmet, restricted CORS, rate limits, secure production cookies, and centralized errors.

## Deployment and safety notes

This is a working single-server baseline, not a fully hardened high-scale production deployment. Socket presence, message buffers, and rate-limit counters are process-local; horizontal scaling needs a shared adapter/state store. Age checks are self-declared, not identity or age verification. Turnstile, MFA, advanced abuse detection, full legal policy pages, deployment proxy configuration, and load testing still need deployment-specific implementation and review.

Set `NODE_ENV=production`, `CLIENT_URL` to the exact HTTPS frontend origin, a unique `SESSION_SECRET` (at least 32 characters), and a strong `ADMIN_PASSWORD` before production startup. Configure SMTP as above to enable password recovery. Never commit `.env`. Rotate database credentials if they have been shared.
