import React from 'react';

export default function TerminalAnalysis({ summary }) {
  if (!summary) return null;

  return (
    <div
      className="rounded-lg p-4 mb-4 animate-fade-in"
      style={{ background: 'var(--color-terminal-panel)', border: '1px solid var(--color-terminal-border)' }}
    >
      <div className="flex items-center gap-2 mb-3">
        <span style={{ color: 'var(--color-terminal-cyan)', fontSize: '11px' }}>▸</span>
        <span className="text-xs font-semibold tracking-wider" style={{ color: 'var(--color-terminal-dim)' }}>
          TERMINAL ANALYSIS
        </span>
      </div>

      <div
        className="p-3 rounded leading-relaxed"
        style={{
          background: 'var(--color-terminal-bg)',
          color: 'var(--color-terminal-text)',
          fontSize: '12px',
          border: '1px solid var(--color-terminal-border)',
        }}
      >
        <span style={{ color: 'var(--color-terminal-green)' }}>$ </span>
        {summary}
      </div>
    </div>
  );
}
