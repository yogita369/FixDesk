import { useEffect, useState } from 'react';
import { complaintsApi } from '../api/client';
import { StatusBadge, PriorityPill } from './StatusBadge';

const WORKFLOW_STEPS = ['Open', 'In Progress', 'Resolved', 'Closed'];

function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAvailableTransitions(complaint, user, allowedTransitions = {}, transitionRoles = {}) {
  const nextStatuses = allowedTransitions[complaint.status] || [];
  return nextStatuses.filter((next) => {
    const roles = transitionRoles[`${complaint.status}->${next}`] || [];
    return roles.includes(user.role);
  });
}

export default function ComplaintDetailDrawer({
  complaint,
  user,
  allowedTransitions,
  transitionRoles,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [assignee, setAssignee] = useState(complaint.assignedTo || '');
  const [statusNote, setStatusNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setAssignee(complaint.assignedTo || '');
    setStatusNote('');
    setError('');
    setSuccess('');
  }, [complaint._id, complaint.assignedTo, complaint.status]);

  const isAdmin = user.role === 'admin';
  const nextOptions = getAvailableTransitions(complaint, user, allowedTransitions, transitionRoles);
  const canDelete = isAdmin || complaint.status === 'Open';
  const currentStepIdx =
    complaint.status === 'Reopened' ? 1 : WORKFLOW_STEPS.indexOf(complaint.status);

  async function handleAssign(e) {
    e.preventDefault();
    if (!assignee.trim()) {
      setError('Enter a staff or vendor name to assign.');
      return;
    }
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const data = await complaintsApi.assign(complaint._id, assignee.trim());
      setSuccess(`Assigned to ${data.complaint.assignedTo}.`);
      onUpdated(data.complaint);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleTransition(nextStatus) {
    if (nextStatus === 'Reopened' && !statusNote.trim()) {
      setError('Please add a short note explaining why you are reopening this complaint.');
      return;
    }
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const data = await complaintsApi.updateStatus(complaint._id, nextStatus, statusNote.trim());
      setStatusNote('');
      setSuccess(`Status moved to "${nextStatus}".`);
      onUpdated(data.complaint);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this complaint permanently?')) return;
    setBusy(true);
    setError('');
    try {
      await complaintsApi.remove(complaint._id);
      onDeleted(complaint._id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title-group">
            <div className="drawer-badges">
              <StatusBadge status={complaint.status} />
              <PriorityPill priority={complaint.priority} />
              <span className="chip">{complaint.category}</span>
            </div>
            <h2>{complaint.title}</h2>
            <p className="muted">
              {complaint.location} · Submitted {formatDateTime(complaint.createdAt)}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close drawer">
            ✕
          </button>
        </div>

        <div className="drawer-body">
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <section className="drawer-section">
            <h3>Workflow Progress</h3>
            <div className="workflow-track">
              {WORKFLOW_STEPS.map((step, idx) => {
                const done = idx < currentStepIdx;
                const active = idx === currentStepIdx;
                return (
                  <div
                    key={step}
                    className={`workflow-step ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}`}
                  >
                    <div className="workflow-dot">{done ? '✓' : idx + 1}</div>
                    <span>{step === 'In Progress' && complaint.status === 'Reopened' ? 'Reopened' : step}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="drawer-section">
            <h3>Details</h3>
            <p className="detail-description">
              {complaint.description || 'No extra description was provided.'}
            </p>
            <dl className="meta-grid">
              <div>
                <dt>Reported By</dt>
                <dd>{complaint.createdBy?.name || 'Resident'}</dd>
                <span className="meta-sub">{complaint.createdBy?.email || ''}</span>
              </div>
              <div>
                <dt>Assigned To</dt>
                <dd>{complaint.assignedTo || 'Unassigned'}</dd>
              </div>
              <div>
                <dt>Last Updated</dt>
                <dd>{formatDateTime(complaint.updatedAt)}</dd>
              </div>
              <div>
                <dt>Complaint ID</dt>
                <dd className="mono">{complaint._id.slice(-8).toUpperCase()}</dd>
              </div>
            </dl>
          </section>

          {isAdmin && complaint.status !== 'Closed' && (
            <section className="drawer-section action-box">
              <h3>Assign Maintenance Staff</h3>
              <form onSubmit={handleAssign} className="assign-form">
                <input
                  type="text"
                  maxLength={60}
                  placeholder="e.g., Ramesh Verma (Plumber)"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                />
                <button type="submit" className="btn btn-secondary" disabled={busy}>
                  {complaint.assignedTo ? 'Reassign' : 'Assign'}
                </button>
              </form>
            </section>
          )}

          {nextOptions.length > 0 ? (
            <section className="drawer-section action-box">
              <h3>Update Status</h3>
              <label className="field">
                <span>
                  Note {nextOptions.includes('Reopened') ? '(required if reopening)' : '(optional)'}
                </span>
                <textarea
                  rows={2}
                  maxLength={300}
                  placeholder="Add an update or resolution note..."
                  value={statusNote}
                  onChange={(e) => {
                    setStatusNote(e.target.value);
                    if (error) setError('');
                  }}
                />
              </label>
              <div className="action-buttons">
                {nextOptions.map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={busy}
                    className={`btn ${
                      status === 'Reopened' ? 'btn-danger-outline' : 'btn-primary'
                    }`}
                    onClick={() => handleTransition(status)}
                  >
                    {status === 'Closed' ? 'Confirm & Close' : `Mark as ${status}`}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section className="drawer-section info-note">
              {complaint.status === 'Closed'
                ? 'This complaint is closed. No further status updates are allowed.'
                : complaint.status === 'Resolved' && isAdmin
                  ? 'Waiting for resident confirmation, or you can close it from the admin panel.'
                  : `Current status is "${complaint.status}". Only an administrator can move it to the next step.`}
            </section>
          )}

          <section className="drawer-section">
            <h3>Activity History</h3>
            <ol className="timeline">
              {[...(complaint.history || [])].reverse().map((entry, index) => (
                <li key={`${entry.changedAt}-${index}`} className="timeline-item">
                  <span className="timeline-marker" />
                  <div className="timeline-content">
                    <div className="timeline-top">
                      <StatusBadge status={entry.status} />
                      <span className="muted-sm">{formatDateTime(entry.changedAt)}</span>
                    </div>
                    {entry.note && <p className="timeline-note">{entry.note}</p>}
                    <span className="muted-sm">
                      by {entry.changedBy?.name || 'User'}
                      {entry.changedBy?.role === 'admin' ? ' (Admin)' : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {canDelete && (
            <section className="drawer-section drawer-danger-zone">
              <button type="button" className="btn btn-danger-ghost" disabled={busy} onClick={handleDelete}>
                Delete Complaint
              </button>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
