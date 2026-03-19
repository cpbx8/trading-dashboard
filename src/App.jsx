import React, { useState, useEffect, useCallback, useRef } from 'react';
import TopBar from './components/TopBar.jsx';
import HeroPanel from './components/HeroPanel.jsx';
import CategoryPanel from './components/CategoryPanel.jsx';
import SectorHeatmap from './components/SectorHeatmap.jsx';
import ScoreBreakdown from './components/ScoreBreakdown.jsx';
import AlertBanner from './components/AlertBanner.jsx';
import TerminalAnalysis from './components/TerminalAnalysis.jsx';
import Skeleton from './components/Skeleton.jsx';
import { fetchMarketData } from './lib/fetchMarketData.js';
import { computeScores } from './lib/scoring.js';

const REFRESH_INTERVAL = 45000;

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mode, setMode] = useState('swing');
  const [secondsAgo, setSecondsAgo] = useState(0);
  const intervalRef = useRef(null);
  const timerRef = useRef(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const raw = await fetchMarketData();
      const scores = computeScores(raw, mode);
      setData({ raw, scores, timestamp: new Date().toISOString() });
      setSecondsAgo(0);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    setLoading(true);
    fetchData();
    intervalRef.current = setInterval(fetchData, REFRESH_INTERVAL);
    return () => clearInterval(intervalRef.current);
  }, [fetchData]);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setSecondsAgo(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    fetchData();
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--color-terminal-bg)' }}>
        <Skeleton />
      </div>
    );
  }

  const scores = data?.scores;
  const raw = data?.raw;

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-terminal-bg)' }}>
      {/* Alert Banner */}
      {raw?.macro?.fomc?.imminent && (
        <AlertBanner fomc={raw.macro.fomc} />
      )}

      {/* Top Bar */}
      <TopBar
        ticker={raw?.ticker}
        sectors={raw?.sectors}
        lastUpdated={secondsAgo}
        onRefresh={handleRefresh}
        loading={loading}
        mode={mode}
        onModeChange={setMode}
      />

      {/* Main Content */}
      <div className="max-w-[1600px] mx-auto px-4 py-4">
        {error && (
          <div className="mb-4 p-3 rounded border" style={{ background: '#1a0a0a', borderColor: 'var(--color-terminal-red)' }}>
            <span style={{ color: 'var(--color-terminal-red)' }}>ERROR: </span>{error}
          </div>
        )}

        {/* Hero */}
        <HeroPanel
          decision={scores?.decision}
          decisionColor={scores?.decisionColor}
          marketQuality={scores?.marketQuality}
          executionScore={scores?.execution}
          guidance={scores?.guidance}
          mode={mode}
        />

        {/* Category Panels Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
          {scores?.categories && Object.entries(scores.categories).map(([key, cat]) => (
            <CategoryPanel
              key={key}
              name={key}
              score={cat.score}
              label={cat.label}
              direction={cat.direction}
              weight={cat.weight}
              details={cat.details}
            />
          ))}
        </div>

        {/* Bottom Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-4">
          <div className="lg:col-span-2">
            <SectorHeatmap sectors={raw?.sectors} />
          </div>
          <div>
            <ScoreBreakdown categories={scores?.categories} total={scores?.marketQuality} />
          </div>
        </div>

        {/* Terminal Analysis */}
        <TerminalAnalysis summary={scores?.summary} />

        {/* Footer */}
        <div className="text-center py-4" style={{ color: 'var(--color-terminal-dim)', fontSize: '11px' }}>
          SHOULD I BE TRADING? v1.0 — Data via Yahoo Finance — Not financial advice — For educational use only
        </div>
      </div>
    </div>
  );
}
