function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = Number.isInteger(error.status) ? error.status : 500;
  let message = status >= 500 ? 'Internal server error' : error.message;

  if (error.code === 11000) {
    status = 409;
    message = 'Email is already registered';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON request body';
  }

  if (status >= 500) console.error(error);
  res.status(status).json({ error: message });
}

module.exports = errorHandler;
