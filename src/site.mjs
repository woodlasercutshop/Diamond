// DIAMOND: оформление приложения. Админ меняет его в редакторе. Сервер сам собирает каждое поле заново:
// неизвестные поля, код страниц, чужие адреса и слишком большие картинки не проходят.
const LANGS = ['ru', 'kk', 'en'], HEX = /^#[0-9a-fA-F]{6}$/, DAY = /^\d{4}-\d\d-\d\d$/, URL_ = /^https:\/\/[^\s"'<>\\`]{3,400}$/, PIC = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]{20,}$/;
const ACTS = ['', 'bot', 'svc', 'shop', 'mp', 'gal', 'rev', 'contact', 'me', 'about', 'help', 'wa', 'tel', 'kaspi', 'share', 'url'];
export const SECTIONS = ['hero', 'promo', 'ads', 'btn', 'svc', 'shop', 'works', 'rev', 'bonus', 'mp', 'contacts', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
export const HOLIDAYS = ['newyear', 'valentine', 'women', 'nauryz', 'unity', 'victory', 'father', 'capital', 'republic', 'independence', 'ait', 'own'];
const MENU = ['svc', 'mp', 'shop', 'gal', 'rev', 'me', 'about', 'contact', 'help'], FX = ['', 'snow', 'petals', 'tulips', 'hearts', 'stars', 'confetti', 'leaves', 'gold'];
const str = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]/g, '').trim().slice(0, n) : '';
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, arr = (x, n) => Array.isArray(x) ? x.slice(0, n) : [];
const T = (x, n) => { const o = {}; for (const l of LANGS) { const v = str(obj(x)[l], n); if (v) o[l] = v; } return o; };
const one = (x, l, d = '') => l.includes(x) ? x : d, bit = x => x ? 1 : 0, hex = x => HEX.test(x) ? x.toLowerCase() : '', day = x => typeof x === 'string' && DAY.test(x) && !isNaN(Date.parse(x)) ? x : '';
const int = (x, a, b, d) => typeof x === 'number' && isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : d, pic = x => typeof x === 'string' && x.length < 700000 && PIC.test(x) ? x : '';
const act = o => { const a = one(o.act, ACTS), u = typeof o.url === 'string' && URL_.test(o.url.trim()) ? o.url.trim() : ''; return a === 'url' ? (u ? { act: a, url: u } : { act: '' }) : { act: a }; };
const id = (x, i) => typeof x === 'string' && /^[a-z0-9]{1,16}$/.test(x) ? x : 'n' + i, span = o => ({ from: day(o.from), to: day(o.to) });
export function cleanSite(x) {
  x = obj(x); const th = obj(x.th), hol = obj(x.hol), own = obj(hol.own), hero = obj(x.hero), menu = obj(x.menu), bar = obj(x.bar), shop = obj(x.shop), seen = new Set();
  const o = {
    id: 'main',
    th: { a: hex(th.a), h1: hex(th.h1), h2: hex(th.h2), bg: hex(th.bg), pal: str(th.pal, 12).replace(/[^a-z]/g, ''), mode: one(th.mode, ['', 'light', 'dark']), font: one(th.font, ['', 'modern', 'strict', 'soft']), r: int(th.r, 0, 28, 16), pat: th.pat === 0 ? 0 : 1, sz: int(th.sz, 90, 130, 100) },
    hol: { m: one(hol.m, ['auto', 'off', ...HOLIDAYS], 'auto'), fx: hol.fx === 0 ? 0 : 1, lamp: hol.lamp === 0 ? 0 : 1, off: arr(hol.off, 20).filter(k => HOLIDAYS.includes(k)), txt: {}, own: { n: T(own.n, 60), h: T(own.h, 90), p: T(own.p, 240), ...span(own), fx: one(own.fx, FX), c1: hex(own.c1), c2: hex(own.c2), ic: str(own.ic, 8) } },
    brand: str(x.brand, 24), hero: { h: T(hero.h, 80), p: T(hero.p, 300), bt: T(hero.bt, 40), ...act(hero), im: pic(hero.im) },
    sec: arr(x.sec, 40).filter(s => Array.isArray(s) && SECTIONS.includes(s[0]) && !seen.has(s[0]) && seen.add(s[0])).map(s => [s[0], bit(s[1])]), tit: {}, name: {},
    hide: arr(menu.hide || x.hide, 20).filter(k => MENU.includes(k)),
    blk: arr(x.blk, 6).map(obj).filter(b => /^b[1-6]$/.test(b.id)).map(b => ({ id: b.id, h: T(b.h, 80), p: T(b.p, 1200), im: pic(b.im), bt: T(b.bt, 40), ...act(b) })),
    btn: arr(x.btn, 8).map(obj).map((b, i) => ({ id: id(b.id, i), on: bit(b.on), t: T(b.t, 40), ic: str(b.ic, 8), st: one(b.st, ['gold', 'line'], 'gold'), ...act(b) })),
    bar: { on: bit(bar.on), t: T(bar.t, 200), ...span(bar), ...act(bar) },
    prm: arr(x.prm, 12).map(obj).map((p, i) => ({ id: id(p.id, i), on: bit(p.on), h: T(p.h, 80), p: T(p.p, 400), im: pic(p.im), pct: int(p.pct, 0, 60, 0), sc: one(p.sc, ['none', 'shop', 'svc', 'all'], 'none'), bt: T(p.bt, 40), ...span(p), ...act(p) })),
    ads: arr(x.ads, 12).map(obj).map((p, i) => ({ id: id(p.id, i), on: bit(p.on), h: T(p.h, 80), p: T(p.p, 300), im: pic(p.im), pl: one(p.pl, ['home', 'shop', 'both'], 'home'), bt: T(p.bt, 40), ...span(p), ...act(p) })),
    shop: { h: T(shop.h, 60), p: T(shop.p, 300), v: one(shop.v, ['list', 'grid'], 'list'), kaspi: shop.kaspi === 0 ? 0 : 1, wa: shop.wa === 0 ? 0 : 1, app: shop.app === 0 ? 0 : 1, srt: one(shop.srt, ['', 'new', 'cheap', 'dear', 'sale']) },
  };
  for (const k of SECTIONS) { const t = T(obj(x.tit)[k], 60); if (Object.keys(t).length) o.tit[k] = t; }
  for (const k of [...MENU, 'home', 'bot']) { const t = T(obj(x.name)[k], 28); if (Object.keys(t).length) o.name[k] = t; }
  for (const k of HOLIDAYS) { const t = obj(obj(hol.txt)[k]), h = T(t.h, 90), p = T(t.p, 240); if (Object.keys(h).length || Object.keys(p).length) o.hol.txt[k] = { h, p }; }
  return o;
}
// Скидка по акции на сегодняшний день: самая большая из включённых.
export const promoPct = (s, sc, today) => Math.max(0, ...(s?.prm || []).filter(p => p.on && p.pct && (p.sc === sc || p.sc === 'all') && (!p.from || p.from <= today) && (!p.to || p.to >= today)).map(p => p.pct));
