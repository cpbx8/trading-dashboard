import React from 'react';

const PANEL_CONFIG = {
  volatility: { title: 'VOLATILITY', icon: '⚡' },
  trend: { title: 'TREND', icon: '📈' },
  breadth: { title: 'BREADTH', icon: '📊' },
  momentum: { title: 'MOMENTUM', icon: '🚀' },
  macro: { title: 'MACRO', icon: '🏛' },
};

function getScoreColor(score) {
  if (score >= 70) return 'var(--color-terminal-green)';
  if (score >= 40) return 'var(--color-terminal-amber)';
  return 'var(--color-terminal-red)';
}

export default function CategoryPanel({ name, score, label, direction, weight, details }) {
  const config = PANEL_CONFIG[name] || { title: name.toUpperCase(), icon: '●' };
  const color = getScoreColor(score);

  return (
    <div
      className="rounded-lg p-4 animate-fade-in"
      style={{ background: 'var(--color-terminal-panel)', border: '1px solid var(--color-terminal-border)' }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span style={{ fontSize: '14px' }}>{config.icon}</span>
          <span className="text-xs font-semibold tracking-wider" style={{ color: 'var(--color-terminal-dim)' }}>
            {config.title}
          </span>
        </div>
        <span className="text-xs" style={{ color: 'var(--color-terminal-dim)' }}>{weight}%</span>
      </div>

      {/* Score */}
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-2xl font-bold" style={{ color }}>{score}</span>
        <span className="text-lg" style={{ color }}>{direction}</span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 rounded-full mb-2" style={{ background: 'var(--color-terminal-border)' }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${score}%`, background: color }}
        />
      </div>

      {/* Label */}
      <div className="text-xs" style={{ color }}>
        {label}
      </div>

      {/* Details */}
      {details && (
        <div className="mt-2 pt-2" style={{ borderTop: '1px solid var(--color-terminal-border)', fontSize: '10px', color: 'var(--color-terminal-dim)' }}>
          {Object.entries(details).map(([key, val]) => (
            <div key={key} className="flex justify-between">
              <span>{key}</span>
              <span style={{ color: 'var(--color-terminal-text)' }}>
                {typeof val === 'number' ? val.toFixed?.(1) ?? val : String(val)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
