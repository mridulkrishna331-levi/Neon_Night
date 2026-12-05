import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShieldCheck, Sparkles, Ticket, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import './Navbar.css';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { status } = useSocket();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="nn-header">
      <div className="container nn-nav-inner">
        <Link to="/" className="nn-brand" onClick={() => setMenuOpen(false)}>
          <span className="nn-brand-mark" aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <span className="nn-brand-text">
            NEON <span>NIGHTS</span>
          </span>
        </Link>

        <nav className={`nn-nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink
            to="/events"
            className={({ isActive }) => `nn-link ${isActive ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            Browse Shows
          </NavLink>

          {user && (
            <NavLink
              to="/my-bookings"
              className={({ isActive }) => `nn-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Ticket size={15} />
              My Bookings
            </NavLink>
          )}

          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nn-link nn-admin-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <ShieldCheck size={15} />
              Admin Studio
            </NavLink>
          )}

          <div className="nn-nav-actions">
            <span
              className={`nn-live-pill nn-live-${status}`}
              title={`Live Socket.IO status: ${status}`}
            >
              <span className="nn-live-dot" />
              {status === 'connected' ? 'Live' : status}
            </span>

            {user ? (
              <div className="nn-user-group">
                <span className="nn-user-pill">
                  <User size={14} />
                  <span>{user.name}</span>
                  {isAdmin && <span className="nn-role-tag">Admin</span>}
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                  Log out
                </button>
              </div>
            ) : (
              <div className="nn-auth-buttons">
                <Link
                  to="/auth/login"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setMenuOpen(false)}
                >
                  Log in
                </Link>
                <Link
                  to="/auth/signup"
                  className="btn btn-primary btn-sm"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </nav>

        <button
          type="button"
          className="nn-menu-toggle"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
