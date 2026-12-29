function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = Number.isInteger(error.status) ? error.status : 500;
  let message = status >= 500 ? 'Internal server error' : error.message;

  if (error.code === 11000) {
    status = 409;
    const field = error.keyPattern ? Object.keys(error.keyPattern)[0] : null;
    message = field === 'email' ? 'Email is already registered' : 'Duplicate record already exists';
  } else if (error.name === 'ValidationError') {
    status = 400;
    const details = Object.values(error.errors || {}).map((e) => e.message);
    message = details.length ? details.join('; ') : 'Validation failed';
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier format';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON request body';
  }

  if (status >= 500) console.error(error);
  res.status(status).json({ error: message });
}

module.exports = errorHandler;
