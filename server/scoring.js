/**
 * Scoring Engine for "Should I Be Trading?"
 *
 * Category Weights:
 *   Volatility:     25%
 *   Momentum:       25%
 *   Trend:          20%
 *   Breadth:        20%
 *   Macro/Liquidity: 10%
 *
 * Each category scored 0–100.
 * Market Quality Score = weighted average.
 * Decision: 80–100 = YES, 60–79 = CAUTION, <60 = NO
 */

export function computeScores(data, mode = 'swing') {
  const volatility = scoreVolatility(data, mode);
  const momentum = scoreMomentum(data);
  const trend = scoreTrend(data);
  const breadth = scoreBreadth(data);
  const macro = scoreMacro(data);
  const execution = scoreExecution(data);

  const marketQuality = Math.round(
    volatility.score * 0.25 +
    momentum.score * 0.25 +
    trend.score * 0.20 +
    breadth.score * 0.20 +
    macro.score * 0.10
  );

  let decision, decisionColor, guidance;
  if (marketQuality >= 80) {
    decision = 'YES';
    decisionColor = 'green';
    guidance = 'Full position sizing, press risk';
  } else if (marketQuality >= 60) {
    decision = 'CAUTION';
    decisionColor = 'amber';
    guidance = 'Half size, A+ setups only';
  } else {
    decision = 'NO';
    decisionColor = 'red';
    guidance = 'Avoid trading, preserve capital';
  }

  const summary = generateSummary(data, { volatility, momentum, trend, breadth, macro, execution }, decision);

  return {
    marketQuality,
    decision,
    decisionColor,
    guidance,
    execution: execution.score,
    summary,
    categories: {
      volatility: { ...volatility, weight: 25 },
      momentum: { ...momentum, weight: 25 },
      trend: { ...trend, weight: 20 },
      breadth: { ...breadth, weight: 20 },
      macro: { ...macro, weight: 10 },
    },
  };
}

function scoreVolatility(data, mode) {
  let score = 50;
  const vix = data.vix.price;
  const percentile = data.vix.percentile1y;
  const trend = data.vix.trend;

  // VIX level scoring
  if (vix < 14) score += 25;
  else if (vix < 18) score += 15;
  else if (vix < 22) score += 5;
  else if (vix < 28) score -= 10;
  else if (vix < 35) score -= 25;
  else score -= 40;

  // VIX trend
  if (trend === 'falling') score += 10;
  else if (trend === 'rising') score -= 10;

  // Percentile
  if (percentile < 25) score += 10;
  else if (percentile > 75) score -= 15;

  // Put/call
  if (data.putCall < 0.8) score += 5;
  else if (data.putCall > 1.0) score -= 5;

  // Day trading mode is tighter
  if (mode === 'day') {
    if (vix > 25) score -= 10;
  }

  score = clamp(score, 0, 100);
  const label = score >= 70 ? 'Low risk' : score >= 40 ? 'Moderate' : 'Elevated risk';
  const direction = trend === 'falling' ? '↓' : trend === 'rising' ? '↑' : '→';

  return { score, label, direction, details: { vix, percentile, trend: data.vix.trend } };
}

function scoreMomentum(data) {
  let score = 50;

  // Sector participation
  const positiveCount = data.sectors.filter(s => s.change > 0).length;
  const ratio = positiveCount / data.sectors.length;
  score += (ratio - 0.5) * 40;

  // Relative strength spread
  if (data.relativeStrengthSpread < 2) score += 10;
  else if (data.relativeStrengthSpread > 5) score -= 10;

  // Top sector strength
  if (data.topSectors[0].change > 1) score += 5;
  if (data.topSectors[0].change > 2) score += 5;

  // Bottom sector weakness
  if (data.bottomSectors[data.bottomSectors.length - 1].change < -1) score -= 5;

  score = clamp(score, 0, 100);
  const direction = ratio > 0.6 ? '↑' : ratio < 0.4 ? '↓' : '→';
  const label = score >= 70 ? 'Strong' : score >= 40 ? 'Mixed' : 'Weak';

  return { score, label, direction, details: { positiveCount, total: data.sectors.length, spread: data.relativeStrengthSpread } };
}

function scoreTrend(data) {
  let score = 50;

  // SPY vs MAs
  if (data.spy.aboveSMA20) score += 8;
  if (data.spy.aboveSMA50) score += 12;
  if (data.spy.aboveSMA200) score += 10;

  // QQQ vs 50d
  if (data.qqq.aboveSMA50) score += 10;

  // RSI
  const rsi = data.spy.rsi;
  if (rsi >= 50 && rsi <= 70) score += 10;
  else if (rsi > 70) score -= 5;
  else if (rsi < 30) score -= 15;
  else if (rsi < 50) score -= 5;

  // Regime
  if (data.spy.regime === 'uptrend') score += 10;
  else if (data.spy.regime === 'downtrend') score -= 15;
  else score -= 5;

  score = clamp(score, 0, 100);
  const direction = data.spy.regime === 'uptrend' ? '↑' : data.spy.regime === 'downtrend' ? '↓' : '→';
  const label = score >= 70 ? 'Healthy' : score >= 40 ? 'Weakening' : 'Bearish';

  return { score, label, direction, details: { regime: data.spy.regime, rsi: data.spy.rsi } };
}

