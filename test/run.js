// Kiểm tra đăng nhập và quyền. Cần DATABASE_URL trỏ tới một kho dữ liệu THỬ (sẽ bị xóa sạch).
import assert from 'node:assert/strict'; import http from 'node:http'; import pg from 'pg';
if (!/test/.test(process.env.DATABASE_URL || '')) throw new Error('DATABASE_URL phải là kho thử, tên có chữ "test".');
const db = new pg.Client(process.env.DATABASE_URL); await db.connect(); await db.query('drop table if exists docs,accounts,sessions,tries');
let last; const fake = http.createServer(async (q, s) => { let b = ''; for await (const c of q) b += c; last = JSON.parse(b);
  const value = { loai: 'sieuthi', ma: '466', kpi: { dt: 10 } };
  if (!last.stream) { s.setHeader('content-type', 'application/json'); return s.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(value) }], usage: { input_tokens: 1, output_tokens: 1 } })); }
  s.setHeader('content-type', 'text/event-stream'); const e = (t, o) => s.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...o })}\n\n`);
  e('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } });
  e('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }); for (const t of ['Xin ', 'chào']) e('content_block_delta', { index: 0, delta: { type: 'text_delta', text: t } });
  e('content_block_stop', { index: 0 }); e('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 2 } }); e('message_stop', {}); s.end(); }).listen(0);
await new Promise(r => fake.once('listening', r));
Object.assign(process.env, { PORT: '0', ADMIN_PASSWORD: 'quanly-1', ANTHROPIC_API_KEY: 'x', ANTHROPIC_BASE_URL: 'http://localhost:' + fake.address().port });
const { server } = await import('./server.js'); await new Promise(r => server.listening ? r() : server.once('listening', r));
const U = 'http://localhost:' + server.address().port;
const call = async (a, b, ck) => { const r = await fetch(U + '/api?a=' + a, { method: 'POST', headers: { 'content-type': 'application/json', ...(ck && { cookie: ck }) }, body: JSON.stringify(b || {}) }); const t = await r.text(); return { st: r.status, t, j: r.headers.get('content-type')?.includes('json') ? JSON.parse(t) : null, ck: r.headers.get('set-cookie')?.split(';')[0] }; };
const day = { s: { dt: 1, sl: 1, tg: 2 }, emps: {} };
for (const a of ['data', 'put', 'read', 'ask', 'setpw']) assert.equal((await call(a)).st, 401, a);
assert.equal((await call('constructor')).st, 404); assert.equal((await fetch(U + '/api?a=me')).status, 405);
assert.equal((await call('login', { id: 'all', pw: 'sai' })).st, 401);
assert.equal((await call('login', { id: '466', pw: '' })).st, 401);
const adm = (await call('login', { id: 'all', pw: 'quanly-1', keep: true })).ck;
for (const c of ['466', '5316']) { assert.equal((await call('put', { path: `days/2026-12-26/${c}`, data: day }, adm)).st, 200); assert.equal((await call('setpw', { id: c, pw: 'matkhau' + c }, adm)).st, 200); }
const s = (await call('login', { id: '466', pw: 'matkhau466' })).ck;
assert.deepEqual((await call('data', {}, s)).j.docs.map(d => d.path), ['days/2026-12-26/466']);
for (const p of ['days/2026-12-26/5316', 'kpi/5316_2026-12-26', 'roster/9207', 'thidua/5316', 'config/x', 'days/2026-12-26', ['roster/466']]) assert.equal((await call('put', { path: p, data: day }, s)).st, 403, String(p));
assert.equal((await call('put', { path: 'days/2026-12-27/466', data: day }, s)).st, 200);
assert.equal((await call('setpw', { id: '466', pw: 'abcdef' }, s)).st, 403);
assert.equal((await call('read', { image: 'AAAA' }, s)).j.value.ma, '466'); assert.equal(last.output_config.format.type, 'json_schema');
assert.equal((await call('ask', { p: 'hi', data: {} }, s)).t, 'Xin chào');
await call('setpw', { id: '466', pw: 'matkhaumoi' }, adm); assert.equal((await call('data', {}, s)).st, 401, 'phiên cũ phải hết hiệu lực');
await call('logout', {}, adm); assert.equal((await call('data', {}, adm)).st, 401);
let st; for (let i = 0; i < 12; i++) st = (await call('login', { id: '5316', pw: 'sai' })).st; assert.equal(st, 429);
console.log('Đạt tất cả kiểm tra.'); process.exit();
