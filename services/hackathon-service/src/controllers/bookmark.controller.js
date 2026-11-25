import Bookmark from '../models/Bookmark.js';
import Hackathon from '../models/Hackathon.js';

export async function addBookmark(req, res, next) {
  try {
    const { id: hackathonId } = req.params;
    const userId = req.user.id;

    // Validate that hackathon exists
    const hackathon = await Hackathon.findById(hackathonId).select('_id title');
    if (!hackathon) {
      return res.status(404).json({ success: false, message: 'Hackathon not found' });
    }

    try {
      const bookmark = await Bookmark.create({
        userId,
        hackathonId,
      });

      return res.status(201).json({
        success: true,
        message: 'Hackathon bookmarked successfully',
        bookmark,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'Hackathon is already bookmarked by this user',
        });
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
}

export async function removeBookmark(req, res, next) {
  try {
    const { id: hackathonId } = req.params;
    const userId = req.user.id;

    const deleted = await Bookmark.findOneAndDelete({
      userId,
      hackathonId,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Bookmark not found for this hackathon',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Bookmark removed successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyBookmarks(req, res, next) {
  try {
    const userId = req.user.id;

    const bookmarks = await Bookmark.find({ userId })
      .populate('hackathonId')
      .sort({ createdAt: -1 })
      .lean();

    const hackathons = bookmarks
      .map((b) => b.hackathonId)
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      count: hackathons.length,
      bookmarks: hackathons,
    });
  } catch (err) {
    next(err);
  }
}
