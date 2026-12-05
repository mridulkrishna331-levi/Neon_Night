import { useEffect, useState } from 'react';
import { Edit3, Plus, ShieldCheck, Ticket, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import './AdminDashboardPage.css';

const CATEGORIES = ['Movie', 'Concert', 'Theater', 'Comedy', 'Festival', 'Nightlife'];

const POSTER_PRESETS = [
  { label: 'Sunset Drive-In', value: '/posters/sunset-drivein.svg' },
  { label: 'Synthwave Live', value: '/posters/synthwave-live.svg' },
  { label: 'Ocean Jazz', value: '/posters/ocean-jazz.svg' },
  { label: 'Chrome Runners', value: '/posters/chrome-runners.svg' },
  { label: 'Pastel Comedy', value: '/posters/pastel-comedy.svg' },
  { label: 'Mirage Theater', value: '/posters/mirage-theater.svg' },
  { label: 'Arcade Fest', value: '/posters/arcade-fest.svg' },
  { label: 'Twilight Acoustic', value: '/posters/twilight-acoustic.svg' },
];

function toDatetimeLocalValue(dateVal) {
  const d = dateVal ? new Date(dateVal) : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

const EMPTY_FORM = {
  title: '',
  category: 'Concert',
  venue: '',
  city: 'Miami Beach',
  dateTime: toDatetimeLocalValue(),
  price: 30,
  totalSeats: 32,
  seatsPerRow: 8,
  imageUrl: '/posters/synthwave-live.svg',
  description: '',
  featured: false,
};

export function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('events'); // events | bookings
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [evData, bkData] = await Promise.all([
        api.listEvents({ limit: 50 }),
        api.adminAllBookings(),
      ]);
      setEvents(evData.events || []);
      setBookings(bkData.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, dateTime: toDatetimeLocalValue() });
    setFormOpen(true);
    setNotice('');
  };

  const openEditForm = (ev) => {
    setEditingId(ev._id);
    setForm({
      title: ev.title,
      category: ev.category,
      venue: ev.venue,
      city: ev.city || 'Miami Beach',
      dateTime: toDatetimeLocalValue(ev.dateTime),
      price: ev.price,
      totalSeats: ev.totalSeats,
      seatsPerRow: ev.seatsPerRow || 8,
      imageUrl: ev.imageUrl,
      description: ev.description,
      featured: Boolean(ev.featured),
    });
    setFormOpen(true);
    setNotice('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      const payload = {
        ...form,
        price: Number(form.price),
        totalSeats: Number(form.totalSeats),
        seatsPerRow: Number(form.seatsPerRow),
        dateTime: new Date(form.dateTime).toISOString(),
      };

      if (editingId) {
        await api.updateEvent(editingId, payload);
        setNotice('Event updated successfully.');
      } else {
        await api.createEvent(payload);
        setNotice('New event created and published.');
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}"? This action cannot be undone.`)) return;
    try {
      setError('');
      await api.deleteEvent(ev._id);
      setNotice(`Deleted "${ev.title}".`);
      setEvents((prev) => prev.filter((item) => item._id !== ev._id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <span className="badge badge-cyan" style={{ marginBottom: '8px' }}>
            <ShieldCheck size={13} /> Admin Studio
          </span>
          <h1>Box Office Management</h1>
          <p>Create, edit, and remove shows. All routes enforce server-side admin checks.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateForm}>
          <Plus size={17} /> New Event
        </button>
      </div>

      {notice && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{notice}</div>}
      {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}

      {formOpen && (
        <div className="card admin-form-card">
          <div className="admin-form-head">
            <h2>{editingId ? 'Edit Event' : 'Create New Event'}</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setFormOpen(false)}
              aria-label="Close event form"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSave} className="admin-form-grid">
            <div className="field">
              <label htmlFor="ev-title">Event Title</label>
              <input
                id="ev-title"
                className="input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="ev-category">Category</label>
              <select
                id="ev-category"
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ev-venue">Venue</label>
              <input
                id="ev-venue"
                className="input"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="ev-city">City</label>
              <input
                id="ev-city"
                className="input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="ev-date">Date & Time</label>
              <input
                id="ev-date"
                type="datetime-local"
                className="input"
                required
                value={form.dateTime}
                onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="ev-price">Ticket Price ($)</label>
              <input
                id="ev-price"
                type="number"
                min="0"
                step="0.01"
                className="input"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="ev-seats">Total Seats</label>
              <input
                id="ev-seats"
                type="number"
                min="4"
                max="160"
                className="input"
                required
                value={form.totalSeats}
                onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="ev-poster">Poster Preset or URL</label>
              <select
                id="ev-poster"
                className="select"
                value={
                  POSTER_PRESETS.some((p) => p.value === form.imageUrl)
                    ? form.imageUrl
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    setForm({ ...form, imageUrl: e.target.value });
                  }
                }}
              >
                {POSTER_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                <option value="custom">Custom Image URL</option>
              </select>
              <input
                type="text"
                className="input"
                placeholder="/posters/synthwave-live.svg or https://..."
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              />
            </div>

            <div className="field admin-span-2">
              <label htmlFor="ev-desc">Description</label>
              <textarea
                id="ev-desc"
                rows={3}
                className="textarea"
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="admin-span-2 admin-form-footer">
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                Feature this show on the Home page
              </label>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="admin-tabs">
        <button
          type="button"
          className={`cat-pill ${tab === 'events' ? 'active' : ''}`}
          onClick={() => setTab('events')}
        >
          Events ({events.length})
        </button>
        <button
          type="button"
          className={`cat-pill ${tab === 'bookings' ? 'active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          <Ticket size={14} /> Recent Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '240px' }} />
      ) : tab === 'events' ? (
        <div className="card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Show</th>
                <th>Category</th>
                <th>Date</th>
                <th>Price</th>
                <th>Seats</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev._id}>
                  <td>
                    <strong>{ev.title}</strong>
                    <div className="admin-sub">{ev.venue}</div>
                  </td>
                  <td>
                    <span className="badge badge-cyan">{ev.category}</span>
                  </td>
                  <td>{new Date(ev.dateTime).toLocaleDateString()}</td>
                  <td>${Number(ev.price).toFixed(2)}</td>
                  <td>
                    {ev.availableSeats} / {ev.totalSeats}
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => openEditForm(ev)}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(ev)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Guest</th>
                <th>Show</th>
                <th>Seats</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="mono">{b.bookingCode}</td>
                  <td>
                    <strong>{b.user?.name || 'Guest'}</strong>
                    <div className="admin-sub">{b.user?.email || ''}</div>
                  </td>
                  <td>{b.eventSnapshot?.title}</td>
                  <td className="mono">{b.seats?.join(', ')}</td>
                  <td>${Number(b.totalAmount).toFixed(2)}</td>
                  <td>
                    <span
                      className={`badge ${
                        b.status === 'confirmed' ? 'badge-success' : 'badge-danger'
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
