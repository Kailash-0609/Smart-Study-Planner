// Verifies the JWT and attaches the logged-in user to req.user.
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

module.exports = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw httpError(401, 'Not authorized: token missing');
  const { id } = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  const user = await User.findById(id);
  if (!user) throw httpError(401, 'User no longer exists');
  req.user = user;
  next();
});
