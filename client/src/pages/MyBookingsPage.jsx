import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { api } from '../api/client';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadBookings = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.myBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Cancel this booking and release your seats?')) return;
    try {
      setBusyId(bookingId);
      const data = await api.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? data.booking : b))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <h1>My Bookings</h1>
          <p>View your digital passes, seat assignments, and booking statuses.</p>
        </div>
        <Link to="/events" className="btn btn-secondary btn-sm">
          Book Another Show
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div style={{ display: 'grid', gap: '16px' }}>
          {[1, 2].map((n) => (
            <div key={n} className="skeleton" style={{ height: '140px' }} />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="card" style={{ padding: '42px 24px', textAlign: 'center' }}>
          <Ticket size={32} style={{ color: 'var(--neon-cyan)', marginBottom: '10px' }} />
          <h3>No bookings yet</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '18px' }}>
            Explore tonight’s movies, concerts, and festivals to reserve your first pass.
          </p>
          <Link to="/events" className="btn btn-primary">
            Explore Shows
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {bookings.map((b) => {
            const snap = b.eventSnapshot;
            const dateStr = new Date(snap.dateTime).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            });

            return (
              <article
                key={b._id}
                className="card"
                style={{
                  padding: '20px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '16px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: '1 1 320px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <span className="mono badge badge-cyan">{b.bookingCode}</span>
                    <span
                      className={`badge ${
                        b.status === 'confirmed' ? 'badge-success' : 'badge-danger'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="badge badge-pink">{snap.category}</span>
                  </div>

                  <h3 style={{ fontSize: '1.2rem' }}>{snap.title}</h3>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '16px',
                      fontSize: '0.88rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={14} /> {dateStr}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <MapPin size={14} /> {snap.venue}
                    </span>
                    <span className="mono">Seats: {b.seats.join(', ')}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'right', marginRight: '8px' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {b.quantity} {b.quantity === 1 ? 'ticket' : 'tickets'}
                    </div>
                    <strong style={{ fontSize: '1.2rem', color: 'var(--sunset-gold)' }}>
                      ${Number(b.totalAmount).toFixed(2)}
                    </strong>
                  </div>

                  <Link to={`/bookings/${b._id}`} className="btn btn-secondary btn-sm">
                    View Pass
                  </Link>

                  {b.status === 'confirmed' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busyId === b._id}
                      onClick={() => handleCancel(b._id)}
                    >
                      <XCircle size={14} />
                      {busyId === b._id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
