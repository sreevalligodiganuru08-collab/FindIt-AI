import React, { useState, useEffect } from 'react';
import { analyticsApi, itemsApi, notificationsApi, messagesApi, savedSearchesApi } from '../utils/api';
import { BarChart, DonutChart, StatCard, TrendChart } from '../components/Charts';

const Dashboard = ({ user, onNavigate }) => {
  const [myItems, setMyItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [adminAnalytics, setAdminAnalytics] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [savedSearches, setSavedSearches] = useState([]);
  const [nearbyItems, setNearbyItems] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [itemsRes, notificationsRes, analyticsRes, messagesRes, savedSearchesRes, nearbyRes] = await Promise.all([
          itemsApi.getMy(),
          notificationsApi.getAll(),
          analyticsApi.getMine(),
          messagesApi.getConversations(),
          savedSearchesApi.getAll(),
          itemsApi.getAll({ limit: 6 }),
        ]);
        if (itemsRes.success) setMyItems(itemsRes.data);
        if (notificationsRes.success) setNotifications(notificationsRes.data);
        if (analyticsRes.success) setAnalytics(analyticsRes.data);
        if (messagesRes.success) setConversations(messagesRes.data);
        if (savedSearchesRes.success) setSavedSearches(savedSearchesRes.data);
        if (nearbyRes.success) setNearbyItems(nearbyRes.data);
        if (user.role === 'admin') {
          const adminRes = await analyticsApi.getAdmin();
          if (adminRes.success) setAdminAnalytics(adminRes.data);
        }
      } catch (err) {
        setError('Failed to fetch dashboard data.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [user.role]);

  if (loading) {
    return (
      <div style={styles.loaderContainer}>
        <div style={styles.spinner}></div>
        <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>Loading Dashboard Data...</p>
      </div>
    );
  }

  // Calculate statistics
  const totalReported = myItems.length;
  const activeReports = myItems.filter(item => item.status === 'active').length;
  const resolvedReports = myItems.filter(item => item.status === 'resolved').length;
  
  // Extract all matches for user's active items
  const allMatches = [];
  myItems
    .filter(item => item.status === 'active')
    .forEach(item => {
      if (item.aiMatches && item.aiMatches.length > 0) {
        item.aiMatches.forEach(match => {
          if (match.itemId && typeof match.itemId === 'object') {
            allMatches.push({
              myitem: item,
              matcheditem: match.itemId,
              score: match.score,
              reason: match.reason,
            });
          }
        });
      }
    });

  // Sort matches by descending score
  allMatches.sort((a, b) => b.score - a.score);
  const categoryData = analytics?.categories?.map((row) => ({ label: row.category, value: row.total })) || [];
  const adminCategoryData = adminAnalytics?.itemCategoriesAnalytics?.map((row) => ({ label: row.category, value: row.total })) || [];
  const contributorData = adminAnalytics?.topContributors?.map((row) => ({ label: row.username, value: row.recovered || row.reports })) || [];
  const trustData = adminAnalytics?.highestTrustUsers?.map((row) => ({ label: row.username, value: row.trustScore })) || [];

  return (
    <div style={styles.container}>
      <div style={styles.welcomeRow}>
        <div>
          <h1 style={styles.title}>Hello, {user.username}!</h1>
          <p style={styles.subtitle}>Manage your reports and track real-time AI matching matches.</p>
        </div>
        <button
          onClick={() => onNavigate('report')}
          className="btn btn-primary"
        >
          Report Lost or Found Item
        </button>
      </div>

      {error && <div className="text-danger mb-3">{error}</div>}

      {/* Metrics Row */}
      <div className="metrics-grid">
        <StatCard label="Total Reports" value={totalReported} tone={0} />
        <StatCard label="Active Cases" value={activeReports} tone={1} />
        <StatCard label="Resolved Items" value={resolvedReports} tone={2} />
        <StatCard label="Smart AI Matches" value={analytics?.matchSuggestions ?? allMatches.length} tone={3} />
        <StatCard label="Unread Alerts" value={analytics?.unreadNotifications ?? notifications.filter((n) => !n.read).length} tone={4} />
        <StatCard label="Trust Score" value={analytics?.trustScore ?? user.trustScore ?? 50} tone={5} />
        <StatCard label="Rewards" value={`$${analytics?.rewardsEarned ?? user.rewardsEarned ?? 0}`} tone={2} />
        <StatCard label="Recovered Items" value={resolvedReports} tone={3} />
      </div>

      <div className="grid-2 mb-4">
        <div className="glass-card analytics-card">
          <h3>Recovery Performance</h3>
          <DonutChart value={analytics?.recoveryRate || 0} label="Recovered" />
        </div>
        <div className="glass-card analytics-card">
          <BarChart data={categoryData} title="Your Item Categories" />
        </div>
      </div>

      <div className="grid-3 mb-4">
        <div className="glass-card analytics-card">
          <h3>Nearby Items</h3>
          <div className="ops-list">
            {nearbyItems.slice(0, 5).map((item) => (
              <button key={item._id} onClick={() => onNavigate('item-details', { id: item._id })}>
                <strong>{item.title}</strong>
                <span>{item.location}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="glass-card analytics-card">
          <h3>Messages</h3>
          <div className="ops-list">
            {conversations.slice(0, 5).map((thread) => (
              <button
                key={`${thread.item._id}-${thread.otherUser._id}`}
                onClick={() => onNavigate('chat', { itemId: thread.item._id, otherUserId: thread.otherUser._id })}
              >
                <strong>{thread.otherUser.username}</strong>
                <span>{thread.item.title}</span>
              </button>
            ))}
            {conversations.length === 0 && <p style={{ color: 'var(--text-secondary)' }}>No secure message threads yet.</p>}
          </div>
        </div>
        <div className="glass-card analytics-card">
          <h3>Saved Searches</h3>
          <div className="ops-list">
            {savedSearches.slice(0, 5).map((search) => (
              <button key={search._id} onClick={() => onNavigate('items')}>
                <strong>{search.name || search.search || 'Saved search'}</strong>
                <span>{search.category || search.type || 'All items'}</span>
              </button>
            ))}
            {savedSearches.length === 0 && <p style={{ color: 'var(--text-secondary)' }}>Saved searches will appear here.</p>}
          </div>
        </div>
      </div>

      <div className="glass-card mb-4">
        <div className="flex-between mb-2">
          <h3>Notifications & Recent Activity</h3>
          <button className="btn btn-secondary" onClick={() => onNavigate('profile')}>
            Profile Settings
          </button>
        </div>
        {notifications.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>No notifications yet.</p>
        ) : (
          <div style={styles.notificationList}>
            {notifications.slice(0, 5).map((notification) => (
              <div key={notification._id} style={styles.notificationRow}>
                <span className={`badge ${notification.read ? 'badge-resolved' : 'badge-glow'}`}>
                  {notification.type}
                </span>
                <div>
                  <strong>{notification.title}</strong>
                  <p style={styles.notificationText}>{notification.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {user.role === 'admin' && adminAnalytics && (
        <section className="operations-center mb-4">
          <div className="page-hero compact">
            <div>
              <span className="eyebrow">Admin</span>
              <h2>Operations Center</h2>
              <p>Live platform health, recovery throughput, trust quality, and pending operational queues.</p>
            </div>
            <DonutChart value={adminAnalytics.recoveryRate} label="Recovery Rate" size={132} />
          </div>

          <div className="metrics-grid">
            <StatCard label="Total Lost Items" value={adminAnalytics.lostReports} tone={0} />
            <StatCard label="Total Found Items" value={adminAnalytics.foundReports} tone={1} />
            <StatCard label="Successfully Recovered" value={adminAnalytics.successfullyRecoveredItems} tone={2} />
            <StatCard label="Recovery Rate" value={`${adminAnalytics.recoveryRate}%`} tone={3} />
            <StatCard label="Emergency Reports" value={adminAnalytics.emergencyReports} tone={4} />
            <StatCard label="Pending Claims" value={adminAnalytics.pendingClaims} tone={5} />
            <StatCard label="Pending Verifications" value={adminAnalytics.pendingVerifications} tone={0} />
            <StatCard label="Active Users" value={adminAnalytics.activeUsers} tone={1} />
          </div>

          <div className="grid-3 mb-4">
            <div className="glass-card analytics-card">
              <h3>AI Match Statistics</h3>
              <p className="big-number">{adminAnalytics.aiMatchStats.total}</p>
              <span className="metric-label">{adminAnalytics.aiMatchStats.averagePerReport} avg matches per report</span>
            </div>
            <div className="glass-card analytics-card">
              <h3>Reward Analytics</h3>
              <p className="big-number">${adminAnalytics.rewardAnalytics.totalRewards}</p>
              <span className="metric-label">${adminAnalytics.rewardAnalytics.averageReward} average reward</span>
            </div>
            <div className="glass-card analytics-card">
              <h3>Recovery Time Analytics</h3>
              <p className="big-number">{adminAnalytics.recoveryTimeAnalytics.averageHours}h</p>
              <span className="metric-label">Average recovery time</span>
            </div>
          </div>

          <div className="grid-2 mb-4">
            <div className="glass-card analytics-card">
              <TrendChart data={adminAnalytics.dailyReports || []} title="Dashboard Analytics Updated" />
            </div>
            <div className="glass-card analytics-card">
              <BarChart data={adminCategoryData} title="Item Categories Analytics" />
            </div>
          </div>

          <div className="grid-3">
            <div className="glass-card analytics-card">
              <BarChart data={contributorData} title="Top Contributors" />
            </div>
            <div className="glass-card analytics-card">
              <BarChart data={trustData} title="Highest Trust Score Users" />
            </div>
            <div className="glass-card analytics-card">
              <h3>Recent Recoveries</h3>
              <div className="ops-list">
                {adminAnalytics.recentRecoveries?.slice(0, 6).map((recovery) => (
                  <button key={recovery._id} onClick={() => onNavigate('item-details', { id: recovery._id })}>
                    <strong>{recovery.title}</strong>
                    <span>{recovery.resolvedAt ? new Date(recovery.resolvedAt).toLocaleDateString() : 'Recovered'}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="grid-2 mt-4">
        {/* Left Side: Smart AI Matches */}
        <div>
          <div className="flex-between mb-3">
            <h3>Smart AI Matches</h3>
            <span className="badge badge-glow">{allMatches.length} Found</span>
          </div>

          <div className="glass-card" style={styles.panelCard}>
            {allMatches.length === 0 ? (
              <div style={styles.emptyState}>
                <span style={styles.emptyIcon}>AI</span>
                <p>No AI matches detected yet.</p>
                <small style={{ color: 'var(--text-muted)' }}>
                  Our AI scanner checks descriptions and locations periodically.
                </small>
              </div>
            ) : (
              <div style={styles.scrollList}>
                {allMatches.map((match, idx) => (
                  <div key={idx} style={styles.matchCard}>
                    <div style={styles.matchHeader}>
                      <span className="badge badge-glow" style={{ fontSize: '0.65rem' }}>
                        {Math.round(match.score)}% Similarity
                      </span>
                      <small style={{ color: 'var(--text-muted)' }}>
                        Category: {match.myitem.category}
                      </small>
                    </div>

                    <p style={styles.matchText}>
                      Your <strong>{match.myitem.type}</strong> item{' '}
                      <span style={styles.itemName}>"{match.myitem.title}"</span>{' '}
                      matches a{' '}
                      <strong>
                        {match.matcheditem.type === 'lost' ? 'lost' : 'found'}
                      </strong>{' '}
                      report: <span style={styles.itemName}>"{match.matcheditem.title}"</span>.
                    </p>

                    <p style={styles.matchReason}>
                      <strong>AI Reason:</strong> {match.reason}
                    </p>

                    <div style={styles.matchActions}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                        onClick={() => onNavigate('item-details', { id: match.matcheditem._id })}
                      >
                        View Details
                      </button>
                      <button
                        className="btn btn-primary"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                        onClick={() =>
                          onNavigate('chat', {
                            itemId: match.matcheditem._id,
                            otherUserId: match.matcheditem.reporter?._id || match.matcheditem.reporter,
                          })
                        }
                      >
                        Contact Reporter
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: My Reports */}
        <div>
          <div className="flex-between mb-3">
            <h3>My Reported Items</h3>
            <span className="badge badge-secondary">{myItems.length} Total</span>
          </div>

          <div className="glass-card" style={styles.panelCard}>
            {myItems.length === 0 ? (
              <div style={styles.emptyState}>
                <span style={styles.emptyIcon}>0</span>
                <p>You haven't reported any items yet.</p>
                <button
                  className="btn btn-secondary mt-2"
                  onClick={() => onNavigate('report')}
                >
                  Create First Report
                </button>
              </div>
            ) : (
              <div style={styles.scrollList}>
                {myItems.map((item) => (
                  <div
                    key={item._id}
                    style={styles.itemRow}
                    onClick={() => onNavigate('item-details', { id: item._id })}
                  >
                    <div style={styles.itemRowLeft}>
                      <span style={styles.itemEmoji}>
                        {item.type === 'lost' ? 'Lost' : 'Found'}
                      </span>
                      <div>
                        <h4 style={styles.itemRowTitle}>{item.title}</h4>
                        <small style={{ color: 'var(--text-secondary)' }}>
                          {item.location} - {new Date(item.date).toLocaleDateString()}
                        </small>
                      </div>
                    </div>

                    <div style={styles.itemRowRight}>
                      <span
                        className={`badge badge-${item.type}`}
                        style={{ marginRight: '0.5rem' }}
                      >
                        {item.type}
                      </span>
                      <span className={`badge badge-${item.status}`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    paddingBottom: '3rem',
  },
  loaderContainer: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '50vh',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid rgba(99, 102, 241, 0.1)',
    borderTop: '4px solid var(--accent-primary)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  welcomeRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2.5rem',
    flexWrap: 'wrap',
    gap: '1.5rem',
  },
  title: {
    fontSize: '2.25rem',
    background: 'var(--grad-main)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    marginTop: '0.25rem',
  },
  panelCard: {
    padding: '1.5rem',
    height: '450px',
    display: 'flex',
    flexDirection: 'column',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    textAlign: 'center',
  },
  emptyIcon: {
    fontSize: '3rem',
    marginBottom: '1rem',
  },
  scrollList: {
    overflowY: 'auto',
    flex: 1,
    paddingRight: '0.25rem',
  },
  matchCard: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    borderRadius: 'var(--radius-md)',
    padding: '1rem',
    marginBottom: '1rem',
    transition: 'var(--transition)',
  },
  matchHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  matchText: {
    fontSize: '0.9rem',
    lineHeight: '1.4',
  },
  itemName: {
    color: 'var(--accent-glow)',
  },
  matchReason: {
    fontSize: '0.8rem',
    background: 'rgba(6, 182, 212, 0.05)',
    borderLeft: '2px solid var(--accent-glow)',
    padding: '0.5rem',
    margin: '0.75rem 0',
    color: 'var(--text-secondary)',
  },
  matchActions: {
    display: 'flex',
    gap: '0.5rem',
    justifyContent: 'flex-end',
  },
  itemRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.75rem 1rem',
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    borderRadius: 'var(--radius-md)',
    marginBottom: '0.75rem',
    cursor: 'pointer',
    transition: 'var(--transition)',
  },
  itemRowHover: {
    borderColor: 'rgba(255, 255, 255, 0.1)',
    background: 'rgba(255, 255, 255, 0.04)',
  },
  itemEmoji: {
    fontSize: '1.5rem',
  },
  itemRowLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  itemRowTitle: {
    fontSize: '0.95rem',
    fontWeight: '600',
  },
  itemRowRight: {
    display: 'flex',
    alignItems: 'center',
  },
  notificationList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  notificationRow: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'flex-start',
    padding: '0.75rem',
    background: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 'var(--radius-sm)',
  },
  notificationText: {
    color: 'var(--text-secondary)',
    fontSize: '0.85rem',
    marginTop: '0.25rem',
  },
};

export default Dashboard;
