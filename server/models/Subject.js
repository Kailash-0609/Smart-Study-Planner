const mongoose = require('mongoose');

module.exports = mongoose.model('Subject', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: [true, 'Subject name is required'], trim: true, maxlength: 100 },
  description: { type: String, default: '', trim: true, maxlength: 500 },
  examDate: { type: Date, required: [true, 'Exam date is required'] },
  color: { type: String, default: '#0f766e' },
}, { timestamps: true }));
