import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { useSocket } from '../context/SocketContext';
import './BrowsePage.css';

const CATEGORIES = ['All', 'Movie', 'Concert', 'Theater', 'Comedy', 'Festival', 'Nightlife'];

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState('date_asc');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { subscribe } = useSocket();

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.listEvents({
        q: query.trim(),
        category: category === 'All' ? '' : category,
        sort,
      });
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query, category, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  useEffect(() => {
    const unsubSeats = subscribe('event:seatsUpdated', ({ eventId, availableSeats }) => {
      setEvents((prev) =>
        prev.map((ev) => (ev._id === eventId ? { ...ev, availableSeats } : ev))
      );
    });
    const unsubCatalog = subscribe('event:catalogUpdated', () => {
      fetchEvents();
    });
    return () => {
      unsubSeats();
      unsubCatalog();
    };
  }, [subscribe, fetchEvents]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setQuery('');
    setCategory('All');
    setSort('date_asc');
    setSearchParams({});
  };

  return (
    <div className="container page-section">
      <div className="browse-header">
        <div>
          <h1>Browse Events & Screenings</h1>
          <p>Search by show title, venue, or vibe. Seat counts update in real time.</p>
        </div>
      </div>

      <div className="browse-controls card">
        <div className="browse-search-row">
          <div className="browse-search-box">
            <Search size={17} className="browse-search-icon" />
            <input
              type="search"
              className="input browse-search-input"
              placeholder="Search shows, venues, synthwave, 35mm..."
              aria-label="Search events"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="browse-clear-btn"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="browse-sort-box">
            <SlidersHorizontal size={16} />
            <label htmlFor="sort-select" className="sr-only">
              Sort events
            </label>
            <select
              id="sort-select"
              className="select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="date_asc">Soonest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="seats_desc">Most Available Seats</option>
            </select>
          </div>
        </div>

        <div className="browse-categories" role="group" aria-label="Filter by category">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-pill ${category === cat ? 'active' : ''}`}
              onClick={() => handleCategoryChange(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginTop: '20px' }}>
          {error}{' '}
          <button type="button" className="btn btn-ghost btn-sm" onClick={fetchEvents}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="events-grid" style={{ marginTop: '24px' }}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton" style={{ height: '340px' }} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="card browse-empty">
          <h3>No matching shows found</h3>
          <p>Try clearing your search or switching to another category.</p>
          <button type="button" className="btn btn-secondary" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="events-grid" style={{ marginTop: '24px' }}>
          {events.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
