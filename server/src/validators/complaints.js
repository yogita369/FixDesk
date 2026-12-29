const mongoose = require('mongoose');
const { STATUSES, CATEGORIES, PRIORITIES } = require('../models/Complaint');

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function isObjectBody(body) {
  return Boolean(body && typeof body === 'object' && !Array.isArray(body));
}

function validateObjectId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return next(badRequest('Invalid complaint ID'));
  }
  next();
}

function validateCreateComplaint(req, res, next) {
  if (!isObjectBody(req.body)) {
    return next(badRequest('Request body must be a JSON object'));
  }

  const { title, description, category, location, priority } = req.body;

  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
    return next(badRequest('Title is required and must be at most 100 characters'));
  }

  if (description !== undefined && (typeof description !== 'string' || description.trim().length > 1000)) {
    return next(badRequest('Description must be a string up to 1000 characters'));
  }

  if (typeof category !== 'string' || !CATEGORIES.includes(category)) {
    return next(badRequest(`Category must be one of: ${CATEGORIES.join(', ')}`));
  }

  if (typeof location !== 'string' || !location.trim() || location.trim().length > 100) {
    return next(badRequest('Location is required and must be at most 100 characters'));
  }

  const normalizedPriority = priority === undefined || priority === '' ? 'Medium' : priority;
  if (typeof normalizedPriority !== 'string' || !PRIORITIES.includes(normalizedPriority)) {
    return next(badRequest(`Priority must be one of: ${PRIORITIES.join(', ')}`));
  }

  req.body = {
    title: title.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    category,
    location: location.trim(),
    priority: normalizedPriority,
  };
  next();
}

function validateAssignComplaint(req, res, next) {
  if (!isObjectBody(req.body)) {
    return next(badRequest('Request body must be a JSON object'));
  }

  const { assignedTo } = req.body;
  if (typeof assignedTo !== 'string' || !assignedTo.trim() || assignedTo.trim().length > 60) {
    return next(badRequest('assignedTo is required and must be at most 60 characters'));
  }

  req.body = { assignedTo: assignedTo.trim() };
  next();
}

function validateStatusUpdate(req, res, next) {
  if (!isObjectBody(req.body)) {
    return next(badRequest('Request body must be a JSON object'));
  }

  const { status, note } = req.body;
  if (typeof status !== 'string' || !STATUSES.includes(status)) {
    return next(badRequest(`Status must be one of: ${STATUSES.join(', ')}`));
  }

  if (note !== undefined && (typeof note !== 'string' || note.trim().length > 300)) {
    return next(badRequest('Note must be a string up to 300 characters'));
  }

  req.body = {
    status,
    note: typeof note === 'string' ? note.trim() : '',
  };
  next();
}

function validateListQuery(req, res, next) {
  const { status, category, priority, q } = req.query;

  if (status && (!STATUSES.includes(status))) {
    return next(badRequest(`Invalid status filter. Allowed: ${STATUSES.join(', ')}`));
  }
  if (category && (!CATEGORIES.includes(category))) {
    return next(badRequest(`Invalid category filter. Allowed: ${CATEGORIES.join(', ')}`));
  }
  if (priority && (!PRIORITIES.includes(priority))) {
    return next(badRequest(`Invalid priority filter. Allowed: ${PRIORITIES.join(', ')}`));
  }

  const rawPage = req.query.page === undefined ? 1 : Number(req.query.page);
  const rawLimit = req.query.limit === undefined ? 10 : Number(req.query.limit);
  if (!Number.isInteger(rawPage) || rawPage < 1) {
    return next(badRequest('page must be a positive integer'));
  }
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 50) {
    return next(badRequest('limit must be an integer between 1 and 50'));
  }

  req.listQuery = {
    status: status || null,
    category: category || null,
    priority: priority || null,
    q: typeof q === 'string' ? q.trim().slice(0, 100) : '',
    page: rawPage,
    limit: rawLimit,
  };
  next();
}

module.exports = {
  validateObjectId,
  validateCreateComplaint,
  validateAssignComplaint,
  validateStatusUpdate,
  validateListQuery,
};
