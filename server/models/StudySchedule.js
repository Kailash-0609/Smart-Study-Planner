const mongoose = require('mongoose');

// One document = one planned study (or revision) slot in the timetable.
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  topic: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', default: null }, // null for revision slots
  date: { type: String, required: true },       // YYYY-MM-DD
  startTime: { type: String, required: true },  // HH:MM
  durationMinutes: { type: Number, required: true, min: 5, max: 600 },
  type: { type: String, enum: ['study', 'revision'], default: 'study' },
  status: { type: String, enum: ['planned', 'completed', 'missed'], default: 'planned' },
  manual: { type: Boolean, default: false },    // manual slots are never deleted by regeneration
}, { timestamps: true });
schema.index({ user: 1, date: 1 });

module.exports = mongoose.model('StudySchedule', schema);
