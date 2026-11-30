const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const pick = require('../utils/pick');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const emailRe = /^\S+@\S+\.\S+$/;

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  if (!emailRe.test(email)) throw httpError(400, 'Enter a valid email address');
  if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');
  if (await User.findOne({ email: email.toLowerCase() })) throw httpError(409, 'An account with this email already exists');
  const user = await User.create({ ...pick(req.body, ['name', 'email', 'password', 'university', 'course', 'semester']) });
  res.status(201).json({ token: sign(user._id), user });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw httpError(401, 'Incorrect email or password');
  res.json({ token: sign(user._id), user });
});

exports.me = asyncHandler(async (req, res) => res.json({ user: req.user }));

// ----- Profile & settings -----
exports.updateProfile = asyncHandler(async (req, res) => {
  const fields = ['name', 'email', 'university', 'course', 'semester', 'dailyStudyHours', 'studyStartHour', 'revisionDays', 'maxTopicsPerDay', 'browserNotifications'];
  const data = pick(req.body, fields);
  if (data.email !== undefined && !emailRe.test(data.email)) throw httpError(400, 'Enter a valid email address');
  req.user.set(data);
  await req.user.save();
  res.json({ user: req.user });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw httpError(400, 'Current and new password are required');
  if (newPassword.length < 6) throw httpError(400, 'New password must be at least 6 characters');
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) throw httpError(401, 'Current password is incorrect');
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated' });
});
