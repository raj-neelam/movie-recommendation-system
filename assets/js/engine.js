/* The recommender. Everything here runs in the visitor's browser.
   Data files are small scripts that call DATA(name, value), so the page also works when index.html is opened from a folder. */
const Engine = (() => {
  const waiting = {}, cache = {};
  window.DATA = (name, value) => waiting[name]?.resolve(value);

  function load(name) {                       // each file is fetched once, only when first needed
    return cache[name] ??= new Promise((resolve, reject) => {
      let tries = 0;
      waiting[name] = { resolve };
      const attempt = () => {
        const tag = document.createElement('script');
        tag.src = `assets/data/${name}.js`;
        tag.onerror = () => {
          tag.remove();
          if (++tries < 3) return setTimeout(attempt, 600 * tries);
          delete cache[name];
          reject(new Error(`Could not load ${name}`));
        };
        document.head.append(tag);
      };
      attempt();
    });
  }

  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  let films, step, keep;

  async function start() {
    const [f, info] = await Promise.all([load('films'), load('results')]);
    films = f; step = info.step; keep = info.keep;
    films.count = films.title.length;
    films.key = films.title.map((t, i) => fold(films.also[i] ? `${t} / ${films.also[i]}` : t));
    return { films, info };
  }

  const parts = {};
  async function part(p) {
    if (parts[p]) return parts[p];
    const raw = await load(`links-${String(p).padStart(2, '0')}`);
    return parts[p] = {
      ids: new Uint16Array(bytes(raw.ids).buffer),
      level: bytes(raw.level),
      peak: new Float32Array(bytes(raw.peak).buffer),
    };
  }

  /* One film's row of the table: its 100 strongest links, as [film, weight] */
  async function row(film) {
    const p = await part(Math.floor(film / step)), r = film % step, out = [];
    for (let k = r * keep; k < (r + 1) * keep; k++) if (p.level[k]) out.push([p.ids[k], p.level[k] / 255 * p.peak[r]]);
    return out;
  }

  const fame = (film, g) => (films.n[film] + 20) ** g;

  /* Add up the rows of the films in the bucket, then hold back very famous films by g */
  async function recommend(bucket, g) {
    const rows = await Promise.all(bucket.map(row)), found = new Map(), inside = new Set(bucket);
    rows.forEach((links, b) => {
      for (const [film, w] of links) {
        if (inside.has(film)) continue;
        let x = found.get(film);
        if (!x) found.set(film, x = { film, sum: 0, from: [] });
        x.sum += w; x.from.push([bucket[b], w]);
      }
    });
    const list = [...found.values()];
    for (const x of list) { x.score = x.sum / fame(x.film, g); x.from.sort((a, b) => b[1] - a[1]); }
    return list.sort((a, b) => b.score - a.score || a.film - b.film);
  }

  /* Search: ignores accents, case and punctuation; forgives a small typo */
  function fold(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^\p{L}\p{N}/]+/gu, ' ').trim();
  }
  const pairs = s => { const o = new Set(); s = ` ${s} `; for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };

  function search(text, limit = 8) {
    let q = fold(text), year = 0;
    const y = q.match(/^(.+) ((?:18|19|20)\d\d)$/);
    if (y && films.year.includes(+y[2])) { q = y[1]; year = +y[2]; }
    if (!q) return [];
    const words = q.split(' '), hits = [], full = year ? `${q} ${year}` : q;
    for (let i = 0; i < films.count; i++) {
      const k = films.key[i], bare = k.replace(/^(the|a|an) /, '');
      let s = 0;
      if (k === q || bare === q || k === full) s = 5;
      else if (k.startsWith(q) || bare.startsWith(q)) s = 3;
      else if (` ${k}`.includes(` ${q}`)) s = 2.4;
      else if (words.every(w => ` ${k}`.includes(` ${w}`))) s = 2;
      else if (q.length > 2 && k.includes(q)) s = 1;
      if (s) hits.push([i, s + Math.log10(films.n[i]) * 0.55 + (year && films.year[i] === year ? 4 : 0)]);
    }
    if (!hits.length && q.length > 3) {
      const a = pairs(q);
      for (let i = 0; i < films.count; i++) {
        const b = pairs(films.key[i].split(' / ')[0]); let same = 0;
        for (const p of a) if (b.has(p)) same++;
        const s = 2 * same / (a.size + b.size);
        if (s > 0.5) hits.push([i, s * 10 + Math.log10(films.n[i]) * 0.4]);
      }
    }
    return hits.sort((a, b) => b[1] - a[1]).slice(0, limit).map(h => h[0]);
  }

  return { load, start, row, recommend, search, bytes, fame };
})();
