import React from 'react';

const COLORS = {
  green: 'var(--color-terminal-green)',
  amber: 'var(--color-terminal-amber)',
  red: 'var(--color-terminal-red)',
};

function CircularScore({ value, color, size = 140 }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (value / 100) * circumference;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--color-terminal-border)"
        strokeWidth="6"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="6"
        strokeDasharray={circumference}
        strokeDashoffset={circumference - progress}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
      />
    </svg>
  );
}

export default function HeroPanel({ decision, decisionColor, marketQuality, executionScore, guidance, mode }) {
  const color = COLORS[decisionColor] || COLORS.amber;

  return (
    <div
      className="rounded-lg p-6 mb-4 animate-fade-in"
      style={{ background: 'var(--color-terminal-panel)', border: '1px solid var(--color-terminal-border)' }}
    >
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Decision Badge */}
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-xs mb-2" style={{ color: 'var(--color-terminal-dim)' }}>SHOULD I TRADE?</div>
            <div
              className="text-4xl font-bold px-6 py-3 rounded-lg"
              style={{
                color,
                background: `${color}15`,
                border: `2px solid ${color}40`,
                textShadow: `0 0 20px ${color}40`,
              }}
            >
              {decision || '—'}
            </div>
            <div className="text-xs mt-2" style={{ color: 'var(--color-terminal-dim)' }}>
              {mode.toUpperCase()} MODE
            </div>
          </div>
        </div>

        {/* Circular Scores */}
        <div className="flex items-center gap-8">
          {/* Market Quality */}
          <div className="relative text-center">
            <CircularScore value={marketQuality || 0} color={color} size={140} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-3xl font-bold" style={{ color }}>{marketQuality || 0}</div>
              <div className="text-xs" style={{ color: 'var(--color-terminal-dim)' }}>%</div>
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--color-terminal-dim)' }}>MARKET QUALITY</div>
          </div>

          {/* Execution Window */}
          <div className="relative text-center">
            <CircularScore
              value={executionScore || 0}
              color="var(--color-terminal-cyan)"
              size={100}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-xl font-bold" style={{ color: 'var(--color-terminal-cyan)' }}>{executionScore || 0}</div>
              <div style={{ color: 'var(--color-terminal-dim)', fontSize: '10px' }}>%</div>
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--color-terminal-dim)' }}>EXECUTION</div>
          </div>
        </div>

        {/* Guidance */}
        <div className="text-right max-w-xs">
          <div className="text-xs mb-1" style={{ color: 'var(--color-terminal-dim)' }}>GUIDANCE</div>
          <div className="text-sm" style={{ color }}>{guidance}</div>
        </div>
      </div>
    </div>
  );
}
