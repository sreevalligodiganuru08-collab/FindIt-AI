import React, { useEffect, useState } from 'react';
import RecoveryTimeline from '../components/RecoveryTimeline';
import { itemsApi } from '../utils/api';

const RecoveredItems = ({ onNavigate }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    itemsApi
      .getRecovered()
      .then((res) => {
        if (res.success) setItems(res.data);
      })
      .catch((err) => setError(err.message || 'Failed to load recovered items.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="recovered-page">
      <div className="page-hero">
        <div>
          <span className="eyebrow">Recovery history</span>
          <h1>Recovered Items</h1>
          <p>Verified handovers, trust updates, rewards, and case history in one polished record.</p>
        </div>
        <button className="btn btn-primary" onClick={() => onNavigate('report')}>
          Report New Item
        </button>
      </div>

      {error && <div className="text-danger mb-3">{error}</div>}

      {loading ? (
        <div className="glass-card text-center">Loading recovered history...</div>
      ) : items.length === 0 ? (
        <div className="glass-card text-center recovered-empty">
          <h3>No recovered items yet</h3>
          <p>Your completed recoveries will appear here after successful handover confirmation.</p>
        </div>
      ) : (
        <div className="recovered-grid">
          {items.map((item) => {
            const participant = item.recoveredBy || item.claims?.find((claim) => claim.status === 'approved')?.claimer;
            return (
              <article className="glass-card recovered-card" key={item._id}>
                <div className="recovered-card-top">
                  <div>
                    <span className={`badge badge-${item.type}`}>{item.type}</span>
                    <h3>{item.title}</h3>
                    <p>{item.location}</p>
                  </div>
                  <button className="btn btn-secondary" onClick={() => onNavigate('item-details', { id: item._id })}>
                    View Case
                  </button>
                </div>

                <div className="recovered-meta">
                  <span>Recovered {item.resolvedAt ? new Date(item.resolvedAt).toLocaleDateString() : 'recently'}</span>
                  <span>Owner {participant?.username || 'Verified user'}</span>
                  <span>Reward ${item.reward || 0}</span>
                </div>

                <RecoveryTimeline item={item} />
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RecoveredItems;
