import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    seats: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 10,
        message: 'Between 1 and 10 seats must be selected per booking.',
      },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
    },
    // Snapshot preserved so booking history remains intact even if event details change later
    eventSnapshot: {
      title: { type: String, required: true },
      category: { type: String, required: true },
      venue: { type: String, required: true },
      city: { type: String, default: 'Miami Beach' },
      dateTime: { type: Date, required: true },
      imageUrl: { type: String, required: true },
    },
    emailStatus: {
      sent: { type: Boolean, default: false },
      message: { type: String, default: 'Not attempted' },
      sentAt: { type: Date },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Booking = mongoose.model('Booking', bookingSchema);
