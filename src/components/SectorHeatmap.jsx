import React from 'react';

function getBarColor(change) {
  if (change > 1.5) return 'var(--color-terminal-green)';
  if (change > 0.5) return '#4ade80';
  if (change > 0) return '#86efac';
  if (change > -0.5) return '#fca5a5';
  if (change > -1.5) return '#f87171';
  return 'var(--color-terminal-red)';
}

export default function SectorHeatmap({ sectors }) {
  if (!sectors) return null;

  const sorted = [...sectors].sort((a, b) => b.change - a.change);
  const maxAbs = Math.max(...sorted.map(s => Math.abs(s.change)), 1);

  return (
    <div
      className="rounded-lg p-4 animate-fade-in"
      style={{ background: 'var(--color-terminal-panel)', border: '1px solid var(--color-terminal-border)' }}
    >
      <div className="text-xs font-semibold tracking-wider mb-3" style={{ color: 'var(--color-terminal-dim)' }}>
        SECTOR HEATMAP
      </div>

      <div className="space-y-1.5">
        {sorted.map(sector => {
          const barWidth = Math.abs(sector.change) / maxAbs * 100;
          const isPositive = sector.change >= 0;
          const barColor = getBarColor(sector.change);

          return (
            <div key={sector.symbol} className="flex items-center gap-2" style={{ fontSize: '11px' }}>
              <div className="w-10 text-right" style={{ color: 'var(--color-terminal-dim)' }}>
                {sector.symbol}
              </div>
              <div className="flex-1 h-5 relative rounded overflow-hidden" style={{ background: 'var(--color-terminal-border)' }}>
                {isPositive ? (
                  <div className="absolute left-1/2 h-full rounded-r transition-all duration-500" style={{
                    width: `${barWidth / 2}%`,
                    background: barColor,
                    opacity: 0.8,
                  }} />
                ) : (
                  <div className="absolute h-full rounded-l transition-all duration-500" style={{
                    right: '50%',
                    width: `${barWidth / 2}%`,
                    background: barColor,
                    opacity: 0.8,
                  }} />
                )}
                {/* Center line */}
                <div className="absolute left-1/2 top-0 bottom-0 w-px" style={{ background: 'var(--color-terminal-dim)', opacity: 0.3 }} />
              </div>
              <div className="w-16 text-right" style={{ color: barColor }}>
                {isPositive ? '+' : ''}{sector.change.toFixed(2)}%
              </div>
              <div className="w-20 text-right" style={{ color: 'var(--color-terminal-dim)', fontSize: '10px' }}>
                {sector.name}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-between mt-3 pt-2" style={{ borderTop: '1px solid var(--color-terminal-border)', fontSize: '10px', color: 'var(--color-terminal-dim)' }}>
        <span>LAGGARDS ←</span>
        <span>→ LEADERS</span>
      </div>
    </div>
  );
}
