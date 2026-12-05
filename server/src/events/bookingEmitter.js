import { EventEmitter } from 'events';

/**
 * Central domain EventEmitter for Neon Nights.
 * Decouples HTTP controllers from Socket.IO broadcasts and side-effect listeners,
 * making real-time event flows clean, modular, and easy to explain.
 */
class NeonEventBus extends EventEmitter {}

export const bookingEmitter = new NeonEventBus();

export const DOMAIN_EVENTS = {
  SEATS_UPDATED: 'seats:updated',
  BOOKING_CREATED: 'booking:created',
  BOOKING_CANCELLED: 'booking:cancelled',
  EVENT_CATALOG_UPDATED: 'event:catalogUpdated',
};
