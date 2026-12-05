import crypto from 'crypto';
import { z } from 'zod';
import { Booking } from '../models/Booking.js';
import { Event, generateSeatLabels } from '../models/Event.js';
import { DOMAIN_EVENTS, bookingEmitter } from '../events/bookingEmitter.js';
import { sendBookingConfirmationEmail } from '../services/emailService.js';

export const createBookingSchema = z
  .object({
    eventId: z.string().min(1, 'Event ID is required'),
    seats: z
      .array(z.string().trim().min(2).max(6))
      .min(1, 'Select at least 1 seat')
      .max(10, 'Maximum 10 seats per booking')
      .optional(),
    quantity: z.coerce.number().int().min(1).max(10).optional(),
  })
  .refine((data) => (data.seats && data.seats.length > 0) || data.quantity, {
    message: 'Please select seats or specify a ticket quantity (1-10).',
  });

function generateBookingCode() {
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `NN-${code}`;
}

export async function createBooking(req, res, next) {
  try {
    const { eventId, seats: requestedSeats, quantity } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        error: { message: 'Event not found.' },
      });
    }

    const validLabels = generateSeatLabels(event.totalSeats, event.seatsPerRow);
    const validLabelSet = new Set(validLabels);

    let updatedEvent = null;
    let selectedSeats = [];

    if (requestedSeats && requestedSeats.length > 0) {
      // Deduplicate and normalize seat labels
      selectedSeats = [...new Set(requestedSeats.map((s) => s.toUpperCase()))];
      const invalidSeat = selectedSeats.find((s) => !validLabelSet.has(s));
      if (invalidSeat) {
        return res.status(400).json({
          success: false,
          error: { message: `Invalid seat label: ${invalidSeat}` },
        });
      }

      // Atomic conditional update prevents double-booking and overselling under concurrency
      updatedEvent = await Event.findOneAndUpdate(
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
    } else {
      // Quantity-based auto-assignment with atomic retry loop
      const qty = quantity;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const freshEvent = attempt === 0 ? event : await Event.findById(event._id);
        if (!freshEvent || freshEvent.availableSeats < qty) {
          break;
        }
        const bookedSet = new Set(freshEvent.bookedSeats);
        const freeSeats = validLabels.filter((label) => !bookedSet.has(label));
        if (freeSeats.length < qty) {
          break;
        }
        selectedSeats = freeSeats.slice(0, qty);

        updatedEvent = await Event.findOneAndUpdate(
          {
            _id: freshEvent._id,
            availableSeats: { $gte: qty },
            bookedSeats: { $nin: selectedSeats },
          },
          {
            $inc: { availableSeats: -qty },
            $push: { bookedSeats: { $each: selectedSeats } },
          },
          { new: true }
        );

        if (updatedEvent) break;
      }
    }

    if (!updatedEvent) {
      return res.status(409).json({
        success: false,
        error: {
          message:
            'Unable to complete booking: selected seats are no longer available or insufficient seats remain.',
        },
      });
    }

    const qtyBooked = selectedSeats.length;
    const totalAmount = Number((updatedEvent.price * qtyBooked).toFixed(2));

    let booking;
    try {
      booking = await Booking.create({
        bookingCode: generateBookingCode(),
        user: req.user._id,
        event: updatedEvent._id,
        seats: selectedSeats,
        quantity: qtyBooked,
        unitPrice: updatedEvent.price,
        totalAmount,
        status: 'confirmed',
        eventSnapshot: {
          title: updatedEvent.title,
          category: updatedEvent.category,
          venue: updatedEvent.venue,
          city: updatedEvent.city,
          dateTime: updatedEvent.dateTime,
          imageUrl: updatedEvent.imageUrl,
        },
      });
    } catch (createErr) {
      // Roll back seats atomically if creating the booking document fails
      await Event.findByIdAndUpdate(updatedEvent._id, {
        $inc: { availableSeats: qtyBooked },
        $pull: { bookedSeats: { $in: selectedSeats } },
      });
      throw createErr;
    }

    // Attempt email confirmation (honestly records whether SMTP is configured)
    const emailResult = await sendBookingConfirmationEmail({
      user: req.user,
      booking,
    });
    booking.emailStatus = emailResult;
    await booking.save();

    // Emit domain events -> Socket.IO handler broadcasts to connected clients
    bookingEmitter.emit(DOMAIN_EVENTS.SEATS_UPDATED, {
      eventId: updatedEvent._id.toString(),
      availableSeats: updatedEvent.availableSeats,
      totalSeats: updatedEvent.totalSeats,
      bookedSeats: updatedEvent.bookedSeats,
      lastAction: `${qtyBooked} ${qtyBooked === 1 ? 'seat' : 'seats'} booked`,
    });

    bookingEmitter.emit(DOMAIN_EVENTS.BOOKING_CREATED, {
      eventId: updatedEvent._id.toString(),
      eventTitle: updatedEvent.title,
      quantity: qtyBooked,
      seats: selectedSeats,
      availableSeats: updatedEvent.availableSeats,
      userName: req.user.name,
      timestamp: new Date().toISOString(),
    });

    return res.status(201).json({
      success: true,
      data: { booking },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('event', 'title dateTime venue availableSeats totalSeats');

    return res.json({
      success: true,
      data: { bookings },
    });
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate(
      'event',
      'title dateTime venue city category availableSeats totalSeats imageUrl'
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: { message: 'Booking not found.' },
      });
    }

    const isOwner = booking.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { message: 'You do not have permission to view this booking.' },
      });
    }

    return res.json({
      success: true,
      data: { booking },
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const existing = await Booking.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { message: 'Booking not found.' },
      });
    }

    const isOwner = existing.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { message: 'You do not have permission to cancel this booking.' },
      });
    }

    // Atomic state transition prevents double-cancellation releasing seats twice
    const booking = await Booking.findOneAndUpdate(
      { _id: existing._id, status: 'confirmed' },
      { status: 'cancelled' },
      { new: true }
    );

    if (!booking) {
      return res.status(400).json({
        success: false,
        error: { message: 'This booking is already cancelled.' },
      });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      booking.event,
      {
        $inc: { availableSeats: booking.quantity },
        $pull: { bookedSeats: { $in: booking.seats } },
      },
      { new: true }
    );

    if (updatedEvent) {
      bookingEmitter.emit(DOMAIN_EVENTS.SEATS_UPDATED, {
        eventId: updatedEvent._id.toString(),
        availableSeats: updatedEvent.availableSeats,
        totalSeats: updatedEvent.totalSeats,
        bookedSeats: updatedEvent.bookedSeats,
        lastAction: `${booking.quantity} ${booking.quantity === 1 ? 'seat' : 'seats'} released`,
      });

      bookingEmitter.emit(DOMAIN_EVENTS.BOOKING_CANCELLED, {
        eventId: updatedEvent._id.toString(),
        eventTitle: updatedEvent.title,
        quantity: booking.quantity,
        availableSeats: updatedEvent.availableSeats,
        timestamp: new Date().toISOString(),
      });
    }

    return res.json({
      success: true,
      data: { booking },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllBookingsAdmin(_req, res, next) {
  try {
    const bookings = await Booking.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('user', 'name email role');

    return res.json({
      success: true,
      data: { bookings },
    });
  } catch (err) {
    next(err);
  }
}
