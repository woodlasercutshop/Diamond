// DIAMOND: кто что видит. Права проверяет сервер, а не страница.
// Мастер: видит всё. Вход: подпись ключом мастера. Открытый ключ закреплён в config.js на GitHub.
// Клиент: видит только свои записи, заказы, чат и отзывы. Вход: номер и код от мастера, код проверяет сервер.
// Гость: видит услуги, товары, фото, опубликованные отзывы и занятое время без имён и номеров.
import crypto from 'node:crypto'; import fs from 'node:fs';
const OPEN = ['C', 'S', 'V', 'P', 'MP', 'GL', 'GH'], ID = /^[A-Za-z0-9_.-]{1,64}$/, DAY = 864e5, STEP = 180;
export function dia({ sql, key, www, Bad, reply, busy, peek, clear }) {
  const mac = x => crypto.createHmac('sha256', key).update('dia|' + x).digest('base64url'), same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
  const give = (role, uid, ms) => { const t = `${role}~${uid}~${(Date.now() + ms).toString(36)}`; return `d1.${Buffer.from(t).toString('base64url')}.${mac(t)}`; };
  const secret = uid => crypto.createHmac('sha256', key).update('dia-code|' + uid).digest('hex').slice(0, 32);   // старые ключи кодов из Supabase не действуют
  const code = (uid, off) => { const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000 / STEP) + off)); const h = crypto.createHmac('sha1', secret(uid)).update(c).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0'); };
  const pinned = () => { try { return /^\s*masterKey:\s*'([\w-]{80,100})'/m.exec(fs.readFileSync(www + '/config.js', 'utf8'))?.[1] || ''; } catch { return ''; } };
  const row = async (id, t = sql) => (await t`select data from public.dia where id = ${id}`)[0]?.data, person = async (uid, t) => { const u = await row('U/' + uid, t); return u && !u.del ? u : null; };
  const save = (t, n, d) => t`insert into public.dia(id, coll, data, u) values (${n + '/' + d.id}, ${n}, ${t.json(d)}, ${d.u}) on conflict (id) do update set data = excluded.data, u = excluded.u`;
  async function who(req) {
    const m = /^Bearer d1\.([\w-]+)\.([\w-]+)$/.exec(req.headers.get('authorization') || ''); if (!m) return { role: 'g' };
    const t = Buffer.from(m[1], 'base64url').toString(), [role, uid, exp] = t.split('~'); if (!same(mac(t), m[2]) || parseInt(exp, 36) < Date.now()) throw new Bad(401, 'Sign in again', 'signin');
    if (role === 'c' && !(await person(uid))) throw new Bad(401, 'Sign in again', 'signin'); return { role, uid };
  }
  const now = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);   // день в Алматы
  // Что видит этот человек из одной строки. null: строки для него нет.
  function view(w, n, d) {
    if (w.role === 'm') return n === 'U' && !d.del ? { ...d, sec: secret(d.id) } : d;
    if (OPEN.includes(n)) return d;
    const mine = w.role === 'c' && (n === 'U' ? d.id === w.uid : d.uid === w.uid), gone = { id: d.id, del: 1, u: d.u };
    if (n === 'U') { if (!mine) return null; const { sec, ...x } = d; return x; }
    if (mine) return d;
    if (n === 'B') return d.del || d.st === 'x' ? gone : d.date >= now() ? { id: d.id, date: d.date, time: d.time, dur: d.dur, st: 'new', u: d.u } : null;
    if (n === 'R') return d.pub && !d.del ? { id: d.id, name: d.name, stars: d.stars, text: d.text, img: d.img, pub: 1, u: d.u } : gone;
    return null;
  }
  // Краткие сведения о строках держит память сервера. Фото из базы читаются только при выдаче самой строки.
  const IDX = new Map(); let run = null;
  const fresh = () => run ||= (async () => {
    const l = await sql`select id, u from public.dia where coll <> 'ping' limit 50000`, need = l.filter(r => IDX.get(r.id)?.u !== +r.u).map(r => r.id);
    for (let i = 0; i < need.length; i += 500) for (const r of await sql`select id, coll, u, jsonb_build_object('id', data->'id', 'uid', data->'uid', 'del', data->'del', 'st', data->'st', 'date', data->'date', 'pub', data->'pub') d from public.dia where id in ${sql(need.slice(i, i + 500))}`) IDX.set(r.id, { id: r.id, coll: r.coll, u: +r.u, d: r.d });
    if (IDX.size > l.length) { const has = new Set(l.map(r => r.id)); for (const k of IDX.keys()) if (!has.has(k)) IDX.delete(k); }
  })().finally(() => { run = null; });
  async function read(req, q, w) {
    const sel = q.get('select') || '', f = q.get('id');
    if (sel === 'id' || sel === 'id,u') {
      if (run) await run; await fresh(); const l = [...IDX.values()];
      const o = l.filter(r => view(w, r.coll, r.d)).map(r => ({ id: r.id, u: r.u })); return reply(q.get('limit') === '1' ? o.slice(0, 1) : o);
    }
    if (sel !== '*' || !f || !/^in\.\(/.test(f)) throw new Bad(400, 'Unknown request');
    const ids = f.slice(4, -1).split(',').map(x => x.replace(/^"|"$/g, '')).slice(0, 60), o = [];
    for (const r of await sql`select id, coll, data, u from public.dia where id in ${sql(ids.length ? ids : [''])}`) { const d = view(w, r.coll, r.data); if (d) o.push({ id: r.id, coll: r.coll, data: d, u: +r.u }); }
    return reply(o);
  }
  const text = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', pic = x => typeof x === 'string' && x.length < 1500000 && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]{20,}$/.test(x) ? x : '', num = x => typeof x === 'number' && isFinite(x) ? x : 0;
  // Гость и клиент: сервер сам собирает строку. Чужие поля, цены подписи и права клиент не задаёт.
  async function mine(t, w, n, d, ip) {
    const u = w.role === 'c' ? await person(w.uid, t) : null, old = await row(n + '/' + d.id, t), at = { id: d.id, u: Date.now() };
    if (!u) return n === 'M' && !old && !d.uid && !busy('dm:' + ip, 10, 3600000) ? { ...at, uid: '', name: text(d.name, 100), ph: '', text: text(d.text, 2000), nw: 1 } : null;
    if (n === 'U') return old && d.id === u.id && ['ru', 'kk', 'en'].includes(d.lang) && old.lang !== d.lang ? { ...old, lang: d.lang, u: at.u } : null;
    if (old ? old.uid !== u.id || old.del : busy('dw:' + u.id, 120, 3600000)) return null;
    const me = { ...at, uid: u.id, name: u.name, ph: u.phone };
    if (n === 'M') return old ? null : { ...me, text: text(d.text, 4000), img: pic(d.img), from: 'c', nw: 1 };
    if (n === 'O') { if (old) return d.st === 'x' && (old.st || 'new') === 'new' ? { ...old, st: 'x', nw: 0, ad: at.u, u: at.u } : null;
      const it = (Array.isArray(d.it) ? d.it : []).slice(0, 50).map(i => ({ n: text(i?.n, 200), q: num(i?.q), p: num(i?.p) })); return it.length ? { ...me, it, tot: it.reduce((a, x) => a + x.q * x.p, 0), st: 'new', nw: 1 } : null; }
    if (n === 'R') { if (old) return d.del ? { ...old, del: 1, u: at.u } : old.img && !d.img ? { ...old, img: '', u: at.u } : null;
      return { ...at, uid: u.id, name: u.name, stars: Math.min(5, Math.max(1, Math.round(num(d.stars)) || 5)), text: text(d.text, 4000), img: pic(d.img), ok: d.ok ? 1 : 0, pub: 0, nw: 1 }; }
    return null;                                       // записи: только через book, остальное меняет мастер
  }
  async function write(req, w, ip) {
    const l = JSON.parse(await req.text() || '[]'), rows = Array.isArray(l) ? l : [l]; if (rows.length > 5000) throw new Bad(413, 'Too many rows');
    await sql.begin(async t => {
      for (const r of rows) {
        const d = r?.data, n = r?.coll; if (!d || typeof d !== 'object' || Array.isArray(d) || !ID.test(String(d.id)) || r.id !== n + '/' + d.id || n === 'ping') continue;
        if (w.role !== 'm') { const x = await mine(t, w, n, d, ip); if (x) await save(t, n, x); continue; }
        if (!Number.isSafeInteger(d.u) || !(await t`select public.dia_ok(${r.id}, ${n}, ${t.json(d)}, ${d.u}) ok`)[0].ok) throw new Bad(400, 'Bad row');
        const pin = pinned(); if (r.id === 'C/mkey' && pin && d.pub !== pin) throw new Bad(403, 'Master key does not match'); if (n === 'U') delete d.sec; await save(t, n, d);
      }
    });
    return new Response(null, { status: 201, headers: { 'Access-Control-Allow-Origin': '*' } });
  }
  const M = s => { const [a, b] = String(s).split(':'); return +a * 60 + +b; }, phone = x => { const d = String(x || '').replace(/\D/g, ''); if (!/^7\d{10}$/.test(d)) throw new Bad(400, 'Bad phone', 'phone'); return d; };
  const nonces = new Map();
  const RPC = {
    // Клиент просит код. Мастер видит просьбу в чате и сам отправляет код. Ответ одинаковый для нового и старого номера.
    async dia_ask(p, w, ip) {
      const ph = phone(p.phone), name = text(p.name, 100).trim(), lang = ['ru', 'kk', 'en'].includes(p.lang) ? p.lang : 'ru'; if (!name) throw new Bad(400, 'No name', 'name');
      if (busy('da:' + ip, 30, 3600000)) throw new Bad(429, 'Too many attempts', 'wait'); if (busy('dp:' + ph, 1, 60000) || busy('dq:' + ph, 10, 3600000)) return { ok: 1 };
      await sql.begin(async t => {
        await t`select pg_advisory_xact_lock(hashtext('dia-u'))`;
        let [r] = await t`select data from public.dia where coll = 'U' and data->>'phone' = ${ph} and data->'del' is null order by u desc limit 1`, u = r?.data; const at = Date.now();
        if (!u) { u = { id: 'u' + at + crypto.randomBytes(2).toString('hex'), phone: ph, name, created: at, lang, u: at }; await save(t, 'U', u); }
        await save(t, 'M', { id: 'm' + at, uid: u.id, name: u.name, ph, text: '🔐 Просит код для входа в приложение', nw: 1, req: 1, u: at });
      }); return { ok: 1 };
    },
    async dia_code(p, w, ip) {
      const ph = phone(p.phone), c = String(p.code || '').replace(/\D/g, ''); if (busy('dc:' + ip, 40, 600000) || peek('df:' + ph, 6)) throw new Bad(429, 'Too many attempts', 'wait');
      const [r] = await sql`select data from public.dia where coll = 'U' and data->>'phone' = ${ph} and data->'del' is null order by u desc limit 1`, u = r?.data;
      if (!u || !(same(code(u.id, 0), c) || same(code(u.id, -1), c))) { busy('df:' + ph, 6, 900000); throw new Bad(403, 'Wrong code', 'code'); }
      clear('df:' + ph); const { sec, ...me } = u; return { token: give('c', u.id, 400 * DAY), uid: u.id, u: me };
    },
    async dia_nonce() { const n = crypto.randomBytes(24).toString('base64url'); if (nonces.size > 5000) nonces.clear(); nonces.set(n, Date.now() + 120000); return { nonce: n }; },
    async dia_master(p, w, ip) {
      if (busy('dk:' + ip, 60, 600000)) throw new Bad(429, 'Too many attempts', 'wait'); const end = nonces.get(p.nonce), pub = pinned() || (await row('C/mkey'))?.pub; nonces.delete(p.nonce);
      let ok = false; try { const b = Buffer.from(String(pub), 'base64url'); ok = end > Date.now() && b.length === 65 && crypto.verify('sha256', Buffer.from('diamond-login|' + p.nonce), { key: crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b.subarray(1, 33).toString('base64url'), y: b.subarray(33).toString('base64url') } }), dsaEncoding: 'ieee-p1363' }, Buffer.from(String(p.sig), 'base64')); } catch { ok = false; }
      if (!ok) throw new Bad(403, 'Wrong master key', 'master'); return { token: give('m', '', 12 * 3600e3) };
    },
    // Запись: сервер сам проверяет график и занятое время. Два клиента не займут одно время.
    async dia_book(p, w) {
      if (w.role === 'g') throw new Bad(401, 'Sign in again', 'signin'); const uid = w.role === 'm' ? String(p.uid || '') : w.uid, k = String(p.date), t0 = String(p.time), n = num(p.dur);
      if (!/^\d{4}-\d\d-\d\d$/.test(k) || !/^\d\d:\d\d$/.test(t0) || !Number.isInteger(n) || n < 5 || n > 600 || k < now() || k > new Date(Date.now() + 62 * DAY).toISOString().slice(0, 10) || busy('db:' + uid, 12, 3600000)) throw new Bad(400, 'Bad booking', 'book');
      return sql.begin(async t => {
        await t`select pg_advisory_xact_lock(hashtext('dia-b'))`; const u = await person(uid, t); if (!u) throw new Bad(401, 'Sign in again', 'signin');
        const s = await row('S/main', t), i = (new Date(k + 'T00:00Z').getUTCDay() + 6) % 7, d = s?.W ? s.W[i] : { on: i < 6, f: '10:00', t: '19:00' }, x = s?.X?.[k], a = M(t0), b = a + n;
        if (!d || x === 'off' || (!d.on && x !== 'on') || a < M(d.f) || b > M(d.t)) throw new Bad(409, 'Closed', 'taken');
        for (const r of await t`select data d from public.dia where coll = 'B' and data->>'date' = ${k} and data->'del' is null and coalesce(data->>'st', '') <> 'x'`) { const c = M(r.d.time); if (a < c + num(r.d.dur) && b > c) throw new Bad(409, 'Taken', 'taken'); }
        const at = Date.now(), o = { id: 'b' + at + crypto.randomBytes(2).toString('hex'), uid, date: k, time: t0, svc: text(p.svc, 200), dur: n, name: u.name, ph: u.phone, nw: 1, st: 'new', u: at }; await save(t, 'B', o); return o;
      });
    },
  };
  return async (req, url, ip) => {
    const n = decodeURIComponent(url.pathname.slice(9)), m = req.method, w = await who(req);
    if (n === 'dia') { if (m === 'GET') return read(req, url.searchParams, w); if (m === 'POST') return write(req, w, ip); throw new Bad(405, 'Method not allowed'); }
    const f = n.startsWith('rpc/') && Object.hasOwn(RPC, n.slice(4)) && RPC[n.slice(4)]; if (!f || m !== 'POST') throw new Bad(404, 'Not found'); return reply(await f(JSON.parse(await req.text() || '{}'), w, ip));
  };
}
