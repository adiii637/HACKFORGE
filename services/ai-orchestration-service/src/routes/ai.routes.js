import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  analyzeProblem,
  createProjectPlan,
  applyProjectPlan,
  generateArchitecture,
} from '../controllers/ai.controller.js';

const router = Router();

// ─── AI Capabilities Routes ──────────────────────────────────────────────────
router.post('/analyze-problem', authenticate, analyzeProblem);
router.post('/generate-project-plan', authenticate, createProjectPlan);
router.post('/apply-project-plan', authenticate, applyProjectPlan);
router.post('/generate-architecture', authenticate, generateArchitecture);

export default router;
