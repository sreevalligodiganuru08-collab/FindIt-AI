import React, { useState } from 'react';
import { useAuth } from '../context/useAuth';

const ProfileSettings = ({ onNavigate }) => {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    password: '',
    notificationPreferences: {
      email: user?.notificationPreferences?.email ?? true,
      matches: user?.notificationPreferences?.matches ?? true,
      messages: user?.notificationPreferences?.messages ?? true,
    },
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const setPreference = (field, value) =>
    setForm((current) => ({
      ...current,
      notificationPreferences: { ...current.notificationPreferences, [field]: value },
    }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    const payload = { ...form };
    if (!payload.password) delete payload.password;

    const result = await updateProfile(payload);
    if (result.success) {
      setMessage('Profile settings saved.');
      setForm((current) => ({ ...current, password: '' }));
    } else {
      setError(result.message || 'Failed to update profile.');
    }
    setSaving(false);
  };

  return (
    <div style={styles.container}>
      <div className="glass-card" style={styles.card}>
        <div className="flex-between mb-3">
          <div>
            <h1>Profile Settings</h1>
            <p style={styles.subtitle}>Manage contact details, trust profile, and alerts.</p>
          </div>
          <button className="btn btn-secondary" onClick={() => onNavigate('dashboard')}>
            Back
          </button>
        </div>

        <div className="metrics-grid">
          <div className="glass-card metric-card">
            <span className="metric-value">{user?.trustScore ?? 50}</span>
            <span className="metric-label">Trust Score</span>
          </div>
          <div className="glass-card metric-card">
            <span className="metric-value">${user?.rewardsEarned ?? 0}</span>
            <span className="metric-label">Rewards Earned</span>
          </div>
        </div>

        {message && <div className="text-success mb-2">{message}</div>}
        {error && <div className="text-danger mb-2">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Username</label>
              <input className="form-input" value={form.username} onChange={(e) => setField('username', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input className="form-input" type="password" value={form.password} onChange={(e) => setField('password', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Bio</label>
            <textarea className="form-input" rows="3" value={form.bio} onChange={(e) => setField('bio', e.target.value)} />
          </div>

          <div style={styles.preferenceGrid}>
            {['email', 'matches', 'messages'].map((preference) => (
              <label key={preference} style={styles.preference}>
                <input
                  type="checkbox"
                  checked={form.notificationPreferences[preference]}
                  onChange={(e) => setPreference(preference, e.target.checked)}
                />
                <span>{preference} alerts</span>
              </label>
            ))}
          </div>

          <button className="btn btn-primary mt-3" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </div>
    </div>
  );
};

const styles = {
  container: {
    paddingBottom: '3rem',
  },
  card: {
    maxWidth: '900px',
    margin: '0 auto',
  },
  subtitle: {
    color: 'var(--text-secondary)',
  },
  preferenceGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  preference: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: 'var(--text-secondary)',
  },
};

export default ProfileSettings;
