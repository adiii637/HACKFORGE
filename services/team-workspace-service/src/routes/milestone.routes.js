import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { teamMember } from '../middleware/teamMember.js';
import {
  createMilestone,
  getMilestones,
  updateMilestone,
  deleteMilestone,
  getProgress,
} from '../controllers/milestone.controller.js';

const router = Router();

// ─── Milestone Routes ─────────────────────────────────────────────────────────
router.post('/:teamId/milestones', authenticate, teamMember('teamId'), createMilestone);
router.get('/:teamId/milestones', authenticate, teamMember('teamId'), getMilestones);
router.patch('/:teamId/milestones/:milestoneId', authenticate, teamMember('teamId'), updateMilestone);
router.delete('/:teamId/milestones/:milestoneId', authenticate, teamMember('teamId'), deleteMilestone);

// ─── Progress Route ───────────────────────────────────────────────────────────
router.get('/:teamId/progress', authenticate, teamMember('teamId'), getProgress);

export default router;
