// DIAMOND: кто что видит. Права проверяет сервер, а не страница.
// Админ (мастер): видит всё. Вход: номер, пароль и код. Код появляется, когда разработчик разрешает вход.
// Разработчик: только разрешает или запрещает вход админа. Записей, клиентов, писем и заказов он не видит.
// Клиент: видит только свои записи, заказы, чат и отзывы. Вход: номер и код от мастера, код проверяет сервер.
// Гость: видит услуги, товары, фото, опубликованные отзывы и занятое время без имён и номеров.
import crypto from 'node:crypto'; import { promisify } from 'node:util'; import { cleanSite, promoPct } from './site.mjs';
const OPEN = ['C', 'S', 'V', 'P', 'MP', 'GL', 'GH'], ID = /^[A-Za-z0-9_.-]{1,64}$/, DAY = 864e5, STEP = 180, STAFF = 30 * DAY;
export function dia({ sql, key, www, Bad, reply, busy, peek, clear }) {
  const mac = x => crypto.createHmac('sha256', key).update('dia|' + x).digest('base64url'), same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
  const give = (role, uid, ms) => { const t = `${role}~${uid}~${(Date.now() + ms).toString(36)}`; return `d1.${Buffer.from(t).toString('base64url')}.${mac(t)}`; };
  const secret = uid => crypto.createHmac('sha256', key).update('dia-code|' + uid).digest('hex').slice(0, 32);   // старые ключи кодов из Supabase не действуют
  const code = (uid, off) => { const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000 / STEP) + off)); const h = crypto.createHmac('sha1', secret(uid)).update(c).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0'); };
  // Пароль хранится только как отпечаток scrypt: s1$соль$отпечаток. Две проверки сразу, остальные ждут.
  const scrypt = promisify(crypto.scrypt), SC = { N: 32768, r: 8, p: 3, maxmem: 80 << 20 }, sha = x => crypto.createHash('sha256').update(x).digest('hex'); let line = Promise.resolve();
  const slow = (pw, salt) => { const x = line.then(() => scrypt(pw.normalize('NFC'), salt, 32, SC)); line = x.catch(() => {}); return x; };
  const pwHash = async pw => { const salt = crypto.randomBytes(16); return `s1$${salt.toString('base64url')}$${(await slow(pw, salt)).toString('base64url')}`; };
  const pwOk = async (pw, h) => { const [, a, b] = /^s1\$([\w-]+)\$([\w-]+)$/.exec(h || '') || [, 'AAAAAAAAAAAAAAAAAAAAAA', '']; const x = (await slow(pw.slice(0, 200), Buffer.from(a, 'base64url'))).toString('base64url'); return !!b && same(x, b); };
  const dev = w => { if (w.role !== 'd') throw new Bad(403, 'Only the developer', 'signin'); };
  const ASK = q => q`case when st = 'new' and at < now() - interval '15 minutes' then 'old' when st = 'ok' and until < now() then 'late' when st = 'ok' and tries >= 5 then 'many' else st end st, case when st = 'ok' then greatest(0, extract(epoch from until - now()))::int else 0 end "left"`;
  const device = ua => { const u = String(ua || ''), f = l => (l.find(x => x[0].test(u)) || [, ''])[1]; return [f([[/iPad/, 'iPad'], [/iPhone/, 'iPhone'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac/, 'Mac'], [/Linux/, 'Linux']]), f([[/Edg/, 'Edge'], [/OPR/, 'Opera'], [/YaBrowser/, 'Яндекс Браузер'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']])].filter(Boolean).join(', ') || 'Устройство'; };
  const row = async (id, t = sql) => (await t`select data from public.dia where id = ${id}`)[0]?.data, person = async (uid, t) => { const u = await row('U/' + uid, t); return u && !u.del ? u : null; };
  const save = (t, n, d) => t`insert into public.dia(id, coll, data, u) values (${n + '/' + d.id}, ${n}, ${t.json(d)}, ${d.u}) on conflict (id) do update set data = excluded.data, u = excluded.u`;
  async function who(req) {
    const m = /^Bearer d1\.([\w-]+)\.([\w-]+)$/.exec(req.headers.get('authorization') || ''); if (!m) return { role: 'g' };
    const t = Buffer.from(m[1], 'base64url').toString(), [role, uid, exp] = t.split('~'); if (!same(mac(t), m[2]) || parseInt(exp, 36) < Date.now()) throw new Bad(401, 'Sign in again', 'signin');
    if (role === 'm' || role === 'd') { const [s] = await sql`select ver from home.dia_staff where role = ${role === 'm' ? 'admin' : 'dev'}`; if (!s || String(s.ver) !== uid) throw new Bad(401, 'Sign in again', 'signin'); }
    if (role === 'c' && !(await person(uid))) throw new Bad(401, 'Sign in again', 'signin'); return { role, uid };
  }
  const now = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);   // день в Алматы
  // Что видит этот человек из одной строки. null: строки для него нет.
  function view(w, n, d) {
    if (n === 'C' && d.id === 'mkey') return null;      // прежний ключ мастера больше не нужен и никому не выдаётся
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
  // Оформление лежит в своей таблице, чтобы перенос записей из Supabase его не менял.
  const siteU = async () => +(await sql`select u from home.dia_site where id = 'main'`)[0]?.u || 0;
  async function saveSite(t, x) {
    const d = cleanSite(x); if (Buffer.byteLength(JSON.stringify(d)) > 4 << 20) throw new Bad(413, 'Too many pictures', 'big');
    await t`select pg_advisory_xact_lock(hashtext('dia-s'))`; const [c] = await t`select u from home.dia_site where id = 'main'`; d.u = Math.max(Date.now(), +(c?.u || 0) + 1);
    await t`insert into home.dia_site(id, data, u) values ('main', ${t.json(d)}, ${d.u}) on conflict (id) do update set data = excluded.data, u = excluded.u`;
    await t`insert into home.dia_site_log(u, data) values (${d.u}, ${t.json(d)})`; await t`delete from home.dia_site_log where u not in (select u from home.dia_site_log order by u desc limit 20)`; return d;
  }
  async function read(req, q, w) {
    const sel = q.get('select') || '', f = q.get('id');
    if (sel === 'id' || sel === 'id,u') {
      if (run) await run; await fresh(); const l = [...IDX.values()];
      const o = l.filter(r => view(w, r.coll, r.d))  .map(r => ({ id: r.id, u: r.u })), su = await siteU(); if (su) o.push({ id: 'D/main', u: su }); return reply(q.get('limit') === '1' ? o.slice(0, 1) : o);
    }
    if (sel !== '*' || !f || !/^in\.\(/.test(f)) throw new Bad(400, 'Unknown request');
    const ids = f.slice(4, -1).split(',').map(x => x.replace(/^"|"$/g, '')).slice(0, 60), o = [];
    for (const r of await sql`select id, coll, data, u from public.dia where id in ${sql(ids.length ? ids : [''])}`) { const d = view(w, r.coll, r.data); if (d) o.push({ id: r.id, coll: r.coll, data: d, u: +r.u }); }
    if (ids.includes('D/main')) for (const r of await sql`select data, u from home.dia_site where id = 'main'`) o.push({ id: 'D/main', coll: 'D', data: r.data, u: +r.u });
    return reply(o);
  }
  const text = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', pic = x => typeof x === 'string' && x.length < 1500000 && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]{20,}$/.test(x) ? x : '', num = x => typeof x === 'number' && isFinite(x) ? x : 0;
  // Гость и клиент: сервер сам собирает строку. Чужие поля, цены подписи и права клиент не задаёт.
  async function mine(t, w, n, d, ip) {
    const u = w.role === 'c' ? await person(w.uid, t) : null, old = await row(n + '/' + d.id, t), at = { id: d.id, u: Date.now() };
    if (!u) return w.role === 'g' && n === 'M' && !old && !d.uid && !busy('dm:' + ip, 10, 3600000) ? { ...at, uid: '', name: text(d.name, 100), ph: '', text: text(d.text, 2000), nw: 1 } : null;
    if (n === 'U') return old && d.id === u.id && ['ru', 'kk', 'en'].includes(d.lang) && old.lang !== d.lang ? { ...old, lang: d.lang, u: at.u } : null;
    if (old ? old.uid !== u.id || old.del : busy('dw:' + u.id, 120, 3600000)) return null;
    const me = { ...at, uid: u.id, name: u.name, ph: u.phone };
    if (n === 'M') return old ? null : { ...me, text: text(d.text, 4000), img: pic(d.img), from: 'c', nw: 1 };
    if (n === 'O') { if (old) return d.st === 'x' && (old.st || 'new') === 'new' ? { ...old, st: 'x', nw: 0, ad: at.u, u: at.u } : null;
      // Цену товара считает сервер: цена, скидка товара, акция и бонусная скидка клиента.
      const [site] = await t`select data from home.dia_site where id = 'main'`, cf = (await row('C/main', t)) || {}, vis = +(await t`select count(*) n from public.dia where coll = 'B' and data->>'uid' = ${u.id} and data->>'st' = 'done' and data->'del' is null`)[0].n;
      const extra = promoPct(site?.data, 'shop', now()), loy = vis >= (cf.after ?? 5) ? num(cf.pct ?? 10) : 0, it = [];
      for (const i of (Array.isArray(d.it) ? d.it : []).slice(0, 50)) {
        const q = Math.min(99, Math.max(1, Math.round(num(i?.q)) || 1)), P = typeof i?.id === 'string' ? await row('P/' + i.id, t) : null; if (P?.del) continue;
        it.push(P ? { n: text(P.n, 200), q, p: Math.round(num(P.p) * (1 - Math.min(60, Math.max(num(P.d), extra) + loy) / 100)) } : { n: text(i?.n, 200), q, p: Math.max(0, num(i?.p)) });
      } return it.length ? { ...me, it, tot: it.reduce((a, x) => a + x.q * x.p, 0), st: 'new', nw: 1 } : null; }
    if (n === 'R') { if (old) return d.del ? { ...old, del: 1, u: at.u } : old.img && !d.img ? { ...old, img: '', u: at.u } : null;
      return { ...at, uid: u.id, name: u.name, stars: Math.min(5, Math.max(1, Math.round(num(d.stars)) || 5)), text: text(d.text, 4000), img: pic(d.img), ok: d.ok ? 1 : 0, pub: 0, nw: 1 }; }
    return null;                                       // записи: только через book, остальное меняет мастер
  }
  async function write(req, w, ip) {
    const l = JSON.parse(await req.text() || '[]'), rows = Array.isArray(l) ? l : [l]; if (rows.length > 5000) throw new Bad(413, 'Too many rows');
    await sql.begin(async t => {
      for (const r of rows) {
        const d = r?.data, n = r?.coll; if (!d || typeof d !== 'object' || Array.isArray(d) || !ID.test(String(d.id)) || r.id !== n + '/' + d.id || n === 'ping') continue;
        if (w.role !== 'm' && !(w.role === 'd' && (n === 'P' || r.id === 'D/main'))) { const x = await mine(t, w, n, d, ip); if (x) await save(t, n, x); continue; }
        if (r.id === 'D/main') { await saveSite(t, d); continue; }
        if (!Number.isSafeInteger(d.u) || !(await t`select public.dia_ok(${r.id}, ${n}, ${t.json(d)}, ${d.u}) ok`)[0].ok) throw new Bad(400, 'Bad row');
        if (r.id === 'C/mkey') continue; if (n === 'U') delete d.sec; delete d.sig; await save(t, n, d);
      }
    });
    return new Response(null, { status: 201, headers: { 'Access-Control-Allow-Origin': '*' } });
  }
  const M = s => { const [a, b] = String(s).split(':'); return +a * 60 + +b; }, phone = x => { const d = String(x || '').replace(/\D/g, ''); if (!/^7\d{10}$/.test(d)) throw new Bad(400, 'Bad phone', 'phone'); return d; };
  const RPC = {
    // Клиент просит код. Мастер видит просьбу в чате и сам отправляет код. Ответ одинаковый для нового и старого номера.
    async dia_ask(p, w, ip) {
      const ph = phone(p.phone); if (busy('dn:' + ip, 60, 3600000)) throw new Bad(429, 'Too many attempts', 'wait');
      if ((await sql`select 1 from home.dia_staff where phone = ${ph}`).length) return { staff: 1 }; if (p.probe) return { staff: 0 };
      const name = text(p.name, 100).trim(), lang = ['ru', 'kk', 'en'].includes(p.lang) ? p.lang : 'ru'; if (!name) throw new Bad(400, 'No name', 'name');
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
    // Вход админа и разработчика: номер и пароль. Пароль задаёт владелец на ноутбуке: sudo diamond parol
    async dia_in(p, w, ip) {
      const ph = phone(p.phone), pw = String(p.pass || ''); if (busy('si:' + ip, 8, 900000) || busy('sp:' + ph, 20, 900000)) throw new Bad(429, 'Too many attempts', 'wait');
      const [s] = await sql`select role, hash, ver from home.dia_staff where phone = ${ph}`, good = await pwOk(pw, s?.hash); if (!s) throw new Bad(403, 'Unknown number', 'who'); if (!good) throw new Bad(403, 'Wrong password', 'pass');
      clear('si:' + ip); clear('sp:' + ph); if (s.role === 'dev') return { role: 'd', token: give('d', s.ver, STAFF) };
      const [d] = await sql`select phone from home.dia_staff where role = 'dev'`; if (!d) return { role: 'm', token: give('m', s.ver, STAFF), solo: 1 };   // разработчика ещё нет: хватает пароля
      // Второй шаг: разработчик разрешает вход. Новый запрос закрывает прежние.
      const id = crypto.randomBytes(9).toString('base64url'), k = crypto.randomBytes(24).toString('base64url');
      await sql.begin(async t => { await t`update home.dia_ask set st = 'old', code = null where st in ('new', 'ok')`; await t`delete from home.dia_ask where at < now() - interval '30 days'`; await t`insert into home.dia_ask(id, key, device) values (${id}, ${sha(k)}, ${device(p.ua)})`; });
      return { role: 'm', ask: id, key: k, wa: d.phone };
    },
    async dia_wait(p) { const [a] = await sql`select ${ASK(sql)} from home.dia_ask where id = ${String(p.ask)} and key = ${sha(String(p.key))}`; if (!a) throw new Bad(404, 'No request', 'old'); return a; },
    // Код разработчика: 5 минут, один раз, 5 попыток.
    async dia_code2(p, w, ip) {
      if (busy('s2:' + ip, 30, 900000)) throw new Bad(429, 'Too many attempts', 'wait'); const id = String(p.ask), c = String(p.code || '').replace(/\D/g, '');
      const r = await sql.begin(async t => {
        const [a] = await t`select *, until > now() live from home.dia_ask where id = ${id} and key = ${sha(String(p.key))} for update`; if (!a || a.st !== 'ok') return a?.st === 'new' ? 'new' : 'old'; if (!a.live) return 'late'; if (a.tries >= 5) return 'many';
        if (c.length === 6 && same(sha(id + ':' + c), a.code)) { await t`update home.dia_ask set st = 'used', code = null, used = now() where id = ${id}`; return 'yes'; }
        await t`update home.dia_ask set tries = tries + 1 where id = ${id}`; return a.tries >= 4 ? 'many' : 'code';
      });
      if (r !== 'yes') throw new Bad(403, 'Code is not accepted', r); const [s] = await sql`select ver from home.dia_staff where role = 'admin'`; return { token: give('m', s.ver, STAFF) };
    },
    // Редактор: публикация, прежние версии и возврат. Только админ.
    async dia_site(p, w) {
      if (w.role !== 'm' && w.role !== 'd') throw new Bad(401, 'Sign in again', 'signin'); const u = await siteU(); if (!p.force && u !== (+p.base || 0)) throw new Bad(409, 'Another version is published', 'other');
      const d = await sql.begin(t => saveSite(t, p.data)); return { data: d };
    },
    async dia_sites(p, w) { if (w.role !== 'm' && w.role !== 'd') throw new Bad(401, 'Sign in again', 'signin'); return p.u ? (await sql`select data from home.dia_site_log where u = ${+p.u || 0}`)[0]?.data || null : (await sql`select u from home.dia_site_log order by u desc`).map(r => +r.u); },
    // Кабинет разработчика: только разрешение входа админа. Данных клиентов здесь нет.
    async dia_asks(p, w) { dev(w); const [s] = await sql`select phone from home.dia_staff where role = 'admin'`; return { wa: s?.phone || '', list: await sql`select id, device, extract(epoch from at)::bigint::int at, ${ASK(sql)} from home.dia_ask where at > now() - interval '30 days' order by dia_ask.at desc limit 12` }; },
    async dia_allow(p, w) {
      dev(w); const id = String(p.ask), c = String(crypto.randomInt(1000000)).padStart(6, '0');
      const [a] = await sql`update home.dia_ask set st = 'ok', code = ${sha(id + ':' + c)}, until = now() + interval '5 minutes', tries = 0 where id = ${id} and st in ('new', 'ok') and at > now() - interval '15 minutes' returning id`; if (!a) throw new Bad(409, 'Request is closed', 'old'); return { code: c };
    },
    async dia_deny(p, w) { dev(w); await sql`update home.dia_ask set st = 'no', code = null where id = ${String(p.ask)} and st in ('new', 'ok')`; return { ok: 1 }; },
    async dia_kick(p, w) { dev(w); await sql`update home.dia_staff set ver = ver + 1 where role = 'admin'`; await sql`update home.dia_ask set st = 'old', code = null where st in ('new', 'ok')`; return { ok: 1 }; },
    // Каждый меняет только свой пароль. Все прежние входы этой роли закрываются.
    async dia_pass(p, w, ip) {
      const role = { m: 'admin', d: 'dev' }[w.role]; if (!role) throw new Bad(401, 'Sign in again', 'signin'); if (busy('cp:' + role, 8, 900000)) throw new Bad(429, 'Too many attempts', 'wait');
      const [s] = await sql`select phone, hash from home.dia_staff where role = ${role}`; if (!(await pwOk(String(p.old || ''), s?.hash))) throw new Bad(403, 'Wrong password', 'pass');
      const n = String(p.pass || ''); if (n.length < 10 || n.length > 200 || !/\p{L}/u.test(n) || !/\d/.test(n) || n.includes(s.phone.slice(-7))) throw new Bad(400, 'Weak password', 'weak');
      const [x] = await sql`update home.dia_staff set hash = ${await pwHash(n)}, ver = ver + 1, at = now() where role = ${role} returning ver`; clear('cp:' + role); return { token: give(w.role, x.ver, STAFF) };
    },
    // Запись: сервер сам проверяет график и занятое время. Два клиента не займут одно время.
    async dia_book(p, w) {
      if (w.role === 'g' || w.role === 'd') throw new Bad(401, 'Sign in again', 'signin'); const uid = w.role === 'm' ? String(p.uid || '') : w.uid, k = String(p.date), t0 = String(p.time), n = num(p.dur);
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
