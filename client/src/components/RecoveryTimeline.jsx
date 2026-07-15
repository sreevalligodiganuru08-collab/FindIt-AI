import React from 'react';

const stepDefinitions = [
  ['reported', 'Reported', 'Initial lost or found report submitted.'],
  ['ai_match_found', 'AI Match Found', 'AI comparison identified likely related reports.'],
  ['claim_submitted', 'Claim Submitted', 'Owner verification claim received.'],
  ['claim_approved', 'Claim Approved', 'Reporter approved the verified claim.'],
  ['secure_chat', 'Secure Messaging', 'Private coordination channel opened.'],
  ['item_handed_over', 'Item Returned', 'Finder and owner completed the handoff.'],
  ['owner_recovered', 'Successfully Recovered', 'Owner confirmed the case is closed.'],
];

const formatDate = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleDateString();
};

const RecoveryTimeline = ({ item }) => {
  if (!item) return null;

  const events = item.recoveryEvents || [];
  const hasReport = true;
  const hasMatch = item.aiMatches?.length > 0 || events.some((event) => event.key === 'ai_match_found');
  const hasClaim = item.claims?.length > 0 || events.some((event) => event.key === 'claim_submitted');
  const hasApproved = item.claims?.some((claim) => claim.status === 'approved') || events.some((event) => event.key === 'claim_approved');
  const isResolved = item.status === 'resolved' || item.resolved;

  const completed = {
    reported: hasReport,
    ai_match_found: hasMatch,
    claim_submitted: hasClaim,
    claim_approved: hasApproved,
    secure_chat: hasApproved || events.some((event) => event.key === 'secure_chat'),
    item_handed_over: isResolved || events.some((event) => event.key === 'item_handed_over'),
    owner_recovered: isResolved,
  };

  const eventByKey = events.reduce((acc, event) => {
    acc[event.key] = event;
    return acc;
  }, {});

  return (
    <div className="recovery-timeline premium-timeline">
      {stepDefinitions.map(([key, title, fallback], index) => {
        const event = eventByKey[key];
        const done = completed[key];
        const date = key === 'reported' ? item.createdAt : event?.completedAt;

        return (
          <div
            key={key}
            className={`timeline-step ${done ? 'is-complete' : ''}`}
            style={{ animationDelay: `${index * 80}ms` }}
          >
            <div className="timeline-marker">{done ? '✓' : index + 1}</div>
            <div className="timeline-copy">
              <strong>{title}</strong>
              <span>{event?.detail || fallback}</span>
              <small>{done ? formatDate(date) || 'Completed' : 'Pending'}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default RecoveryTimeline;
