import React from 'react';

export default function AlertBanner({ fomc }) {
  if (!fomc?.imminent) return null;

  const isSameDay = fomc.sameDay;

  return (
    <div
      className="px-4 py-2 flex items-center justify-center gap-3"
      style={{
        background: isSameDay
          ? 'linear-gradient(90deg, #7f1d1d, #991b1b, #7f1d1d)'
          : 'linear-gradient(90deg, #78350f, #92400e, #78350f)',
        fontSize: '12px',
        fontWeight: 600,
      }}
    >
      <span className="pulse-glow">⚠</span>
      <span>
        {isSameDay
          ? `FOMC DECISION TODAY — Expect elevated volatility. Consider reducing exposure.`
          : `FOMC MEETING IN ${fomc.hoursUntil}H (${fomc.next}) — Monitor position sizing.`
        }
      </span>
      <span className="pulse-glow">⚠</span>
    </div>
  );
}
