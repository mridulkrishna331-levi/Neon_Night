# Neon Nights — Capstone Viva Guide

This guide summarizes the architecture, key design decisions, and common viva questions so you can confidently explain every part of **Neon Nights**.

---

## 1. High-Level Architecture (MVC + Real-Time Event Bus)

The backend follows a clean **Model–View–Controller (MVC)** separation (with React as the View/SPA):

1. **Routes (`server/src/routes/`)**: Map HTTP endpoints to middleware and controllers.
2. **Middleware (`server/src/middleware/`)**:
   - `auth.js`: Extracts JWT from the `nn_token` HTTP-only cookie, verifies signature, loads user, and enforces `requireAuth` / `requireAdmin`.
   - `validate.js`: Validates request bodies with **Zod** schemas before controllers run.
   - `rateLimiter.js`: Protects `/api/auth/*` against brute-force attempts.
   - `errorHandler.js`: Normalizes Mongoose, duplicate-key (`11000`), and unexpected errors into consistent JSON.
3. **Controllers (`server/src/controllers/`)**: Contain business logic for auth, events, and bookings.
4. **Models (`server/src/models/`)**: Mongoose schemas (`User`, `Event`, `Booking`).
5. **Domain Event Bus (`server/src/events/bookingEmitter.js`)**: A Node.js `EventEmitter` decoupling booking/admin controllers from Socket.IO broadcasting.

---

## 2. Authentication & Security Flow

- **Password Hashing**: `User.setPassword()` generates a per-user salt (`bcrypt.genSalt(12)`) and stores only `passwordHash` (`select: false` so it is never returned in queries by default).
- **JWT in `HttpOnly` Cookie**: On login/signup/OAuth callback, the server signs a JWT (`sub`, `role`, `email`) and stores it in cookie `nn_token` with `httpOnly: true` (blocks `document.cookie` XSS theft), `sameSite: 'lax'`, and `secure: true` in production HTTPS.
- **Local Development Cookie Note**: On `http://localhost`, browsers reject `Secure` cookies over plain HTTP, so `COOKIE_SECURE=false` is used locally and Vite proxies `/api` so frontend and backend share the same origin (`localhost:5173`).
- **GitHub OAuth Flow**:
  1. Browser visits `/api/auth/github` → server sets an `HttpOnly` CSRF `nn_oauth_state` cookie and redirects to GitHub.
  2. GitHub redirects to `/api/auth/github/callback?code=...&state=...`.
  3. Server verifies `state`, exchanges `code` for a GitHub access token server-side, fetches user profile + verified primary email, finds or creates the MongoDB `User`, and sets the `nn_token` cookie.
- **Role-Based Authorization**: Hiding buttons in React is only UX; every admin route (`POST/PUT/DELETE /api/events`, `GET /api/bookings/admin/all`) enforces `requireAuth` + `requireAdmin` on the server, returning `401` or `403` otherwise.

---

## 3. How Double-Booking / Overselling Is Prevented

If two users click seat `A1` at the exact same millisecond, a naive *"read event → check availableSeats → save"* approach has a race condition.

Neon Nights prevents this with an **atomic conditional MongoDB update** (`Event.findOneAndUpdate`):

```js
const updatedEvent = await Event.findOneAndUpdate(
  {
    _id: event._id,
    availableSeats: { $gte: selectedSeats.length },
    bookedSeats: { $nin: selectedSeats },
  },
  {
    $inc: { availableSeats: -selectedSeats.length },
    $push: { bookedSeats: { $each: selectedSeats } },
  },
  { new: true }
);
```

MongoDB executes single-document `findOneAndUpdate` atomically:
- Only **one** concurrent request can match `bookedSeats: { $nin: ['A1'] }` and `availableSeats >= qty`.
- The second concurrent request receives `null` and immediately gets `409 Conflict` (`"selected seats are no longer available"`).
- If creating the `Booking` document fails afterward, a compensating update rolls back the reserved seats.
- Booking history stores an `eventSnapshot` (`title`, `venue`, `dateTime`, `price`) so past tickets remain accurate even if an admin edits or deletes the event later.

---

## 4. Real-Time Flow (Node.js `EventEmitter` + Socket.IO)

1. A user confirms or cancels a booking via REST (`POST /api/bookings` or `PATCH /api/bookings/:id/cancel`).
2. `bookingController` updates MongoDB and emits `SEATS_UPDATED` and `BOOKING_CREATED` (or `BOOKING_CANCELLED`) on `bookingEmitter` (`EventEmitter`).
3. `socketHandler.js` listens to `bookingEmitter` and broadcasts:
   - `event:seatsUpdated` to Socket.IO room `event:<eventId>` and `lobby`.
   - `booking:notification` to connected clients for the Neon Lounge live feed.
4. Any browser viewing `/events/:id` receives `event:seatsUpdated`, immediately marks the booked seats as taken, updates `availableSeats`, and alerts the user if one of their hovered/selected seats was just claimed.

---

## 5. Email Handling (Honest Degradation)

- `emailService.js` checks `isEmailConfigured()` (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`).
- When configured, Nodemailer sends an HTML + plain-text ticket pass and stores `emailStatus.sent = true`.
- When not configured locally, the booking succeeds without crashing, sets `emailStatus.sent = false`, and reports the exact reason in the UI — never pretending an email was sent.
