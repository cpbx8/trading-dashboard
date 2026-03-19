import YahooFinance from 'yahoo-finance2';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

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
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function calcSlope(values, period = 5) {
  if (values.length < period) return 0;
  const slice = values.slice(-period);
  const n = slice.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += slice[i];
    sumXY += i * slice[i];
    sumX2 += i * i;
  }
  return (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
}

function calcPercentile(currentVal, historicalValues) {
  const sorted = [...historicalValues].sort((a, b) => a - b);
  const below = sorted.filter(v => v < currentVal).length;
  return (below / sorted.length) * 100;
}

async function getHistorical(symbol, period = '1y') {
  const end = new Date();
  const start = new Date();
  if (period === '1y') start.setFullYear(start.getFullYear() - 1);
  else if (period === '6mo') start.setMonth(start.getMonth() - 6);
  else if (period === '3mo') start.setMonth(start.getMonth() - 3);

  try {
    const result = await yahooFinance.chart(symbol, {
      period1: start.toISOString().split('T')[0],
      period2: end.toISOString().split('T')[0],
      interval: '1d',
    });
    return result.quotes || [];
  } catch (err) {
    console.error(`Failed to fetch historical for ${symbol}:`, err.message);
    return [];
  }
}

async function getQuote(symbol) {
  try {
    return await yahooFinance.quote(symbol);
  } catch (err) {
    console.error(`Failed to fetch quote for ${symbol}:`, err.message);
    return null;
  }
}

function checkFOMC() {
  const now = new Date();
  const upcoming = FOMC_DATES_2026.map(d => new Date(d))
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

export async function fetchMarketData() {
  // Fetch all data in parallel
  const [
    spyHist, qqqHist, vixHist, dxyQuote, tnxQuote,
    spyQuote, qqqQuote, vixQuote,
    ...sectorQuotes
  ] = await Promise.all([
    getHistorical('SPY', '1y'),
    getHistorical('QQQ', '1y'),
    getHistorical('^VIX', '1y'),
    getQuote('DX-Y.NYB'),
    getQuote('^TNX'),
    getQuote('SPY'),
    getQuote('QQQ'),
    getQuote('^VIX'),
    ...SECTOR_ETFS.map(s => getQuote(s)),
  ]);

  // Process SPY
  const spyCloses = spyHist.filter(q => q.close).map(q => q.close);
  const spyPrice = spyQuote?.regularMarketPrice || spyCloses[spyCloses.length - 1] || 0;
  const spySMA20 = calcSMA(spyCloses, 20);
  const spySMA50 = calcSMA(spyCloses, 50);
  const spySMA200 = calcSMA(spyCloses, 200);
  const spyRSI = calcRSI(spyCloses);

  // Process QQQ
  const qqqCloses = qqqHist.filter(q => q.close).map(q => q.close);
  const qqqPrice = qqqQuote?.regularMarketPrice || qqqCloses[qqqCloses.length - 1] || 0;
  const qqqSMA50 = calcSMA(qqqCloses, 50);

  // Process VIX
  const vixCloses = vixHist.filter(q => q.close).map(q => q.close);
  const vixPrice = vixQuote?.regularMarketPrice || vixCloses[vixCloses.length - 1] || 0;
  const vixSlope = calcSlope(vixCloses, 5);
  const vixPercentile = calcPercentile(vixPrice, vixCloses);

  // Market regime
  let regime = 'chop';
  if (spyPrice > spySMA50 && spySMA50 > spySMA200) regime = 'uptrend';
  else if (spyPrice < spySMA50 && spySMA50 < spySMA200) regime = 'downtrend';

  // Breadth estimation from sector data
  const sectorData = SECTOR_ETFS.map((sym, i) => {
    const quote = sectorQuotes[i];
    const change = quote?.regularMarketChangePercent || 0;
    const price = quote?.regularMarketPrice || 0;
    const fiftyDayAvg = quote?.fiftyDayAverage || price;
    const twoHundredDayAvg = quote?.twoHundredDayAverage || price;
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

  // Breadth approximation
  const pctAbove50d = (sectorData.filter(s => s.aboveFiftyDay).length / sectorData.length) * 100;
  const pctAbove200d = (sectorData.filter(s => s.aboveTwoHundredDay).length / sectorData.length) * 100;

  // Estimate put/call from VIX regime
  let putCallEstimate = 0.85;
  if (vixPrice > 25) putCallEstimate = 1.1;
  else if (vixPrice > 20) putCallEstimate = 0.95;
  else if (vixPrice < 14) putCallEstimate = 0.70;

  // Treasury & Dollar
  const tnxYield = tnxQuote?.regularMarketPrice || 0;
  const dxyPrice = dxyQuote?.regularMarketPrice || 0;
  const dxyChange = dxyQuote?.regularMarketChangePercent || 0;

  // Fed stance heuristic
  let fedStance = 'neutral';
  if (tnxYield > 4.5) fedStance = 'hawkish';
  else if (tnxYield < 3.5) fedStance = 'dovish';

  const fomc = checkFOMC();

  // Execution window heuristics
  const recentSpyCloses = spyCloses.slice(-10);
  const followThrough = recentSpyCloses.length >= 3 &&
    recentSpyCloses[recentSpyCloses.length - 1] > recentSpyCloses[recentSpyCloses.length - 2] &&
    recentSpyCloses[recentSpyCloses.length - 2] > recentSpyCloses[recentSpyCloses.length - 3];

  const pullbackBought = recentSpyCloses.length >= 5 && (() => {
    const min = Math.min(...recentSpyCloses.slice(-5));
    const last = recentSpyCloses[recentSpyCloses.length - 1];
    return last > min * 1.005;
  })();

  return {
    spy: {
      price: spyPrice,
      change: spyQuote?.regularMarketChangePercent || 0,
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
      change: qqqQuote?.regularMarketChangePercent || 0,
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
      SPY: { price: spyPrice, change: spyQuote?.regularMarketChangePercent || 0 },
      QQQ: { price: qqqPrice, change: qqqQuote?.regularMarketChangePercent || 0 },
      VIX: { price: parseFloat(vixPrice.toFixed(2)), change: vixQuote?.regularMarketChangePercent || 0 },
      DXY: { price: parseFloat(dxyPrice.toFixed(2)), change: dxyChange },
      TNX: { price: parseFloat(tnxYield.toFixed(2)), change: tnxQuote?.regularMarketChangePercent || 0 },
    },
  };
}
