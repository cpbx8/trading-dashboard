import React from 'react';

function TickerItem({ symbol, price, change }) {
  const isPositive = change >= 0;
  const color = isPositive ? 'var(--color-terminal-green)' : 'var(--color-terminal-red)';
  return (
    <span className="inline-flex items-center gap-2 mx-4 whitespace-nowrap">
      <span style={{ color: 'var(--color-terminal-dim)' }}>{symbol}</span>
      <span style={{ color: 'var(--color-terminal-text)' }}>{price?.toFixed(2)}</span>
      <span style={{ color }}>{isPositive ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%</span>
    </span>
  );
}

export default function TopBar({ ticker, sectors, lastUpdated, onRefresh, loading, mode, onModeChange }) {
  const tickerItems = [];
  if (ticker) {
    Object.entries(ticker).forEach(([sym, data]) => {
      tickerItems.push(<TickerItem key={sym} symbol={sym} price={data.price} change={data.change} />);
    });
  }
  if (sectors) {
    sectors.forEach(s => {
      tickerItems.push(<TickerItem key={s.symbol} symbol={s.symbol} price={s.price} change={s.change} />);
    });
  }

  return (
    <div style={{ background: 'var(--color-terminal-panel)', borderBottom: '1px solid var(--color-terminal-border)' }}>
      {/* Ticker Tape */}
      <div className="overflow-hidden h-7 flex items-center" style={{ borderBottom: '1px solid var(--color-terminal-border)' }}>
        <div className="ticker-scroll flex items-center" style={{ fontSize: '11px' }}>
          {tickerItems}
          {tickerItems}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex items-center justify-between px-4 h-10">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm tracking-wider" style={{ color: 'var(--color-terminal-cyan)' }}>
            SHOULD I BE TRADING?
          </span>
          <span className="flex items-center gap-1.5" style={{ fontSize: '11px' }}>
            <span
              className="w-2 h-2 rounded-full pulse-glow"
              style={{ background: loading ? 'var(--color-terminal-amber)' : 'var(--color-terminal-green)' }}
            />
            <span style={{ color: 'var(--color-terminal-dim)' }}>
              {loading ? 'UPDATING' : 'LIVE'}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Mode Toggle */}
          <div className="flex rounded overflow-hidden" style={{ border: '1px solid var(--color-terminal-border)' }}>
            <button
              onClick={() => onModeChange('swing')}
              className="px-3 py-1 text-xs transition-colors"
              style={{
                background: mode === 'swing' ? 'var(--color-terminal-blue)' : 'transparent',
                color: mode === 'swing' ? '#fff' : 'var(--color-terminal-dim)',
              }}
            >
              SWING
            </button>
            <button
              onClick={() => onModeChange('day')}
              className="px-3 py-1 text-xs transition-colors"
              style={{
                background: mode === 'day' ? 'var(--color-terminal-blue)' : 'transparent',
                color: mode === 'day' ? '#fff' : 'var(--color-terminal-dim)',
                borderLeft: '1px solid var(--color-terminal-border)',
              }}
            >
              DAY
            </button>
          </div>

          {/* Updated timestamp */}
          <span style={{ color: 'var(--color-terminal-dim)', fontSize: '11px' }}>
            updated {lastUpdated}s ago
          </span>

          {/* Refresh button */}
          <button
            onClick={onRefresh}
            className="px-3 py-1 rounded text-xs transition-colors hover:opacity-80"
            style={{ background: 'var(--color-terminal-border)', color: 'var(--color-terminal-text)' }}
          >
            ↻ REFRESH
          </button>
        </div>
      </div>
    </div>
  );
}
