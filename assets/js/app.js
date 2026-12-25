/* The page: bucket, search, recommendations, shelf and film details. */
const App = (() => {
  const $ = id => document.getElementById(id), esc = Posters.esc, PAGE = 24, MAX = 20;
  const icon = n => `<svg><use href="#i-${n}"/></svg>`;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
  let EXAMPLE = [], films, bucket = [], hidden = new Set(), list = [], shown = 0, turn = 0, g = 0.15;
  const watchers = [];

  const bones = n => Array.from({ length: n }, () => '<li class="card wait" aria-hidden="true"><div class="p bone"></div><div class="t bone"></div><div class="m bone"></div></li>').join('');
  $('recs').innerHTML = bones(10); $('shelf').innerHTML = bones(12);

  /* ---------- cards ---------- */
  const meta = i => [films.year[i] || '', films.genre[i].slice(0, 2).map(x => films.genres[x]).join(', ')].filter(Boolean).join(' · ');
  function card(i, from) {
    const on = bucket.includes(i), name = esc(films.title[i]);
    const why = from ? `<p class="why">Because of ${from.slice(0, 2).map(f => esc(films.title[f[0]])).join(' and ')}</p>` : '';
    return `<li class="card${on ? ' on' : ''}" data-film="${i}"><button class="poster" data-do="open" aria-label="${name}, details">${Posters.html(films, i)}</button>
      <button class="add" data-do="toggle" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${name}">${icon(on ? 'check' : 'plus')}</button>
      ${from ? `<button class="hide" data-do="hide" aria-label="Don't show ${name}" title="Not for me">${icon('hide')}</button>` : ''}
      <h3>${name}</h3><p class="meta">${esc(meta(i))}</p>${why}</li>`;
  }

  /* ---------- bucket ---------- */
  function save() { store.set('movie-bucket', bucket.map(i => films.imdb[i])); store.set('movie-hidden', [...hidden].map(i => films.imdb[i])); }
  function toggle(i) {
    if (bucket.includes(i)) bucket = bucket.filter(b => b !== i);
    else if (bucket.length >= MAX) return toast(`The bucket holds ${MAX} films. Take one out first.`);
    else { bucket.push(i); hidden.delete(i); toast(`${films.title[i]} is in your bucket`); }
    changed(i);
  }
  function changed(fresh) {
    save(); drawBucket(fresh);
    document.querySelectorAll('.card[data-film]').forEach(c => {
      const on = bucket.includes(+c.dataset.film), b = c.querySelector('.add');
      if (c.classList.toggle('on', on) !== (b.getAttribute('aria-pressed') === 'true')) { b.setAttribute('aria-pressed', on); b.innerHTML = icon(on ? 'check' : 'plus'); b.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${films.title[c.dataset.film]}`); }
    });
    recommend(true);
  }
  function drawBucket(fresh) {
    $('count').textContent = bucket.length; $('clear').hidden = !bucket.length;
    $('inside').innerHTML = bucket.map(i => `<li class="${i === fresh ? 'new' : ''}" data-film="${i}"><span class="mini">${Posters.html(films, i)}</span><button class="open" data-do="open">${esc(films.title[i])}<small>${films.year[i] || ''}</small></button><button class="out" data-do="toggle" aria-label="Take out ${esc(films.title[i])}">${icon('x')}</button></li>`).join('')
      + '<li class="slot" aria-hidden="true"></li>'.repeat(Math.max(0, 3 - bucket.length));
    const show = (bucket.length ? bucket.slice(-3) : EXAMPLE), news = show.map(i => !$('sticks').dataset.has?.split(',').includes(String(i)));
    $('sticks').innerHTML = show.map((i, k) => `<span class="mini${news[k] ? ' new' : ''}" style="animation-delay:${k * 90}ms">${Posters.html(films, i)}</span>`).join(''); $('sticks').dataset.has = show.join();
    const need = 3 - bucket.length;
    $('bucket-note').textContent = !bucket.length ? 'Search above, or press + on any film below.' : need > 0 ? `Add ${need} more for a better match.` : 'The more you add, the closer it gets.';
    dock(); $('dock').lastElementChild.textContent = `${bucket.length} in bucket, see picks`;
  }

  let atPicks = false; const dock = () => { $('dock').hidden = !bucket.length || atPicks; };
  new IntersectionObserver(e => { atPicks = e[0].isIntersecting; dock(); }, { rootMargin: '-45% 0px -10% 0px' }).observe($('picks'));

  /* ---------- recommendations ---------- */
  function keepFilm(i) {
    const gen = $('p-genre').value, y = +$('p-year').value, fy = films.year[i];
    return !hidden.has(i) && (gen === '' || films.genre[i].includes(+gen)) && (!y || (y > 0 ? fy >= y : fy && fy < -y));
  }
  async function recommend(stay) {              // stay: keep as many cards on the page as before, so it doesn't jump
    const mine = ++turn, many = stay === true ? Math.max(shown, PAGE) : PAGE;
    if (!bucket.length) {
      list = []; shown = 0; $('picks-note').textContent = '';
      $('recs').innerHTML = `<li class="empty">${icon('bucket')}<h3>Your bucket is empty</h3><p>Add a few films you love and your recommendations appear here straight away. Not sure where to begin? Pick one of the starter buckets above.</p></li>`;
      return watchers.forEach(w => w([], bucket, g));
    }
    const wait = setTimeout(() => { if (mine === turn) $('recs').innerHTML = bones(10); }, 120);   // skeletons only if a download is needed
    let all;
    try { all = await Engine.recommend(bucket, g); }
    catch {
      clearTimeout(wait); if (mine !== turn) return;
      $('recs').innerHTML = '<li class="empty"><h3>Part of the model did not download</h3><p>Check your connection and try again.</p><button class="btn gold" data-do="retry">Try again</button></li>';
      return;
    }
    clearTimeout(wait); if (mine !== turn) return;
    list = all.filter(x => keepFilm(x.film)); shown = many;
    $('recs').innerHTML = list.slice(0, many).map(x => card(x.film, x.from)).join('');
    $('picks-note').textContent = list.length ? `${list.length} matches from ${bucket.length} film${bucket.length > 1 ? 's' : ''}, best first` : '';
    if (!list.length) $('recs').innerHTML = '<li class="empty"><h3>Nothing fits those filters</h3><p>Choose another genre or a wider range of years, or add more films to your bucket.</p></li>';
    watchers.forEach(w => w(all.filter(x => !hidden.has(x.film)), bucket, g));
  }
  function more() {
    if (shown >= list.length) return;
    $('recs').insertAdjacentHTML('beforeend', list.slice(shown, shown + PAGE).map(x => card(x.film, x.from)).join('')); shown += PAGE;
  }

  /* ---------- shelf: rows are drawn a few at a time ---------- */
  let shelf = [], at = 0, genre = -1;
  function fillShelf(reset) {
    if (reset) { shelf = []; for (let i = 0; i < films.count && shelf.length < 1500; i++) if (genre < 0 || films.genre[i].includes(genre)) shelf.push(i); at = 0; $('shelf').innerHTML = ''; }
    $('shelf').insertAdjacentHTML('beforeend', shelf.slice(at, at + PAGE).map(i => card(i)).join('')); at += PAGE; $('more').hidden = at >= shelf.length;
  }

  /* ---------- film details ---------- */
  async function open(i) {
    const box = $('film'), x = list.find(r => r.film === i), on = bucket.includes(i), id = films.imdb[i];
    const total = x ? x.from.reduce((s, f) => s + f[1], 0) : 0;
    box.innerHTML = `<div class="sheet-in" data-film="${i}"><button class="round shut" data-do="shut" aria-label="Close">${icon('x')}</button>
      <div><div class="poster">${Posters.html(films, i)}</div></div>
      <div><h2>${esc(films.title[i])}</h2>${films.also[i] ? `<p class="note">${esc(films.also[i])}</p>` : ''}
        <p class="note" style="margin-top:.5rem">${films.year[i] || ''} · ${films.genre[i].map(a => films.genres[a]).join(', ')}</p>
        <p style="margin-top:.5rem"><b>${films.avg[i].toFixed(1)}</b> out of 5 from ${films.n[i].toLocaleString('en')} people</p>
        <div class="tags">${films.tags[i].map(t => `<span>${esc(films.words[t])}</span>`).join('')}</div>
        <div class="row"><button class="btn gold" data-do="toggle">${icon(on ? 'x' : 'plus')}${on ? 'Take out of bucket' : 'Add to bucket'}</button>
        ${id ? `<a class="btn" target="_blank" rel="noopener" href="https://www.imdb.com/title/tt${esc(id)}/">IMDb${icon('out')}</a>` : ''}</div></div>
      <div class="rest near">${x ? `<div class="because" style="margin:0 0 1.5rem"><h3>Why it was recommended</h3>${x.from.slice(0, 6).map(f => `<div><span>${esc(films.title[f[0]])}</span><i style="--v:${f[1] / total}"></i><b>${Math.round(f[1] / total * 100)}%</b></div>`).join('')}</div>` : ''}
        <h3>People who love it also love</h3><ul>${'<li><div class="mini bone"></div></li>'.repeat(6)}</ul></div></div>`;
    if (!box.open) box.showModal(); box.scrollTop = 0;
    const slot = box.querySelector('.near ul');
    try {
      const near = await Engine.recommend([i], 0.15);
      slot.innerHTML = near.slice(0, 6).map(r => `<li data-film="${r.film}"><button class="poster" data-do="open" aria-label="${esc(films.title[r.film])}">${Posters.html(films, r.film)}</button><span class="cap">${esc(films.title[r.film])}</span></li>`).join('');
    } catch { slot.outerHTML = '<p class="note">This part did not download. Close and open the film to try again.</p>'; }
  }

  /* ---------- search ---------- */
  const q = $('q'), found = $('found'); let sel = 0, hits = [];
  function look() {
    if (!q.value.trim()) return shut();
    if (!films) { found.innerHTML = '<li class="none">Loading the film list…</li>'; found.hidden = false; return; }
    hits = Engine.search(q.value); sel = 0;
    found.innerHTML = hits.length ? hits.map((i, k) => `<li role="option" id="f${k}" data-film="${i}" aria-selected="${!k}"><span class="mini">${Posters.html(films, i)}</span><span><b>${esc(films.title[i])}</b><small>${esc(meta(i))}${films.also[i] ? ' · ' + esc(films.also[i]) : ''}</small></span><span class="do">${bucket.includes(i) ? icon('check') + 'In bucket' : icon('plus') + 'Add'}</span></li>`).join('')
      : `<li class="none">No film called “${esc(q.value.trim())}”. The list covers ${films.count.toLocaleString('en')} films released up to 2023.</li>`;
    found.hidden = false; q.setAttribute('aria-expanded', true); mark();
  }
  function mark() { [...found.children].forEach((c, k) => { c.setAttribute('aria-selected', k === sel); if (k === sel) c.scrollIntoView({ block: 'nearest' }); }); q.setAttribute('aria-activedescendant', hits.length ? `f${sel}` : ''); }
  function shut() { found.hidden = true; q.setAttribute('aria-expanded', false); q.removeAttribute('aria-activedescendant'); hits = []; }
  function choose(i) { if (!bucket.includes(i)) toggle(i); else toast(`${films.title[i]} is already in your bucket`); q.value = ''; shut(); q.focus({ preventScroll: true }); }
  q.addEventListener('input', look); q.addEventListener('focus', look);
  q.addEventListener('keydown', e => {
    if (e.key === 'Escape') { q.value = ''; shut(); }
    if (found.hidden || !hits.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; mark(); }
    if (e.key === 'Enter') { e.preventDefault(); choose(hits[sel]); }
  });
  found.addEventListener('mousedown', e => { e.preventDefault(); const li = e.target.closest('[data-film]'); if (li) choose(+li.dataset.film); });
  document.addEventListener('mousedown', e => { if (!$('search').contains(e.target)) shut(); });

  /* ---------- everything else ---------- */
  let timer; function toast(text, label, fn) {
    const t = $('toast'); t.textContent = text; if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { fn(); t.classList.remove('in'); }; t.append(b); }
    t.classList.add('in'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('in'), label ? 5000 : 2000);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (!b) return; const i = +b.closest('[data-film]')?.dataset.film;
    switch (b.dataset.do) {
      case 'open': open(i); break;
      case 'shut': $('film').close(); break;
      case 'retry': recommend(); break;
      case 'toggle': toggle(i); if ($('film').contains(b)) $('film').close(); break;
      case 'hide': hidden.add(i); save(); recommend(true); toast(`${films.title[i]} is hidden`, 'Undo', () => { hidden.delete(i); save(); recommend(true); }); break;
    }
  });
  $('film').addEventListener('click', e => { if (e.target === $('film')) $('film').close(); });
  $('clear').onclick = () => { const old = bucket; bucket = []; changed(); toast('Bucket emptied', 'Undo', () => { bucket = old; changed(); }); };
  $('theme').onclick = () => { const r = document.documentElement, t = r.dataset.theme === 'light' ? 'dark' : 'light'; r.dataset.theme = t; try { localStorage.setItem('movie-theme', t); } catch { /* private window */ } dispatchEvent(new Event('themechange')); };
  $('fame').onchange = e => { g = +e.target.value; recommend(); };
  $('p-genre').onchange = $('p-year').onchange = recommend;
  $('more').onclick = () => fillShelf();
  new IntersectionObserver(e => { if (e[0].isIntersecting) more(); }, { rootMargin: '700px' }).observe($('recs-edge'));

  const STARTERS = { 'Space and time': ['Interstellar', 'Arrival', 'The Martian'], 'Bollywood': ['3 Idiots', 'Dangal', 'Like Stars on Earth'], 'Pixar days': ['Toy Story', 'Up', 'WALL·E'], 'Twist endings': ['Shutter Island', 'The Prestige', 'Se7en'], 'Studio Ghibli': ['Spirited Away', 'My Neighbor Totoro', 'Howl\'s Moving Castle'] };
  const ready = Engine.start().then(({ films: f, info }) => {
    films = f; const by = new Map(films.imdb.map((d, i) => [d, i]));
    bucket = store.get('movie-bucket', []).map(d => by.get(d)).filter(i => i >= 0).slice(0, MAX);
    hidden = new Set(store.get('movie-hidden', []).map(d => by.get(d)).filter(i => i >= 0));
    EXAMPLE = ['Spirited Away', 'Interstellar', 'Toy Story'].map(t => Engine.search(t, 1)[0]);
    for (const [name, titles] of Object.entries(STARTERS)) {
      const ids = titles.map(t => Engine.search(t, 1)[0]).filter(i => i >= 0), b = document.createElement('button');
      b.className = 'chip'; b.textContent = name; b.onclick = () => { bucket = [...ids]; changed(); $('picks').scrollIntoView(); }; $('starters').append(b);
    }
    const chips = $('chips'); [[-1, 'Most rated'], ...films.genres.map((n, i) => [i, n])].forEach(([i, n]) => {
      const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', i === genre);
      b.onclick = () => { genre = i; [...chips.children].forEach(c => c.setAttribute('aria-pressed', c === b)); fillShelf(true); }; chips.append(b);
      if (i >= 0) $('p-genre').add(new Option(n, i));
    });
    drawBucket(); fillShelf(true); recommend(); if (q.value) look();
    return { films, info };
  });
  ready.catch(() => { const m = '<li class="empty"><h3>The film list did not download</h3><p>Check your connection, then reload the page.</p><button class="btn gold" onclick="location.reload()">Reload</button></li>'; $('recs').innerHTML = m; $('shelf').innerHTML = ''; });
  return { ready, open, watch(f) { watchers.push(f); } };
})();
