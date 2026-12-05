# Neon Nights — API & Real-Time Event Documentation

Base URL (local): `http://localhost:5000/api` (proxied via `http://localhost:5173/api` in Vite dev).

All responses follow a consistent JSON envelope:
- **Success**: `{ "success": true, "data": { ... } }`
- **Error**: `{ "success": false, "error": { "message": "...", "details": [...] } }`

---

## 1. Health Check

### `GET /api/health`
Checks server and MongoDB readiness plus enabled optional integrations.

**Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "service": "neon-nights-api",
    "database": "connected",
    "capabilities": {
      "githubOAuth": false,
      "emailConfigured": false
    },
    "timestamp": "2026-12-05T15:00:00.000Z"
  }
}
```

---

## 2. Authentication (`/api/auth`)

### `POST /api/auth/signup`
Registers a new normal user (`role: "user"`), hashes the password with `bcrypt`, and sets the `nn_token` HTTP-only cookie.

**Request**:
```json
{
  "name": "Alex Rivera",
  "email": "alex@example.com",
  "password": "StrongPassword123"
}
```
**Response (`201 Created`)**:
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "675...",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "role": "user"
    },
    "capabilities": { "githubOAuth": false, "emailConfigured": false }
  }
}
```

### `POST /api/auth/login`
Verifies email/password and sets the `nn_token` HTTP-only JWT cookie. Rate-limited (25 requests per 15 minutes per IP).

**Request**:
```json
{
  "email": "alex@example.com",
  "password": "StrongPassword123"
}
```

### `POST /api/auth/logout`
Clears the `nn_token` cookie.

### `GET /api/auth/me`
Returns the current authenticated user (or `user: null` if unauthenticated) and server capability flags.

### `GET /api/auth/session` *(Protected)*
Requires a valid JWT cookie/token; returns `401` if unauthenticated.

### `GET /api/auth/github` & `GET /api/auth/github/callback`
Starts GitHub OAuth 2.0 authorization with CSRF `state` verification and exchanges the callback code for a local JWT session cookie.

---

## 3. Events (`/api/events`)

### `GET /api/events`
Lists events with optional filtering and sorting.

**Query Parameters**:
- `q`: Search keyword across title, description, venue, city, category, tags
- `category`: `Movie | Concert | Theater | Comedy | Festival | Nightlife`
- `featured`: `true`
- `sort`: `date_asc | date_desc | price_asc | price_desc | seats_desc`
- `page`, `limit`

### `GET /api/events/:id`
Returns a single event document plus `seatLabels` (e.g. `["A1", "A2", ...]`).

### `POST /api/events` *(Admin Only)*
Creates a new event. Requires `requireAuth` + `requireAdmin`.

**Request**:
```json
{
  "title": "Laser Horizon Synth Night",
  "category": "Concert",
  "description": "Live analog synthesizers and laser visuals by the bay.",
  "venue": "Flamingo Neon Hall",
  "city": "Miami Beach",
  "dateTime": "2026-12-20T21:00:00.000Z",
  "price": 38,
  "totalSeats": 40,
  "seatsPerRow": 8,
  "imageUrl": "/posters/synthwave-live.svg",
  "featured": true
}
```

### `PUT /api/events/:id` *(Admin Only)*
Updates event fields. Prevents lowering `totalSeats` below `bookedSeats.length`.

### `DELETE /api/events/:id` *(Admin Only)*
Deletes an event and broadcasts `event:catalogUpdated` via Socket.IO.

---

## 4. Bookings (`/api/bookings`) *(All Protected)*

### `POST /api/bookings`
Creates a confirmed booking after atomically reserving seats on the `Event` document.

**Request**:
```json
{
  "eventId": "675...",
  "seats": ["A1", "A2"]
}
```
*(Or pass `"quantity": 2` to auto-assign the next 2 available seats.)*

**Response (`201 Created`)**:
```json
{
  "success": true,
  "data": {
    "booking": {
      "_id": "676...",
      "bookingCode": "NN-A4F91C",
      "seats": ["A1", "A2"],
      "quantity": 2,
      "unitPrice": 42,
      "totalAmount": 84,
      "status": "confirmed",
      "emailStatus": {
        "sent": false,
        "message": "Email delivery skipped: SMTP credentials are not configured in this environment."
      }
    }
  }
}
```
**Concurrency Error (`409 Conflict`)**: Returned when another user reserves any of the requested seats first or insufficient seats remain.

### `GET /api/bookings/my`
Lists all bookings belonging to the logged-in user, newest first.

### `GET /api/bookings/:id`
Returns a specific booking (owner or admin only).

### `PATCH /api/bookings/:id/cancel`
Atomically transitions a `confirmed` booking to `cancelled`, returns its seats to the event, and broadcasts `event:seatsUpdated` via Socket.IO.

### `GET /api/bookings/admin/all` *(Admin Only)*
Lists recent bookings across all users for the Admin Studio.

---

## 5. Socket.IO Real-Time Protocol

### Rooms
- `lobby`: Joined automatically on connection for global live feed and lobby chat.
- `event:<eventId>`: Joined when viewing an event page for targeted seat updates and viewer presence.

### Client → Server Events
| Event | Payload | Purpose |
|---|---|---|
| `event:join` | `eventId` (string) | Subscribe to live seat & presence updates for an event |
| `event:leave` | `eventId` (string) | Leave an event room when navigating away |
| `chat:send` | `{ eventId?, text, senderName? }` | Post a message to the event room or `lobby` |

### Server → Client Events
| Event | Payload | Purpose |
|---|---|---|
| `event:seatsUpdated` | `{ eventId, availableSeats, totalSeats, bookedSeats, lastAction }` | Sync seat map and counts without reloading |
| `booking:notification` | `{ id, type, message, eventId, eventTitle, availableSeats, timestamp }` | Live toast/feed entry for bookings and cancellations |
| `event:catalogUpdated` | `{ action, eventId, event? }` | Notify browse views when admin adds, edits, or deletes a show |
| `presence:count` | `{ eventId, viewers }` | Show how many users are currently viewing the event |
| `chat:history` | `{ room, messages }` | Deliver recent Neon Lounge messages upon joining a room |
| `chat:message` | `{ id, room, senderName, role, text, timestamp }` | Broadcast a new Neon Lounge chat message |
