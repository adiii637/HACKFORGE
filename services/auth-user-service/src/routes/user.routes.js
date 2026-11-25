import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  updateSkills,
  listDevelopers,
  getDeveloperById,
} from '../controllers/user.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

// All /users routes require authentication
router.use(authenticate);

// GET /users/profile — return authenticated user's profile
router.get('/profile', getProfile);

// PATCH /users/profile — update profile fields (mass assignment protected)
router.patch('/profile', updateProfile);

// PUT /users/skills — replace entire skills array
router.put('/skills', updateSkills);

// GET /users — list active developers with safe public profile fields
router.get('/', listDevelopers);

// GET /users/:id — return single developer's safe public profile
router.get('/:id', getDeveloperById);

export default router;
