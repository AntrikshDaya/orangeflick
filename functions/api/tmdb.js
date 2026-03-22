export async function onRequestPost(context) {
  const { request, env } = context;
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };
  try {
    const { title, year } = await request.json();
    const TMDB = env.TMDB_API_KEY;
    if (!TMDB) return new Response(JSON.stringify({ found: false }), { status: 200, headers: cors });
    const q = encodeURIComponent(title);
    const yr = year ? `&year=${year}` : '';
    const sr = await fetch(`https://api.themoviedb.org/3/search/multi?query=${q}${yr}&include_adult=false&language=en-US&page=1&api_key=${TMDB}`);
    if (!sr.ok) return new Response(JSON.stringify({ found: false }), { status: 200, headers: cors });
    const sd = await sr.json();
    const hit = sd.results?.[0];
    if (!hit) return new Response(JSON.stringify({ found: false }), { status: 200, headers: cors });
    const mt = hit.media_type || 'movie';
    let trailerKey = null;
    try {
      const vr = await fetch(`https://api.themoviedb.org/3/${mt}/${hit.id}/videos?api_key=${TMDB}`);
      if (vr.ok) {
        const vd = await vr.json();
        const tr = vd.results?.find(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));
        trailerKey = tr?.key || null;
      }
    } catch {}
    return new Response(JSON.stringify({
      found: true,
      poster:     hit.poster_path   ? `https://image.tmdb.org/t/p/w500${hit.poster_path}`   : null,
      backdrop:   hit.backdrop_path ? `https://image.tmdb.org/t/p/w1280${hit.backdrop_path}` : null,
      tmdbRating: hit.vote_average  ? hit.vote_average.toFixed(1) : null,
      trailerKey,
    }), { status: 200, headers: cors });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message, found: false }), { status: 500, headers: cors });
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }});
}
