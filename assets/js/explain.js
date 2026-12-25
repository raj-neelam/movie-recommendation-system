/* "How it works": the live sum, the map of taste and the test results. */
App.ready.then(({ films, info }) => {
  const $ = id => document.getElementById(id), esc = Posters.esc, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  let recs = [], bucket = [], g = 0.15;

  $('n-likes').textContent = (info.likes / 1e6).toFixed(1) + ' million';
  $('n-people').textContent = info.people.toLocaleString('en'); $('n-test').textContent = info.tested.toLocaleString('en');

  /* ---------- the sum ---------- */
  function drawSheet() {
    if (!recs.length) { $('sheet').innerHTML = '<p class="note" style="padding:1.5rem">Put a film in your bucket to see its numbers here.</p>'; return; }
    const cols = recs.slice(0, 5), rows = bucket.slice(0, 6), at = (x, b) => x.from.find(f => f[0] === b)?.[1], k = w => (w * 1000).toFixed(1);
    const top = Math.max(...cols.flatMap(x => x.from.map(f => f[1])));
    const rest = bucket.length > rows.length;
    $('sheet').innerHTML = `<table><thead><tr><th scope="col">In your bucket</th>${cols.map(x => `<th scope="col">${esc(films.title[x.film])}</th>`).join('')}</tr></thead><tbody>
      ${rows.map(b => `<tr><th scope="row">${esc(films.title[b])}</th>${cols.map(x => { const w = at(x, b); return `<td${w ? ` style="background:color-mix(in srgb,#1a98c3 ${Math.round(15 + 85 * w / top)}%,#171717);color:#fff"` : ''}>${w ? k(w) : ''}</td>`; }).join('')}</tr>`).join('')}
      ${rest ? `<tr class="soft"><th scope="row">${bucket.length - rows.length} more films</th>${cols.map(x => `<td>${k(x.from.filter(f => !rows.includes(f[0])).reduce((s, f) => s + f[1], 0))}</td>`).join('')}</tr>` : ''}</tbody>
      <tfoot><tr class="sum"><th scope="row">Added up</th>${cols.map(x => `<td>${k(x.sum)}</td>`).join('')}</tr>
      ${g ? `<tr class="soft"><th scope="row">Divided by fame</th>${cols.map(x => `<td>÷ ${Engine.fame(x.film, g).toFixed(1)}</td>`).join('')}</tr>` : ''}
      <tr class="rank"><th scope="row">Your ranking</th>${cols.map((x, i) => `<td>#${i + 1}</td>`).join('')}</tr></tfoot></table>`;
  }

  /* ---------- the map ---------- */
  const canvas = $('map'), ctx = canvas.getContext('2d'), tip = $('tip'); let xy, w, h, hot = -1, genre = -1, grow = 1, asked = false;
  const px = i => [14 + xy[i * 2] / 65535 * (w - 28), 14 + xy[i * 2 + 1] / 65535 * (h - 28)];
  function drawMap() {
    if (!xy) return;
    const r = devicePixelRatio || 1; w = canvas.clientWidth; h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
    ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h);
    const n = xy.length / 2, soft = css('--soft'), text = css('--text'), blue = '#1a98c3', gold = '#d3a40e';
    const size = i => 1 + Math.log10(films.n[i] / 1000 + 1) * 1.6, dot = (i, s) => { const [x, y] = px(i); ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); };
    for (let i = 0; i < n; i++) { const on = genre >= 0 && films.genre[i].includes(genre); ctx.fillStyle = on ? text : soft; ctx.globalAlpha = on ? .95 : genre >= 0 ? .16 : .42; dot(i, size(i)); }
    ctx.globalAlpha = 1; const best = recs.slice(0, 12).filter(x => x.film < n);
    ctx.lineWidth = 1.2; ctx.strokeStyle = blue; ctx.globalAlpha = .55;
    for (const x of best) { const a = x.from[0][0]; if (a >= n) continue; const [x1, y1] = px(a), [x2, y2] = px(x.film); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x2 - x1) * grow, y1 + (y2 - y1) * grow); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = blue; if (grow > .6) best.forEach(x => dot(x.film, 5)); ctx.fillStyle = gold; bucket.filter(i => i < n).forEach(i => dot(i, 7));
    ctx.font = '600 12px Montserrat,sans-serif'; ctx.textBaseline = 'middle'; const used = [];
    for (const i of [...bucket, ...best.slice(0, 5).map(x => x.film)]) {
      if (i >= n) continue; const [x, y] = px(i), t = films.title[i], tw = ctx.measureText(t).width, lx = x + 10 + tw > w ? x - 10 - tw : x + 10;
      if (used.some(u => Math.abs(u[1] - y) < 15 && lx < u[0] + u[2] && lx + tw > u[0])) continue; used.push([lx, y, tw]);
      ctx.lineWidth = 4; ctx.strokeStyle = css('--bg'); ctx.strokeText(t, lx, y); ctx.fillStyle = text; ctx.fillText(t, lx, y);
    }
    if (hot >= 0) { const [x, y] = px(hot); ctx.lineWidth = 2; ctx.strokeStyle = text; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.stroke(); }
  }
  function lines() { if (!xy) return; if (calm) { grow = 1; return drawMap(); } const t0 = performance.now(); (function f(t) { grow = Math.max(0, Math.min(1, (t - t0) / 650)); drawMap(); if (grow < 1) requestAnimationFrame(f); })(t0); }
  function point(e) {
    if (!xy) return; const b = canvas.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top; let best = 18 ** 2, now = -1;
    for (let i = 0; i < xy.length / 2; i++) { const [x, y] = px(i), d = (x - mx) ** 2 + (y - my) ** 2; if (d < best) { best = d; now = i; } }
    if (now !== hot) { hot = now; drawMap(); }
    tip.hidden = hot < 0; if (hot >= 0) { const [x, y] = px(hot); tip.textContent = films.title[hot]; const half = tip.offsetWidth / 2; tip.style.left = Math.max(half, Math.min(w - half, x)) + 'px'; tip.style.top = Math.max(38, y) + 'px'; }
  }
  canvas.onpointermove = point; canvas.onpointerleave = () => { hot = -1; tip.hidden = true; drawMap(); }; canvas.onclick = e => { point(e); if (hot >= 0) App.open(hot); };
  for (const name of ['Horror', 'Animation', 'Sci-Fi', 'Romance', 'Documentary']) {
    const id = films.genres.indexOf(name), b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', false);
    b.onclick = () => { genre = genre === id ? -1 : id; [...$('map-chips').children].forEach(c => c.setAttribute('aria-pressed', c === b && genre >= 0)); drawMap(); }; $('map-chips').append(b);
  }
  new IntersectionObserver(async (e, o) => {                       // the map file is fetched only when someone scrolls this far
    if (!e.some(x => x.isIntersecting) || asked) return; asked = true;
    try { xy = new Uint16Array(Engine.bytes((await Engine.load('map')).xy).buffer); o.disconnect(); lines(); } catch { asked = false; }
  }, { rootMargin: '300px' }).observe(canvas);
  addEventListener('resize', drawMap); addEventListener('themechange', drawMap);

  /* ---------- the results ---------- */
  const m = info.methods, bars = [
    ['Original version of this project', 'Original model', 'Nearest neighbours on genre, year and ratings'], ['Matching by words', 'Words (TF-IDF)', 'Tags and genres as vectors'],
    ['Same famous films for everyone', 'Most popular', ''], ['Simple “people also liked”', 'Liked together (cosine)', ''],
    ['This page, balanced', 'In the browser: balanced', `${m['In the browser: balanced'].variety.toLocaleString('en')} different films recommended across the test`, 1],
    ['This page, well known', 'In the browser: well known', `${m['In the browser: well known'].variety.toLocaleString('en')} different films`, 1],
    ['With a random forest on top', 'Browser model + random forest', `Left out: it gains by pushing famous films up (only ${m['Browser model + random forest'].variety.toLocaleString('en')} different films) and needs ${(info.forestNodes / 1e6).toFixed(1)} million tree nodes`]];
  $('trade').textContent = `Without the word step this page would score ${(m['Small model without the words'].hit_share * 100).toFixed(1)}%, but its picks drift towards films everybody loves. Closer picks were worth the difference.`;
  $('bars').innerHTML = bars.map(([t, k, s, us]) => `<div class="${us ? 'us' : ''}"><span>${t}</span><b>${(m[k].hit_share * 100 - 1e-6).toFixed(1)}%</b><i style="--v:${m[k].hit_share}"></i>${s ? `<small>${s}</small>` : ''}</div>`).join('');
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { $('bars').classList.add('in'); o.disconnect(); } }, { threshold: .2 }).observe($('bars'));

  App.watch((r, b, f) => { recs = r; bucket = b; g = f; drawSheet(); lines(); }); drawSheet();
});
