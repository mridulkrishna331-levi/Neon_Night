import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { env, isOriginAllowed } from '../config/env.js';
import { User } from '../models/User.js';
import { DOMAIN_EVENTS, bookingEmitter } from '../events/bookingEmitter.js';
import { AUTH_COOKIE_NAME } from '../middleware/auth.js';

const MAX_RECENT_MESSAGES = 20;
const recentChatByRoom = new Map();

function pushChatMessage(room, message) {
  const list = recentChatByRoom.get(room) || [];
  list.push(message);
  if (list.length > MAX_RECENT_MESSAGES) {
    list.shift();
  }
  recentChatByRoom.set(room, list);
}

function parseCookies(cookieHeader = '') {
  return cookieHeader.split(';').reduce((acc, part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      acc[key] = val;
    }
    return acc;
  }, {});
}

export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Socket CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    },
  });

  // Optional socket auth middleware to attach verified user identity if cookie is present
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie || '');
      const token = cookies[AUTH_COOKIE_NAME];
      if (token) {
        const decoded = jwt.verify(token, env.jwtSecret);
        const user = await User.findById(decoded.sub);
        if (user) {
          socket.data.user = {
            id: user._id.toString(),
            name: user.name,
            role: user.role,
          };
        }
      }
    } catch {
      // Allow anonymous spectators in public event rooms and lobby
    }
    next();
  });

  const emitViewerCount = (eventId) => {
    const room = `event:${eventId}`;
    const size = io.sockets.adapter.rooms.get(room)?.size || 0;
    io.to(room).emit('presence:count', { eventId, viewers: size });
  };

  io.on('connection', (socket) => {
    socket.join('lobby');
    socket.emit('chat:history', {
      room: 'lobby',
      messages: recentChatByRoom.get('lobby') || [],
    });

    socket.on('event:join', (eventId) => {
      if (typeof eventId !== 'string' || !eventId.trim()) return;
      const cleanId = eventId.trim();
      const room = `event:${cleanId}`;
      socket.join(room);
      emitViewerCount(cleanId);
      socket.emit('chat:history', {
        room,
        messages: recentChatByRoom.get(room) || [],
      });
    });

    socket.on('event:leave', (eventId) => {
      if (typeof eventId !== 'string' || !eventId.trim()) return;
      const cleanId = eventId.trim();
      const room = `event:${cleanId}`;
      socket.leave(room);
      emitViewerCount(cleanId);
    });

    socket.on('chat:send', (payload = {}) => {
      const rawText = typeof payload.text === 'string' ? payload.text.trim() : '';
      if (!rawText || rawText.length > 240) {
        socket.emit('socket:error', {
          message: 'Message must be between 1 and 240 characters.',
        });
        return;
      }

      const eventId =
        typeof payload.eventId === 'string' && payload.eventId.trim()
          ? payload.eventId.trim()
          : null;
      const room = eventId ? `event:${eventId}` : 'lobby';

      const senderName =
        socket.data.user?.name ||
        (typeof payload.senderName === 'string' && payload.senderName.trim().slice(0, 30)) ||
        'Miami Guest';

      const msg = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        room,
        eventId,
        senderName,
        role: socket.data.user?.role || 'guest',
        text: rawText,
        timestamp: new Date().toISOString(),
      };

      pushChatMessage(room, msg);
      io.to(room).emit('chat:message', msg);
    });

    socket.on('disconnecting', () => {
      for (const room of socket.rooms) {
        if (room.startsWith('event:')) {
          const eventId = room.slice(6);
          setTimeout(() => emitViewerCount(eventId), 20);
        }
      }
    });
  });

  // Subscribe to domain EventEmitter events and broadcast via Socket.IO
  bookingEmitter.on(DOMAIN_EVENTS.SEATS_UPDATED, (payload) => {
    io.to(`event:${payload.eventId}`).emit('event:seatsUpdated', payload);
    io.to('lobby').emit('event:seatsUpdated', payload);
  });

  bookingEmitter.on(DOMAIN_EVENTS.BOOKING_CREATED, (payload) => {
    const notification = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'booking:created',
      message: `${payload.quantity} ${payload.quantity === 1 ? 'ticket' : 'tickets'} booked for ${payload.eventTitle}`,
      eventId: payload.eventId,
      eventTitle: payload.eventTitle,
      availableSeats: payload.availableSeats,
      timestamp: payload.timestamp,
    };
    io.to('lobby').emit('booking:notification', notification);
    io.to(`event:${payload.eventId}`).emit('booking:notification', notification);
  });

  bookingEmitter.on(DOMAIN_EVENTS.BOOKING_CANCELLED, (payload) => {
    const notification = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'booking:cancelled',
      message: `${payload.quantity} ${payload.quantity === 1 ? 'seat' : 'seats'} just opened up for ${payload.eventTitle}`,
      eventId: payload.eventId,
      eventTitle: payload.eventTitle,
      availableSeats: payload.availableSeats,
      timestamp: payload.timestamp,
    };
    io.to('lobby').emit('booking:notification', notification);
    io.to(`event:${payload.eventId}`).emit('booking:notification', notification);
  });

  bookingEmitter.on(DOMAIN_EVENTS.EVENT_CATALOG_UPDATED, (payload) => {
    io.to('lobby').emit('event:catalogUpdated', payload);
  });

  return io;
}
