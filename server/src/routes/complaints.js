const express = require('express');
const Complaint = require('../models/Complaint');
const {
  STATUSES,
  CATEGORIES,
  PRIORITIES,
  ALLOWED_TRANSITIONS,
  TRANSITION_ROLES,
} = require('../models/Complaint');
const authenticate = require('../middleware/auth');
const { requireAdmin } = require('../middleware/auth');
const {
  validateObjectId,
  validateCreateComplaint,
  validateAssignComplaint,
  validateStatusUpdate,
  validateListQuery,
} = require('../validators/complaints');

const router = express.Router();

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function canViewComplaint(user, complaint) {
  return user.role === 'admin' || complaint.createdBy._id?.equals(user._id) || complaint.createdBy.equals?.(user._id);
}

// All complaint endpoints require authentication
router.use(authenticate);

// GET /api/complaints/meta — enums and workflow rules for frontend
router.get('/meta', (req, res) => {
  res.json({
    statuses: STATUSES,
    categories: CATEGORIES,
    priorities: PRIORITIES,
    allowedTransitions: ALLOWED_TRANSITIONS,
    transitionRoles: TRANSITION_ROLES,
  });
});

// GET /api/complaints/stats — status and category counts
router.get('/stats', async (req, res) => {
  const match = req.user.role === 'admin' ? {} : { createdBy: req.user._id };

  const [statusRows, categoryRows] = await Promise.all([
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const counts = {};
  for (const status of STATUSES) counts[status] = 0;
  let total = 0;
  for (const row of statusRows) {
    counts[row._id] = row.count;
    total += row.count;
  }

  const byCategory = {};
  for (const category of CATEGORIES) byCategory[category] = 0;
  for (const row of categoryRows) {
    byCategory[row._id] = row.count;
  }

  res.json({ total, counts, byCategory });
});

// GET /api/complaints — list with search, filter, and pagination
router.get('/', validateListQuery, async (req, res) => {
  const { status, category, priority, q, page, limit } = req.listQuery;
  const filter = {};

  if (req.user.role !== 'admin') {
    filter.createdBy = req.user._id;
  }
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { title: regex },
      { location: regex },
      { description: regex },
      { assignedTo: regex },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Complaint.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'name email role')
      .populate('history.changedBy', 'name email role'),
    Complaint.countDocuments(filter),
  ]);

  res.json({
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

// POST /api/complaints — create a new complaint
router.post('/', validateCreateComplaint, async (req, res) => {
  const { title, description, category, location, priority } = req.body;

  const complaint = await Complaint.create({
    title,
    description,
    category,
    location,
    priority,
    status: 'Open',
    createdBy: req.user._id,
    history: [
      {
        status: 'Open',
        changedBy: req.user._id,
        note: 'Complaint submitted',
        changedAt: new Date(),
      },
    ],
  });

  await complaint.populate('createdBy', 'name email role');
  await complaint.populate('history.changedBy', 'name email role');

  res.status(201).json({ complaint });
});

// GET /api/complaints/:id — view single complaint with history
router.get('/:id', validateObjectId, async (req, res) => {
  const complaint = await Complaint.findById(req.params.id)
    .populate('createdBy', 'name email role')
    .populate('history.changedBy', 'name email role');

  if (!complaint) throw httpError(404, 'Complaint not found');
  if (!canViewComplaint(req.user, complaint)) {
    throw httpError(403, 'You do not have permission to view this complaint');
  }

  res.json({ complaint });
});

// PATCH /api/complaints/:id/assign — admin assigns staff
router.patch('/:id/assign', requireAdmin, validateObjectId, validateAssignComplaint, async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw httpError(404, 'Complaint not found');
  if (complaint.status === 'Closed') {
    throw httpError(400, 'Cannot assign a closed complaint');
  }

  const previous = complaint.assignedTo;
  complaint.assignedTo = req.body.assignedTo;
  complaint.history.push({
    status: complaint.status,
    changedBy: req.user._id,
    note: previous
      ? `Reassigned from ${previous} to ${req.body.assignedTo}`
      : `Assigned to ${req.body.assignedTo}`,
    changedAt: new Date(),
  });

  await complaint.save();
  await complaint.populate('createdBy', 'name email role');
  await complaint.populate('history.changedBy', 'name email role');

  res.json({ complaint });
});

// PATCH /api/complaints/:id/status — enforce workflow and role rules
router.patch('/:id/status', validateObjectId, validateStatusUpdate, async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw httpError(404, 'Complaint not found');

  if (!canViewComplaint(req.user, complaint)) {
    throw httpError(403, 'You do not have permission to update this complaint');
  }

  const nextStatus = req.body.status;
  const currentStatus = complaint.status;
  const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];

  if (!allowedNext.includes(nextStatus)) {
    const allowedText = allowedNext.length ? allowedNext.join(', ') : 'none (complaint is closed)';
    throw httpError(400, `Cannot change status from "${currentStatus}" to "${nextStatus}". Allowed next: ${allowedText}`);
  }

  const transitionKey = `${currentStatus}->${nextStatus}`;
  const allowedRoles = TRANSITION_ROLES[transitionKey] || [];
  if (!allowedRoles.includes(req.user.role)) {
    throw httpError(403, `Only ${allowedRoles.join(' or ')} can change status from "${currentStatus}" to "${nextStatus}"`);
  }

  if (nextStatus === 'Reopened' && !req.body.note) {
    throw httpError(400, 'Please provide a note explaining why the complaint is being reopened');
  }

  complaint.status = nextStatus;
  complaint.history.push({
    status: nextStatus,
    changedBy: req.user._id,
    note: req.body.note || `Status changed from ${currentStatus} to ${nextStatus}`,
    changedAt: new Date(),
  });

  await complaint.save();
  await complaint.populate('createdBy', 'name email role');
  await complaint.populate('history.changedBy', 'name email role');

  res.json({ complaint });
});

// DELETE /api/complaints/:id — owner or admin may delete an Open complaint
router.delete('/:id', validateObjectId, async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw httpError(404, 'Complaint not found');

  if (!canViewComplaint(req.user, complaint)) {
    throw httpError(403, 'You do not have permission to delete this complaint');
  }
  if (req.user.role !== 'admin' && complaint.status !== 'Open') {
    throw httpError(400, 'Only Open complaints can be deleted by residents');
  }

  await complaint.deleteOne();
  res.json({ deleted: true, id: req.params.id });
});

module.exports = router;
