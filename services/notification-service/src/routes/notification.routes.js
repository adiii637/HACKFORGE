import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} from '../controllers/notification.controller.js';

const router = Router();

// Specific routes first to avoid route collisions with :id
router.get('/unread-count', authenticate, getUnreadCount);
router.patch('/read-all', authenticate, markAllAsRead);
router.post('/read-all', authenticate, markAllAsRead);
router.patch('/mark-all-read', authenticate, markAllAsRead);
router.post('/mark-all-read', authenticate, markAllAsRead);

// Paginated listing
router.get('/', authenticate, getNotifications);

// Single notification operations
router.patch('/:id/read', authenticate, markAsRead);

export default router;
