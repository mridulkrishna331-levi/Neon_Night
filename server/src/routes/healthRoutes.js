import { Router } from 'express';
import mongoose from 'mongoose';
import { isEmailConfigured, isGithubOAuthConfigured } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    data: {
      service: 'neon-nights-api',
      database: dbReady ? 'connected' : 'disconnected',
      capabilities: {
        githubOAuth: isGithubOAuthConfigured(),
        emailConfigured: isEmailConfigured(),
      },
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
