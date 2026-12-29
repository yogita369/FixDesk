const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

async function authenticate(req, res, next) {
  const authorization = req.get('authorization');
  const [scheme, token, extra] = authorization ? authorization.split(' ') : [];
  if (scheme !== 'Bearer' || !token || extra) {
    const error = new Error('Authentication required');
    error.status = 401;
    return next(error);
  }

  if (!process.env.JWT_SECRET) {
    const error = new Error('JWT_SECRET is not configured');
    error.status = 500;
    return next(error);
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    const authError = new Error('Invalid or expired token');
    authError.status = 401;
    return next(authError);
  }

  if (!payload || typeof payload.sub !== 'string' || !mongoose.Types.ObjectId.isValid(payload.sub)) {
    const error = new Error('Invalid or expired token');
    error.status = 401;
    return next(error);
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    const error = new Error('Authentication required');
    error.status = 401;
    return next(error);
  }

  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    const error = new Error('Administrator access required');
    error.status = 403;
    return next(error);
  }
  next();
}

module.exports = authenticate;
module.exports.requireAdmin = requireAdmin;
