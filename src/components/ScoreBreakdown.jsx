import React from 'react';

function getScoreColor(score) {
  if (score >= 70) return 'var(--color-terminal-green)';
  if (score >= 40) return 'var(--color-terminal-amber)';
  return 'var(--color-terminal-red)';
}

export default function ScoreBreakdown({ categories, total }) {
  if (!categories) return null;

  return (
    <div
      className="rounded-lg p-4 animate-fade-in h-full"
      style={{ background: 'var(--color-terminal-panel)', border: '1px solid var(--color-terminal-border)' }}
    >
      <div className="text-xs font-semibold tracking-wider mb-3" style={{ color: 'var(--color-terminal-dim)' }}>
        SCORE BREAKDOWN
      </div>

      <div className="space-y-3">
        {Object.entries(categories).map(([key, cat]) => {
          const color = getScoreColor(cat.score);
          const contribution = Math.round(cat.score * cat.weight / 100);

          return (
            <div key={key}>
              <div className="flex justify-between items-center mb-1" style={{ fontSize: '11px' }}>
                <span className="uppercase" style={{ color: 'var(--color-terminal-dim)' }}>{key}</span>
                <div className="flex items-center gap-2">
                  <span style={{ color, fontSize: '12px', fontWeight: 600 }}>{cat.score}</span>
                  <span style={{ color: 'var(--color-terminal-dim)', fontSize: '10px' }}>× {cat.weight}%</span>
                  <span style={{ color: 'var(--color-terminal-text)', fontSize: '10px' }}> = {contribution}</span>
                </div>
              </div>
              <div className="w-full h-2 rounded-full" style={{ background: 'var(--color-terminal-border)' }}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${cat.score}%`, background: color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Total */}
      <div
        className="mt-4 pt-3 flex justify-between items-center"
        style={{ borderTop: '1px solid var(--color-terminal-border)' }}
      >
        <span className="text-xs font-semibold tracking-wider" style={{ color: 'var(--color-terminal-dim)' }}>
          TOTAL
        </span>
        <span className="text-xl font-bold" style={{ color: getScoreColor(total) }}>
          {total}%
        </span>
      </div>

      {/* Formula */}
      <div className="mt-3 p-2 rounded" style={{ background: 'var(--color-terminal-bg)', fontSize: '10px', color: 'var(--color-terminal-dim)' }}>
        MQS = VOL×25 + MOM×25 + TRD×20 + BRD×20 + MAC×10
      </div>
    </div>
  );
}
