import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Film, Music, Radio, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { useSocket } from '../context/SocketContext';
import './HomePage.css';

const CATEGORY_LINKS = [
  { name: 'Movie', label: 'Drive-In & IMAX', icon: Film },
  { name: 'Concert', label: 'Synthwave Live', icon: Music },
  { name: 'Nightlife', label: 'Rooftop Lounge', icon: Sparkles },
  { name: 'Comedy', label: 'Late Night Stand-Up', icon: Ticket },
  { name: 'Festival', label: 'Arcade & Street Fests', icon: Radio },
];

export function HomePage() {
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { subscribe } = useSocket();

  useEffect(() => {
    let active = true;
    async function loadFeatured() {
      try {
        setLoading(true);
        const data = await api.listEvents({ featured: 'true', limit: 6 });
        if (active) {
          setFeaturedEvents(data.events || []);
          setError('');
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsubSeats = subscribe('event:seatsUpdated', ({ eventId, availableSeats }) => {
      setFeaturedEvents((prev) =>
        prev.map((ev) => (ev._id === eventId ? { ...ev, availableSeats } : ev))
      );
    });
    return () => unsubSeats();
  }, [subscribe]);

  return (
    <div>
      <section className="hero retro-grid-bg">
        <div className="container hero-grid">
          <div className="hero-content">
            <span className="badge badge-pink">
              <Sparkles size={13} /> Miami Sunset Season
            </span>
            <h1 className="hero-title">
              Catch the city’s best <span className="text-gradient">after-dark shows</span> and
              screenings.
            </h1>
            <p className="hero-subtitle">
              Reserve real-time seats for 35mm drive-in movies, live analog synth concerts,
              rooftop jazz, and retro arcade festivals — with instant digital passes.
            </p>
            <div className="hero-actions">
              <Link to="/events" className="btn btn-primary">
                Explore All Shows <ArrowRight size={17} />
              </Link>
              <Link to="/auth/signup" className="btn btn-secondary">
                Create Free Account
              </Link>
            </div>
          </div>

          <div className="hero-visual card" aria-hidden="true">
            <div className="hero-sunset-orb" />
            <div className="hero-pass-preview">
              <div className="hero-pass-top">
                <span className="mono">PASS // 1986-MIA</span>
                <span className="badge badge-cyan">Live Seats</span>
              </div>
              <h3>Neon Nights Box Office</h3>
              <p>Real-time seat selection · Instant digital passes · Verified venues</p>
              <div className="hero-pass-stats">
                <div>
                  <strong>Instant</strong>
                  <span>E-Tickets</span>
                </div>
                <div>
                  <strong>Live</strong>
                  <span>Seat Map</span>
                </div>
                <div>
                  <strong>Verified</strong>
                  <span>Venues</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container page-section">
        <div className="section-header">
          <div>
            <h2>Browse by Vibe</h2>
            <p>Jump straight into tonight’s featured categories.</p>
          </div>
          <Link to="/events" className="btn btn-ghost btn-sm">
            Full Schedule <ArrowRight size={15} />
          </Link>
        </div>

        <div className="category-strip">
          {CATEGORY_LINKS.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/events?category=${encodeURIComponent(cat.name)}`}
                className="category-tile card"
              >
                <span className="category-icon">
                  <Icon size={20} />
                </span>
                <strong>{cat.name}</strong>
                <span>{cat.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="section-header" style={{ marginTop: '48px' }}>
          <div>
            <h2>Featured Tonight</h2>
            <p>Handpicked events and screenings with live seat counts.</p>
          </div>
          <Link to="/events" className="btn btn-secondary btn-sm">
            View All Events
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="events-grid">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton" style={{ height: '340px' }} />
            ))}
          </div>
        ) : featuredEvents.length === 0 ? (
          <div className="card" style={{ padding: '32px', textAlign: 'center' }}>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              No featured events yet. Browse all events or seed sample events to get started.
            </p>
          </div>
        ) : (
          <div className="events-grid">
            {featuredEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}

        <div className="highlights-grid">
          <div className="card highlight-box">
            <Radio size={22} className="highlight-cyan" />
            <h3>Live Seat Availability</h3>
            <p>
              Watch available seats update in real time as guests book or release tickets—no page
              refresh needed.
            </p>
          </div>
          <div className="card highlight-box">
            <ShieldCheck size={22} className="highlight-pink" />
            <h3>Guaranteed Seat Locking</h3>
            <p>
              Once you confirm your seats, they are reserved exclusively for you with zero
              double-booking.
            </p>
          </div>
          <div className="card highlight-box">
            <Ticket size={22} className="highlight-gold" />
            <h3>Instant Digital Passes</h3>
            <p>
              Every confirmed booking generates a permanent ticket code and updates your My Bookings
              history.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
