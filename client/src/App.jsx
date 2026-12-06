import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LivePulsePanel } from './components/LivePulsePanel';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { BookingConfirmationPage } from './pages/BookingConfirmationPage';
import { BrowsePage } from './pages/BrowsePage';
import { EventDetailPage } from './pages/EventDetailPage';
import { HomePage } from './pages/HomePage';
import { MyBookingsPage } from './pages/MyBookingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <main style={{ flex: 1 }}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/events" element={<BrowsePage />} />
                <Route path="/events/:id" element={<EventDetailPage />} />
                <Route path="/auth/login" element={<AuthPage mode="login" />} />
                <Route path="/auth/signup" element={<AuthPage mode="signup" />} />
                <Route
                  path="/bookings/:id"
                  element={
                    <ProtectedRoute>
                      <BookingConfirmationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-bookings"
                  element={
                    <ProtectedRoute>
                      <MyBookingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <footer
              style={{
                borderTop: '1px solid var(--border-subtle)',
                padding: '22px 0',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.84rem',
              }}
            >
              <div className="container">
                © {new Date().getFullYear()} Neon Nights Entertainment · All rights reserved
              </div>
            </footer>
            <LivePulsePanel />
          </div>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
