import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (mode === 'register' && !form.name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!form.email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(form.email.trim(), form.password);
      } else {
        await register(form.name.trim(), form.email.trim(), form.password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-brand-panel">
        <div className="brand-mark">
          <span className="brand-logo" aria-hidden="true">F</span>
          <span className="brand-name">FixDesk</span>
        </div>

        <div className="auth-hero">
          <h1>Track every maintenance issue from report to resolution.</h1>
          <p>
            A structured workspace for residents to raise complaints and for facility admins to
            assign technicians, enforce workflow steps, and keep a complete audit trail.
          </p>
        </div>

        <div className="auth-highlights">
          <div className="highlight-card">
            <span className="highlight-title">Role-Based Access</span>
            <span className="highlight-sub">Separate resident and administrator workflows</span>
          </div>
          <div className="highlight-card">
            <span className="highlight-title">Verified Status Flow</span>
            <span className="highlight-sub">Open → In Progress → Resolved → Closed / Reopened</span>
          </div>
          <div className="highlight-card">
            <span className="highlight-title">Full Audit History</span>
            <span className="highlight-sub">Every assignment, status move, and note logged</span>
          </div>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'is-active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'is-active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Create account
            </button>
          </div>

          <div className="auth-heading">
            <h2>{mode === 'login' ? 'Welcome back' : 'Register as a resident'}</h2>
            <p className="muted">
              {mode === 'login'
                ? 'Sign in with your resident or admin account to continue.'
                : 'New accounts start with resident access. Admin accounts are seeded securely.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="form-stack">
            {error && <div className="alert alert-error">{error}</div>}

            {mode === 'register' && (
              <label className="field">
                <span>Full Name</span>
                <input
                  type="text"
                  maxLength={60}
                  autoComplete="name"
                  placeholder="Aarav Sharma"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                />
              </label>
            )}

            <label className="field">
              <span>Email Address</span>
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
              />
            </label>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign in to FixDesk'
                  : 'Create Resident Account'}
            </button>
          </form>

          <p className="auth-footer-note">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              className="link-btn"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Register here' : 'Sign in'}
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
