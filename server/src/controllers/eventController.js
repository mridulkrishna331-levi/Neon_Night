import { z } from 'zod';
import {
  EVENT_CATEGORIES,
  Event,
  generateSeatLabels,
} from '../models/Event.js';
import { DOMAIN_EVENTS, bookingEmitter } from '../events/bookingEmitter.js';

export const eventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  category: z.enum(EVENT_CATEGORIES),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  venue: z.string().trim().min(2, 'Venue is required').max(120),
  city: z.string().trim().min(2).max(80).optional().default('Miami Beach'),
  dateTime: z.coerce.date({ invalid_type_error: 'Please enter a valid date and time' }),
  price: z.coerce.number().min(0, 'Price cannot be negative').max(10000),
  totalSeats: z.coerce
    .number()
    .int()
    .min(4, 'Minimum 4 seats required')
    .max(160, 'Maximum 160 seats allowed'),
  seatsPerRow: z.coerce.number().int().min(4).max(12).optional().default(8),
  imageUrl: z
    .string()
    .trim()
    .min(1, 'Poster image path or URL is required')
    .refine(
      (val) => val.startsWith('/') || val.startsWith('http://') || val.startsWith('https://'),
      'Image URL must start with /, http://, or https://'
    ),
  featured: z.coerce.boolean().optional().default(false),
  tags: z.array(z.string().trim().max(30)).max(8).optional().default([]),
});

export const updateEventSchema = eventSchema.partial();

export async function listEvents(req, res, next) {
  try {
    const {
      q = '',
      category = '',
      featured = '',
      sort = 'date_asc',
      page = '1',
      limit = '24',
    } = req.query;

    const filter = {};

    if (q && String(q).trim()) {
      const escaped = String(q)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { venue: regex },
        { city: regex },
        { category: regex },
        { tags: regex },
      ];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    const sortMap = {
      date_asc: { dateTime: 1 },
      date_desc: { dateTime: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      seats_desc: { availableSeats: -1 },
    };
    const sortOrder = sortMap[sort] || sortMap.date_asc;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [events, total] = await Promise.all([
      Event.find(filter).sort(sortOrder).skip(skip).limit(limitNum),
      Event.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: {
        events,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum),
        },
        categories: EVENT_CATEGORIES,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getEventById(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        error: { message: 'Event not found.' },
      });
    }

    return res.json({
      success: true,
      data: {
        event,
        seatLabels: generateSeatLabels(event.totalSeats, event.seatsPerRow),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createEvent(req, res, next) {
  try {
    const payload = req.body;
    const event = await Event.create({
      ...payload,
      availableSeats: payload.totalSeats,
      bookedSeats: [],
      createdBy: req.user._id,
    });

    bookingEmitter.emit(DOMAIN_EVENTS.EVENT_CATALOG_UPDATED, {
      action: 'created',
      eventId: event._id.toString(),
      event: event.toJSON(),
    });

    return res.status(201).json({
      success: true,
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        error: { message: 'Event not found.' },
      });
    }

    const updates = { ...req.body };

    if (typeof updates.totalSeats === 'number') {
      const bookedCount = event.bookedSeats.length;
      if (updates.totalSeats < bookedCount) {
        return res.status(400).json({
          success: false,
          error: {
            message: `Cannot reduce total seats below ${bookedCount} because ${bookedCount} seats are already booked.`,
          },
        });
      }
      updates.availableSeats = updates.totalSeats - bookedCount;
    }

    Object.assign(event, updates);
    await event.save();

    bookingEmitter.emit(DOMAIN_EVENTS.EVENT_CATALOG_UPDATED, {
      action: 'updated',
      eventId: event._id.toString(),
      event: event.toJSON(),
    });

    bookingEmitter.emit(DOMAIN_EVENTS.SEATS_UPDATED, {
      eventId: event._id.toString(),
      availableSeats: event.availableSeats,
      totalSeats: event.totalSeats,
      bookedSeats: event.bookedSeats,
      lastAction: 'Event updated by admin',
    });

    return res.json({
      success: true,
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteEvent(req, res, next) {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        error: { message: 'Event not found.' },
      });
    }

    bookingEmitter.emit(DOMAIN_EVENTS.EVENT_CATALOG_UPDATED, {
      action: 'deleted',
      eventId: event._id.toString(),
    });

    return res.json({
      success: true,
      data: { message: 'Event deleted successfully.' },
    });
  } catch (err) {
    next(err);
  }
}
