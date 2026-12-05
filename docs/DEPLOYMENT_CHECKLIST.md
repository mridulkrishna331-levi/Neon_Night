# Neon Nights — Production Deployment Checklist

Neon Nights is structured so **one Node.js cloud service** serves both the Express + Socket.IO backend and the built React (`client/dist`) frontend. This eliminates cross-domain cookie issues and keeps WebSockets simple.

---

## 1. Cloud Host Selection (Single Node.js + WebSocket Service)

Recommended platforms that support long-running Node.js processes and WebSockets:
- **Render** (Web Service)
- **Railway**
- **Fly.io**

**Build & Start Commands (from repository root)**:
- **Build Command**: `npm run build` *(installs `server` & `client` dependencies and builds `client/dist`)*
- **Start Command**: `npm start` *(runs `node src/server.js` inside `server/`, serving `/api`, `/socket.io`, and `client/dist`)*

---

## 2. Database Setup (MongoDB Atlas)

1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write access to the `neon_nights` database.
3. Configure Network Access (allow your cloud host's outbound IPs, or `0.0.0.0/0` if using dynamic IPs on Render/Railway).
4. Copy the connection string for `MONGODB_URI`, e.g.:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/neon_nights?retryWrites=true&w=majority`
5. Run the seed script once against your production URI (or from Render Shell) to populate sample shows:
   ```bash
   npm run seed
   ```

---

## 3. GitHub OAuth Callback URL (Production)

1. Go to **GitHub → Settings → Developer settings → OAuth Apps**.
2. Create a separate production OAuth App (recommended) or update your URLs:
   - **Homepage URL**: `https://your-app-domain.onrender.com`
   - **Authorization callback URL**: `https://your-app-domain.onrender.com/api/auth/github/callback`
3. Copy the production Client ID and Client Secret to your cloud environment variables.

---

## 4. Email Service Setup (Nodemailer SMTP)

Choose an SMTP provider (e.g., Resend SMTP, SendGrid SMTP, Brevo, Mailtrap, or Gmail App Password):
- Set `SMTP_HOST`, `SMTP_PORT` (`587` for STARTTLS or `465` for SSL), `SMTP_SECURE` (`true` for 465, `false` for 587), `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`.

---

## 5. Required Environment Variables Checklist

Set these in your cloud provider's **Environment Variables** dashboard (never commit `.env`):

| Variable | Example / Production Value | Required? |
|---|---|---|
| `NODE_ENV` | `production` | **Yes** |
| `PORT` | Provided automatically by host (or `5000`) | Auto / Yes |
| `CLIENT_URL` | `https://your-app-domain.onrender.com` | **Yes** |
| `SERVER_URL` | `https://your-app-domain.onrender.com` | **Yes** |
| `MONGODB_URI` | `mongodb+srv://...` | **Yes** |
| `JWT_SECRET` | Long random 32+ character secret | **Yes** |
| `JWT_EXPIRES_IN` | `7d` | Optional (default `7d`) |
| `COOKIE_SECURE` | `true` | **Yes** (HTTPS) |
| `COOKIE_SAME_SITE` | `lax` | Optional (default `lax`) |
| `GITHUB_CLIENT_ID` | From GitHub OAuth App | Optional (for GitHub login) |
| `GITHUB_CLIENT_SECRET` | From GitHub OAuth App | Optional (for GitHub login) |
| `GITHUB_CALLBACK_URL` | `https://your-app-domain.onrender.com/api/auth/github/callback` | Optional (for GitHub login) |
| `SMTP_HOST` | `smtp.provider.com` | Optional (for emails) |
| `SMTP_PORT` | `587` | Optional |
| `SMTP_SECURE` | `false` | Optional |
| `SMTP_USER` | SMTP username | Optional |
| `SMTP_PASS` | SMTP password / API key | Optional |
| `EMAIL_FROM` | `"Neon Nights Tickets <tickets@yourdomain.com>"` | Optional |

---

## 6. Post-Deploy Verification Steps

1. Visit `https://your-app-domain.onrender.com/api/health` and confirm `"database": "connected"`.
2. Sign up for an account on `/auth/signup`.
3. In your host's shell console, run `npm run promote-admin -- your@email.com` to create your admin user.
4. Test browsing, booking seats, live updates across two tabs, and admin event management.
