# Certificate Studio

An independent, admin-controlled certificate-record manager. It is intentionally branded as Certificate Studio and does not impersonate Udemy or another issuer. Use it for certificates your organisation is authorised to issue. Do not enter or present altered third-party credentials as genuine.

## Features
- Admin-only login; public certificate pages are read-only.
- Create, edit, revoke and delete as many records as needed.
- Unique public URL for each record; copy and share from the dashboard.
- Mobile-responsive, white/purple visual theme inspired by modern learning platforms without copying their identity or verification interface.
- Data stored in `data/certificates.json`.

## Run locally
1. Install Node.js 18 or later.
2. Copy `.env.example` to `.env` and set strong values for `ADMIN_PASSWORD` (at least 12 characters) and `SESSION_SECRET` (at least 32 characters).
3. Install dependencies: `npm install`
4. Set environment variables in your terminal (or use a dotenv loader) and start: `npm start`
5. Open `http://localhost:3000/admin`.

Example (macOS/Linux):
```bash
export ADMIN_USERNAME='your-admin-name'
export ADMIN_PASSWORD='a-long-unique-password-here'
export SESSION_SECRET='a-random-secret-at-least-32-characters-long'
npm install
npm start
```

## Deploy
Deploy this folder as a Node web service on a host that supports persistent storage. Set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SESSION_SECRET`, and `NODE_ENV=production`. Attach a persistent disk and set `DATA_DIR` to its mounted path (for example `/var/data`). Without persistent storage, data may be lost when the host restarts or redeploys. Use HTTPS in production. The default Express session store is suitable for a small demo; for a production multi-admin deployment, replace it with a persistent session store and add rate limiting/CSRF protection.

## Optional Render deployment
The included `render.yaml` is a starting blueprint for Render and provisions a persistent disk for records. Review the plan and any hosting charges before deploying. After deployment, open `/admin` and use the generated `ADMIN_PASSWORD` from the service environment settings. Change it to a strong password you control before sharing admin access.
