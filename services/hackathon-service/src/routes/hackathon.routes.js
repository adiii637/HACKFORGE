import { Router } from 'express';
import {
  createHackathon,
  listHackathons,
  getHackathonById,
  searchHackathons,
  getFeaturedHackathons,
  getProblemStatements,
  updateHackathon,
  deleteHackathon,
} from '../controllers/hackathon.controller.js';
import {
  addBookmark,
  removeBookmark,
  getMyBookmarks,
} from '../controllers/bookmark.controller.js';
import { authenticate, requireRole } from '../middleware/authenticate.js';

const router = Router();

// ─── Public Discovery Routes ──────────────────────────────────────────────────
router.get('/', listHackathons);
router.get('/search', searchHackathons);
router.get('/featured', getFeaturedHackathons);

// ─── Bookmark Routes (Authenticated Users) ───────────────────────────────────
// Note: /bookmarks/me MUST be registered before /:id to avoid treating "bookmarks" as an ID
router.get('/bookmarks/me', authenticate, getMyBookmarks);
router.post('/:id/bookmark', authenticate, addBookmark);
router.delete('/:id/bookmark', authenticate, removeBookmark);

// ─── Hackathon Detail & Problem Statements ────────────────────────────────────
router.get('/:id/problem-statements', getProblemStatements);
router.get('/:id', getHackathonById);

// ─── Admin Protected Management Routes ───────────────────────────────────────
router.post('/', authenticate, requireRole('ADMIN'), createHackathon);
router.patch('/:id', authenticate, requireRole('ADMIN'), updateHackathon);
router.delete('/:id', authenticate, requireRole('ADMIN'), deleteHackathon);

export default router;
