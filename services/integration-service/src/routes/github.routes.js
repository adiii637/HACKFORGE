import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  getConnectUrl,
  handleCallback,
  getRepositories,
  getActivity,
  disconnectAccount,
  getSkillEvidence,
} from '../controllers/github.controller.js';

const router = Router();

// ─── GitHub OAuth & Repository Management ────────────────────────────────────
router.get('/github/connect', authenticate, getConnectUrl);
router.get('/github/callback', handleCallback);
router.get('/github/repositories', authenticate, getRepositories);
router.get('/github/activity', authenticate, getActivity);
router.delete('/github/disconnect', authenticate, disconnectAccount);

// ─── Skill Evidence (Consumed by matching-service) ───────────────────────────
router.get('/github/skills/:userId', getSkillEvidence);

export default router;
