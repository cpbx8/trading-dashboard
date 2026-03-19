import express from 'express';
import cors from 'cors';
import NodeCache from 'node-cache';
import { fetchMarketData } from './data.js';
import { computeScores } from './scoring.js';

const app = express();
const cache = new NodeCache({ stdTTL: 30 });

app.use(cors());

app.get('/api/dashboard', async (req, res) => {
  try {
    const cached = cache.get('dashboard');
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    const mode = req.query.mode || 'swing';
    const raw = await fetchMarketData();
    const scores = computeScores(raw, mode);

    const result = {
      timestamp: new Date().toISOString(),
      mode,
      raw,
      scores,
      cached: false,
    };

    cache.set('dashboard', result);
    res.json(result);
  } catch (err) {
    console.error('Dashboard fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch market data', details: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
