/* Draws a poster for any film from its genre. Same film, same poster, every time.
   The real poster is then fetched from TMDB and fades in on top. */
const Posters = (() => {
  const INK = '#171717', BLUE = '#1a98c3', GOLD = '#d3a40e', WHITE = '#ffffff';
  const LOOKS = [                                    // background, main shape, accent, title
    ['#242424', BLUE, GOLD, WHITE], ['#242424', GOLD, WHITE, WHITE], [INK, WHITE, BLUE, WHITE], ['#303030', GOLD, BLUE, WHITE],
    [BLUE, INK, WHITE, WHITE], [GOLD, INK, WHITE, INK], ['#303030', WHITE, GOLD, WHITE], ['#f1f1f1', INK, BLUE, INK], ['#f1f1f1', BLUE, GOLD, INK],
  ];
  const ORDER = ['Animation', 'Horror', 'Sci-Fi', 'Western', 'War', 'Musical', 'Film-Noir', 'Documentary', 'Mystery', 'Romance', 'Fantasy', 'Crime', 'Children', 'Adventure', 'Thriller', 'Action', 'Comedy', 'Drama'];

  function dice(seed) { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6d2b79f5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const ring = (x, y, r, c, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;

  const DRAW = {
    'Sci-Fi'(r, a, b) { const x = 60 + r() * 80, y = 70 + r() * 30, R = 30 + r() * 16; let s = dot(x, y, R, a); for (let i = 1; i < 4; i++) s += `<ellipse cx="${x}" cy="${y}" rx="${R + i * 17}" ry="${(R + i * 17) * .28}" fill="none" stroke="${b}" stroke-width="2" transform="rotate(-18 ${x} ${y})"/>`; for (let i = 0; i < 16; i++) s += dot(r() * 200, r() * 170, .8 + r(), a); return s; },
    Horror(r, a, b) { let d = 'M0 0'; for (let x = 0; x <= 200; x += 20) d += `L${x} ${x % 40 ? 70 + r() * 90 : 26 + r() * 20}`; return fill(d + 'L200 0Z', a) + dot(80, 172, 5, b) + dot(120, 172, 5, b); },
    Western(r, a, b) { const x = 60 + r() * 80; return dot(x, 92, 44, b) + fill(`M0 150V120H34V84H62V120H92V136H128V100H166V128H200V190H0Z`, a); },
    War(r, a, b) { let s = ''; for (let i = 0; i < 6; i++) s += fill(`M${-20 + i * 42} 0L${8 + i * 42} 0L${-40 + i * 42} 180L${-68 + i * 42} 180Z`, i % 3 === 1 ? b : a); return s; },
    Musical(r, a, b) { let s = ''; for (let i = 0; i < 9; i++) { const h = 24 + r() * 118; s += `<rect x="${14 + i * 20}" y="${160 - h}" width="11" height="${h}" rx="5.5" fill="${i % 4 === 2 ? b : a}"/>`; } return s; },
    'Film-Noir'(r, a, b) { let s = dot(136, 76, 40, b); for (let i = 0; i < 9; i++) s += `<rect y="${8 + i * 18}" width="200" height="9" fill="${a}"/>`; return s; },
    Documentary(r, a, b) { let s = ''; for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) s += dot(20 + x * 23, 20 + y * 23, 2 + r() * 7, r() > .85 ? b : a); return s; },
    Mystery(r, a, b) { let s = ''; for (let i = 0; i < 6; i++) s += ring(100, 90, 12 + i * 14, i === 2 ? b : a, 4); return s + dot(100, 90, 6, b); },
    Romance(r, a, b) { const g = 22 + r() * 12; return `<g style="mix-blend-mode:normal">${dot(100 - g, 92, 46, a)}${ring(100 + g, 92, 44, b, 5)}</g>`; },
    Fantasy(r, a, b) { let s = dot(140, 52, 22, b); for (let i = 0; i < 4; i++) { const x = 10 + i * 48, h = 60 + r() * 70; s += fill(`M${x} 175V${175 - h}L${x + 16} ${150 - h}L${x + 32} ${175 - h}V175Z`, a); } return s; },
    Crime(r, a, b) { const x = 70 + r() * 60; return fill(`M${x - 8} 0H${x + 8}L190 175H10Z`, a) + dot(x, 140, 13, b) + fill(`M${x - 11} 152H${x + 11}V175H${x - 11}Z`, b); },
    Animation(r, a, b) { let s = ''; for (let i = 0; i < 6; i++) s += dot(26 + r() * 148, 24 + r() * 126, 11 + r() * 24, i % 3 ? a : b); return s; },
    Children(r, a, b) { let s = ''; for (let i = 0; i < 4; i++) s += `<path d="M${22 + i * 14} 165a${78 - i * 14} ${78 - i * 14} 0 0 1 ${156 - i * 28} 0" fill="none" stroke="${i % 2 ? b : a}" stroke-width="8"/>`; return s; },
    Adventure(r, a, b) { const p = 60 + r() * 40; return dot(150, 48, 18, b) + fill(`M-10 175L${p} 50L${p + 40} 112L${p + 62} 84L215 175Z`, a); },
    Thriller(r, a, b) { let d = 'M0 90'; for (let x = 16; x <= 200; x += 14) d += `L${x} ${90 + (r() - .5) * 130 * Math.sin(x / 200 * Math.PI)}`; return line(d, a, 5) + dot(100, 90, 7, b); },
    Action(r, a, b) { let s = ''; for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283 + r() * .3, R = 70 + r() * 60; s += fill(`M${100 + 26 * Math.cos(t - .09)} ${88 + 26 * Math.sin(t - .09)}L${100 + R * Math.cos(t)} ${88 + R * Math.sin(t)}L${100 + 26 * Math.cos(t + .09)} ${88 + 26 * Math.sin(t + .09)}Z`, i % 4 ? a : b); } return s + dot(100, 88, 15, b); },
    Comedy(r, a, b) { const t = r() * 24 - 12; return `<g transform="rotate(${t} 100 90)">${dot(100, 90, 58, a)}${line('M68 98a33 33 0 0 0 64 0', b, 7)}</g>`; },
    Drama(r, a, b) { const x = 60 + r() * 80, w = 34 + r() * 20; return `<rect x="${x - w}" y="22" width="${w * 2}" height="150" fill="${a}"/>` + dot(x + (r() - .5) * 30, 132, 15, b); },
  };

  function drawn(films, i) {
    const r = dice(i + 11), look = LOOKS[Math.floor(r() * LOOKS.length)], names = films.genre[i].map(g => films.genres[g]);
    const kind = ORDER.find(g => names.includes(g)) || 'Drama', t = films.title[i];
    return `<span class="art" style="background:${look[0]};color:${look[3]}"><svg viewBox="0 0 200 180" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${DRAW[kind](r, look[1], look[2])}</svg><b class="${t.length > 34 ? 'long' : t.length > 16 ? 'mid' : ''}">${esc(t)}</b></span>`;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const html = (films, i) => drawn(films, i).replace('<span class="art"', `<span class="art" data-tmdb="${films.tmdb[i] || ''}"`);

  /* Real posters, live from TMDB. Only films on or near the screen are looked up. The drawn poster stays
     underneath, so it is what people see while a poster loads, or if TMDB has none or can't be reached. */
  const HOSTS = ['https://api.tmdb.org/3', 'https://api.themoviedb.org/3'];      // both are TMDB; some networks block the longer name
  const KEEP = 'movie-posters', MONTH = 30 * 864e5;
  let known = {}, asked = {}, busy = 0, host = 0, misses = 0, off = !window.TMDB_KEY; const queue = [];
  try { const old = JSON.parse(localStorage.getItem(KEEP)); if (old && Date.now() - old.at < MONTH) known = old.paths; else localStorage.removeItem(KEEP); } catch { /* start fresh */ }
  let since; try { since = JSON.parse(localStorage.getItem(KEEP))?.at; } catch { /* private window */ } since ??= Date.now();
  let timer; const remember = () => { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(KEEP, JSON.stringify({ at: since, paths: known })); } catch { /* full or private */ } }, 800); };

  async function ask(id) {
    for (let tries = 0; tries < 3 && !off; tries++) {
      const used = host;
      try {
        const r = await fetch(`${HOSTS[used]}/movie/${id}?api_key=${window.TMDB_KEY}`, { signal: AbortSignal.timeout(6000) });
        if (r.status === 401) { off = true; console.warn('TMDB refused the key in assets/js/config.js. Showing drawn posters.'); return null; }
        if (r.status === 429) { await new Promise(f => setTimeout(f, 1500)); continue; }
        misses = 0;
        if (r.status === 404) return '';
        if (r.ok) return (await r.json()).poster_path || '';
      } catch { if (host === used) host = (used + 1) % HOSTS.length; if (++misses > 24) off = true; }   // no connection to TMDB: stop trying
    }
    return null;
  }
  function next() {
    while (busy < 8 && queue.length && !off) {
      const { id, done } = queue.pop(); busy++;                                  // newest first: that is what is on screen now
      ask(id).then(path => { if (path !== null) { known[id] = path; remember(); } else delete asked[id]; done(path); }).finally(() => { busy--; next(); });
    }
  }
  const find = id => id in known ? Promise.resolve(known[id]) : asked[id] ??= new Promise(done => { queue.push({ id, done }); next(); });

  function show(art, path) {
    if (!path || !art.isConnected || art.nextElementSibling?.tagName === 'IMG') return;
    const img = new Image(), size = art.clientWidth > 90 ? 'w342' : 'w92';
    img.alt = ''; img.decoding = 'async'; img.onload = () => img.classList.add('in'); img.onerror = () => img.remove();
    img.src = `https://image.tmdb.org/t/p/${size}${path}`; art.after(img);
  }
  if (!off) {
    const near = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); find(e.target.dataset.tmdb).then(p => show(e.target, p)); } }, { rootMargin: '300px' });
    const watch = root => root.querySelectorAll?.('.art[data-tmdb]:not([data-tmdb=""])').forEach(a => near.observe(a));
    new MutationObserver(list => { for (const m of list) m.addedNodes.forEach(watch); }).observe(document.body, { childList: true, subtree: true });
  }
  return { html, esc };
})();
