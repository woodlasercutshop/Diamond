// DIAMOND: вид приложения. Праздники, цвета, разделы, кнопки, акции, реклама, магазин.
// Значения выбирает админ в редакторе (editor.js). Сервер проверяет каждое поле.
// Текст из редактора всегда выводится через esc(): код страниц не выполняется.
'use strict';
var PREV = 0, EDON = 0, ED = null;                         // просмотр черновика, открытый редактор, сам черновик
const SITE = () => ((PREV || EDON) && ED) || getI('D', 'main') || {};
const tx = (o, d = '') => { o = o || {}; const v = o[LANG] || o.ru || o.kk || o.en || ''; return v ? `<span class="ut">${esc(v).replace(/\n/g, '<br>')}</span>` : d; };
const todayA = () => new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
const live = o => !!o && !!o.on && (!o.from || o.from <= todayA()) && (!o.to || o.to >= todayA());
const promoPct = sc => Math.max(0, ...(SITE().prm || []).filter(p => live(p) && p.pct && (p.sc === sc || p.sc === 'all')).map(p => p.pct));
const okC = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '', okPic = s => IMG_RE.test(s || '') ? s : '', okUrl = u => /^https:\/\/[^\s"'<>\\`]{3,400}$/.test(u || '') ? u : '';

/* ---------- Цвета ---------- */
const rgbC = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hexC = a => '#' + a.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const mixC = (a, b, k) => { const x = rgbC(a), y = rgbC(b); return hexC(x.map((v, i) => v + (y[i] - v) * k)); };
const lumC = h => rgbC(h).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0);
const conC = (a, b) => { const x = lumC(a), y = lumC(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// Делает цвет темнее или светлее, пока текст не станет читаемым.
const fitC = (c, bg, need = 4.5) => { const to = lumC(bg) > .4 ? '#000000' : '#ffffff'; for (let k = 0; k <= 1; k += .06) { const x = mixC(c, to, k); if (conC(x, bg) >= need) return x; } return to; };
const PALS = { gold: ['Золото', '#d4a017', '#0a0a0a', '#00a0be'], sapphire: ['Сапфир', '#2f7de1', '#081530', '#1f5fc4'], emerald: ['Изумруд', '#1fa971', '#06231a', '#12805a'], burgundy: ['Бордо', '#c2344e', '#23060d', '#8c1d35'], graphite: ['Графит', '#8a94a3', '#101317', '#4a5564'], coffee: ['Кофе', '#b9783f', '#1d110a', '#7a4a22'], violet: ['Фиолет', '#8a5cf0', '#150b30', '#5a34b8'], steppe: ['Степь', '#00afca', '#06303a', '#fec50c'] };
const FNT = { modern: '-apple-system,"Segoe UI",Roboto,sans-serif', strict: '"Roboto Condensed","Arial Narrow",Impact,sans-serif' };

/* ---------- Праздники ---------- */
const HOLI = {
  newyear: { n: 'Новый год', d: [['12-01', '12-31'], ['01-01', '01-15']], fx: 'snow', g: 'lights', ic: '🎄', c1: '#0a0a0a', c2: '#0b5a3a' },
  valentine: { n: 'День влюблённых', d: [['02-10', '02-14']], fx: 'hearts', g: 'hearts', ic: '💝', c1: '#3a0716', c2: '#c2185b', h: { ru: 'С Днём влюблённых!', kk: 'Ғашықтар күні құтты болсын!', en: 'Happy Valentine’s Day!' }, p: { ru: 'Свежая стрижка перед свиданием. Запишитесь заранее.', kk: 'Кездесу алдында жаңа шаш қию. Алдын ала жазылыңыз.', en: 'A fresh haircut before the date. Book in advance.' } },
  women: { n: '8 Марта', d: [['03-01', '03-09']], fx: 'petals', g: 'flowers', ic: '🌷', c1: '#4a1030', c2: '#d65a8c', h: { ru: 'С праздником 8 Марта!', kk: '8 наурыз мерекесі құтты болсын!', en: 'Happy 8 March!' }, p: { ru: 'Мужчины, придите на праздник красивыми. Запишитесь на стрижку.', kk: 'Ер азаматтар, мерекеге сымбатты болып келіңіздер. Шаш қиюға жазылыңыз.', en: 'Gentlemen, look your best for the holiday. Book a haircut.' } },
  nauryz: { n: 'Наурыз', d: [['03-14', '03-25']], fx: 'tulips', g: 'flags', ic: '🌷', c1: '#06434f', c2: '#00afca', h: { ru: 'Наурыз мейрамы құтты болсын!', kk: 'Наурыз мейрамы құтты болсын!', en: 'Happy Nauryz!' }, p: { ru: 'Желаем весны, здоровья и достатка вашему дому.', kk: 'Отбасыңызға береке, денсаулық және молшылық тілейміз.', en: 'We wish your home spring, health and plenty.' } },
  unity: { n: 'День единства народа', d: [['04-29', '05-02']], fx: 'confetti', g: 'flags', ic: '🤝', c1: '#07364a', c2: '#00afca', h: { ru: 'С Днём единства народа Казахстана!', kk: 'Қазақстан халқының бірлігі күні құтты болсын!', en: 'Happy Unity Day!' }, p: { ru: 'Мира и согласия каждому дому.', kk: 'Әр үйге бейбітшілік пен келісім тілейміз.', en: 'Peace and harmony to every home.' } },
  victory: { n: 'День защитника и День Победы', d: [['05-05', '05-10']], fx: 'stars', g: 'stars', ic: '⭐', c1: '#1d2a14', c2: '#8c1d1d', h: { ru: 'С Днём защитника и Днём Победы!', kk: 'Отан қорғаушы күні мен Жеңіс күні құтты болсын!', en: 'Happy Defender’s Day and Victory Day!' }, p: { ru: 'Помним и гордимся. Мужества и здоровья защитникам.', kk: 'Есте сақтаймыз, мақтан тұтамыз. Қорғаушыларға денсаулық тілейміз.', en: 'We remember and we are proud. Health to all defenders.' } },
  father: { n: 'День отца', d: 'father', fx: 'gold', g: 'stars', ic: '🎩', c1: '#101a2e', c2: '#2f5d9b', h: { ru: 'С Днём отца!', kk: 'Әкелер күні құтты болсын!', en: 'Happy Father’s Day!' }, p: { ru: 'Приходите вместе: папа и сын, две стрижки в один день.', kk: 'Бірге келіңіздер: әке мен бала, бір күнде екі шаш қию.', en: 'Come together: father and son, two haircuts in one day.' } },
  capital: { n: 'День столицы', d: [['07-03', '07-07']], fx: 'confetti', g: 'flags', ic: '🏙', c1: '#062b3c', c2: '#0a8fb5', h: { ru: 'С Днём столицы!', kk: 'Астана күні құтты болсын!', en: 'Happy Capital Day!' }, p: { ru: 'Хорошего лета и отличного настроения.', kk: 'Жазыңыз жайлы, көңіліңіз көтеріңкі болсын.', en: 'Have a good summer and a great mood.' } },
  republic: { n: 'День Республики', d: [['10-20', '10-26']], fx: 'stars', g: 'flags', ic: '🇰🇿', c1: '#05303f', c2: '#00afca', h: { ru: 'С Днём Республики!', kk: 'Республика күні құтты болсын!', en: 'Happy Republic Day!' }, p: { ru: 'Мира и процветания нашей стране.', kk: 'Елімізге бейбітшілік пен өркендеу тілейміз.', en: 'Peace and prosperity to our country.' } },
  independence: { n: 'День Независимости', d: [['12-15', '12-16']], fx: 'snow', g: 'flags', ic: '🇰🇿', c1: '#042a38', c2: '#0095b0', h: { ru: 'С Днём Независимости!', kk: 'Тәуелсіздік күні құтты болсын!', en: 'Happy Independence Day!' }, p: { ru: 'Свободы, мира и гордости за нашу страну.', kk: 'Еліміз тәуелсіз, көгіміз ашық болсын.', en: 'Freedom, peace and pride in our country.' } },
  ait: { n: 'Айт', d: [], fx: 'gold', g: 'stars', ic: '🌙', c1: '#062b22', c2: '#0f7a5c', h: { ru: 'Айт қабыл болсын!', kk: 'Айт қабыл болсын!', en: 'Eid Mubarak!' }, p: { ru: 'Добра, мира и благополучия вашей семье.', kk: 'Отбасыңызға амандық, береке тілейміз.', en: 'Kindness, peace and well-being to your family.' } },
};
const ORDER = ['independence', 'nauryz', 'women', 'valentine', 'unity', 'victory', 'father', 'capital', 'republic', 'newyear'];
const FXN = { '': 'Без движения', snow: 'Снег', petals: 'Лепестки', tulips: 'Тюльпаны', hearts: 'Сердца', stars: 'Звёзды', confetti: 'Конфетти', leaves: 'Осенние листья', gold: 'Золотые искры' };
// День отца: третье воскресенье июня. Оформление стоит с четверга по воскресенье.
const inDays = (d, t) => { if (d === 'father') { const y = +t.slice(0, 4), a = 21 - new Date(Date.UTC(y, 5, 21)).getUTCDay(), k = n => `${y}-06-${String(n).padStart(2, '0')}`; return t >= k(a - 3) && t <= k(a); } const m = t.slice(5); return d.some(([a, b]) => m >= a && m <= b); };
function holKey() {
  const s = SITE(), h = s.hol; if (!h) { const m = nyMode(); return m === 'on' ? 'newyear' : m === 'off' ? '' : inDays(HOLI.newyear.d, todayA()) ? 'newyear' : ''; }
  if (h.m === 'off') return ''; if (h.m !== 'auto') return h.m; const t = todayA(), o = h.own || {};
  if (o.from && o.to && t >= o.from && t <= o.to) return 'own'; return ORDER.find(k => !(h.off || []).includes(k) && inDays(HOLI[k].d, t)) || '';
}
function hol() { const k = holKey(); if (!k) return null; if (k !== 'own') return { k, ...HOLI[k], ...((SITE().hol || {}).txt || {})[k] && holTxt(k) }; const o = (SITE().hol || {}).own || {}; return { k, n: '', fx: o.fx || '', g: 'stars', ic: o.ic || '🎉', c1: okC(o.c1) || '#141414', c2: okC(o.c2) || '#7a5a12', h: o.h, p: o.p }; }
const holTxt = k => { const t = SITE().hol.txt[k], o = {}; for (const f of ['h', 'p']) if (t[f] && Object.keys(t[f]).length) o[f] = { ...(HOLI[k][f] || {}), ...t[f] }; return o; };

/* ---------- Применение ---------- */
function dsnApply() {
  const s = SITE(), th = s.th || {}, H = hol(), a = okC(th.a), bg = okC(th.bg), h1 = okC(H && H.k !== 'newyear' ? H.c1 : th.h1), h2 = okC(H && H.k !== 'newyear' ? H.c2 : th.h2), root = document.documentElement; let c = '';
  const theme = bg ? (lumC(bg) < .3 ? 'dark' : 'light') : th.mode || ''; if (theme) root.dataset.theme = theme; else delete root.dataset.theme;
  const v = b => { const A = a || '#d4a017', o = [`--p:${fitC(A, b)}`]; if (a) o.push(`--g:${a}`, `--gd:linear-gradient(135deg,${mixC(a, '#ffffff', .5)},${a} 52%,${mixC(a, '#000000', .28)})`, `--bd:${mixC(a, b, .72)}`); return o; };
  if (a || bg) {
    const L = bg || '#fffdf8'; let r = v(L); if (bg) { const t = lumC(bg) > .3 ? '#0d0d0d' : '#f7f3ea'; r.push(`--bg:${bg}`, `--cd:${mixC(bg, '#ffffff', lumC(bg) > .3 ? .65 : .07)}`, `--tx:${t}`, `--mu:${fitC(mixC(t, bg, .38), bg)}`); if (!a) r.push(`--bd:${mixC(t, bg, .8)}`); }
    c += `:root,:root[data-theme]{${r.join(';')}}`; if (!bg) c += `@media(prefers-color-scheme:dark){:root:not([data-theme="light"]){${v('#0a0a0a').join(';')}}}:root[data-theme="dark"]{${v('#0a0a0a').join(';')}}`;
    if (a) c += `.btn:not(.s){background:var(--gd);color:${conC(a, '#140d00') >= conC(a, '#ffffff') ? '#140d00' : '#ffffff'}}.tag{background:${a};color:${conC(a, '#0d0d0d') >= 4.5 ? '#0d0d0d' : '#ffffff'}}`;
  }
  if (h1 && h2) { const d1 = conC(h1, '#ffffff') < 4 ? mixC(h1, '#000000', .55) : h1, d2 = conC(h2, '#ffffff') < 3 ? mixC(h2, '#000000', .3) : h2, g = `linear-gradient(135deg,${d1} 0%,${mixC(d1, d2, .45)} 55%,${d2} 100%)`; c += `:root,:root[data-theme]{--gr:${g}}header{background:var(--hero) 0 0/200px 200px,${g}}`; if (a || H) c += `header:after,nav:before{background:linear-gradient(90deg,${d2},${a || '#d4a017'},${d2})}`; }
  if (th.r != null && th.r !== 16) c += `.card,.svc,.hero,.nyb,.adv,.prm{border-radius:${+th.r}px}.btn{border-radius:${Math.min(22, +th.r)}px}`;
  if (FNT[th.font]) c += `header h1,.hero h2,.nyb b,.mpq,.mpf figcaption{font-family:${FNT[th.font]};font-style:normal${th.font === 'strict' ? ';text-transform:uppercase;letter-spacing:.04em' : ''}}`;
  if (th.pat === 0) c += 'body,#dr{background-image:none}'; if (th.sz && th.sz !== 100) c += `main,.fsc{zoom:${+th.sz / 100}}`;
  let e = $('#dsn'); if (!e) { e = document.createElement('style'); e.id = 'dsn'; document.head.appendChild(e); } if (e.textContent !== c) e.textContent = c;
  const b = $('header h1 .brd'), nm = s.brand || 'DIAMOND'; if (b && b.textContent !== nm) b.textContent = nm;
  tkr(s.bar);
}
// Бегущая строка под шапкой.
function tkr(b) {
  let e = $('#tkr'); if (!live(b) || !Object.keys(b.t || {}).length || /^(set|dev|dpw)$/.test(tab)) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('div'); e.id = 'tkr'; const m = $('#main'); m.parentNode.insertBefore(e, m); }
  const t = tx(b.t), h = b.act ? aWrap(b, 'tkb', t) : `<span class="tkb">${t}</span>`; if (e._h !== h) { e._h = h; e.innerHTML = h; }
}
/* ---------- Действия кнопок ---------- */
function actGo(k) { const c = CF(); if (k === 'wa') return void window.open('https://wa.me/' + dg(c.wa || '') + '?text=' + encodeURIComponent(tr('Здравствуйте! Хочу записаться в DIAMOND.')), '_blank', 'noopener'); if (k === 'tel') return void (location.href = 'tel:+' + dg(c.tel || c.wa || '')); if (k === 'kaspi') return payKaspi(); if (k === 'share') return inv(); if (/^(bot|svc|shop|mp|gal|rev|contact|me|about|help)$/.test(k)) go(k); }
const aWrap = (o, cls, inner) => o.act === 'url' ? (okUrl(o.url) ? `<a class="${cls}" target="_blank" rel="noopener noreferrer nofollow" href="${esc(okUrl(o.url))}">${inner}</a>` : '') : o.act && /^[a-z]+$/.test(o.act) ? `<button class="${cls}" onclick="actGo('${o.act}')">${inner}</button>` : '';
const till = o => o.to ? `<small class="mu">${{ ru: 'до ', kk: '', en: 'until ' }[LANG]}<span class="ut">${fD(o.to)}</span>${LANG === 'kk' ? ' дейін' : ''}</small>` : '';
/* ---------- Карточки ---------- */
const prmCard = p => `<div class="card prm">${okPic(p.im) ? `<img src="${p.im}" alt="">` : ''}<div class="prb">${p.pct && p.sc !== 'none' ? `<span class="pct">−${+p.pct}%</span>` : ''}<b class="prh">${tx(p.h)}</b>${Object.keys(p.p || {}).length ? `<p>${tx(p.p)}</p>` : ''}<div class="row">${till(p) || '<span></span>'}${p.act ? aWrap(p, 'btn', tx(p.bt, 'Подробнее')) : ''}</div></div></div>`;
const promos = () => (SITE().prm || []).filter(live), adsFor = pl => (SITE().ads || []).filter(a => live(a) && (a.pl === pl || a.pl === 'both'));
const adCard = a => { const im = okPic(a.im), t = Object.keys(a.h || {}).length || Object.keys(a.p || {}).length; return `<div class="adv${im ? ' im' : ''}"${im ? ` style="background-image:${t ? 'linear-gradient(0deg,rgba(0,0,0,.78),rgba(0,0,0,.05) 75%),' : ''}url(${im})"` : ''}><small class="adl">Реклама</small>${t ? `<div><b>${tx(a.h)}</b><span>${tx(a.p)}</span></div>` : ''}${a.act ? aWrap(a, 'btn', tx(a.bt, 'Подробнее')) : ''}</div>`; };
const adsHtml = pl => { const l = adsFor(pl); return l.length ? `<div class="advs">${l.map(adCard).join('')}</div>` : ''; };
const promoHtml = t => { const l = promos(); return l.length ? `${t || ''}<div class="prms">${l.map(prmCard).join('')}</div>` : ''; };
const btnHtml = () => { const l = (SITE().btn || []).filter(b => b.on && b.act && Object.keys(b.t || {}).length); return l.length ? `<div class="qbs">${l.map(b => aWrap(b, 'btn' + (b.st === 'line' ? ' s' : ''), (b.ic ? `<span class="ut">${esc(b.ic)}</span> ` : '') + tx(b.t))).join('')}</div>` : ''; };
const blkHtml = id => { const b = (SITE().blk || []).find(x => x.id === id); if (!b || !(Object.keys(b.h || {}).length || Object.keys(b.p || {}).length || b.im)) return ''; return `<div class="card blk">${okPic(b.im) ? `<img src="${b.im}" alt="" onclick="lbo([SITE().blk.find(x=>x.id=='${/^b[1-6]$/.test(id) ? id : ''}').im],0)">` : ''}${Object.keys(b.h || {}).length ? `<h3>${tx(b.h)}</h3>` : ''}${Object.keys(b.p || {}).length ? `<p>${tx(b.p)}</p>` : ''}${b.act ? aWrap(b, 'btn', tx(b.bt, 'Подробнее')) : ''}</div>`; };
/* ---------- Главная страница по разделам ---------- */
const SECN = { hero: 'Первый экран', promo: 'Акции', ads: 'Реклама', btn: 'Кнопки', svc: 'Услуги', shop: 'Магазин', works: 'Мои работы', rev: 'Отзывы клиентов', bonus: 'Бонус', mp: 'О мастере', contacts: 'Контакты' };
const SEC0 = [['hero', 1], ['promo', 1], ['ads', 1], ['btn', 1], ['svc', 0], ['shop', 0], ['works', 1], ['rev', 1], ['bonus', 1], ['mp', 0], ['contacts', 1]];
const secs = s => { const l = (s.sec && s.sec.length ? s.sec : SEC0).slice(), has = k => l.some(x => x[0] === k); for (const x of SEC0) if (!has(x[0])) l.push([x[0], 0]); for (const b of s.blk || []) if (!has(b.id)) l.push([b.id, 1]); return l.filter(x => SECN[x[0]] || (s.blk || []).some(b => b.id === x[0])); };
const hid = k => role === 'c' && (SITE().hide || []).includes(k);
const mName = (k, d) => tx((SITE().name || {})[k], d);
const HOMES = {
  hero: s => { const h = s.hero || {}, im = okPic(h.im); return `<div class="hero"${im ? ` style="background:linear-gradient(0deg,rgba(0,0,0,.72),rgba(0,0,0,.25)),url(${im}) center/cover"` : ''}><h2>${tx(h.h, 'Салон «DIAMOND»')}</h2><p>${tx(h.p, 'Профессиональные мужские стрижки. Борода, усы, брови и уход. Запись 24/7 через бота.')}</p>${aWrap(h.act ? h : { act: 'bot' }, 'btn', tx(h.bt, 'Записаться онлайн'))}</div>`; },
  promo: (s, t) => promoHtml(`<h3>${t}</h3>`), ads: () => adsHtml('home'), btn: () => btnHtml(),
  svc: (s, t) => { const l = S.slice(0, 4); return l.length ? `<h3>${t}</h3>${l.map(svcCard).join('')}<button class="btn s" onclick="go('svc')">Все услуги</button>` : ''; },
  shop: (s, t) => { const l = col('P').slice(0, 4); return l.length && !hid('shop') ? `<h3>${t}</h3><div class="shg">${l.map(p => prodCard(p, 1)).join('')}</div><button class="btn s" onclick="go('shop')">Все товары</button>` : ''; },
  works: (s, t) => { const g = gall(); return `<h3>${t}</h3><div class="gal">${g.slice(0, 9).map(gtile).join('')}</div>${g.length ? '' : '<div class="card mu">Фото работ скоро появятся.</div>'}<p><a href="#" onclick="go('gal');return false">Вся галерея →</a></p>`; },
  rev: (s, t) => { const pb = pubs().slice().reverse(), av = pb.length ? (pb.reduce((a, r) => a + r.stars, 0) / pb.length).toFixed(1) : ''; return `<div class="row"><h3 style="margin:16px 0 8px">${t}</h3>${av ? `<span style="color:var(--g);font-weight:700">★ ${av} · ${pb.length}</span>` : ''}</div>${pb.length ? `<div class="rvs">${pb.map(r => `<div class="rv"><div class="row"><b>${esc(r.name)}</b><span style="color:var(--g)">${stars(r.stars)}</span></div><p>${esc(r.text)}</p>${r.img ? `<div class="rvi" style="background:url(${r.img}) center/cover" onclick="lbr('${r.id}')"></div>` : ''}</div>`).join('')}</div>` : '<div class="card mu">Отзывов пока нет. Станьте первым!</div>'}<button class="btn s" style="margin-top:8px" onclick="go('rev')">Все отзывы и написать отзыв</button>`; },
  bonus: (s, t) => `<h3>${t}</h3><div class="card">🎁 От ${CF().after} визитов — скидка ${CF().pct}% на услуги и товары.</div>`,
  mp: (s, t) => { const c = mpC(), p = mpPh()[0]; return `<h3>${t}</h3><button class="card svc" onclick="go('mp')">${p ? `<img src="${p.im}" alt="" style="width:64px;height:64px;border-radius:50%;object-fit:cover;flex:none">` : `<i class="si">${ico('user', 24)}</i>`}<span><b>${esc(c.nm)}</b><small>${esc(c.tag)}</small></span></button>`; },
  contacts: (s, t) => `<h3>${t}</h3>${infoCard()}`,
};
const homeHtml = () => { const s = SITE(); return holBan() + secs(s).filter(x => x[1]).map(([k]) => HOMES[k] ? HOMES[k](s, tx((s.tit || {})[k], SECN[k])) : blkHtml(k)).join(''); };
/* ---------- Праздничный вид ---------- */
function holBan() {
  const H = hol(); if (!H) return ''; const own = ((SITE().hol || {}).txt || {})[H.k];
  if (H.k === 'newyear') { const b = nyBanner(1); return own && own.h && Object.keys(own.h).length ? b.replace(/<b>.*?<\/b>/, `<b>${tx(own.h)}</b>`).replace(/<span>.*?<\/span>/, x => own.p && Object.keys(own.p).length ? `<span>${tx(own.p)}</span>` : x) : b; }
  if (!H.h || !Object.keys(H.h).length) return ''; return `<div class="nyb" style="background:linear-gradient(135deg,${H.c1},${H.c2})"><i class="hic ut">${esc(H.ic)}</i><div><b>${tx(H.h)}</b><span>${tx(H.p)}</span></div></div>`;
}
const GAR = { hearts: '<svg viewBox="0 0 20 20"><path d="M10 17S2 12 2 7a4 4 0 0 1 8-1.500A4 4 0 0 1 18 7c0 5-8 10-8 10z"/></svg>', flowers: '<svg viewBox="0 0 20 20"><g><circle cx="10" cy="5" r="3.600"/><circle cx="14.800" cy="8.500" r="3.600"/><circle cx="13" cy="14" r="3.600"/><circle cx="7" cy="14" r="3.600"/><circle cx="5.200" cy="8.500" r="3.600"/></g><circle cx="10" cy="10" r="2.800" fill="#ffd24a"/></svg>', stars: '<svg viewBox="0 0 20 20"><path d="M10 1.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L10 15.100 4.700 18l1.100-6L1.400 7.800l6-.8z"/></svg>', flags: '<svg viewBox="0 0 20 20"><path d="M1 1h18L10 19z"/></svg>' };
const GCOL = { hearts: ['#ff5c8a', '#ffd1df', '#e0325f'], flowers: ['#ff8fb8', '#ffffff', '#c86dd7', '#ff6f61'], stars: ['#ffd24a', '#ffffff', '#ff5a5a'], flags: ['#00afca', '#fec50c', '#ffffff', '#ff6f61', '#3ddc84'] };
let FXR = null;
function fxStop() { if (FXR) { FXR.stop(); FXR = null; } }
function fxStart(kind) {
  if (FXR && FXR.kind === kind) return; fxStop(); if (!kind || calm()) return;
  const c = document.createElement('canvas'); c.id = 'snow'; document.body.appendChild(c); const x = c.getContext('2d'); if (!x) return c.remove(); let W, H, F = [], raf, last = 0;
  const em = { tulips: ['🌷'], hearts: ['❤'], stars: ['★'], leaves: ['🍂', '🍁'], gold: ['✦'] }[kind], cl = { petals: ['#ff9ec1', '#ffc4d8', '#f76d9c'], hearts: ['#ff5c8a', '#e0325f'], stars: ['#ffd24a', '#fff2b0'], confetti: ['#00afca', '#fec50c', '#ff6f61', '#3ddc84', '#8a5cf0'], gold: ['#e8b93a', '#ffe08a'] }[kind] || ['#fff'];
  const rs = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); const k = kind === 'snow' ? 16000 : kind === 'confetti' || kind === 'petals' ? 24000 : 34000, n = Math.min(90, Math.max(12, Math.round(W * H / k))); F = Array.from({ length: n }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, s: .35 + Math.random() * .9, d: Math.random() * 6.283, a: Math.random() * 6.283, c: cl[i % cl.length], e: em && em[i % em.length] })); };
  rs(); addEventListener('resize', rs); const dark = isDark();
  const loop = t => { raf = requestAnimationFrame(loop); if (document.hidden || t - last < 33) return; last = t; x.clearRect(0, 0, W, H); x.textAlign = 'center';
    for (const f of F) { f.y += f.s; f.d += .012; f.a += .02; f.x += Math.sin(f.d) * .5; if (f.y > H + 16) { f.y = -16; f.x = Math.random() * W; }
      if (kind === 'snow') { x.fillStyle = dark ? 'rgba(255,255,255,.88)' : 'rgba(110,170,215,.85)'; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill(); continue; }
      x.save(); x.translate(f.x, f.y); x.rotate(em ? Math.sin(f.a) * .4 : f.a); x.globalAlpha = .8; x.fillStyle = f.c;
      if (em) { x.font = `${8 + f.r * 4}px sans-serif`; x.fillText(f.e, 0, 0); } else if (kind === 'confetti') x.fillRect(-3, -1.6 * Math.abs(Math.cos(f.d * 3)) - .6, 7, 3.4); else { x.beginPath(); x.ellipse(0, 0, 3 + f.r, 1.6 + f.r * .5, 0, 0, 6.283); x.fill(); }
      x.restore(); } };
  raf = requestAnimationFrame(loop); FXR = { kind, stop() { cancelAnimationFrame(raf); removeEventListener('resize', rs); c.remove(); } };
}
function holApply() {
  dsnApply(); const H = hol(), h = $('header'), s = SITE().hol || {}, ny = !!H && H.k === 'newyear'; document.documentElement.classList.toggle('ny', !!H); document.documentElement.classList.toggle('hdy', !!H && !ny);
  let L = $('#lights'), ht = $('#hat'); const lamp = !!H && s.lamp !== 0, g = lamp ? (H.g || 'stars') : '';
  if (L && (!lamp || L.dataset.g !== g)) { L.remove(); L = null; } if (ht && (!H || ht.dataset.k !== H.k + H.ic)) { ht.remove(); ht = null; }
  if (H && h) {
    if (lamp) { if (!L) { L = document.createElement('div'); L.id = 'lights'; L.dataset.g = g; if (g !== 'lights') L.className = 'gar'; L.setAttribute('aria-hidden', 'true'); h.appendChild(L); } const n = Math.max(10, Math.floor(innerWidth / (g === 'lights' ? 38 : 30))); if (L.childElementCount !== n) L.innerHTML = g === 'lights' ? '<i></i>'.repeat(n) : Array.from({ length: n }, (_, i) => `<b style="fill:${GCOL[g][i % GCOL[g].length]};animation-delay:${i % 4 * .3}s">${GAR[g]}</b>`).join(''); }
    const h1 = h.querySelector('h1'); if (h1 && !ht) { ht = document.createElement('span'); ht.id = 'hat'; ht.dataset.k = H.k + H.ic; ht.className = ny ? 'hat' : 'hat hem ut'; if (ny) ht.innerHTML = HAT; else ht.textContent = H.ic; h1.appendChild(ht); }
  }
  if (H && s.fx !== 0 && ld('dm_snow', 1) != 0) fxStart(H.fx); else fxStop();
}
