import { Router } from 'express';
import {
  getMe,
  githubCallback,
  githubStart,
  login,
  loginSchema,
  logout,
  signup,
  signupSchema,
} from '../controllers/authController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.post('/signup', authRateLimiter, validateBody(signupSchema), signup);
router.post('/login', authRateLimiter, validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', optionalAuth, getMe);
router.get('/github', authRateLimiter, githubStart);
router.get('/github/callback', githubCallback);

// Explicit protected verification route for testing auth middleware
router.get('/session', requireAuth, (req, res) => {
  res.json({ success: true, data: { user: req.user.toJSON() } });
});

export default router;
