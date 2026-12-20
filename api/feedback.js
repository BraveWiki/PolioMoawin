import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'POST') {
      const { question, answer, rating, source, lang } = req.body || {};
      if (!question || !answer || !['up', 'down'].includes(rating)) {
        return res.status(400).json({ error: 'Missing or invalid fields' });
      }
      const entry = {
        question: String(question).slice(0, 500),
        answer: String(answer).slice(0, 1000),
        rating,
        source: source || 'unknown',
        lang: lang || 'unknown',
        ts: Date.now()
      };
      await redis.incr(`fb:${rating}:total`);
      await redis.incr(`fb:${source}:${rating}`);
      await redis.lpush('fb:recent', JSON.stringify(entry));
      await redis.ltrim('fb:recent', 0, 499);
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'GET') {
      const totalUp = (await redis.get('fb:up:total')) || 0;
      const totalDown = (await redis.get('fb:down:total')) || 0;
      const recent = (await redis.lrange('fb:recent', 0, 99)) || [];
      return res.status(200).json({
        totalUp,
        totalDown,
        recent: recent.map(r => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean)
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('feedback error:', err);
    return res.status(500).json({ error: 'Feedback store error' });
  }
}