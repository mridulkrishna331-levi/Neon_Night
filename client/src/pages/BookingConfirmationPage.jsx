import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Mail, MapPin, Ticket } from 'lucide-react';
import { api } from '../api/client';
import './BookingConfirmationPage.css';

export function BookingConfirmationPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const data = await api.getBooking(id);
        if (active) setBooking(data.booking);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container page-section">
        <div className="skeleton" style={{ height: '320px', maxWidth: '680px', margin: '0 auto' }} />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="container page-section">
        <div className="alert alert-error">{error || 'Booking not found.'}</div>
        <Link to="/my-bookings" className="btn btn-ghost" style={{ marginTop: '14px' }}>
          Go to My Bookings
        </Link>
      </div>
    );
  }

  const snap = booking.eventSnapshot;
  const formattedDate = new Date(snap.dateTime).toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  return (
    <div className="container page-section">
      <div className="ticket-wrapper">
        <div className="ticket-banner">
          <CheckCircle2 size={28} className="ticket-check" />
          <div>
            <h1>
              {booking.status === 'cancelled' ? 'Booking Cancelled' : 'Your Pass is Confirmed!'}
            </h1>
            <p>
              Present booking code <strong className="mono">{booking.bookingCode}</strong> at venue
              check-in.
            </p>
          </div>
        </div>

        <div className="card ticket-pass">
          <div className="ticket-pass-main">
            <div className="ticket-top-row">
              <span className="badge badge-cyan">{snap.category}</span>
              <span
                className={`badge ${
                  booking.status === 'confirmed' ? 'badge-success' : 'badge-danger'
                }`}
              >
                {booking.status}
              </span>
            </div>

            <h2>{snap.title}</h2>

            <div className="ticket-details-grid">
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
                  {snap.venue}, {snap.city}
                </strong>
              </div>
              <div>
                <span className="meta-label">
                  <Ticket size={14} /> Seats ({booking.quantity})
                </span>
                <strong className="mono">{booking.seats.join(', ')}</strong>
              </div>
              <div>
                <span className="meta-label">Total Paid</span>
                <strong className="ticket-total">${Number(booking.totalAmount).toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <div className="ticket-stub">
            <span className="ticket-stub-label">ADMIT {booking.quantity}</span>
            <div className="ticket-code-box mono">{booking.bookingCode}</div>
            <svg viewBox="0 0 120 34" className="ticket-barcode" aria-hidden="true">
              <rect x="4" y="2" width="4" height="30" fill="#00f0ff" />
              <rect x="12" y="2" width="2" height="30" fill="#ff2e93" />
              <rect x="18" y="2" width="6" height="30" fill="#ffffff" />
              <rect x="28" y="2" width="3" height="30" fill="#00f0ff" />
              <rect x="35" y="2" width="5" height="30" fill="#ffffff" />
              <rect x="44" y="2" width="2" height="30" fill="#ff2e93" />
              <rect x="50" y="2" width="7" height="30" fill="#ffffff" />
              <rect x="61" y="2" width="3" height="30" fill="#00f0ff" />
              <rect x="68" y="2" width="5" height="30" fill="#ffffff" />
              <rect x="77" y="2" width="2" height="30" fill="#ff2e93" />
              <rect x="83" y="2" width="6" height="30" fill="#ffffff" />
              <rect x="93" y="2" width="4" height="30" fill="#00f0ff" />
              <rect x="101" y="2" width="2" height="30" fill="#ffffff" />
              <rect x="107" y="2" width="7" height="30" fill="#ff2e93" />
            </svg>
          </div>
        </div>

        <div
          className={`alert ${booking.emailStatus?.sent ? 'alert-success' : 'alert-info'}`}
          style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
        >
          <Mail size={18} style={{ flexShrink: 0 }} />
          <span>
            <strong>Email Status:</strong>{' '}
            {booking.emailStatus?.message ||
              'SMTP email delivery is not configured in this environment.'}
          </span>
        </div>

        <div className="ticket-actions">
          <Link to="/my-bookings" className="btn btn-primary">
            View My Bookings
          </Link>
          <Link to="/events" className="btn btn-secondary">
            Browse More Shows
          </Link>
        </div>
      </div>
    </div>
  );
}
