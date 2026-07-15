import React from 'react';
import heroImage from '../assets/hero.png';

const metrics = [
  ['24/7', 'AI monitoring'],
  ['98%', 'match confidence'],
  ['12h', 'average recovery'],
  ['100%', 'private handoff'],
];

const features = [
  ['AI Matching', 'Semantic matching compares item details, location clues, category signals, and report timing.'],
  ['Secure Claims', 'Verification questions, approval states, and private messaging keep every handoff accountable.'],
  ['Recovery Intelligence', 'Trust scores, rewards, notifications, and history update automatically after a return.'],
];

const Landing = ({ onNavigate }) => {
  return (
    <div className="landing-page">
      <section className="landing-hero">
        <div className="hero-copy">
          <span className="landing-badge">FINDIT AI COMMUNITY RECOVERY NETWORK</span>
          <h1>Lost and found, rebuilt for intelligent recovery.</h1>
          <p>
            FINDIT AI connects owners, finders, admins, and AI matching in one polished workflow,
            from first report to successfully recovered.
          </p>
          <div className="landing-actions">
            <button className="btn btn-primary" onClick={() => onNavigate('auth')}>
              Login / Register
            </button>
            <button className="btn btn-secondary" onClick={() => onNavigate('items')}>
              Browse Active Items
            </button>
            <button className="btn btn-glow" onClick={() => onNavigate('admin-login')}>
              Secure Admin Login
            </button>
          </div>
        </div>

        <div className="hero-showcase" aria-label="AI matching showcase">
          <img src={heroImage} alt="FindIt AI recovery dashboard preview" />
          <div className="match-panel">
            <span>AI Match Found</span>
            <strong>Blue backpack near Library Gate</strong>
            <div className="match-meter"><i style={{ width: '94%' }} /></div>
            <small>94% confidence from location, color, category, and time window.</small>
          </div>
        </div>
      </section>

      <section className="landing-stats">
        {metrics.map(([value, label]) => (
          <div key={label} className="stat-tile">
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </section>

      <section className="feature-grid">
        {features.map(([title, copy], index) => (
          <article key={title} className="feature-card">
            <span>{String(index + 1).padStart(2, '0')}</span>
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </section>

      <section className="recovery-showcase">
        <div>
          <span className="landing-badge">RECOVERY STATISTICS</span>
          <h2>Every successful return strengthens the network.</h2>
          <p>
            Trust scores, rewards, recovery analytics, notifications, and user history move together,
            so the platform feels alive and reliable after each completed case.
          </p>
        </div>
        <div className="recovery-card">
          <div><strong>Recovered Items</strong><span>+42 this month</span></div>
          <div><strong>Reward Analytics</strong><span>$8,450 tracked</span></div>
          <div><strong>Community Trust</strong><span>Top contributors highlighted</span></div>
        </div>
      </section>

      <section className="final-cta">
        <h2>Start a recovery in under a minute.</h2>
        <div className="landing-actions">
          <button className="btn btn-primary" onClick={() => onNavigate('report')}>
            Report an Item
          </button>
          <button className="btn btn-secondary" onClick={() => onNavigate('auth')}>
            Create Account
          </button>
        </div>
      </section>
    </div>
  );
};

export default Landing;
