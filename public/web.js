// Nối giao diện với máy chủ /api. Giữ cùng cách gọi claude.use(...) như bản chạy trong Claude.
{
  const call = async (a, b = {}) => {
    const r = await fetch('/api?a=' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    if (!r.ok) { const e = new Error((await r.json().catch(() => ({}))).error || 'Máy chủ gặp lỗi, hãy thử lại.'); e.status = r.status; if (r.status === 401 && a !== 'login') WEB.expired?.(); throw e; }
    return r;
  };
  const json = async (a, b) => (await call(a, b)).json();
  const subs = []; let docs = {}, roster = [], timer, writing = 0, gen = 0;
  const snap = (id, v) => ({ id, exists: v !== undefined, data: () => v, metadata: { fromCache: false } });
  // Trên máy chủ mỗi siêu thị một dòng; ở đây ghép lại theo ngày.
  function view(path) {
    if (path === 'config/app') return snap('app', roster.length ? { roster } : undefined);
    if (path === 'days') { const D = {}; for (const k in docs) { const m = /^days\/(.+)\/(\d+)$/.exec(k); if (m) { const d = D[m[1]] ??= { shops: {}, emps: {} }; if (docs[k].s) d.shops[m[2]] = docs[k].s; Object.assign(d.emps, docs[k].emps); } } return { docs: Object.entries(D).map(([i, v]) => snap(i, v)), metadata: { fromCache: false } }; }
    return { docs: Object.entries(docs).filter(([k]) => k.startsWith(path + '/')).map(([k, v]) => snap(k.slice(path.length + 1), v)), metadata: { fromCache: false } };
  }
  const fire = () => subs.forEach(([p, f]) => f(view(p)));
  async function pull() {
    const g = ++gen, r = await json('data');
    if (writing || g !== gen) return; // có bản lưu mới hơn đang chạy
    docs = Object.fromEntries(r.docs.map(d => [d.path, d.data]));
    roster = Object.entries(docs).filter(([k]) => k.startsWith('roster/')).flatMap(([, v]) => v.list);
    fire();
  }
  const key = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  function split(path, v) {
    if (path === 'config/app') { roster = v.roster; return WEB.shops().map(c => ['roster/' + c, { list: v.roster.filter(r => r.shop === c) }]); }
    if (!path.startsWith('days/')) return [[path, v]];
    const own = Object.fromEntries(roster.map(r => [key(r.ten), r.shop]));
    return WEB.shops().map(c => { const p = path + '/' + c, old = docs[p]?.emps || {}, emps = {};
      for (const k in v.emps) if (own[k] ? own[k] === c : k in old) emps[k] = v.emps[k];
      return [p, { s: v.shops?.[c] || null, emps }]; }).filter(([p, d]) => docs[p] || d.s || Object.keys(d.emps).length);
  }
  async function put(path, v) {
    writing++; gen++;
    try { for (const [p, d] of split(path, v)) { if (JSON.stringify(docs[p]) === JSON.stringify(d)) continue; await json('put', { path: p, data: d }); docs[p] = d; } }
    finally { writing--; }
    fire();
  }
  const db = { doc: p => ({ set: v => put(p, structuredClone(v)), onSnapshot: f => subs.push([p, f]) }), collection: p => ({ onSnapshot: f => subs.push([p, f]) }) };
  const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
  const sample = Object.assign(async (input, { onText }) => {
    const r = await call('ask', input), rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let text = '';
    for (;;) { const { done, value } = await rd.read(); if (done) return { text, truncated: false }; text += value; onText({ text, delta: value }); }
  }, { json: async (_, { images }) => { const v = (await json('read', { image: await b64(images[0]) })).value; for (const s of v.shops || []) s.tong = s.tong_dt == null ? null : { sl: s.tong_sl, dt: s.tong_dt }; return v; }, limits: async () => ({ images: true }) });
  const downloads = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); } };
  window.WEB = { call: json, pull, shops: () => [], reset() { docs = {}; roster = []; gen++; clearInterval(timer); },
    watch() { clearInterval(timer); timer = setInterval(() => { if (!document.hidden) pull().catch(() => {}); }, 20000); } };
  addEventListener('visibilitychange', () => { if (!document.hidden && WEB.on) pull().catch(() => {}); });
  window.claude = { use: async n => ({ db, sample, downloads })[n] || null };
}