function scoreBreadth(data) {
  let score = 50;

  // % above 50d
  const pct50 = data.breadth.pctAbove50d;
  if (pct50 > 70) score += 20;
  else if (pct50 > 55) score += 10;
  else if (pct50 < 40) score -= 15;
  else if (pct50 < 25) score -= 25;

  // % above 200d
  const pct200 = data.breadth.pctAbove200d;
  if (pct200 > 70) score += 15;
  else if (pct200 > 55) score += 8;
  else if (pct200 < 40) score -= 10;

  // Sector breadth
  const aboveFifty = data.sectors.filter(s => s.aboveFiftyDay).length;
  const sectorBreadth = aboveFifty / data.sectors.length;
  if (sectorBreadth > 0.7) score += 10;
  else if (sectorBreadth < 0.4) score -= 10;

  score = clamp(score, 0, 100);
  const direction = pct50 > 60 ? '↑' : pct50 < 40 ? '↓' : '→';
  const label = score >= 70 ? 'Expanding' : score >= 40 ? 'Narrowing' : 'Weak';

  return { score, label, direction, details: { pctAbove50d: pct50, pctAbove200d: pct200 } };
}

function scoreMacro(data) {
  let score = 60;

  // 10Y yield — moderate is fine, extremes are bad
  const y = data.macro.tnxYield;
  if (y >= 3.5 && y <= 4.5) score += 10;
  else if (y > 5) score -= 20;
  else if (y < 2) score -= 5;

  // DXY — strong dollar headwind
  if (data.macro.dxyChange > 0.5) score -= 10;
  else if (data.macro.dxyChange < -0.5) score += 5;

  // Fed stance
  if (data.macro.fedStance === 'dovish') score += 10;
  else if (data.macro.fedStance === 'hawkish') score -= 10;

  // FOMC proximity
  if (data.macro.fomc.sameDay) score -= 20;
  else if (data.macro.fomc.imminent) score -= 10;

  score = clamp(score, 0, 100);
  const label = score >= 60 ? 'Supportive' : score >= 40 ? 'Uncertain' : 'Headwind';
  const direction = data.macro.fedStance === 'dovish' ? '↑' : data.macro.fedStance === 'hawkish' ? '↓' : '→';

  return { score, label, direction, details: { yield: y, fedStance: data.macro.fedStance, fomcImminent: data.macro.fomc.imminent } };
}

function scoreExecution(data) {
  let score = 50;
  const e = data.execution;

  if (e.followThrough) score += 15;
  if (e.pullbackBought) score += 15;
  if (e.breadthExpanding) score += 10;
  if (e.sectorLeadershipBroad) score += 10;

  score = clamp(score, 0, 100);
  const label = score >= 70 ? 'Setups working' : score >= 40 ? 'Selective' : 'Setups failing';

  return { score, label };
}

function generateSummary(data, scores, decision) {
  const parts = [];

  // Regime
  if (data.spy.regime === 'uptrend') {
    parts.push('Market is in an uptrend with SPY above key moving averages.');
  } else if (data.spy.regime === 'downtrend') {
    parts.push('Market is in a downtrend — SPY below key moving averages.');
  } else {
    parts.push('Market is choppy with no clear directional trend.');
  }

  // Volatility
  if (data.vix.price < 18) {
    parts.push(`Volatility is contained (VIX ${data.vix.price}).`);
  } else if (data.vix.price < 25) {
    parts.push(`Volatility is elevated (VIX ${data.vix.price}) — tighten stops.`);
  } else {
    parts.push(`Volatility is high (VIX ${data.vix.price}) — risk-off environment.`);
  }

  // Breadth
  if (scores.breadth.score >= 70) {
    parts.push('Breadth is healthy with broad participation.');
  } else if (scores.breadth.score < 40) {
    parts.push('Breadth is narrow — few stocks participating.');
  }

  // Sectors
  const leaders = data.topSectors.map(s => s.name).join(' and ');
  parts.push(`Sector leadership: ${leaders}.`);

  // Execution
  if (scores.execution.score >= 70) {
    parts.push('Breakouts are holding and follow-through is strong.');
  } else if (scores.execution.score < 40) {
    parts.push('Setups are failing — breakouts not holding.');
  }

  // FOMC warning
  if (data.macro.fomc.sameDay) {
    parts.push('⚠ FOMC decision TODAY — expect volatility.');
  } else if (data.macro.fomc.imminent) {
    parts.push(`⚠ FOMC in ${data.macro.fomc.hoursUntil}h — reduce exposure.`);
  }

  // Final
  if (decision === 'YES') {
    parts.push('Favor selective swing trades with disciplined risk.');
  } else if (decision === 'CAUTION') {
    parts.push('Trade only A+ setups at reduced size.');
  } else {
    parts.push('Stay flat and preserve capital.');
  }

  return parts.join(' ');
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}
