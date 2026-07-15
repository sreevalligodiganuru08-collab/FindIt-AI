import React, { useState } from 'react';
import { useAuth } from '../context/useAuth';

const AdminLogin = ({ onNavigate }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(false);

    if (!password) {
      setError('Admin access password is required');
      return;
    }

    setLoading(true);
    try {
      // Admin authentication using the auto-provisioning route
      const res = await login('admin@findit.ai', password);
      if (res.success) {
        onNavigate('admin-dashboard');
      } else {
        setError(res.message || 'Invalid admin credentials');
      }
    } catch (err) {
      setError(err.message || 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div className="glass-card" style={styles.card}>
        <div style={styles.header}>
          <span style={styles.badge}>🛡️ Operations Control</span>
          <h2 style={styles.title}>Secure Admin Access</h2>
          <p style={styles.subtitle}>
            Enter admin credentials to access the central operations center.
          </p>
        </div>

        {error && (
          <div style={styles.errorAlert} className="pulse">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div className="form-group">
            <label className="form-label">Admin Email</label>
            <input
              type="email"
              className="form-input"
              value="admin@findit.ai"
              disabled
              style={{ background: 'rgba(0,0,0,0.03)', color: 'var(--text-secondary)' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Access Password *</label>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={styles.submitBtn}
            disabled={loading}
          >
            {loading ? 'Authorizing Access...' : 'Verify & Enter Portal 🛡️'}
          </button>
        </form>

        <div style={styles.backRow}>
          <button
            type="button"
            style={styles.backBtn}
            onClick={() => onNavigate('landing')}
          >
            ⬅️ Back to Landing Page
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '65vh',
    padding: '1rem 0',
  },
  card: {
    width: '100%',
    maxWidth: '440px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
  },
  header: {
    textAlign: 'center',
    marginBottom: '2rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
  },
  badge: {
    background: 'rgba(239, 68, 68, 0.08)',
    border: '1px solid rgba(239, 68, 68, 0.15)',
    color: 'var(--error)',
    padding: '0.25rem 0.75rem',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: '1.75rem',
    color: 'var(--text-primary)',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    fontSize: '0.85rem',
  },
  errorAlert: {
    background: 'rgba(239, 68, 68, 0.08)',
    color: 'var(--error)',
    border: '1px solid rgba(239, 68, 68, 0.15)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.75rem 1rem',
    marginBottom: '1.5rem',
    fontSize: '0.85rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
  },
  submitBtn: {
    marginTop: '1rem',
    padding: '0.85rem',
    background: 'linear-gradient(135deg, var(--error) 0%, #a855f7 100%)',
    boxShadow: '0 4px 15px rgba(239, 68, 68, 0.2)',
  },
  backRow: {
    textAlign: 'center',
    marginTop: '1.5rem',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    cursor: 'pointer',
    textDecoration: 'underline',
    fontWeight: '600',
    transition: 'var(--transition)',
    ':hover': {
      color: 'var(--text-primary)',
    },
  },
};

export default AdminLogin;
