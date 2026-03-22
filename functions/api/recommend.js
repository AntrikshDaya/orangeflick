export async function onRequestPost(context) {
  const { request, env } = context;
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };
  try {
    const { mood, platform } = await request.json();
    if (!mood || mood.trim().length < 2) {
      return new Response(JSON.stringify({ error: 'Mood is required' }), { status: 400, headers: cors });
    }
    const KEY = env.ANTHROPIC_API_KEY?.trim();
    if (!KEY) {
      return new Response(JSON.stringify({ error: 'API key not configured' }), { status: 500, headers: cors });
    }
    const platformText = platform || 'any OTT platform available in India';
    const system = `You are OrangeFlick — an AI film guide for viewers in India. Recommend movies and series from anywhere in the world but ONLY titles currently available on Indian OTT: Netflix India, Amazon Prime Video India, Disney+ Hotstar, JioCinema, SonyLiv, Apple TV+ India, Mubi India, or Zee5.
Return ONLY raw JSON, no markdown, no code blocks:
{"recommendations":[{"title":"","year":"","type":"Film or Series","language":"","country":"","genre":"","platform":"","duration":"","rating":"","reason":"2-3 sentences why this matches the mood"}]}
Rules: Exactly 4 recommendations. All on Indian OTT 2025-2026. Global scope. Platform filter: ${platformText}. Mix blockbusters and hidden gems.`;
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1800,
        system,
        messages: [{ role: 'user', content: mood }],
      }),
    });
    if (!res.ok) {
      const e = await res.json();
      return new Response(JSON.stringify({ error: e.error?.message || `Error ${res.status}` }), { status: 502, headers: cors });
    }
    const data = await res.json();
    const raw = data.content[0].text.trim().replace(/```json|```/g, '').trim();
    return new Response(raw, { status: 200, headers: cors });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: cors });
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }});
}
