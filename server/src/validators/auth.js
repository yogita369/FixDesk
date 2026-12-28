function invalidRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function validateBody(req, res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    next(invalidRequest('Request body must be a JSON object'));
    return false;
  }
  return true;
}

function validateRegister(req, res, next) {
  if (!validateBody(req, res, next)) return;

  const { name, email, password } = req.body;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 60) {
    return next(invalidRequest('Name is required and must be at most 60 characters'));
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return next(invalidRequest('A valid email is required'));
  }
  if (typeof password !== 'string' || password.length < 8) {
    return next(invalidRequest('Password must be at least 8 characters'));
  }

  req.body = { name: name.trim(), email: email.trim().toLowerCase(), password };
  next();
}

function validateLogin(req, res, next) {
  if (!validateBody(req, res, next)) return;

  const { email, password } = req.body;
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return next(invalidRequest('A valid email is required'));
  }
  if (typeof password !== 'string' || password.length < 8) {
    return next(invalidRequest('Password must be at least 8 characters'));
  }

  req.body = { email: email.trim().toLowerCase(), password };
  next();
}

module.exports = { validateRegister, validateLogin };
