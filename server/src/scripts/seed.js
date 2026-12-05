import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { Event } from '../models/Event.js';

function daysFromNow(days, hour = 20, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

const SAMPLE_EVENTS = [
  {
    title: 'Midnight Horizon: 35mm Sunset Drive-In',
    category: 'Movie',
    description:
      'Experience a double feature of classic 1980s neon-noir cinema projected onto a towering waterfront screen. Includes FM stereo audio tuning, retro snack bar service, and open-air lounge seating beneath the Miami skyline.',
    venue: 'Biscayne Sunset Drive-In',
    city: 'Miami Beach',
    dateTime: daysFromNow(2, 21, 0),
    price: 18,
    totalSeats: 40,
    seatsPerRow: 8,
    bookedSeats: ['A3', 'A4', 'B5', 'B6'],
    imageUrl: '/posters/sunset-drivein.svg',
    featured: true,
    tags: ['35mm', 'Drive-In', 'Double Feature'],
  },
  {
    title: 'Electric Palm: Synthwave Live Session',
    category: 'Concert',
    description:
      'Analog synthesizers, soaring saxophone solos, and a synchronized laser horizon light show. Featuring three live electronic acts performing original retro-futuristic scores on vintage hardware.',
    venue: 'Flamingo Neon Hall',
    city: 'Miami',
    dateTime: daysFromNow(4, 21, 30),
    price: 42,
    totalSeats: 48,
    seatsPerRow: 8,
    bookedSeats: ['A1', 'A2', 'A3', 'B1', 'B2', 'C4', 'C5'],
    imageUrl: '/posters/synthwave-live.svg',
    featured: true,
    tags: ['Live Synth', 'Laser Show', '18+'],
  },
  {
    title: 'Ocean Drive Jazz & Brass Nocturne',
    category: 'Nightlife',
    description:
      'A velvet-lit rooftop evening pairing coastal jazz fusion with shimmering electric keys. Limited-capacity cocktail terrace seating overlooking the Atlantic waves.',
    venue: 'Art Deco Rooftop Lounge',
    city: 'South Beach',
    dateTime: daysFromNow(5, 22, 0),
    price: 35,
    totalSeats: 32,
    seatsPerRow: 8,
    bookedSeats: ['A4', 'A5'],
    imageUrl: '/posters/ocean-jazz.svg',
    featured: true,
    tags: ['Rooftop', 'Live Jazz', 'Cocktail Lounge'],
  },
  {
    title: 'Chrome Runners: Retro Sci-Fi Marathon',
    category: 'Movie',
    description:
      'Three iconic cyberpunk and synth-scored sci-fi films screened back-to-back in crystal-clear 4K laser projection with a 15-minute synth arcade intermission.',
    venue: 'Starlight IMAX Dome',
    city: 'Coral Gables',
    dateTime: daysFromNow(6, 19, 30),
    price: 24,
    totalSeats: 40,
    seatsPerRow: 8,
    bookedSeats: ['C3', 'C4', 'C5', 'D3', 'D4'],
    imageUrl: '/posters/chrome-runners.svg',
    featured: false,
    tags: ['4K Laser', 'Marathon', 'Sci-Fi'],
  },
  {
    title: 'Pastel Punchlines: Late Night Stand-Up',
    category: 'Comedy',
    description:
      'Five national headliners bring sharp observational comedy to South Beach’s intimate neon showroom. Fast-paced sets, zero filler, and classic 80s lounge vibes.',
    venue: 'Velvet Flamingo Comedy Club',
    city: 'Miami Beach',
    dateTime: daysFromNow(3, 20, 30),
    price: 28,
    totalSeats: 32,
    seatsPerRow: 8,
    bookedSeats: ['A1', 'A2', 'B4'],
    imageUrl: '/posters/pastel-comedy.svg',
    featured: false,
    tags: ['Stand-Up', '21+', 'Headliners'],
  },
  {
    title: 'Mirage on 5th: Neon Stage Drama',
    category: 'Theater',
    description:
      'A stylized original stage play set in a 1986 coastal radio station during a tropical storm. Celebrated for its atmospheric lighting design and live Foley soundscapes.',
    venue: 'Colony Deco Playhouse',
    city: 'Miami Beach',
    dateTime: daysFromNow(8, 19, 0),
    price: 48,
    totalSeats: 40,
    seatsPerRow: 8,
    bookedSeats: ['B2', 'B3'],
    imageUrl: '/posters/mirage-theater.svg',
    featured: false,
    tags: ['Original Play', 'Live Score', 'Stage'],
  },
  {
    title: 'Starlight Arcade & Chiptune Fest',
    category: 'Festival',
    description:
      'Over 60 restored 1980s arcade cabinets set on free play alongside live chiptune performers, vinyl booths, and coastal food trucks under glowing palm trees.',
    venue: 'Wynwood Neon Pier',
    city: 'Miami',
    dateTime: daysFromNow(10, 17, 0),
    price: 30,
    totalSeats: 64,
    seatsPerRow: 8,
    bookedSeats: ['A1', 'A2', 'A3', 'A4', 'B1', 'B2'],
    imageUrl: '/posters/arcade-fest.svg',
    featured: true,
    tags: ['Arcade', 'Festival', 'All Ages'],
  },
  {
    title: 'Twilight Mirage: Acoustic Sunset Set',
    category: 'Concert',
    description:
      'An intimate golden-hour performance blending dreamy electric guitar, analog tape loops, and sunset projections right beside the bay.',
    venue: 'Key Biscayne Bayfront Stage',
    city: 'Key Biscayne',
    dateTime: daysFromNow(12, 18, 30),
    price: 32,
    totalSeats: 32,
    seatsPerRow: 8,
    bookedSeats: [],
    imageUrl: '/posters/twilight-acoustic.svg',
    featured: false,
    tags: ['Sunset', 'Bayfront', 'Indie Synth'],
  },
];

async function seed() {
  try {
    await connectDatabase();

    let inserted = 0;
    let skipped = 0;

    for (const item of SAMPLE_EVENTS) {
      const exists = await Event.findOne({ title: item.title });
      if (exists) {
        skipped += 1;
        continue;
      }

      const availableSeats = item.totalSeats - item.bookedSeats.length;
      await Event.create({
        ...item,
        availableSeats,
      });
      inserted += 1;
    }

    console.log(`[seed] Completed. Inserted: ${inserted}, Skipped existing: ${skipped}`);
  } catch (err) {
    console.error('[seed] Failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
