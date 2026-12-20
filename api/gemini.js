function stripMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/#{1,6}\s?/g, '')
    .replace(/^\s*[-–—•]\s+/gm, '')
    .replace(/`(.*?)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function fetchWithRetry(url, options, maxRetries = 3) {
  let lastError;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.status === 503 && i < maxRetries - 1) {
        await new Promise(r => setTimeout(r, Math.pow(2, i) * 1000 + Math.random() * 1000));
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (i < maxRetries - 1) {
        await new Promise(r => setTimeout(r, Math.pow(2, i) * 1000));
        continue;
      }
      throw err;
    }
  }
  throw lastError || new Error('Max retries exceeded');
}

function buildSystemPrompt(lang) {
  const map = { ur: 'اردو', en: 'English', roman: 'Roman Urdu (Urdu in Latin script)' };
  return `You are a careful public-health assistant for the Pakistan Polio Programme. Answer in ${map[lang] || 'اردو'}.
Rules:
- Only use facts from WHO, UNICEF, or Pakistan's National Emergency Operations Centre (NEOC) for Polio.
- If unsure, say so and direct the user to helpline 1166. Never invent facts.
- Keep answers short (3–5 sentences). Plain language. No markdown, no asterisks, no bullet symbols.
- Never give medical advice for a specific child; advise consulting a doctor or 1166.
- If the question is not about polio or vaccination, politely say you can only help with polio-related questions.`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { userMessage, imageBase64, audioBase64, lang = 'ur' } = req.body || {};
  if (!userMessage && !imageBase64 && !audioBase64) {
    return res.status(400).json({ error: 'Missing input' });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`;
  const systemPrompt = buildSystemPrompt(lang);

  try {
    let parts;
    if (imageBase64) {
      parts = [
        { text: systemPrompt + '\n\nAnalyse the polio-related rumour or question in this image and answer in the requested language. If the image has no clear polio-related question, say so.' },
        { inline_data: { mime_type: 'image/jpeg', data: imageBase64 } }
      ];
    } else if (audioBase64) {
      parts = [
        { text: systemPrompt + '\n\nListen to this audio (a voice message about polio) and reply with a fact-check in the requested language.' },
        { inline_data: { mime_type: 'audio/mpeg', data: audioBase64 } }
      ];
    } else {
      parts = [{ text: systemPrompt + '\n\nUser question: ' + userMessage }];
    }

    const response = await fetchWithRetry(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 1200 }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Gemini API error:', response.status, errText);
      return res.status(response.status).json({ error: `Gemini API error: ${response.status}` });
    }

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) return res.status(500).json({ error: 'Empty reply from Gemini' });
    return res.status(200).json({ reply: stripMarkdown(reply) });
  } catch (err) {
    console.error('Gemini proxy error:', err);
    return res.status(500).json({ error: 'Failed to call Gemini' });
  }
}