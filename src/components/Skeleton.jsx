import React from 'react';

function SkeletonBlock({ className = '', height = 'h-20' }) {
  return (
    <div
      className={`rounded-lg animate-pulse ${height} ${className}`}
      style={{ background: 'var(--color-terminal-panel)', border: '1px solid var(--color-terminal-border)' }}
    />
  );
}

export default function Skeleton() {
  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4">
      {/* Top bar skeleton */}
      <SkeletonBlock height="h-7 mb-1" />
      <SkeletonBlock height="h-10 mb-4" />

      {/* Hero */}
      <SkeletonBlock height="h-36 mb-4" />

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
        {[...Array(5)].map((_, i) => (
          <SkeletonBlock key={i} height="h-32" />
        ))}
      </div>

      {/* Bottom */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-4">
        <SkeletonBlock height="h-64" className="lg:col-span-2" />
        <SkeletonBlock height="h-64" />
      </div>

      <SkeletonBlock height="h-24" />

      <div className="text-center py-6" style={{ color: 'var(--color-terminal-dim)', fontSize: '12px' }}>
        Loading market data...
      </div>
    </div>
  );
}
