const mongoose = require('mongoose');

module.exports = mongoose.model('Topic', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
  name: { type: String, required: [true, 'Topic name is required'], trim: true, maxlength: 120 },
  description: { type: String, default: '', trim: true, maxlength: 500 },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  estimatedMinutes: { type: Number, default: 60, min: [5, 'Estimated time must be at least 5 minutes'], max: 1440 },
  status: { type: String, enum: ['pending', 'in-progress', 'completed'], default: 'pending' },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' }, // recalculated by the scheduler
  missedCount: { type: Number, default: 0 },   // how many planned sessions were missed
  actualMinutes: { type: Number, default: 0 }, // total time recorded by the study timer
  completedAt: { type: Date, default: null },
}, { timestamps: true }));
