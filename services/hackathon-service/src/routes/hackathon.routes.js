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
import { authenticate, optionalAuth, requireRole } from '../middleware/authenticate.js';

const router = Router();

// ─── Public Discovery Routes ──────────────────────────────────────────────────
router.get('/', optionalAuth, listHackathons);
router.get('/search', optionalAuth, searchHackathons);
router.get('/featured', getFeaturedHackathons);

// ─── Bookmark Routes (Authenticated Users) ───────────────────────────────────
// Note: /bookmarks/me MUST be registered before /:id to avoid treating "bookmarks" as an ID
router.get('/bookmarks/me', authenticate, getMyBookmarks);
router.post('/:id/bookmark', authenticate, addBookmark);
router.delete('/:id/bookmark', authenticate, removeBookmark);

// ─── Hackathon Detail & Problem Statements ────────────────────────────────────
router.get('/:id/problem-statements', optionalAuth, getProblemStatements);
router.get('/:id', optionalAuth, getHackathonById);

// ─── Admin Protected Management Routes ───────────────────────────────────────
router.get('/admin/stats', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const Hackathon = (await import('../models/Hackathon.js')).default;
    const [total, published, draft] = await Promise.all([
      Hackathon.countDocuments({}),
      Hackathon.countDocuments({ isPublished: { $ne: false } }),
      Hackathon.countDocuments({ isPublished: false }),
    ]);
    res.json({ success: true, stats: { total, published, draft } });
  } catch (err) { next(err); }
});
router.post('/', authenticate, requireRole('ADMIN'), createHackathon);
router.patch('/:id', authenticate, requireRole('ADMIN'), updateHackathon);
router.delete('/:id', authenticate, requireRole('ADMIN'), deleteHackathon);

export default router;
