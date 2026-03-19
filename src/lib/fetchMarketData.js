/**
 * Client-side market data fetching for GitHub Pages (static hosting).
 * Uses Yahoo Finance v8 API via a CORS proxy.
 */

const CORS_PROXY = 'https://corsproxy.io/?url=';
const YF_BASE = 'https://query1.finance.yahoo.com';

const SECTOR_ETFS = ['XLK', 'XLF', 'XLE', 'XLV', 'XLI', 'XLY', 'XLP', 'XLU', 'XLB', 'XLRE', 'XLC'];
const SECTOR_NAMES = {
  XLK: 'Technology', XLF: 'Financials', XLE: 'Energy', XLV: 'Healthcare',
  XLI: 'Industrials', XLY: 'Consumer Disc.', XLP: 'Consumer Stap.',
  XLU: 'Utilities', XLB: 'Materials', XLRE: 'Real Estate', XLC: 'Communication',
};

const FOMC_DATES_2026 = [
  '2026-01-28', '2026-03-18', '2026-05-06', '2026-06-17',
  '2026-07-29', '2026-09-16', '2026-11-04', '2026-12-16',
];

// ── Yahoo Finance helpers ──────────────────────────────────

async function yfFetch(path) {
  const url = `${CORS_PROXY}${encodeURIComponent(`${YF_BASE}${path}`)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`YF ${res.status}: ${path}`);
  return res.json();
}

async function getQuote(symbol) {
  try {
    const data = await yfFetch(`/v8/finance/chart/${symbol}?interval=1d&range=1d`);
    const meta = data.chart?.result?.[0]?.meta;
    if (!meta) return null;
    return {
      regularMarketPrice: meta.regularMarketPrice,
      previousClose: meta.chartPreviousClose || meta.previousClose,
      regularMarketChangePercent:
        ((meta.regularMarketPrice - (meta.chartPreviousClose || meta.previousClose)) /
          (meta.chartPreviousClose || meta.previousClose)) * 100,
      fiftyDayAverage: meta.fiftyDayAverage || null,
      twoHundredDayAverage: meta.twoHundredDayAverage || null,
    };
  } catch (err) {
    console.warn(`Quote failed for ${symbol}:`, err.message);
    return null;
  }
}

async function getHistorical(symbol, range = '1y') {
  try {
    const data = await yfFetch(
      `/v8/finance/chart/${symbol}?interval=1d&range=${range}`
    );
    const result = data.chart?.result?.[0];
    if (!result) return [];
    const ts = result.timestamp || [];
    const closes = result.indicators?.quote?.[0]?.close || [];
    return ts.map((t, i) => ({ date: t, close: closes[i] })).filter(q => q.close != null);
  } catch (err) {
    console.warn(`Historical failed for ${symbol}:`, err.message);
    return [];
  }
}

// ── Math helpers ───────────────────────────────────────────

function calcSMA(closes, period) {
  if (closes.length < period) return null;
  const slice = closes.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function calcRSI(closes, period = 14) {
  if (closes.length < period + 1) return null;
  const recent = closes.slice(-(period + 1));
  let gains = 0, losses = 0;
  for (let i = 1; i < recent.length; i++) {
    const diff = recent[i] - recent[i - 1];
    if (diff > 0) gains += diff; else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

function calcSlope(values, period = 5) {
  if (values.length < period) return 0;
  const slice = values.slice(-period);
  const n = slice.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i; sumY += slice[i]; sumXY += i * slice[i]; sumX2 += i * i;
  }
  return (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
}

function calcPercentile(currentVal, historicalValues) {
  const sorted = [...historicalValues].sort((a, b) => a - b);
  return (sorted.filter(v => v < currentVal).length / sorted.length) * 100;
}

function checkFOMC() {
  const now = new Date();
  const upcoming = FOMC_DATES_2026
    .map(d => new Date(d))
    .filter(d => d >= new Date(now.getTime() - 24 * 60 * 60 * 1000))
    .sort((a, b) => a - b);

  if (upcoming.length === 0) return { imminent: false, next: null, hoursUntil: null };
  const next = upcoming[0];
  const hoursUntil = (next - now) / (1000 * 60 * 60);
  return {
    imminent: hoursUntil <= 72,
    sameDay: hoursUntil <= 24 && hoursUntil >= -24,
    next: next.toISOString().split('T')[0],
    hoursUntil: Math.round(hoursUntil),
  };
}

// ── Main fetch ─────────────────────────────────────────────

export async function fetchMarketData() {
  // Fire all requests in parallel
  const allSymbols = ['SPY', 'QQQ', '^VIX', 'DX-Y.NYB', '^TNX', ...SECTOR_ETFS];
  const [spyHist, qqqHist, vixHist, ...quotes] = await Promise.all([
    getHistorical('SPY', '1y'),
    getHistorical('QQQ', '1y'),
    getHistorical('%5EVIX', '1y'),
    ...allSymbols.map(s => getQuote(s.replace('^', '%5E'))),
  ]);

  const [spyQ, qqqQ, vixQ, dxyQ, tnxQ, ...sectorQs] = quotes;

  // SPY
  const spyCloses = spyHist.map(q => q.close);
  const spyPrice = spyQ?.regularMarketPrice || spyCloses[spyCloses.length - 1] || 0;
  const spySMA20 = calcSMA(spyCloses, 20);
  const spySMA50 = calcSMA(spyCloses, 50);
  const spySMA200 = calcSMA(spyCloses, 200);
  const spyRSI = calcRSI(spyCloses);

  // QQQ
  const qqqCloses = qqqHist.map(q => q.close);
  const qqqPrice = qqqQ?.regularMarketPrice || qqqCloses[qqqCloses.length - 1] || 0;
  const qqqSMA50 = calcSMA(qqqCloses, 50);

  // VIX
  const vixCloses = vixHist.map(q => q.close);
  const vixPrice = vixQ?.regularMarketPrice || vixCloses[vixCloses.length - 1] || 0;
  const vixSlope = calcSlope(vixCloses, 5);
  const vixPercentile = calcPercentile(vixPrice, vixCloses);

  // Regime
  let regime = 'chop';
  if (spyPrice > spySMA50 && spySMA50 > spySMA200) regime = 'uptrend';
  else if (spyPrice < spySMA50 && spySMA50 < spySMA200) regime = 'downtrend';

  // Sectors
  const sectorData = SECTOR_ETFS.map((sym, i) => {
    const q = sectorQs[i];
    const price = q?.regularMarketPrice || 0;
    const change = q?.regularMarketChangePercent || 0;
    const fiftyDayAvg = q?.fiftyDayAverage || price;
    const twoHundredDayAvg = q?.twoHundredDayAverage || price;
    return {
      symbol: sym,
      name: SECTOR_NAMES[sym],
      price,
      change: parseFloat(change.toFixed(2)),
      aboveFiftyDay: price > fiftyDayAvg,
      aboveTwoHundredDay: price > twoHundredDayAvg,
      fiftyDayAvg,
      twoHundredDayAvg,
    };
  });

  const sortedSectors = [...sectorData].sort((a, b) => b.change - a.change);
  const topSectors = sortedSectors.slice(0, 3);
  const bottomSectors = sortedSectors.slice(-3);
  const relativeStrengthSpread = topSectors[0].change - bottomSectors[bottomSectors.length - 1].change;

  const pctAbove50d = (sectorData.filter(s => s.aboveFiftyDay).length / sectorData.length) * 100;
  const pctAbove200d = (sectorData.filter(s => s.aboveTwoHundredDay).length / sectorData.length) * 100;

  // Put/call estimate
  let putCallEstimate = 0.85;
  if (vixPrice > 25) putCallEstimate = 1.1;
  else if (vixPrice > 20) putCallEstimate = 0.95;
  else if (vixPrice < 14) putCallEstimate = 0.70;

  // Macro
  const tnxYield = tnxQ?.regularMarketPrice || 0;
  const dxyPrice = dxyQ?.regularMarketPrice || 0;
  const dxyChange = dxyQ?.regularMarketChangePercent || 0;
  let fedStance = 'neutral';
  if (tnxYield > 4.5) fedStance = 'hawkish';
  else if (tnxYield < 3.5) fedStance = 'dovish';

  const fomc = checkFOMC();

  // Execution heuristics
  const recentSpyCloses = spyCloses.slice(-10);
  const followThrough = recentSpyCloses.length >= 3 &&
    recentSpyCloses[recentSpyCloses.length - 1] > recentSpyCloses[recentSpyCloses.length - 2] &&
    recentSpyCloses[recentSpyCloses.length - 2] > recentSpyCloses[recentSpyCloses.length - 3];
  const pullbackBought = recentSpyCloses.length >= 5 && (() => {
    const min = Math.min(...recentSpyCloses.slice(-5));
    return recentSpyCloses[recentSpyCloses.length - 1] > min * 1.005;
  })();

  return {
    spy: {
      price: spyPrice,
      change: spyQ?.regularMarketChangePercent || 0,
      sma20: spySMA20 ? parseFloat(spySMA20.toFixed(2)) : null,
      sma50: spySMA50 ? parseFloat(spySMA50.toFixed(2)) : null,
      sma200: spySMA200 ? parseFloat(spySMA200.toFixed(2)) : null,
      rsi: spyRSI ? parseFloat(spyRSI.toFixed(1)) : null,
      aboveSMA20: spyPrice > spySMA20,
      aboveSMA50: spyPrice > spySMA50,
      aboveSMA200: spyPrice > spySMA200,
      regime,
    },
    qqq: {
      price: qqqPrice,
      change: qqqQ?.regularMarketChangePercent || 0,
      sma50: qqqSMA50 ? parseFloat(qqqSMA50.toFixed(2)) : null,
      aboveSMA50: qqqPrice > qqqSMA50,
    },
    vix: {
      price: parseFloat(vixPrice.toFixed(2)),
      slope5d: parseFloat(vixSlope.toFixed(3)),
      percentile1y: parseFloat(vixPercentile.toFixed(1)),
      trend: vixSlope > 0.3 ? 'rising' : vixSlope < -0.3 ? 'falling' : 'flat',
    },
    putCall: putCallEstimate,
    breadth: {
      pctAbove50d: parseFloat(pctAbove50d.toFixed(0)),
      pctAbove200d: parseFloat(pctAbove200d.toFixed(0)),
    },
    sectors: sectorData,
    topSectors,
    bottomSectors,
    relativeStrengthSpread: parseFloat(relativeStrengthSpread.toFixed(2)),
    macro: {
      tnxYield: parseFloat(tnxYield.toFixed(2)),
      dxyPrice: parseFloat(dxyPrice.toFixed(2)),
      dxyChange: parseFloat(dxyChange.toFixed(2)),
      fedStance,
      fomc,
    },
    execution: {
      followThrough,
      pullbackBought,
      breadthExpanding: pctAbove50d > 60,
      sectorLeadershipBroad: topSectors.filter(s => s.change > 0).length >= 2,
    },
    ticker: {
      SPY: { price: spyPrice, change: spyQ?.regularMarketChangePercent || 0 },
      QQQ: { price: qqqPrice, change: qqqQ?.regularMarketChangePercent || 0 },
      VIX: { price: parseFloat(vixPrice.toFixed(2)), change: vixQ?.regularMarketChangePercent || 0 },
      DXY: { price: parseFloat(dxyPrice.toFixed(2)), change: dxyChange },
      TNX: { price: parseFloat(tnxYield.toFixed(2)), change: tnxQ?.regularMarketChangePercent || 0 },
    },
  };
}
