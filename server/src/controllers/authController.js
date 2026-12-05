import crypto from 'crypto';
import { z } from 'zod';
import { env, isEmailConfigured, isGithubOAuthConfigured } from '../config/env.js';
import { User } from '../models/User.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

function buildCapabilities() {
  return {
    githubOAuth: isGithubOAuthConfigured(),
    emailConfigured: isEmailConfigured(),
  };
}

export async function signup(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { message: 'An account with this email already exists.' },
      });
    }

    const user = new User({ name, email, role: 'user' });
    await user.setPassword(password);
    await user.save();

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      data: {
        user: user.toJSON(),
        capabilities: buildCapabilities(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await user.verifyPassword(password))) {
      return res.status(401).json({
        success: false,
        error: { message: 'Invalid email or password.' },
      });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.json({
      success: true,
      data: {
        user: user.toJSON(),
        capabilities: buildCapabilities(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  return res.json({
    success: true,
    data: { message: 'Logged out successfully.' },
  });
}

export async function getMe(req, res) {
  return res.json({
    success: true,
    data: {
      user: req.user ? req.user.toJSON() : null,
      capabilities: buildCapabilities(),
    },
  });
}

export async function githubStart(req, res) {
  if (!isGithubOAuthConfigured()) {
    const wantsJson = req.headers.accept?.includes('application/json');
    if (wantsJson) {
      return res.status(503).json({
        success: false,
        error: {
          message:
            'GitHub OAuth is not configured on this server. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in .env.',
        },
      });
    }
    return res.redirect(`${env.clientUrl}/auth/login?error=github_not_configured`);
  }

  const state = crypto.randomBytes(24).toString('hex');
  res.cookie('nn_oauth_state', state, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/',
  });

  const params = new URLSearchParams({
    client_id: env.github.clientId,
    redirect_uri: env.github.callbackUrl,
    scope: 'read:user user:email',
    state,
  });

  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
}

export async function githubCallback(req, res, next) {
  try {
    if (!isGithubOAuthConfigured()) {
      return res.redirect(`${env.clientUrl}/auth/login?error=github_not_configured`);
    }

    const { code, state, error: oauthError } = req.query;
    const savedState = req.cookies?.nn_oauth_state;
    res.clearCookie('nn_oauth_state', { path: '/' });

    if (oauthError || !code || !state || !savedState || state !== savedState) {
      return res.redirect(`${env.clientUrl}/auth/login?error=github_oauth_failed`);
    }

    // Exchange authorization code for access token
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: env.github.clientId,
        client_secret: env.github.clientSecret,
        code,
        redirect_uri: env.github.callbackUrl,
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res.redirect(`${env.clientUrl}/auth/login?error=github_token_failed`);
    }

    const ghHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Neon-Nights-App',
    };

    const [profileRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers: ghHeaders }),
      fetch('https://api.github.com/user/emails', { headers: ghHeaders }),
    ]);

    const profile = await profileRes.json();
    const emails = emailsRes.ok ? await emailsRes.json() : [];

    const primaryEmail =
      (Array.isArray(emails) &&
        (emails.find((e) => e.primary && e.verified)?.email ||
          emails.find((e) => e.verified)?.email ||
          emails[0]?.email)) ||
      profile.email;

    if (!primaryEmail) {
      return res.redirect(`${env.clientUrl}/auth/login?error=github_email_unavailable`);
    }

    const githubId = String(profile.id);
    const normalizedEmail = primaryEmail.toLowerCase();

    let user = await User.findOne({ $or: [{ githubId }, { email: normalizedEmail }] });

    if (!user) {
      user = await User.create({
        name: profile.name || profile.login || 'Miami Guest',
        email: normalizedEmail,
        githubId,
        avatarUrl: profile.avatar_url || '',
        role: 'user',
      });
    } else {
      let updated = false;
      if (!user.githubId) {
        user.githubId = githubId;
        updated = true;
      }
      if (!user.avatarUrl && profile.avatar_url) {
        user.avatarUrl = profile.avatar_url;
        updated = true;
      }
      if (updated) await user.save();
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.redirect(`${env.clientUrl}/events`);
  } catch (err) {
    next(err);
  }
}
