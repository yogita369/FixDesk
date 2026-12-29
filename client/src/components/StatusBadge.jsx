const STATUS_CLASS = {
  Open: 'badge badge-open',
  'In Progress': 'badge badge-progress',
  Resolved: 'badge badge-resolved',
  Closed: 'badge badge-closed',
  Reopened: 'badge badge-reopened',
};

const PRIORITY_CLASS = {
  High: 'priority priority-high',
  Medium: 'priority priority-medium',
  Low: 'priority priority-low',
};

export function StatusBadge({ status }) {
  return <span className={STATUS_CLASS[status] || 'badge badge-closed'}>{status}</span>;
}

export function PriorityPill({ priority }) {
  return (
    <span className={PRIORITY_CLASS[priority] || 'priority priority-medium'}>
      <span className="priority-dot" aria-hidden="true" />
      {priority}
    </span>
  );
}
