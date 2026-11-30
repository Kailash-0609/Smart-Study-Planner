const mongoose = require('mongoose');

module.exports = mongoose.model('Notification', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['exam', 'today', 'overdue', 'session', 'schedule', 'revision'], required: true },
  message: { type: String, required: true },
  key: { type: String, default: null }, // prevents the same reminder being created twice
  read: { type: Boolean, default: false },
}, { timestamps: true }));
