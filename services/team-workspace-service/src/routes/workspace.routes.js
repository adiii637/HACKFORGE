import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { teamMember, requireLeader } from '../middleware/teamMember.js';
import {
  getWorkspace,
  updateWorkspace,
  addResource,
  getResources,
  deleteResource,
} from '../controllers/workspace.controller.js';

const router = Router();

// ─── Workspace Routes ─────────────────────────────────────────────────────────
router.get('/:teamId', authenticate, teamMember('teamId'), getWorkspace);
router.patch('/:teamId', authenticate, teamMember('teamId'), requireLeader, updateWorkspace);

// ─── Resource Routes ──────────────────────────────────────────────────────────
router.post('/:teamId/resources', authenticate, teamMember('teamId'), addResource);
router.get('/:teamId/resources', authenticate, teamMember('teamId'), getResources);
router.delete('/:teamId/resources/:resourceId', authenticate, teamMember('teamId'), deleteResource);

export default router;
