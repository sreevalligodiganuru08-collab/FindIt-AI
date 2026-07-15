import React, { useEffect, useState } from 'react';
import { BarChart, DonutChart, StatCard, TrendChart } from '../components/Charts';
import { analyticsApi } from '../utils/api';

const AdminPanel = ({ user, onNavigate }) => {
  const [analytics, setAnalytics] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAdminData = async () => {
      if (user?.role !== 'admin') {
        setLoading(false);
        return;
      }

      try {
        const [analyticsRes, reportsRes] = await Promise.all([
          analyticsApi.getAdmin(),
          analyticsApi.getReports(),
        ]);
        if (analyticsRes.success) setAnalytics(analyticsRes.data);
        if (reportsRes.success) setReports(reportsRes.data);
      } catch (err) {
        setError(err.message || 'Failed to load admin panel.');
      } finally {
        setLoading(false);
      }
    };

    loadAdminData();
  }, [user?.role]);

  if (loading) {
    return <div className="glass-card text-center">Loading Operations Center...</div>;
  }

  if (user?.role !== 'admin') {
    return (
      <div className="glass-card text-center">
        <h2>Admin access required</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Your account must have the admin role to view this page.</p>
      </div>
    );
  }

  if (!analytics) {
    return <div className="text-danger">{error || 'Admin analytics are unavailable.'}</div>;
  }

  const categoryData = analytics.itemCategoriesAnalytics?.map((row) => ({ label: row.category, value: row.total })) || [];
  const contributorData = analytics.topContributors?.map((row) => ({ label: row.username, value: row.recovered || row.reports })) || [];
  const trustData = analytics.highestTrustUsers?.map((row) => ({ label: row.username, value: row.trustScore })) || [];
  const pendingReports = reports.filter((report) => report.status === 'active').slice(0, 8);

  return (
    <div className="admin-panel">
      <div className="page-hero">
        <div>
          <span className="eyebrow">Admin Panel</span>
          <h1>Operations Center</h1>
          <p>Monitor recovery operations, queues, trust quality, AI matching, rewards, and platform activity.</p>
        </div>
        <DonutChart value={analytics.recoveryRate} label="Recovery Rate" size={150} />
      </div>

      {error && <div className="text-danger mb-3">{error}</div>}

      <div className="metrics-grid">
        <StatCard label="Total Lost Items" value={analytics.lostReports} tone={0} />
        <StatCard label="Total Found Items" value={analytics.foundReports} tone={1} />
        <StatCard label="Successfully Recovered" value={analytics.successfullyRecoveredItems} tone={2} />
        <StatCard label="Recovery Rate" value={`${analytics.recoveryRate}%`} tone={3} />
        <StatCard label="Emergency Reports" value={analytics.emergencyReports} tone={4} />
        <StatCard label="AI Match Statistics" value={analytics.aiMatchStats.total} tone={5} helper={`${analytics.aiMatchStats.averagePerReport} avg/report`} />
        <StatCard label="Pending Claims" value={analytics.pendingClaims} tone={0} />
        <StatCard label="Pending Verifications" value={analytics.pendingVerifications} tone={1} />
        <StatCard label="Active Users" value={analytics.activeUsers} tone={2} />
      </div>

      <div className="grid-3 mb-4">
        <div className="glass-card analytics-card">
          <h3>Reward Analytics</h3>
          <p className="big-number">${analytics.rewardAnalytics.totalRewards}</p>
          <span className="metric-label">${analytics.rewardAnalytics.averageReward} average reward</span>
        </div>
        <div className="glass-card analytics-card">
          <h3>Recovery Time Analytics</h3>
          <p className="big-number">{analytics.recoveryTimeAnalytics.averageHours}h</p>
          <span className="metric-label">Average recovery time</span>
        </div>
        <div className="glass-card analytics-card">
          <h3>System Volume</h3>
          <p className="big-number">{analytics.totalReports}</p>
          <span className="metric-label">{analytics.messages} secure messages</span>
        </div>
      </div>

      <div className="grid-2 mb-4">
        <div className="glass-card analytics-card">
          <TrendChart data={analytics.dailyReports || []} title="Dashboard Analytics Updated" />
        </div>
        <div className="glass-card analytics-card">
          <BarChart data={categoryData} title="Item Categories Analytics" />
        </div>
      </div>

      <div className="grid-3 mb-4">
        <div className="glass-card analytics-card">
          <BarChart data={contributorData} title="Top Contributors" />
        </div>
        <div className="glass-card analytics-card">
          <BarChart data={trustData} title="Highest Trust Score Users" />
        </div>
        <div className="glass-card analytics-card">
          <h3>Recent Recoveries</h3>
          <div className="ops-list">
            {analytics.recentRecoveries?.length ? (
              analytics.recentRecoveries.slice(0, 7).map((recovery) => (
                <button key={recovery._id} onClick={() => onNavigate('item-details', { id: recovery._id })}>
                  <strong>{recovery.title}</strong>
                  <span>{recovery.resolvedAt ? new Date(recovery.resolvedAt).toLocaleDateString() : 'Recovered'}</span>
                </button>
              ))
            ) : (
              <p style={{ color: 'var(--text-secondary)' }}>No recoveries yet.</p>
            )}
          </div>
        </div>
      </div>

      <div className="glass-card">
        <div className="flex-between mb-3">
          <h3>Pending Operations Queue</h3>
          <span className="badge badge-active">{pendingReports.length} Active Reports</span>
        </div>
        <div className="ops-table">
          {pendingReports.map((report) => (
            <button key={report._id} onClick={() => onNavigate('item-details', { id: report._id })}>
              <span>{report.title}</span>
              <span>{report.type}</span>
              <span>{report.category}</span>
              <span>{report.reporter?.username || 'Unknown'}</span>
            </button>
          ))}
          {pendingReports.length === 0 && <p style={{ color: 'var(--text-secondary)' }}>No pending active reports.</p>}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
