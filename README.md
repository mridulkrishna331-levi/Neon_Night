# Neon Nights — Event & Movie Ticket Booking Platform

**Neon Nights** is a full-stack event and cinema ticket-booking web application built with **Node.js, Express.js, MongoDB (Mongoose), React (Vite), and Socket.IO**, styled in a clean 1980s Miami sunset retro-futuristic aesthetic.

---

## Features

- **Home & Featured Shows**: Sunset-inspired landing page highlighting featured events and quick category navigation.
- **Search, Filter & Sort**: Browse page with debounced keyword search, category pills (`Movie`, `Concert`, `Theater`, `Comedy`, `Festival`, `Nightlife`), and sorting.
- **Interactive Seat Map & Concurrency-Safe Booking**: Visual seat chart with quick-pick helpers, atomic MongoDB seat locking (`findOneAndUpdate`) to prevent double-booking or overselling, and instant digital ticket passes.
- **Real-Time Live Sync (Socket.IO + Node.js `EventEmitter`)**: Seat availability, booking notifications, viewer counts, and Neon Lounge chat update live across connected clients without page reloads.
- **Authentication & Security**: `bcrypt` password hashing, JWT stored in `HttpOnly` cookies, GitHub OAuth 2.0 login flow, `helmet` security headers, Zod request validation, and IP rate limiting on auth routes.
- **Role-Based Admin Studio**: Server-protected admin endpoints (`requireAuth` + `requireAdmin`) for creating, editing, and deleting events and inspecting bookings.
- **Honest Optional Email Integration**: Sends HTML + text confirmation emails via Nodemailer when SMTP credentials are configured; gracefully skips and records status when unconfigured locally.

---

## Project Structure

```text
├── client/                     # React + Vite frontend
│   ├── public/posters/         # Original retro-futuristic SVG event posters
│   └── src/
│       ├── api/                # Centralized fetch API client
│       ├── components/         # Navbar, EventCard, SeatMapSelector, LivePulsePanel
│       ├── context/            # AuthContext & SocketContext
│       ├── pages/              # Home, Browse, EventDetail, Confirmation, MyBookings, Auth, Admin
│       └── styles/             # CSS design tokens and global styles
├── server/                     # Express + Mongoose + Socket.IO backend (MVC)
│   └── src/
│       ├── config/             # env, MongoDB connection, Nodemailer transporter
│       ├── controllers/        # authController, eventController, bookingController
│       ├── events/             # Node.js EventEmitter domain bus (bookingEmitter.js)
│       ├── middleware/         # JWT cookie auth, admin guard, Zod validator, rate limiter
│       ├── models/             # User, Event, Booking Mongoose schemas
│       ├── routes/             # Express routers
│       ├── scripts/            # seed.js & promoteAdmin.js
│       ├── services/           # emailService.js
│       └── socket/             # Socket.IO server and room/event handlers
├── docs/
│   ├── API.md                  # REST API & Socket.IO event reference
│   ├── VIVA_GUIDE.md           # Capstone viva walkthrough & architecture Q&A
│   └── DEPLOYMENT_CHECKLIST.md # Single-service cloud deployment guide
├── .env.example                # Safe environment variable template
└── package.json                # Root helper scripts
```

---

## Local Setup & Run Instructions

### 1. Prerequisites

- **Node.js** 18+ (tested on Node 25)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/neon_nights`) or a MongoDB Atlas URI

### 2. Install Dependencies

```bash
npm run install:all
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Minimum variables for local development:
- `MONGODB_URI=mongodb://127.0.0.1:27017/neon_nights`
- `JWT_SECRET=<any-random-32-char-string>`
- `COOKIE_SECURE=false` (required for `http://localhost` over plain HTTP)

### 4. Seed Sample Events

```bash
npm run seed
```

This inserts 8 sample events (drive-in movies, synthwave concerts, comedy, theater, arcade festival, rooftop jazz) idempotently.

### 5. Run Backend & Frontend in Development

Open two terminals:

**Terminal 1 (Express + Socket.IO API on `http://localhost:5000`):**
```bash
npm run dev:server
```

**Terminal 2 (React + Vite on `http://localhost:5173`):**
```bash
npm run dev:client
```

Vite automatically proxies `/api` and `/socket.io` requests to `http://localhost:5000`, so HTTP-only cookies work seamlessly on localhost.

---

## Creating a Local Admin Account

Passwords are never hard-coded in the repository. To create an admin for local testing:

1. Start the app and sign up normally on `/auth/signup` (for example, `admin@example.com`).
2. Promote that account from your terminal:
   ```bash
   npm run promote-admin -- admin@example.com
   ```
3. Refresh the page (or log out and log back in) — **Admin Studio** (`/admin`) will appear in the navigation bar.

---

## Enabling Optional Integrations

### GitHub OAuth
1. Open **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set **Homepage URL** to `http://localhost:5173`.
3. Set **Authorization callback URL** to `http://localhost:5000/api/auth/github/callback`.
4. Copy the Client ID and Client Secret into `.env`:
   ```env
   GITHUB_CLIENT_ID=your_id
   GITHUB_CLIENT_SECRET=your_secret
   GITHUB_CALLBACK_URL=http://localhost:5000/api/auth/github/callback
   ```
5. Restart the backend server.

### Email Confirmations (Nodemailer)
Set SMTP credentials in `.env` (for example Gmail App Password, Mailtrap, or Ethereal for testing):
```env
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
EMAIL_FROM="Neon Nights Tickets <noreply@neonnights.local>"
```
When `SMTP_HOST`, `SMTP_USER`, or `SMTP_PASS` are empty, bookings still succeed and the confirmation page honestly displays that email delivery was skipped.

---

## Demo Flow for Presentation

1. **Home & Browse**: Show featured events, filter by category (`Concert`, `Movie`), and search by keyword.
2. **Real-Time Multi-Tab Test**: Open the same event (`/events/:id`) in two browser windows. Book seats in Window 1 and watch Window 2 update seat availability and Neon Lounge notifications instantly without refreshing.
3. **Digital Pass & History**: Inspect the confirmed ticket pass (`/bookings/:id`), then open **My Bookings** (`/my-bookings`) and test cancelling a booking to see seats return live.
4. **Admin Studio**: Sign in with an admin account, open `/admin`, create/edit/delete a show, and demonstrate that non-admin users receive `403 Forbidden` if calling admin endpoints directly.

---

## Documentation

- [REST API & Socket.IO Reference](docs/API.md)
- [Capstone Viva Study Guide](docs/VIVA_GUIDE.md)
- [Production Deployment Checklist](docs/DEPLOYMENT_CHECKLIST.md)
