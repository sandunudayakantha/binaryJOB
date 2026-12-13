import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { Notification } from '../../models/Notification.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 50) : 20;
  const filter = { companyId: req.company._id, userId: req.user._id };
  if (req.query.unreadOnly === 'true') filter.readAt = null;

  const [items, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('actorId', 'name email avatarUrl')
      .lean(),
    Notification.countDocuments({ companyId: req.company._id, userId: req.user._id, readAt: null }),
  ]);

  res.json(new ApiResponse({ data: { items, unreadCount } }));
});

export const unreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({
    companyId: req.company._id,
    userId: req.user._id,
    readAt: null,
  });
  res.json(new ApiResponse({ data: { count } }));
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.notificationId, companyId: req.company._id, userId: req.user._id },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification not found', 'NOTIFICATION_NOT_FOUND');
  res.json(new ApiResponse({ message: 'Notification marked as read', data: notification }));
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { companyId: req.company._id, userId: req.user._id, readAt: null },
    { $set: { readAt: new Date() } }
  );
  res.json(new ApiResponse({ message: 'Notifications marked as read', data: { modifiedCount: result.modifiedCount } }));
});
