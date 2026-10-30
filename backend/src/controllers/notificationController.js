import { NotificationModel } from '../models/Notification.js';

export async function getUserNotifications(req, res, next) {
  try {
    const list = await NotificationModel.findForUser(
      req.user._id || req.user.id,
      req.user.role,
      req.user.studentId
    );
    res.json({ success: true, notifications: list });
  } catch (err) {
    next(err);
  }
}

export async function markAsRead(req, res, next) {
  try {
    const { id } = req.params;
    const updated = await NotificationModel.markAsRead(id);
    res.json({ success: true, notification: updated });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req, res, next) {
  try {
    await NotificationModel.markAllAsRead(req.user._id || req.user.id);
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
}

