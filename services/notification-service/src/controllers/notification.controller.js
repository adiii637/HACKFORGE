import { Notification } from '../models/Notification.js';

/**
 * GET /api/notifications or /notifications
 * Paginated list of notifications for the authenticated user
 */
export async function getNotifications(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const skip = (page - 1) * limit;

    const filter = { recipientId: req.user.id };
    if (req.query.isRead !== undefined) {
      filter.isRead = req.query.isRead === 'true';
    }

    const [total, notifications] = await Promise.all([
      Notification.countDocuments(filter),
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      notifications,
      data: notifications,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/notifications/unread-count or /notifications/unread-count
 * Returns count of unread notifications for the user
 */
export async function getUnreadCount(req, res, next) {
  try {
    const count = await Notification.countDocuments({
      recipientId: req.user.id,
      isRead: false,
    });

    res.status(200).json({
      success: true,
      count,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/notifications/:id/read or /notifications/:id/read
 * Mark a single notification as read, ensuring recipient ownership
 */
export async function markAsRead(req, res, next) {
  try {
    const { id } = req.params;

    const notification = await Notification.findOne({
      _id: id,
      recipientId: req.user.id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found or access denied',
      });
    }

    if (!notification.isRead) {
      notification.isRead = true;
      await notification.save();
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/notifications/read-all or /notifications/read-all
 * Mark all unread notifications as read for the user
 */
export async function markAllAsRead(req, res, next) {
  try {
    const result = await Notification.updateMany(
      { recipientId: req.user.id, isRead: false },
      { $set: { isRead: true } }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      updatedCount: result.modifiedCount,
    });
  } catch (err) {
    next(err);
  }
}
