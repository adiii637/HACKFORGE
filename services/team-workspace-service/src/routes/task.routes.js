import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { teamMember } from '../middleware/teamMember.js';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  updateTaskStatus,
} from '../controllers/task.controller.js';

const router = Router();

// ─── Task Routes ──────────────────────────────────────────────────────────────
router.post('/:teamId/tasks', authenticate, teamMember('teamId'), createTask);
router.get('/:teamId/tasks', authenticate, teamMember('teamId'), getTasks);
router.get('/:teamId/tasks/:taskId', authenticate, teamMember('teamId'), getTaskById);
router.patch('/:teamId/tasks/:taskId', authenticate, teamMember('teamId'), updateTask);
router.delete('/:teamId/tasks/:taskId', authenticate, teamMember('teamId'), deleteTask);
router.patch('/:teamId/tasks/:taskId/status', authenticate, teamMember('teamId'), updateTaskStatus);

export default router;
