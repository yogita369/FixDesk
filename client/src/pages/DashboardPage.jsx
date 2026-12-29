import { useCallback, useEffect, useState } from 'react';
import { complaintsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityPill } from '../components/StatusBadge';
import ComplaintModal from '../components/ComplaintModal';
import ComplaintDetailDrawer from '../components/ComplaintDetailDrawer';

const DEFAULT_STATUSES = ['Open', 'In Progress', 'Resolved', 'Reopened', 'Closed'];
const DEFAULT_CATEGORIES = ['Electrical', 'Plumbing', 'Cleaning', 'Internet', 'Other'];
const DEFAULT_PRIORITIES = ['Low', 'Medium', 'High'];

function formatShortDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const isAdmin = user.role === 'admin';

  const [meta, setMeta] = useState({
    statuses: DEFAULT_STATUSES,
    categories: DEFAULT_CATEGORIES,
    priorities: DEFAULT_PRIORITIES,
    allowedTransitions: {},
    transitionRoles: {},
  });
  const [stats, setStats] = useState({ total: 0, counts: {} });
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, totalPages: 1 });

  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Load metadata once
  useEffect(() => {
    complaintsApi
      .meta()
      .then((data) => setMeta(data))
      .catch(() => {});
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const data = await complaintsApi.stats();
      setStats(data);
    } catch {
      // Non-blocking; list request displays API errors
    }
  }, []);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await complaintsApi.list({
        status: statusFilter,
        category: categoryFilter,
        priority: priorityFilter,
        q: searchQuery,
        page,
        limit: 8,
      });
      setItems(data.items);
      setPagination({
        page: data.page,
        limit: data.limit,
        total: data.total,
        totalPages: data.totalPages,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, priorityFilter, searchQuery, page, logout]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  function selectStatusCard(nextStatus) {
    setStatusFilter((prev) => (prev === nextStatus ? '' : nextStatus));
    setPage(1);
  }

  function resetFilters() {
    setStatusFilter('');
    setCategoryFilter('');
    setPriorityFilter('');
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }

  function handleCreated() {
    setShowCreateModal(false);
    setToast('Complaint submitted successfully.');
    setPage(1);
    loadStats();
    loadComplaints();
  }

  function handleUpdated(updated) {
    setSelectedComplaint(updated);
    setItems((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
    loadStats();
    loadComplaints();
  }

  function handleDeleted(deletedId) {
    setSelectedComplaint(null);
    setItems((prev) => prev.filter((item) => item._id !== deletedId));
    setToast('Complaint deleted.');
    loadStats();
    loadComplaints();
  }

  const hasFilters = Boolean(statusFilter || categoryFilter || priorityFilter || searchQuery);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-mark brand-mark-dark">
            <span className="brand-logo" aria-hidden="true">F</span>
            <div>
              <span className="brand-name">FixDesk</span>
              <span className="brand-tagline">
                {isAdmin ? 'Admin Console' : 'Resident Portal'}
              </span>
            </div>
          </div>

          <div className="topbar-right">
            <div className="user-chip">
              <div className="user-avatar" aria-hidden="true">
                {user.name?.slice(0, 1).toUpperCase() || 'U'}
              </div>
              <div className="user-meta">
                <span className="user-name">{user.name}</span>
                <span className={`role-tag ${isAdmin ? 'role-admin' : 'role-resident'}`}>
                  {isAdmin ? 'Admin' : 'Resident'}
                </span>
              </div>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        <div className="page-header">
          <div>
            <h1>{isAdmin ? 'All Maintenance Complaints' : 'My Complaints'}</h1>
            <p className="muted">
              {isAdmin
                ? 'Assign technicians, manage status transitions, and track resolution progress.'
                : 'Submit new maintenance requests and track their status history.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Complaint
          </button>
        </div>

        {toast && <div className="toast-banner">{toast}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <section className="stats-grid" aria-label="Status counts">
          <button
            type="button"
            className={`stat-card ${statusFilter === '' ? 'is-selected' : ''}`}
            onClick={() => {
              setStatusFilter('');
              setPage(1);
            }}
          >
            <span className="stat-label">All Complaints</span>
            <strong className="stat-value">{stats.total ?? 0}</strong>
          </button>

          {['Open', 'In Progress', 'Resolved', 'Reopened', 'Closed'].map((status) => (
            <button
              key={status}
              type="button"
              className={`stat-card stat-${status.toLowerCase().replace(' ', '-')} ${
                statusFilter === status ? 'is-selected' : ''
              }`}
              onClick={() => selectStatusCard(status)}
            >
              <span className="stat-label">{status}</span>
              <strong className="stat-value">{stats.counts?.[status] ?? 0}</strong>
            </button>
          ))}
        </section>

        <section className="toolbar-card">
          <div className="search-wrap">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search title, location, description, or assignee..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {meta.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Priorities</option>
              {meta.priorities.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                Reset
              </button>
            )}
          </div>
        </section>

        <section className="table-card">
          {loading ? (
            <div className="empty-state">
              <div className="spinner" aria-hidden="true" />
              <p>Loading complaints...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <h3>{hasFilters ? 'No matching complaints found' : 'No complaints yet'}</h3>
              <p className="muted">
                {hasFilters
                  ? 'Try clearing your search or selecting a different status filter.'
                  : 'Create your first maintenance complaint to start tracking it here.'}
              </p>
              {hasFilters ? (
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  Clear Filters
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowCreateModal(true)}
                >
                  + New Complaint
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table className="complaints-table">
                  <thead>
                    <tr>
                      <th>Complaint</th>
                      <th>Category</th>
                      <th>Priority</th>
                      <th>Status</th>
                      {isAdmin && <th>Resident</th>}
                      <th>Assigned To</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item._id} onClick={() => setSelectedComplaint(item)}>
                        <td>
                          <div className="cell-title">{item.title}</div>
                          <div className="cell-sub">{item.location}</div>
                        </td>
                        <td>
                          <span className="chip">{item.category}</span>
                        </td>
                        <td>
                          <PriorityPill priority={item.priority} />
                        </td>
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                        {isAdmin && (
                          <td>
                            <div className="cell-primary">{item.createdBy?.name || 'Resident'}</div>
                          </td>
                        )}
                        <td>
                          <span className={item.assignedTo ? 'cell-primary' : 'muted-sm'}>
                            {item.assignedTo || 'Unassigned'}
                          </span>
                        </td>
                        <td className="muted-sm">{formatShortDate(item.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pagination-bar">
                <span className="muted-sm">
                  Showing <strong>{items.length}</strong> of <strong>{pagination.total}</strong>{' '}
                  complaint{pagination.total === 1 ? '' : 's'}
                </span>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <span className="page-indicator">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {showCreateModal && (
        <ComplaintModal
          categories={meta.categories}
          priorities={meta.priorities}
          onClose={() => setShowCreateModal(false)}
          onCreated={handleCreated}
        />
      )}

      {selectedComplaint && (
        <ComplaintDetailDrawer
          complaint={selectedComplaint}
          user={user}
          allowedTransitions={meta.allowedTransitions}
          transitionRoles={meta.transitionRoles}
          onClose={() => setSelectedComplaint(null)}
          onUpdated={handleUpdated}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
