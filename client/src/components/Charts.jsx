import React from 'react';

const palette = ['#7c3aed', '#2563eb', '#10b981', '#ec4899', '#06b6d4', '#f59e0b'];

export const StatCard = ({ label, value, tone = 0, helper }) => (
  <div className="glass-card metric-card premium-stat">
    <span className="stat-ribbon" style={{ background: palette[tone % palette.length] }}></span>
    <span className="metric-value">{value}</span>
    <span className="metric-label">{label}</span>
    {helper && <small className="stat-helper">{helper}</small>}
  </div>
);

export const DonutChart = ({ value = 0, label = 'Rate', size = 150 }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const boundedValue = Math.min(Math.max(value, 0), 100);
  const dash = (boundedValue / 100) * circumference;

  return (
    <div className="chart-donut" style={{ width: size }}>
      <svg viewBox="0 0 140 140" role="img" aria-label={`${label} ${boundedValue}%`}>
        <defs>
          <linearGradient id="donutGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="45%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="14" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="url(#donutGradient)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform="rotate(-90 70 70)"
        />
      </svg>
      <div className="donut-center">
        <strong>{boundedValue}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
};

export const BarChart = ({ data = [], labelKey = 'label', valueKey = 'value', title }) => {
  const max = Math.max(...data.map((row) => Number(row[valueKey]) || 0), 1);

  return (
    <div className="mini-chart">
      {title && <h4>{title}</h4>}
      <div className="bar-list">
        {data.slice(0, 8).map((row, index) => {
          const value = Number(row[valueKey]) || 0;
          return (
            <div className="bar-row" key={`${row[labelKey]}-${index}`}>
              <span className="bar-label">{row[labelKey]}</span>
              <span className="bar-track">
                <span
                  className="bar-fill"
                  style={{
                    width: `${Math.max((value / max) * 100, 4)}%`,
                    background: `linear-gradient(90deg, ${palette[index % palette.length]}, ${palette[(index + 1) % palette.length]})`,
                  }}
                />
              </span>
              <strong>{value}</strong>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TrendChart = ({ data = [], title }) => {
  const width = 520;
  const height = 180;
  const max = Math.max(...data.map((row) => row.reports || row.value || 0), 1);
  const points = data.map((row, index) => {
    const x = data.length === 1 ? width / 2 : (index / (data.length - 1)) * width;
    const y = height - ((row.reports || row.value || 0) / max) * (height - 20) - 10;
    return `${x},${y}`;
  });

  return (
    <div className="trend-chart">
      {title && <h4>{title}</h4>}
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="trendGradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="50%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <polyline fill="none" stroke="url(#trendGradient)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" points={points.join(' ')} />
      </svg>
      <div className="trend-labels">
        <span>{data[0]?.date || 'Start'}</span>
        <span>{data[data.length - 1]?.date || 'Today'}</span>
      </div>
    </div>
  );
};
