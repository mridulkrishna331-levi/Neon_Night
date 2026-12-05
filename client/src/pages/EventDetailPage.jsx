import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  MapPin,
  Radio,
  Ticket,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { SeatMapSelector } from '../components/SeatMapSelector';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import './EventDetailPage.css';

export function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { joinEventRoom, leaveEventRoom, subscribe, status: socketStatus } = useSocket();

  const [event, setEvent] = useState(null);
  const [seatLabels, setSeatLabels] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [viewers, setViewers] = useState(1);
  const [liveNotice, setLiveNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadEvent() {
      try {
        setLoading(true);
        setError('');
        const data = await api.getEvent(id);
        if (active) {
          setEvent(data.event);
          setSeatLabels(data.seatLabels || []);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadEvent();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!id) return undefined;
    joinEventRoom(id);

    const unsubSeats = subscribe('event:seatsUpdated', (payload) => {
      if (payload.eventId !== id) return;
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              availableSeats: payload.availableSeats,
              totalSeats: payload.totalSeats,
              bookedSeats: payload.bookedSeats,
            }
          : prev
      );

      // Remove any seat from the current selection if another user just booked it
      const newlyBookedSet = new Set(payload.bookedSeats || []);
      setSelectedSeats((prevSelected) => {
        const conflicted = prevSelected.filter((seat) => newlyBookedSet.has(seat));
        if (conflicted.length > 0) {
          setLiveNotice(
            `Live update: Seat${conflicted.length > 1 ? 's' : ''} ${conflicted.join(
              ', '
            )} ${conflicted.length > 1 ? 'were' : 'was'} just reserved by another guest.`
          );
          return prevSelected.filter((seat) => !newlyBookedSet.has(seat));
        }
        return prevSelected;
      });
    });

    const unsubPresence = subscribe('presence:count', (payload) => {
      if (payload.eventId === id) {
        setViewers(payload.viewers || 1);
      }
    });

    return () => {
      unsubSeats();
      unsubPresence();
      leaveEventRoom(id);
    };
  }, [id, joinEventRoom, leaveEventRoom, subscribe]);

  const handleConfirmBooking = async () => {
    if (selectedSeats.length === 0) {
      setError('Please select at least 1 seat before confirming.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const data = await api.createBooking({
        eventId: event._id,
        seats: selectedSeats,
      });
      navigate(`/bookings/${data.booking._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-section">
        <div className="skeleton" style={{ height: '420px' }} />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container page-section">
        <div className="alert alert-error">{error || 'Event could not be found.'}</div>
        <Link to="/events" className="btn btn-ghost" style={{ marginTop: '14px' }}>
          <ArrowLeft size={16} /> Back to Shows
        </Link>
      </div>
    );
  }

  const totalAmount = (selectedSeats.length * event.price).toFixed(2);
  const formattedDate = new Date(event.dateTime).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className="container page-section">
      <Link to="/events" className="btn btn-ghost btn-sm" style={{ marginBottom: '18px' }}>
        <ArrowLeft size={15} /> Back to Browse
      </Link>

      <div className="detail-layout">
        <div className="detail-main">
          <div className="detail-hero card">
            <img src={event.imageUrl} alt={event.title} className="detail-poster" />
            <div className="detail-info">
              <div className="detail-badges">
                <span className="badge badge-cyan">{event.category}</span>
                {event.featured && <span className="badge badge-pink">Featured</span>}
                <span className="badge badge-amber">
                  <Eye size={12} /> {viewers} viewing
                </span>
              </div>

              <h1>{event.title}</h1>
              <p className="detail-desc">{event.description}</p>

              <div className="detail-meta-grid">
                <div>
                  <span className="meta-label">
                    <Calendar size={14} /> Date & Time
                  </span>
                  <strong>{formattedDate}</strong>
                </div>
                <div>
                  <span className="meta-label">
                    <MapPin size={14} /> Venue
                  </span>
                  <strong>
                    {event.venue}, {event.city}
                  </strong>
                </div>
                <div>
                  <span className="meta-label">
                    <Users size={14} /> Live Availability
                  </span>
                  <strong className={event.availableSeats > 0 ? 'text-success' : 'text-danger'}>
                    {event.availableSeats} / {event.totalSeats} seats available
                  </strong>
                </div>
                <div>
                  <span className="meta-label">
                    <Ticket size={14} /> Ticket Price
                  </span>
                  <strong>${Number(event.price).toFixed(2)} / seat</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="card detail-seat-card">
            <div className="seat-card-header">
              <div>
                <h2>Select Your Seats</h2>
                <p>Click available seats on the chart or use quick pick.</p>
              </div>
              <span className="socket-sync-tag">
                <Radio size={14} />
                {socketStatus === 'connected'
                  ? 'Live seat sync active'
                  : `Sync: ${socketStatus}`}
              </span>
            </div>

            {liveNotice && (
              <div className="alert alert-info" role="status">
                {liveNotice}
              </div>
            )}

            <SeatMapSelector
              seatLabels={seatLabels}
              seatsPerRow={event.seatsPerRow || 8}
              bookedSeats={event.bookedSeats || []}
              selectedSeats={selectedSeats}
              onChange={setSelectedSeats}
            />
          </div>
        </div>

        <aside className="detail-sidebar">
          <div className="card booking-summary">
            <h2>Booking Summary</h2>

            <div className="summary-row">
              <span>Show</span>
              <strong>{event.title}</strong>
            </div>
            <div className="summary-row">
              <span>Selected Seats</span>
              <strong className="mono">
                {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None yet'}
              </strong>
            </div>
            <div className="summary-row">
              <span>Quantity</span>
              <strong>{selectedSeats.length}</strong>
            </div>
            <div className="summary-row">
              <span>Unit Price</span>
              <strong>${Number(event.price).toFixed(2)}</strong>
            </div>

            <div className="summary-total">
              <span>Total</span>
              <strong>${totalAmount}</strong>
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            {event.availableSeats <= 0 ? (
              <div className="alert alert-error">This event is currently sold out.</div>
            ) : isAuthenticated ? (
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={submitting || selectedSeats.length === 0}
                onClick={handleConfirmBooking}
              >
                <CheckCircle2 size={18} />
                {submitting ? 'Locking Seats...' : 'Confirm & Book Tickets'}
              </button>
            ) : (
              <div className="summary-auth-box">
                <p>Sign in or create a free account to lock in your selected seats.</p>
                <Link
                  to={`/auth/login?redirect=${encodeURIComponent(`/events/${event._id}`)}`}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  Log in to Book
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
