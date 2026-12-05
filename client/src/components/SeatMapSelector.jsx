import { useMemo } from 'react';
import './SeatMapSelector.css';

export function SeatMapSelector({
  seatLabels = [],
  seatsPerRow = 8,
  bookedSeats = [],
  selectedSeats = [],
  onChange,
  maxSelectable = 10,
}) {
  const bookedSet = useMemo(() => new Set(bookedSeats), [bookedSeats]);
  const selectedSet = useMemo(() => new Set(selectedSeats), [selectedSeats]);

  const rows = useMemo(() => {
    const grouped = [];
    for (let i = 0; i < seatLabels.length; i += seatsPerRow) {
      grouped.push(seatLabels.slice(i, i + seatsPerRow));
    }
    return grouped;
  }, [seatLabels, seatsPerRow]);

  const freeSeats = useMemo(
    () => seatLabels.filter((label) => !bookedSet.has(label)),
    [seatLabels, bookedSet]
  );

  const toggleSeat = (label) => {
    if (bookedSet.has(label)) return;
    if (selectedSet.has(label)) {
      onChange(selectedSeats.filter((s) => s !== label));
    } else {
      if (selectedSeats.length >= maxSelectable) return;
      onChange([...selectedSeats, label]);
    }
  };

  const handleQuickPick = (qty) => {
    const count = Math.min(qty, freeSeats.length, maxSelectable);
    onChange(freeSeats.slice(0, count));
  };

  return (
    <div className="seat-selector">
      <div className="seat-quick-bar">
        <span className="seat-quick-label">Quick pick seats:</span>
        <div className="seat-quick-buttons">
          {[1, 2, 3, 4].map((qty) => (
            <button
              key={qty}
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={freeSeats.length < qty}
              onClick={() => handleQuickPick(qty)}
            >
              {qty} {qty === 1 ? 'Seat' : 'Seats'}
            </button>
          ))}
          {selectedSeats.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChange([])}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="seat-stage" aria-hidden="true">
        <span>STAGE / SCREEN</span>
      </div>

      <div
        className="seat-grid-wrap"
        role="group"
        aria-label="Interactive venue seat selection"
      >
        {rows.map((rowSeats, idx) => (
          <div key={idx} className="seat-row">
            <span className="seat-row-label">{String.fromCharCode(65 + idx)}</span>
            <div
              className="seat-row-buttons"
              style={{ gridTemplateColumns: `repeat(${seatsPerRow}, minmax(32px, 1fr))` }}
            >
              {rowSeats.map((label) => {
                const isBooked = bookedSet.has(label);
                const isSelected = selectedSet.has(label);
                const limitReached = !isSelected && selectedSeats.length >= maxSelectable;

                return (
                  <button
                    key={label}
                    type="button"
                    disabled={isBooked || limitReached}
                    aria-pressed={isSelected}
                    aria-label={`Seat ${label}${isBooked ? ' (Booked)' : isSelected ? ' (Selected)' : ' (Available)'}`}
                    className={`seat-btn ${isBooked ? 'booked' : isSelected ? 'selected' : 'available'}`}
                    onClick={() => toggleSeat(label)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="seat-legend">
        <span>
          <i className="seat-dot available" /> Available
        </span>
        <span>
          <i className="seat-dot selected" /> Selected ({selectedSeats.length}/{maxSelectable} max)
        </span>
        <span>
          <i className="seat-dot booked" /> Booked
        </span>
      </div>
    </div>
  );
}
