// Central error handling: turns any error into a clean JSON response.
exports.notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
};

exports.errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let status = err.status || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = err.message;
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(', '); }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid id or value'; }
  else if (err.code === 11000) { status = 409; message = 'That value already exists'; }
  else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') { status = 401; message = 'Session expired. Please log in again.'; }
  if (status === 500) console.error(err);
  res.status(status).json({ message });
};
