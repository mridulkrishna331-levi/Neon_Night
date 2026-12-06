import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');

// Load .env from project root first, then allow server/.env overrides if present
dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config({ path: path.join(rootDir, 'server/.env'), override: true });

const normalizeUrl = (url = '') => url.trim().replace(/\/+$/, '');

const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const clientOrigins = rawClientUrl
  .split(',')
  .map(normalizeUrl)
  .filter(Boolean);

const vercelProjectPattern = /^https:\/\/neon-night(?:-[a-z0-9-]+)?\.vercel\.app$/i;

export function isOriginAllowed(origin) {
  if (!origin) return true;
  const normalized = normalizeUrl(origin);
  if (env.allowedOrigins.includes(normalized) || env.serverUrl === normalized) {
    return true;
  }
  if (!env.isProd && (normalized === 'http://localhost:5173' || normalized === 'http://127.0.0.1:5173')) {
    return true;
  }
  return vercelProjectPattern.test(normalized);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  clientUrl: clientOrigins[0] || 'http://localhost:5173',
  allowedOrigins: clientOrigins,
  serverUrl: normalizeUrl(process.env.SERVER_URL || 'http://localhost:5000'),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/neon_nights',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-neon-nights-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure:
    process.env.COOKIE_SECURE === 'true'
      ? true
      : process.env.COOKIE_SECURE === 'false'
        ? false
        : process.env.NODE_ENV === 'production' &&
          (process.env.SERVER_URL || '').startsWith('https://'),
  cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',
  github: {
    clientId: process.env.GITHUB_CLIENT_ID || '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    callbackUrl:
      process.env.GITHUB_CALLBACK_URL || 'http://localhost:5000/api/auth/github/callback',
  },
  email: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'Neon Nights Tickets <noreply@neonnights.local>',
  },
};

export const isGithubOAuthConfigured = () =>
  Boolean(
    env.github.clientId &&
      env.github.clientSecret &&
      !env.github.clientId.startsWith('your_') &&
      !env.github.clientSecret.startsWith('your_')
  );

export const isEmailConfigured = () =>
  Boolean(env.email.host && env.email.user && env.email.pass);
