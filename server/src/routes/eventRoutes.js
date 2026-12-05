import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  eventSchema,
  getEventById,
  listEvents,
  updateEvent,
  updateEventSchema,
} from '../controllers/eventController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

// Public event browsing routes
router.get('/', listEvents);
router.get('/:id', getEventById);

// Admin-only event management routes (enforced on the server)
router.post('/', requireAuth, requireAdmin, validateBody(eventSchema), createEvent);
router.put('/:id', requireAuth, requireAdmin, validateBody(updateEventSchema), updateEvent);
router.delete('/:id', requireAuth, requireAdmin, deleteEvent);

export default router;
