import mongoose from 'mongoose';

export const EVENT_CATEGORIES = [
  'Movie',
  'Concert',
  'Theater',
  'Comedy',
  'Festival',
  'Nightlife',
];

export function generateSeatLabels(totalSeats, seatsPerRow = 8) {
  const labels = [];
  for (let i = 0; i < totalSeats; i += 1) {
    const rowIndex = Math.floor(i / seatsPerRow);
    const colNumber = (i % seatsPerRow) + 1;
    const rowLetter = String.fromCharCode(65 + rowIndex);
    labels.push(`${rowLetter}${colNumber}`);
  }
  return labels;
}

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    category: {
      type: String,
      required: true,
      enum: EVENT_CATEGORIES,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    city: {
      type: String,
      default: 'Miami Beach',
      trim: true,
      maxlength: 80,
    },
    dateTime: {
      type: Date,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      max: 10000,
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 4,
      max: 160,
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
    },
    seatsPerRow: {
      type: Number,
      default: 8,
      min: 4,
      max: 12,
    },
    bookedSeats: {
      type: [String],
      default: [],
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    tags: {
      type: [String],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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

eventSchema.index({ title: 'text', description: 'text', venue: 'text', category: 'text' });
eventSchema.index({ category: 1, dateTime: 1 });

export const Event = mongoose.model('Event', eventSchema);
