const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
  email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  university: { type: String, default: '', trim: true },
  course: { type: String, default: '', trim: true },
  semester: { type: String, default: '', trim: true },
  // Study preferences used by the scheduler
  dailyStudyHours: { type: Number, default: 4, min: [1, 'Daily study hours must be at least 1'], max: [16, 'Daily study hours cannot exceed 16'] },
  studyStartHour: { type: Number, default: 9, min: 0, max: 20 },
  revisionDays: { type: Number, default: 2, min: 0, max: 7 },
  maxTopicsPerDay: { type: Number, default: 3, min: 1, max: 8 },
  browserNotifications: { type: Boolean, default: false },
}, { timestamps: true });

userSchema.pre('save', async function hash(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
userSchema.methods.matchPassword = function matchPassword(plain) { return bcrypt.compare(plain, this.password); };
userSchema.set('toJSON', { transform: (doc, ret) => { delete ret.password; delete ret.__v; return ret; } });

module.exports = mongoose.model('User', userSchema);
