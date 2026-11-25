import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { teamMember, requireLeader } from '../middleware/teamMember.js';
import {
  getSubmission,
  updateSubmission,
  finalizeSubmission,
} from '../controllers/submission.controller.js';

const router = Router();

router.get('/:teamId/submission', authenticate, teamMember('teamId'), getSubmission);
router.patch('/:teamId/submission', authenticate, teamMember('teamId'), updateSubmission);
router.post('/:teamId/submission/submit', authenticate, teamMember('teamId'), requireLeader, finalizeSubmission);

export default router;
