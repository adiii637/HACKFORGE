import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { getMessages, getTeamRooms } from '../controllers/chat.controller.js';

const router = Router();

router.get('/messages/:teamId', authenticate, getMessages);
router.get('/rooms', authenticate, getTeamRooms);

export default router;
