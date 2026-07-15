import React, { useCallback, useEffect, useState } from 'react';
import { itemsApi, matchesApi } from '../utils/api';
import RecoveryTimeline from '../components/RecoveryTimeline';

const ItemDetails = ({ itemId, currentUser, onNavigate }) => {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Claim form state
  const [claimAnswer, setClaimAnswer] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState('');
  
  // Refresh matching state
  const [refreshingMatches, setRefreshingMatches] = useState(false);
  const [resolving, setResolving] = useState(false);

  const fetchItemDetails = useCallback(async () => {
    try {
      const res = await itemsApi.getById(itemId);
      if (res.success) {
        setItem(res.data);
      } else {
        setError('Failed to load item details.');
      }
    } catch (err) {
      setError(err.message || 'Error fetching item details.');
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  useEffect(() => {
    fetchItemDetails();
  }, [fetchItemDetails]);

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setClaimSuccess('');
    setClaimSubmitting(true);

    if (!claimAnswer.trim()) {
      setError('Please provide a verification answer');
      setClaimSubmitting(false);
      return;
    }

    try {
      const res = await itemsApi.submitClaim(item._id, claimAnswer);
      if (res.success) {
        setClaimSuccess('Claim submitted successfully! The reporter will review your answer.');
        setClaimAnswer('');
        fetchItemDetails(); // Refresh
      }
    } catch (err) {
      setError(err.message || 'Failed to submit claim.');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleProcessClaim = async (claimId, status) => {
    try {
      const res = await itemsApi.processClaim(item._id, claimId, status);
      if (res.success) {
        fetchItemDetails(); // Refresh
      }
    } catch (err) {
      setError(err.message || 'Failed to process claim.');
    }
  };

  const handleRefreshMatches = async () => {
    setRefreshingMatches(true);
    try {
      const res = await matchesApi.refreshMatches(item._id);
      if (res.success) {
        fetchItemDetails(); // Re-fetch all detail states
      }
    } catch (err) {
      setError(err.message || 'Failed to refresh AI matching.');
    } finally {
      setRefreshingMatches(false);
    }
  };

  const handleResolve = async () => {
    const confirm = window.confirm("Are you sure this item has been successfully returned?");
    if (!confirm) return;

    setError('');
    setResolving(true);
    try {
      const res = await itemsApi.resolve(item._id);
      if (res.success) {
        fetchItemDetails();
      }
    } catch (err) {
      setError(err.message || 'Failed to confirm recovery.');
    } finally {
      setResolving(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.loaderContainer}>
        <div style={styles.spinner}></div>
        <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>Loading details...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="glass-card text-center" style={{ padding: '3rem' }}>
        <h3>Item not found</h3>
        <button className="btn btn-secondary mt-2" onClick={() => onNavigate('items')}>
          Back to Directory
        </button>
      </div>
    );
  }

  const isOwner = currentUser && item.reporter?._id.toString() === currentUser._id.toString();
  const images = item.images?.length ? item.images : item.image ? [item.image] : [];
  
  // Check if current user has already submitted a claim
  const userClaim = currentUser && item.claims?.find(
    c => c.claimer?._id.toString() === currentUser._id.toString()
  );
  const approvedClaim = item.claims?.find((claim) => claim.status === 'approved');
  const isRecovered = item.status === 'resolved' || item.resolved;
  const canConfirmRecovery =
    currentUser &&
    !isRecovered &&
    (isOwner || approvedClaim?.claimer?._id?.toString() === currentUser._id.toString());

  return (
    <div style={styles.container}>
      <button
        onClick={() => onNavigate(isOwner ? 'dashboard' : 'items')}
        className="btn btn-secondary mb-3"
      >
        Back
      </button>

      <div className="grid-2">
        {error && (
          <div className="text-danger mb-3" style={styles.fullWidth}>
            {error}
          </div>
        )}
        {/* Left Column: Media & Core Specs */}
        <div>
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            {images.length > 0 ? (
              <>
                <img src={images[0]} alt={item.title} style={styles.image} loading="eager" />
                {images.length > 1 && (
                  <div style={styles.galleryStrip}>
                    {images.map((src) => (
                      <img key={src} src={src} alt={`${item.title} view`} style={styles.galleryThumb} loading="lazy" />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div
                style={{
                  ...styles.imagePlaceholder,
                  background:
                    item.type === 'lost'
                      ? 'rgba(239, 68, 68, 0.05)'
                      : 'rgba(16, 185, 129, 0.05)',
                }}
              >
                <span style={{ fontSize: '2rem', fontWeight: 800 }}>{item.type === 'lost' ? 'Lost' : 'Found'}</span>
                <span style={{ color: 'var(--text-secondary)' }}>No photo attached</span>
              </div>
            )}

            <div style={{ padding: '1.5rem' }}>
              <div className="flex-between mb-2">
                <span className={`badge badge-${item.type}`}>{item.type}</span>
                {item.status === 'resolved' ? (
                  <span className="badge badge-success" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600, padding: '0.25rem 0.75rem', borderRadius: '12px' }}>
                    Successfully Recovered
                  </span>
                ) : (
                  <span className={`badge badge-${item.status}`}>{item.status}</span>
                )}
              </div>
              {item.emergency && <span className="badge badge-lost">urgent case</span>}

              <h1 style={styles.title}>{item.title}</h1>
              <p style={styles.descriptionText}>{item.description}</p>
              
              <div style={styles.metaBox}>
                <div style={styles.metaRow}>
                  <span style={styles.metaLabel}>Category:</span>
                  <span className="badge badge-glow">{item.category}</span>
                </div>
                <div style={styles.metaRow}>
                  <span style={styles.metaLabel}>Location:</span>
                  <span style={styles.metaVal}>{item.location}</span>
                </div>
                <div style={styles.metaRow}>
                  <span style={styles.metaLabel}>Date:</span>
                  <span style={styles.metaVal}>
                    {new Date(item.date).toLocaleDateString()}
                  </span>
                </div>
                {item.reward > 0 && (
                  <div style={styles.metaRow}>
                    <span style={styles.metaLabel}>Reward:</span>
                    <span style={styles.metaVal}>${item.reward}</span>
                  </div>
                )}
                {item.qrCode && (
                  <div style={styles.qrRow}>
                    <img src={item.qrCode} alt="Item QR code" style={styles.qrCode} />
                    <span style={styles.metaVal}>Scan to reopen this report.</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Reporter details */}
          <div className="glass-card mt-3" style={styles.reporterCard}>
            <h3>Reported By</h3>
            <div style={styles.reporterInfo}>
              <span style={styles.avatar}>{item.reporter?.avatar || item.reporter?.username?.slice(0, 1)?.toUpperCase() || 'U'}</span>
              <div>
                <h4 style={{ fontSize: '1rem' }}>{item.reporter?.username}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Member since {new Date(item.reporter?.createdAt || Date.now()).getFullYear()}
                </p>
              </div>
            </div>

            {!isOwner && currentUser && !isRecovered && (
              <div style={styles.contactPanel} className="mt-2">
                <button
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() =>
                    onNavigate('chat', {
                      itemId: item._id,
                      otherUserId: item.reporter._id,
                    })
                  }
                >
                  Start Live Chat
                </button>
              </div>
            )}
            {isRecovered && (
              <div style={styles.closedCasePanel} className="mt-2">
                <strong>Messaging closed</strong>
                <p>This recovered case is preserved for history, but new messages are disabled.</p>
              </div>
            )}
          </div>

          <div className="glass-card mt-3" style={styles.reporterCard}>
            <div className="flex-between mb-2">
              <h3>Recovery Timeline</h3>
              {item.status === 'resolved' ? (
                <span className="badge badge-success" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600, padding: '0.25rem 0.75rem', borderRadius: '12px' }}>
                  Successfully Recovered
                </span>
              ) : (
                <span className={`badge badge-${item.status}`}>{item.status}</span>
              )}
            </div>
            <RecoveryTimeline item={item} />
            {canConfirmRecovery && (
              <button
                className="btn btn-primary mt-3"
                style={{ width: '100%' }}
                onClick={handleResolve}
                disabled={resolving}
              >
                {resolving ? 'Updating Recovery...' : 'Successfully Recovered'}
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Dynamic Action Panel (Claims & AI matches) */}
        <div>
          {/* OWNER VIEW: Manage Claims & AI matches */}
          {isOwner ? (
            <>
              {/* Claims review (Found items only) */}
              {item.type === 'found' && (
                <div className="glass-card mb-3">
                  <h3>Claim Requests</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                    Review responses to your verification question below.
                  </p>

                  {item.verificationQuestion && (
                    <div style={styles.questionGlow} className="mb-2">
                      <strong>Your Verification Question:</strong>
                      <p style={{ marginTop: '0.25rem', color: 'var(--accent-glow)' }}>
                        "{item.verificationQuestion}"
                      </p>
                    </div>
                  )}

                  {item.claims.length === 0 ? (
                    <div style={styles.emptyClaims}>
                      <span style={{ fontSize: '2rem', fontWeight: 800 }}>0</span>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                        No claims have been submitted yet.
                      </p>
                    </div>
                  ) : (
                    <div style={styles.claimsList}>
                      {item.claims.map((claim) => (
                        <div key={claim._id} style={styles.claimRow}>
                          <div className="flex-between">
                            <div style={styles.claimUser}>
                              <span>{claim.claimer?.avatar || claim.claimer?.username?.slice(0, 1)?.toUpperCase() || 'U'}</span>
                              <strong>{claim.claimer?.username}</strong>
                            </div>
                            <span className={`badge badge-${claim.status}`}>
                              {claim.status}
                            </span>
                          </div>

                          <div style={styles.claimAnswer}>
                            <small style={{ color: 'var(--text-muted)' }}>Claimant's Answer:</small>
                            <p style={{ color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                              "{claim.verificationAnswer}"
                            </p>
                          </div>

                          {claim.status === 'pending' && item.status === 'active' && (
                            <div style={styles.claimActions}>
                              <button
                                className="btn btn-danger"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                                onClick={() => handleProcessClaim(claim._id, 'rejected')}
                              >
                                Reject
                              </button>
                              <button
                                className="btn btn-primary"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                                onClick={() => handleProcessClaim(claim._id, 'approved')}
                              >
                                Approve
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* AI matching details list */}
              <div className="glass-card">
                <div className="flex-between mb-3">
                  <h3>AI Match Analysis</h3>
                  <button
                    onClick={handleRefreshMatches}
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                    disabled={refreshingMatches || isRecovered}
                  >
                    {isRecovered ? 'Matching Closed' : refreshingMatches ? 'Scanning...' : 'Run Refresh'}
                  </button>
                </div>

                {isRecovered ? (
                  <div style={styles.emptyMatches}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      AI matching is closed because this item was successfully recovered.
                    </p>
                  </div>
                ) : item.aiMatches?.length === 0 ? (
                  <div style={styles.emptyMatches}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      No matching targets found.
                    </p>
                    <small style={{ color: 'var(--text-muted)' }}>
                      Click 'Run Refresh' if new items have been reported in the database.
                    </small>
                  </div>
                ) : (
                  <div style={styles.matchesScroll}>
                    {item.aiMatches?.map((match) => (
                      <div
                        key={match._id}
                        className="match-item-card"
                        style={{ cursor: 'pointer', padding: '1rem' }}
                        onClick={() => onNavigate('item-details', { id: match.itemId?._id })}
                      >
                        <div style={styles.matchScoreBadge}>
                          <span style={styles.matchScoreValue}>{Math.round(match.score)}</span>
                          <span style={styles.matchScorePct}>Match</span>
                        </div>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ fontSize: '0.95rem' }}>{match.itemId?.title}</h4>
                          <small style={{ color: 'var(--text-muted)' }}>
                            Location: {match.itemId?.location}
                          </small>
                          <p style={styles.matchReasonText}>
                            <strong>Reason:</strong> {match.reason}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* NON-OWNER VIEW: Send Claims or view Claim state */
            currentUser && item.type === 'found' && (
              item.status === 'resolved' ? (
                <div className="glass-card text-center" style={{ padding: '2.5rem', border: '1px solid rgba(16, 185, 129, 0.2)', background: 'rgba(16, 185, 129, 0.05)' }}>
                  <span style={{ fontSize: '3rem' }}>🎉</span>
                  <h3 style={{ color: '#10b981', marginTop: '1rem', fontWeight: 800 }}>Successfully Recovered</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                    This item has been successfully returned to its owner. The case is closed.
                  </p>
                </div>
              ) : (
                <div className="glass-card">
                  <h3>Claim Verification</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                    If this is your lost item, submit answers to the question below.
                  </p>

                {userClaim ? (
                  <div style={styles.claimStatusBox}>
                    <span style={{ fontSize: '2.5rem' }}>
                      {userClaim.status === 'pending'
                        ? 'Pending'
                        : userClaim.status === 'approved'
                        ? 'Approved'
                        : 'Rejected'}
                    </span>
                    <h4>Claim is {userClaim.status.toUpperCase()}</h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {userClaim.status === 'pending'
                        ? 'Your submission is under review by the finder. We will alert you once processed.'
                        : userClaim.status === 'approved'
                        ? 'Congratulations! Your claim was approved. Use the Live Chat above to organize collection.'
                        : 'Your claim verification was rejected. Please contact the finder if you believe this is incorrect.'}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleClaimSubmit}>
                    {item.verificationQuestion ? (
                      <div style={styles.questionGlow} className="mb-3">
                        <strong>Verification Question:</strong>
                        <p style={{ marginTop: '0.5rem', color: 'var(--accent-glow)' }}>
                          "{item.verificationQuestion}"
                        </p>
                      </div>
                    ) : (
                      <div style={styles.questionGlow} className="mb-3">
                        <strong>No specific verification question set.</strong>
                        <p style={{ marginTop: '0.25rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                          Provide a short explanation why you are claiming this item (e.g. proof of purchase, serial numbers).
                        </p>
                      </div>
                    )}

                    <div className="form-group">
                      <label className="form-label">Your Verification Answer *</label>
                      <textarea
                        className="form-input"
                        rows="4"
                        placeholder="Provide details to verify ownership..."
                        value={claimAnswer}
                        onChange={(e) => setClaimAnswer(e.target.value)}
                        required
                      ></textarea>
                    </div>

                    {claimSuccess && <div className="text-success mb-2">{claimSuccess}</div>}

                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      disabled={claimSubmitting || item.status === 'resolved'}
                    >
                      {claimSubmitting ? 'Submitting Claim...' : 'Submit Claim'}
                    </button>
                  </form>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    paddingBottom: '3rem',
  },
  fullWidth: {
    gridColumn: '1 / -1',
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
  image: {
    width: '100%',
    maxHeight: '350px',
    objectFit: 'cover',
  },
  galleryStrip: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(72px, 1fr))',
    gap: '0.5rem',
    padding: '0.75rem',
    borderBottom: 'var(--border-glass)',
  },
  galleryThumb: {
    width: '100%',
    height: '72px',
    objectFit: 'cover',
    borderRadius: 'var(--radius-sm)',
    border: 'var(--border-glass)',
  },
  imagePlaceholder: {
    height: '250px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottom: 'var(--border-glass)',
    gap: '0.5rem',
  },
  title: {
    fontSize: '2rem',
    marginBottom: '1rem',
  },
  descriptionText: {
    color: 'var(--text-secondary)',
    lineHeight: '1.6',
    fontSize: '0.95rem',
    marginBottom: '1.5rem',
  },
  metaBox: {
    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
    paddingTop: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '0.9rem',
  },
  metaLabel: {
    color: 'var(--text-muted)',
    width: '120px',
    fontWeight: '600',
  },
  metaVal: {
    color: 'var(--text-primary)',
  },
  qrRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
    paddingTop: '1rem',
    marginTop: '0.5rem',
  },
  qrCode: {
    width: '84px',
    height: '84px',
    borderRadius: 'var(--radius-sm)',
    background: 'white',
  },
  reporterCard: {
    padding: '1.5rem',
  },
  reporterInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginTop: '1rem',
  },
  avatar: {
    fontSize: '2rem',
    background: 'rgba(255, 255, 255, 0.05)',
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactPanel: {
    marginTop: '1rem',
  },
  closedCasePanel: {
    marginTop: '1rem',
    padding: '0.85rem 1rem',
    borderRadius: 'var(--radius-md)',
    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(37, 99, 235, 0.08))',
    border: '1px solid rgba(16, 185, 129, 0.2)',
    color: 'var(--text-secondary)',
    fontSize: '0.86rem',
  },
  questionGlow: {
    background: 'rgba(6, 182, 212, 0.05)',
    border: '1px solid rgba(6, 182, 212, 0.15)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.75rem 1rem',
    fontSize: '0.85rem',
  },
  emptyClaims: {
    textAlign: 'center',
    padding: '2rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
  },
  claimsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  claimRow: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    borderRadius: 'var(--radius-md)',
    padding: '1rem',
  },
  claimUser: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  claimAnswer: {
    marginTop: '0.5rem',
    fontSize: '0.85rem',
    background: 'var(--bg-secondary)',
    padding: '0.5rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
  },
  claimActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.5rem',
    marginTop: '0.75rem',
  },
  emptyMatches: {
    textAlign: 'center',
    padding: '2rem 1rem',
    color: 'var(--text-secondary)',
  },
  matchesScroll: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    maxHeight: '400px',
    overflowY: 'auto',
  },
  matchReasonText: {
    fontSize: '0.75rem',
    marginTop: '0.5rem',
    background: 'rgba(255, 255, 255, 0.03)',
    padding: '0.4rem',
    borderRadius: 'var(--radius-sm)',
    borderLeft: '2px solid var(--accent-glow)',
  },
  matchScoreBadge: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '72px',
    height: '72px',
    borderRadius: '50%',
    background: 'rgba(6, 182, 212, 0.08)',
    border: '2px solid var(--accent-glow)',
    color: 'var(--accent-glow)',
    fontWeight: 800,
  },
  matchScoreValue: {
    fontSize: '1.2rem',
    lineHeight: 1,
  },
  matchScorePct: {
    fontSize: '0.65rem',
    textTransform: 'uppercase',
  },
  claimStatusBox: {
    textAlign: 'center',
    padding: '2rem 1rem',
    background: 'rgba(255, 255, 255, 0.01)',
    border: '1px dashed rgba(255, 255, 255, 0.1)',
    borderRadius: 'var(--radius-md)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
  },
};

export default ItemDetails;
