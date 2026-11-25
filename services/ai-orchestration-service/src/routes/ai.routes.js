import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  analyzeProblem,
  createProjectPlan,
  applyProjectPlan,
  generateArchitecture,
  generateAbstract,
  generateReadme,
  generateDocs,
  generatePresentation,
  generateDemoScript,
} from '../controllers/ai.controller.js';

const router = Router();

// ─── AI Capabilities Routes ──────────────────────────────────────────────────
router.post('/analyze-problem', authenticate, analyzeProblem);
router.post('/generate-project-plan', authenticate, createProjectPlan);
router.post('/apply-project-plan', authenticate, applyProjectPlan);
router.post('/generate-architecture', authenticate, generateArchitecture);

// ─── PART B: AI Document Generation Routes ────────────────────────────────────
router.post('/generate-abstract', authenticate, generateAbstract);
router.post('/generate-readme', authenticate, generateReadme);
router.post('/generate-docs', authenticate, generateDocs);
router.post('/generate-presentation', authenticate, generatePresentation);
router.post('/generate-demo-script', authenticate, generateDemoScript);

export default router;
