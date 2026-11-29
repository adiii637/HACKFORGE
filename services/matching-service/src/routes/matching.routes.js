import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  getRecommendedTeams,
  getTeamCompatibility,
  getRecommendedDevelopers,
  getDeveloperCompatibility,
  getRecommendedMentors,
  listMentors,
  createMentorRequest,
  listMentorRequests,
  getMentorRequestById,
  respondMentorRequest,
  invalidateCache,
} from '../controllers/matching.controller.js';

const router = Router();

// ── Developer Journey ────────────────────────────────────────────────────────
router.get('/teams', authenticate, getRecommendedTeams);
router.get('/teams/recommended', authenticate, getRecommendedTeams);
router.get('/teams/:teamId/compatibility', authenticate, getTeamCompatibility);

// ── Team Leader Journey ──────────────────────────────────────────────────────
router.get('/teams/:teamId/developers', authenticate, getRecommendedDevelopers);
router.get('/developers/:userId/compatibility', authenticate, getDeveloperCompatibility);

// ── Mentor Matching (Part D) ─────────────────────────────────────────────────
router.get('/mentors', authenticate, listMentors);
router.get('/teams/:teamId/mentors', authenticate, getRecommendedMentors);
router.post('/mentor-requests', authenticate, createMentorRequest);
router.get('/mentor-requests', authenticate, listMentorRequests);
router.get('/mentor-requests/:requestId', getMentorRequestById);
router.patch('/mentor-requests/:requestId', authenticate, respondMentorRequest);

// ── Cache Management ─────────────────────────────────────────────────────────
router.post('/cache/invalidate', authenticate, invalidateCache);

export default router;
