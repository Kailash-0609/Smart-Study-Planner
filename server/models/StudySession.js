const mongoose = require('mongoose');

// A real study session recorded with the timer.
module.exports = mongoose.model('StudySession', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  topic: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', default: null },
  schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'StudySchedule', default: null },
  status: { type: String, enum: ['running', 'paused', 'completed'], default: 'running' },
  startedAt: { type: Date, default: Date.now },
  lastResumedAt: { type: Date, default: Date.now },
  accumulatedSeconds: { type: Number, default: 0 },
  endedAt: { type: Date, default: null },
  durationSeconds: { type: Number, default: 0 },
  estimatedMinutes: { type: Number, default: 0 },
}, { timestamps: true }));
