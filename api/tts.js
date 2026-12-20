import { EdgeTTS } from 'node-edge-tts';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const text = req.query.text;
  if (!text || typeof text !== 'string' || text.trim() === '') {
    return res.status(400).json({ error: 'Missing text parameter' });
  }

  // Raised limit from 1000 → 5000 chars
  if (text.length > 5000) {
    return res.status(400).json({ error: 'Text too long (max 5000 chars)' });
  }

  try {
    const tts = new EdgeTTS({
      voice: 'ur-PK-UzmaNeural',   // Urdu (Pakistan) female voice
      lang: 'ur-PK',
      outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
      timeout: 20000
    });

    const tmpPath = `/tmp/tts-${Date.now()}.mp3`;
    await tts.ttsPromise(text, tmpPath);

    const fs = await import('fs');
    const audioBuffer = fs.readFileSync(tmpPath);
    fs.unlinkSync(tmpPath);

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(audioBuffer);

  } catch (err) {
    console.error('Edge TTS error:', err);
    return res.status(500).json({ error: 'TTS generation failed' });
  }
}