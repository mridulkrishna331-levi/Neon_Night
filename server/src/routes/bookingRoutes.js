import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  createBookingSchema,
  getAllBookingsAdmin,
  getBookingById,
  getMyBookings,
} from '../controllers/bookingController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.post('/', validateBody(createBookingSchema), createBooking);
router.get('/my', getMyBookings);
router.get('/admin/all', requireAdmin, getAllBookingsAdmin);
router.get('/:id', getBookingById);
router.patch('/:id/cancel', cancelBooking);

export default router;
