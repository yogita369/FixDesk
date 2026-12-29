import { useState } from 'react';
import { complaintsApi } from '../api/client';

const DEFAULT_CATEGORIES = ['Electrical', 'Plumbing', 'Cleaning', 'Internet', 'Other'];
const DEFAULT_PRIORITIES = ['Low', 'Medium', 'High'];

export default function ComplaintModal({ categories = DEFAULT_CATEGORIES, priorities = DEFAULT_PRIORITIES, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    category: categories[0] || 'Electrical',
    priority: 'Medium',
    location: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please enter a short title for the issue.');
      return;
    }
    if (!form.location.trim()) {
      setError('Please specify where the issue is located.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const data = await complaintsApi.create({
        title: form.title.trim(),
        category: form.category,
        priority: form.priority,
        location: form.location.trim(),
        description: form.description.trim(),
      });
      onCreated(data.complaint);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-complaint-title" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 id="new-complaint-title">New Maintenance Complaint</h2>
            <p className="muted">Describe the issue clearly so the maintenance team can resolve it quickly.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          {error && <div className="alert alert-error">{error}</div>}

          <label className="field">
            <span>Issue Title *</span>
            <input
              type="text"
              maxLength={100}
              placeholder="e.g., Water tap leaking in kitchen"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              autoFocus
            />
          </label>

          <div className="field-row">
            <label className="field">
              <span>Category *</span>
              <select value={form.category} onChange={(e) => updateField('category', e.target.value)}>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Priority</span>
              <select value={form.priority} onChange={(e) => updateField('priority', e.target.value)}>
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            <span>Location *</span>
            <input
              type="text"
              maxLength={100}
              placeholder="e.g., Block B - Flat 204"
              value={form.location}
              onChange={(e) => updateField('location', e.target.value)}
            />
          </label>

          <label className="field">
            <span>Description</span>
            <textarea
              rows={4}
              maxLength={1000}
              placeholder="Add any helpful details, timing, or exact spot..."
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
            />
            <span className="field-hint">{form.description.length}/1000</span>
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
