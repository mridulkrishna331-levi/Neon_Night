import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Github, Lock, Mail, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './AuthPage.css';

const OAUTH_ERRORS = {
  github_not_configured:
    'GitHub OAuth is not configured on this server yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in .env to enable it.',
  github_oauth_failed: 'GitHub sign-in was cancelled or failed state verification.',
  github_token_failed: 'Could not exchange GitHub authorization code for a token.',
  github_email_unavailable: 'Your GitHub account did not expose a verified email address.',
};

export function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, signup, capabilities } = useAuth();

  const redirectPath = searchParams.get('redirect') || '/events';
  const urlErrorCode = searchParams.get('error');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(OAUTH_ERRORS[urlErrorCode] || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSignup && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (isSignup && password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    try {
      setSubmitting(true);
      if (isSignup) {
        await signup({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-section auth-wrap">
      <div className="card auth-card">
        <div className="auth-header">
          <span className="badge badge-pink">
            <Sparkles size={13} /> Neon Nights Account
          </span>
          <h1>{isSignup ? 'Create your pass account' : 'Welcome back'}</h1>
          <p>
            {isSignup
              ? 'Sign up to reserve seats, unlock digital passes, and join live lounge chat.'
              : 'Log in to manage your tickets and book upcoming shows.'}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isSignup && (
            <div className="field">
              <label htmlFor="auth-name">Full Name</label>
              <div className="auth-input-wrap">
                <User size={16} />
                <input
                  id="auth-name"
                  type="text"
                  className="input"
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email Address</label>
            <div className="auth-input-wrap">
              <Mail size={16} />
              <input
                id="auth-email"
                type="email"
                className="input"
                placeholder="alex@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <div className="auth-input-wrap">
              <Lock size={16} />
              <input
                id="auth-password"
                type="password"
                className="input"
                placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? isSignup
                ? 'Creating Account...'
                : 'Signing In...'
              : isSignup
                ? 'Create Account'
                : 'Log In'}
          </button>
        </form>

        <div className="auth-divider">
          <span>or</span>
        </div>

        {capabilities.githubOAuth ? (
          <a href="/api/auth/github" className="btn btn-secondary auth-github-btn">
            <Github size={18} />
            Continue with GitHub
          </a>
        ) : (
          <div className="auth-oauth-note">
            <Github size={17} />
            <div>
              <strong>GitHub OAuth (Optional)</strong>
              <p>
                Configure <code>GITHUB_CLIENT_ID</code> and <code>GITHUB_CLIENT_SECRET</code> in{' '}
                <code>.env</code> to enable one-click GitHub login.
              </p>
            </div>
          </div>
        )}

        <p className="auth-switch">
          {isSignup ? (
            <>
              Already have an account?{' '}
              <Link to={`/auth/login?redirect=${encodeURIComponent(redirectPath)}`}>
                Log in here
              </Link>
            </>
          ) : (
            <>
              New to Neon Nights?{' '}
              <Link to={`/auth/signup?redirect=${encodeURIComponent(redirectPath)}`}>
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
