import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { getMessages, sendMessage, getTeamRooms } from '../controllers/chat.controller.js';

const router = Router();

router.get('/messages/:teamId', authenticate, getMessages);
router.post('/messages/:teamId', authenticate, sendMessage);
router.get('/rooms', authenticate, getTeamRooms);

export default router;
