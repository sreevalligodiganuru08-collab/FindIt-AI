import React, { useEffect, useState } from 'react';
import { apiCall } from '../utils/api';

const AdminDashboard = ({ onNavigate }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiCall('/admin/analytics', { method: 'GET' });
      if (res.success) {
        setAnalytics(res.data);
      } else {
        setError('Failed to retrieve system operations analytics.');
      }
    } catch (err) {
      setError(err.message || 'Error connecting to admin operations API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div style={styles.loaderContainer}>
        <div style={styles.spinner}></div>
        <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>Loading Operations Dashboard...</p>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="glass-card text-center" style={{ padding: '3rem' }}>
        <h3 style={{ color: 'var(--error)' }}>🔒 Unauthorized or Error</h3>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>{error || 'Access denied.'}</p>
        <button className="btn btn-secondary mt-2" onClick={() => onNavigate('landing')}>
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <span style={styles.badge}>🛡️ SYSTEM OPERATIONS CENTER</span>
          <h1 style={styles.title}>Operations & AI Control Panel</h1>
          <p style={styles.subtitle}>Real-time system diagnostics, community trust, and recovery telemetry.</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchAnalytics}>
          🔄 Refresh Operations
        </button>
      </div>

      {/* Metrics Row */}
      <div style={styles.metricsGrid}>
        <div className="glass-card" style={styles.metricCard}>
          <span style={styles.metricVal}>{analytics.users}</span>
          <span style={styles.metricLabel}>Total Registered Users</span>
        </div>
        <div className="glass-card" style={styles.metricCard}>
          <span style={styles.metricVal}>{analytics.totalReports}</span>
          <span style={styles.metricLabel}>Total Items Reported</span>
        </div>
        <div className="glass-card" style={styles.metricCard}>
          <span style={{ ...styles.metricVal, color: 'var(--success)' }}>
            {analytics.successfullyRecoveredItems}
          </span>
          <span style={styles.metricLabel}>Recovered Items</span>
        </div>
        <div className="glass-card" style={styles.metricCard}>
          <span style={{ ...styles.metricVal, color: 'var(--accent-secondary)' }}>
            {analytics.recoveryRate}%
          </span>
          <span style={styles.metricLabel}>Successful Recovery Rate</span>
        </div>
      </div>

      <div style={styles.metricsGrid}>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={styles.metricValMini}>{analytics.activeUsers}</span>
          <span style={styles.metricLabelMini}>Active Users</span>
        </div>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={styles.metricValMini}>{analytics.lostReports}</span>
          <span style={styles.metricLabelMini}>Total Lost Items</span>
        </div>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={styles.metricValMini}>{analytics.foundReports}</span>
          <span style={styles.metricLabelMini}>Total Found Items</span>
        </div>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={styles.metricValMini}>{analytics.activeReports}</span>
          <span style={styles.metricLabelMini}>Active Lost & Found</span>
        </div>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={{ ...styles.metricValMini, color: 'var(--warning)' }}>
            {analytics.pendingClaims}
          </span>
          <span style={styles.metricLabelMini}>Claims Pending Handover</span>
        </div>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={{ ...styles.metricValMini, color: 'var(--error)' }}>
            {analytics.emergencyReports}
          </span>
          <span style={styles.metricLabelMini}>Emergency Broadcasts</span>
        </div>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={styles.metricValMini}>{analytics.aiMatchSuccessRate}%</span>
          <span style={styles.metricLabelMini}>AI Match Success Rate</span>
        </div>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={styles.metricValMini}>{analytics.itemsRequiringAttention}</span>
          <span style={styles.metricLabelMini}>Items Requiring Attention</span>
        </div>
        <div className="glass-card" style={styles.metricCardMini}>
          <span style={styles.metricValMini}>{analytics.activeSessionsAnalytics?.messageThreads || 0}</span>
          <span style={styles.metricLabelMini}>Active Sessions Analytics</span>
        </div>
      </div>

      <div className="page-hero compact">
        <div>
          <span className="eyebrow">Live Operations</span>
          <h2>Claims, verifications, emergencies, and AI attention queues.</h2>
          <p>Pending work is surfaced first so admins can move recoveries through the final handoff faster.</p>
        </div>
        <div className="ops-list" style={{ minWidth: 260 }}>
          <button><strong>Pending Verifications</strong><span>{analytics.pendingVerifications}</span></button>
          <button><strong>Pending Claims</strong><span>{analytics.pendingClaims}</span></button>
          <button><strong>Emergency Reports</strong><span>{analytics.emergencyReports}</span></button>
          <button><strong>AI Match Success Rate</strong><span>{analytics.aiMatchSuccessRate}%</span></button>
        </div>
      </div>

      {/* Secondary Graphs / Data Rows */}
      <div className="grid-2 mt-3">
        {/* Left Side: System Telemetry & Categories */}
        <div className="glass-card" style={styles.panelCard}>
          <h3>📈 Category Distribution & Recovery</h3>
          <div style={styles.tableScroll} className="mt-2">
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Category</th>
                  <th style={styles.th}>Reports</th>
                  <th style={styles.th}>Recovered</th>
                  <th style={styles.th}>Success Rate</th>
                </tr>
              </thead>
              <tbody>
                {analytics.itemCategoriesAnalytics?.map((cat) => {
                  const rate = cat.total ? Math.round((cat.recovered / cat.total) * 100) : 0;
                  return (
                    <tr key={cat.category} style={styles.tr}>
                      <td style={styles.td}><strong>{cat.category}</strong></td>
                      <td style={styles.td}>{cat.total}</td>
                      <td style={styles.td}>{cat.recovered}</td>
                      <td style={styles.td}>
                        <span className="badge badge-glow" style={{ color: 'var(--accent-glow)' }}>
                          {rate}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: AI & Timing Metrics */}
        <div className="glass-card" style={styles.panelCard}>
          <h3>🤖 AI & Resolution Performance</h3>
          
          <div style={styles.statBox} className="mt-3">
            <div style={styles.statBoxHeader}>AI Match Telemetry</div>
            <div style={styles.statBoxRow}>
              <div>
                <div style={styles.statBoxVal}>{analytics.aiMatchStats.total}</div>
                <div style={styles.statBoxLabel}>Total AI Matches Identified</div>
              </div>
              <div>
                <div style={styles.statBoxVal}>{analytics.aiMatchStats.averagePerReport}</div>
                <div style={styles.statBoxLabel}>Avg. Matches Per Report</div>
              </div>
            </div>
          </div>

          <div style={styles.statBox} className="mt-2">
            <div style={styles.statBoxHeader}>Resolution Velocity</div>
            <div style={styles.statBoxRow}>
              <div>
                <div style={styles.statBoxVal}>{analytics.recoveryTimeAnalytics.averageHours}h</div>
                <div style={styles.statBoxLabel}>Average Return Time</div>
              </div>
              <div>
                <div style={styles.statBoxVal}>{analytics.recoveryTimeAnalytics.fastestHours}h</div>
                <div style={styles.statBoxLabel}>Fastest Case Returned</div>
              </div>
            </div>
          </div>

          <div style={styles.statBox} className="mt-2">
            <div style={styles.statBoxHeader}>Rewards Analytics</div>
            <div style={styles.statBoxRow}>
              <div>
                <div style={styles.statBoxVal}>${analytics.rewardAnalytics.totalRewards}</div>
                <div style={styles.statBoxLabel}>Total Distributed Rewards</div>
              </div>
              <div>
                <div style={styles.statBoxVal}>${analytics.rewardAnalytics.averageReward}</div>
                <div style={styles.statBoxLabel}>Average Item Reward</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Leaderboard Section */}
      <div className="grid-2 mt-3">
        {/* Top Contributors */}
        <div className="glass-card" style={styles.panelCard}>
          <h3>🏆 Top Contributors (Recoveries)</h3>
          <div style={styles.leaderboardList} className="mt-2">
            {analytics.topContributors?.map((user, idx) => (
              <div key={idx} style={styles.leaderboardRow}>
                <div style={styles.leaderboardRowLeft}>
                  <span style={styles.rankBadge}>{idx + 1}</span>
                  <span style={styles.miniAvatar}>{user.avatar || '👤'}</span>
                  <div>
                    <strong>{user.username}</strong>
                    <span style={styles.trustScoreText}>Trust Score: {user.trustScore}</span>
                  </div>
                </div>
                <div style={styles.leaderboardRowRight}>
                  <strong>{user.recovered} item(s) returned</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {user.reports} total reports
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Highest Trust users */}
        <div className="glass-card" style={styles.panelCard}>
          <h3>⭐ Highest Trust Rating Users</h3>
          <div style={styles.leaderboardList} className="mt-2">
            {analytics.highestTrustUsers?.map((user, idx) => (
              <div key={idx} style={styles.leaderboardRow}>
                <div style={styles.leaderboardRowLeft}>
                  <span style={styles.rankBadgeStar}>⭐</span>
                  <span style={styles.miniAvatar}>{user.avatar || '👤'}</span>
                  <div>
                    <strong>{user.username}</strong>
                    <span style={styles.trustScoreText}>Rewards: ${user.rewardsEarned}</span>
                  </div>
                </div>
                <div style={styles.leaderboardRowRight}>
                  <span className="badge badge-success" style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}>
                    {user.trustScore} Rating
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    paddingBottom: '4rem',
  },
  loaderContainer: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '60vh',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid rgba(99, 102, 241, 0.1)',
    borderTop: '4px solid var(--accent-primary)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2.5rem',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  badge: {
    background: 'rgba(79, 70, 229, 0.08)',
    border: '1px solid rgba(79, 70, 229, 0.15)',
    color: 'var(--accent-primary)',
    padding: '0.25rem 0.75rem',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: '700',
    letterSpacing: '0.05em',
  },
  title: {
    fontSize: '2.25rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
    marginTop: '0.25rem',
    letterSpacing: '-0.02em',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    marginTop: '0.25rem',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1.5rem',
    marginBottom: '1.5rem',
  },
  metricCard: {
    padding: '2rem 1.5rem',
    textAlign: 'center',
    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(248, 250, 252, 0.85) 100%)',
    boxShadow: 'var(--shadow-card)',
  },
  metricVal: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '3rem',
    fontWeight: '800',
    color: 'var(--accent-primary)',
    display: 'block',
    lineHeight: 1.1,
  },
  metricLabel: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    marginTop: '0.5rem',
    textTransform: 'uppercase',
  },
  metricCardMini: {
    padding: '1.25rem 1rem',
    textAlign: 'center',
    boxShadow: 'var(--shadow-card)',
  },
  metricValMini: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '1.75rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    display: 'block',
  },
  metricLabelMini: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    marginTop: '0.25rem',
  },
  panelCard: {
    padding: '1.75rem',
    height: '420px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-start',
  },
  tableScroll: {
    overflowY: 'auto',
    flex: 1,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.9rem',
  },
  th: {
    textAlign: 'left',
    padding: '0.75rem',
    borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
    color: 'var(--text-secondary)',
    fontWeight: '600',
  },
  tr: {
    borderBottom: '1px solid rgba(15, 23, 42, 0.04)',
  },
  td: {
    padding: '0.75rem',
    color: 'var(--text-primary)',
  },
  statBox: {
    background: 'rgba(0,0,0,0.01)',
    border: '1px solid rgba(15, 23, 42, 0.05)',
    borderRadius: 'var(--radius-md)',
    padding: '1rem',
  },
  statBoxHeader: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '0.5rem',
  },
  statBoxRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '1rem',
  },
  statBoxVal: {
    fontSize: '1.35rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  statBoxLabel: {
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
  },
  leaderboardList: {
    overflowY: 'auto',
    flex: 1,
  },
  leaderboardRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.75rem 0.5rem',
    borderBottom: '1px solid rgba(15, 23, 42, 0.04)',
  },
  leaderboardRowLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  rankBadge: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: 'var(--text-muted)',
    width: '20px',
  },
  rankBadgeStar: {
    fontSize: '0.9rem',
    width: '20px',
  },
  miniAvatar: {
    fontSize: '1.25rem',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: 'var(--bg-tertiary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustScoreText: {
    display: 'block',
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
  leaderboardRowRight: {
    textAlign: 'right',
    display: 'flex',
    flexDirection: 'column',
  },
};

export default AdminDashboard;
