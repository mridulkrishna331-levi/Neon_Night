import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users } from 'lucide-react';
import './EventCard.css';

export function EventCard({ event }) {
  const formattedDate = new Date(event.dateTime).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const soldOut = event.availableSeats <= 0;

  return (
    <article className="event-card card">
      <Link to={`/events/${event._id}`} className="event-card-media">
        <img src={event.imageUrl} alt={event.title} loading="lazy" />
        <span className="event-card-category badge badge-cyan">{event.category}</span>
        {event.featured && (
          <span className="event-card-featured badge badge-pink">Featured</span>
        )}
      </Link>

      <div className="event-card-body">
        <h3 className="event-card-title">
          <Link to={`/events/${event._id}`}>{event.title}</Link>
        </h3>

        <div className="event-card-meta">
          <span>
            <Calendar size={14} /> {formattedDate}
          </span>
          <span>
            <MapPin size={14} /> {event.venue}
          </span>
        </div>

        <div className="event-card-footer">
          <div>
            <div className="event-card-price">${Number(event.price).toFixed(2)}</div>
            <div className={`event-card-seats ${soldOut ? 'sold-out' : ''}`}>
              <Users size={13} />
              {soldOut
                ? 'Sold Out'
                : `${event.availableSeats} / ${event.totalSeats} seats left`}
            </div>
          </div>

          <Link
            to={`/events/${event._id}`}
            className={`btn btn-sm ${soldOut ? 'btn-ghost' : 'btn-primary'}`}
          >
            {soldOut ? 'View Show' : 'Book Seats'}
          </Link>
        </div>
      </div>
    </article>
  );
}
