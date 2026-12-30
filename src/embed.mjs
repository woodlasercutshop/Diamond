// Запросы со связанными таблицами: select=id,name,offers(price,sellers(name)), отбор orders.user_id=eq.…, !inner, число строк.
// Связи берутся из внешних ключей базы. Права на строки и столбцы проверяет база.
export async function relations(sql) {
  const R = new Map(), add = (a, b, r) => { const k = a + '>' + b; if (R.has(k)) R.set(k, null); else R.set(k, r); };
  for (const r of await sql`select c.conname n, a.relname a, b.relname b, (select array_agg(x.attname::text order by k.i) from unnest(c.conkey) with ordinality k(n, i) join pg_attribute x on x.attrelid = a.oid and x.attnum = k.n) ac,
    (select array_agg(x.attname::text order by k.i) from unnest(c.confkey) with ordinality k(n, i) join pg_attribute x on x.attrelid = b.oid and x.attnum = k.n) bc
    from pg_constraint c join pg_class a on a.oid = c.conrelid join pg_class b on b.oid = c.confrelid where c.contype = 'f' and a.relnamespace = 'public'::regnamespace and b.relnamespace = 'public'::regnamespace`) {
    add(r.a, r.b, { one: true, on: r.ac.map((x, i) => [x, r.bc[i]]) }); add(r.b, r.a, { one: false, on: r.bc.map((x, i) => [x, r.ac[i]]) });
  }
  return R;
}
export function parse(s, bad) {
  let i = 0;
  const level = d => {
    const o = []; if (d > 6) throw bad('select is too deep');
    for (;;) {
      const m = /^(?:([\w]+):)?(\*|\w+)(?:!(inner|left))?/.exec(s.slice(i)); if (!m) throw bad('failed to parse select'); i += m[0].length;
      if (s[i] === '(') { i++; const kids = level(d + 1); if (s[i] !== ')') throw bad('failed to parse select'); i++; o.push({ name: m[2], as: m[1] || m[2], inner: m[3] === 'inner', kids }); }
      else { if (m[3]) throw bad('failed to parse select'); o.push({ col: m[2], as: m[1] }); }
      if (s[i] !== ',') return o; i++;
    }
  };
  const o = level(0); if (i !== s.length) throw bad('failed to parse select'); return o;
}
/** Собирает один запрос. h: { T, R, id, col, cond, arg, bad } */
export function build(h, table, tree, filters) {
  let n = 0;
  const go = (t, a, nodes, fs, join) => {
    const cols = [], w = [...join];
    for (const [k, v] of fs) if (!k.includes('.')) w.push(h.cond(t, k, v, h.arg, a + '.'));
    const names = new Set(nodes.filter(x => x.kids).map(x => x.name));
    for (const [k] of fs) if (k.includes('.') && !names.has(k.split('.')[0])) throw h.bad(`'${k.split('.')[0]}' is not an embedded resource in this request`);
    for (const x of nodes) {
      if (!x.kids) { if (x.col === '*') for (const c of h.T.get(t)) cols.push([c, `${a}.${h.id(c)}`]); else cols.push([x.as || x.col, `${a}.${h.col(t, x.col)}`]); continue; }
      const r = h.R.get(t + '>' + x.name); if (!r) throw h.bad(`Could not find a relationship between '${t}' and '${x.name}'`);
      const b = 'e' + ++n, on = r.on.map(([p, q]) => `${b}.${h.id(q)} = ${a}.${h.id(p)}`), sub = fs.filter(f => f[0].startsWith(x.name + '.')).map(([k, v]) => [k.slice(x.name.length + 1), v]);
      const q = go(x.name, b, x.kids, sub, on);
      cols.push([x.as, r.one ? `(select ${q.json} from public.${h.id(x.name)} ${b}${q.where} limit 1)` : `(select coalesce(json_agg(${q.json}), '[]') from public.${h.id(x.name)} ${b}${q.where})`]);
      if (x.inner) w.push(`exists (select 1 from public.${h.id(x.name)} ${b}${q.where})`);
    }
    const parts = []; for (let i = 0; i < cols.length; i += 40) parts.push(`jsonb_build_object(${cols.slice(i, i + 40).map(([k, v]) => `'${k.replace(/'/g, "''")}', ${v}`).join(', ')})`);
    return { json: parts.join(' || ') || "'{}'::jsonb", where: w.length ? ' where ' + w.join(' and ') : '' };
  };
  return go(table, 't', tree, filters, []);
}
