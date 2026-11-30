const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { generateReminders } = require('../services/notificationService');

exports.list = asyncHandler(async (req, res) => {
  await generateReminders(req.user._id); // create any reminders that are due right now
  const items = await Notification.find({ user: req.user._id }).sort('-createdAt').limit(100);
  res.json({ items, unread: items.filter((n) => !n.read).length });
});

exports.markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true });
  if (!n) throw httpError(404, 'Notification not found');
  res.json(n);
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: 'All notifications marked as read' });
});

exports.remove = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!n) throw httpError(404, 'Notification not found');
  res.json({ message: 'Notification deleted' });
});
