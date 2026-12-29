const mongoose = require('mongoose');

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed', 'Reopened'];
const CATEGORIES = ['Electrical', 'Plumbing', 'Cleaning', 'Internet', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High'];

// Allowed status workflow transitions:
// Open -> In Progress -> Resolved -> Closed
// Resolved -> Reopened -> In Progress
const ALLOWED_TRANSITIONS = {
  Open: ['In Progress'],
  'In Progress': ['Resolved'],
  Resolved: ['Closed', 'Reopened'],
  Reopened: ['In Progress'],
  Closed: [],
};

// Role rules per transition
const TRANSITION_ROLES = {
  'Open->In Progress': ['admin'],
  'In Progress->Resolved': ['admin'],
  'Resolved->Closed': ['admin', 'resident'],
  'Resolved->Reopened': ['resident'],
  'Reopened->In Progress': ['admin'],
};

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, trim: true, maxlength: 300 },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000 },
    category: { type: String, enum: CATEGORIES, required: true },
    location: { type: String, required: true, trim: true, maxlength: 100 },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Open' },
    assignedTo: { type: String, trim: true, maxlength: 60 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    history: [historySchema],
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ category: 1 });

module.exports = mongoose.model('Complaint', complaintSchema);
module.exports.STATUSES = STATUSES;
module.exports.CATEGORIES = CATEGORIES;
module.exports.PRIORITIES = PRIORITIES;
module.exports.ALLOWED_TRANSITIONS = ALLOWED_TRANSITIONS;
module.exports.TRANSITION_ROLES = TRANSITION_ROLES;
