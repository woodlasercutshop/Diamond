import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);

// ../build/src/server.mjs
import http from "node:http";
import fs3 from "node:fs";
import path from "node:path";
import crypto4 from "node:crypto";
import zlib from "node:zlib";
import { promisify as promisify2 } from "node:util";

// ../nm/node_modules/postgres/src/index.js
import os from "os";
import fs2 from "fs";

// ../nm/node_modules/postgres/src/errors.js
var PostgresError = class extends Error {
  constructor(x) {
    super(typeof x === "string" ? x : x && x.message);
    this.name = this.constructor.name;
    x && typeof x === "object" && Object.assign(this, x);
  }
  toJSON() {
    return { ...this, message: this.message };
  }
};
var Errors = {
  connection,
  postgres,
  generic,
  notSupported
};
function connection(code, options, host, port) {
  const address = options.path || host, error2 = Object.assign(
    new Error("write " + code + " " + (options.path || host + ":" + port)),
    { code, errno: code, address },
    options.path ? {} : { port }
  );
  Error.captureStackTrace(error2, connection);
  return error2;
}
function postgres(x) {
  const error2 = new PostgresError(x);
  Error.captureStackTrace(error2, postgres);
  return error2;
}
function generic(code, message) {
  const error2 = Object.assign(new Error(code + ": " + message), { code });
  Error.captureStackTrace(error2, generic);
  return error2;
}
function notSupported(x) {
  const error2 = Object.assign(new Error(x + " (B) is not supported"), { code: "MESSAGE_NOT_SUPPORTED", name: x });
  Error.captureStackTrace(error2, notSupported);
  return error2;
}
function queryError(error2, q, debug) {
  if (!error2 || typeof error2 !== "object")
    error2 = new Error(error2);
  if (!q || "query" in error2)
    return error2;
  const built = q.built;
  Object.defineProperties(error2, {
    query: { value: built ? built.text : q.strings[0], enumerable: !!debug, configurable: true, writable: true },
    parameters: { value: built ? built.values : [], enumerable: !!debug, configurable: true, writable: true },
    args: { value: q.args, enumerable: !!debug, configurable: true, writable: true },
    types: { value: built ? built.oids : [], enumerable: !!debug, configurable: true, writable: true }
  });
  return error2;
}

// ../nm/node_modules/postgres/src/types.js
var number = (x) => +x;
var bool = (x) => x === "t";
var json = (x) => JSON.parse(x);
var string = (x) => x instanceof Date ? serializeDate(x) : Array.isArray(x) ? serializeArray(x, string) : literal(x) ? JSON.stringify(x) : temporal(x) ? serializeTemporal(x) : "" + x;
var literal = (x) => x !== null && typeof x === "object" && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
var temporals = /* @__PURE__ */ new Map([
  ["Temporal.Instant", [1184, (x) => years(x.toString())]],
  ["Temporal.ZonedDateTime", [1184, (x) => years(x.toPlainDateTime().toString({ calendarName: "never" }) + x.offset)]],
  ["Temporal.PlainDateTime", [1114, (x) => years(x.toString({ calendarName: "never" }))]],
  ["Temporal.PlainDate", [1082, (x) => years(x.toString({ calendarName: "never" }))]],
  ["Temporal.PlainTime", [1083, (x) => x.toString()]],
  ["Temporal.Duration", [1186, (x) => x.sign < 0 ? x.negated().toString().replace(/[\d.]+/g, "-$&") : x.toString()]]
]);
var arrays = {
  16: 1e3,
  17: 1001,
  18: 1002,
  19: 1003,
  20: 1016,
  21: 1005,
  22: 1006,
  23: 1007,
  24: 1008,
  25: 1009,
  26: 1028,
  27: 1010,
  28: 1011,
  29: 1012,
  30: 1013,
  114: 199,
  142: 143,
  600: 1017,
  601: 1018,
  602: 1019,
  603: 1020,
  604: 1027,
  628: 629,
  650: 651,
  700: 1021,
  701: 1022,
  718: 719,
  774: 775,
  790: 791,
  829: 1040,
  869: 1041,
  1033: 1034,
  1042: 1014,
  1043: 1015,
  1082: 1182,
  1083: 1183,
  1114: 1115,
  1184: 1185,
  1186: 1187,
  1266: 1270,
  1560: 1561,
  1562: 1563,
  1700: 1231,
  1790: 2201,
  2202: 2207,
  2203: 2208,
  2204: 2209,
  2205: 2210,
  2206: 2211,
  2249: 2287,
  2275: 1263,
  2950: 2951,
  2970: 2949,
  3220: 3221,
  3614: 3643,
  3615: 3645,
  3734: 3735,
  3769: 3770,
  3802: 3807,
  3904: 3905,
  3906: 3907,
  3908: 3909,
  3910: 3911,
  3912: 3913,
  3926: 3927,
  4072: 4073,
  4089: 4090,
  4096: 4097,
  5038: 5039,
  5069: 271
};
var types = {
  string: { to: 25, from: null, serialize: string },
  number: { to: 0, from: [21, 23, 26, 700, 701], serialize: string, parse: number },
  json: { to: 114, from: [114, 3802], serialize: (x) => JSON.stringify(x), parse: json },
  boolean: { to: 16, from: [16], serialize: (x) => x === true ? "t" : "f", parse: bool },
  date: { to: 1184, from: [1082, 1114, 1184], serialize: serializeDate, parse: null },
  bytea: { to: 17, from: [17], serialize: (x) => "\\x" + Buffer.from(x).toString("hex"), parse: parseBytea }
};
function parseBytea(x) {
  if (x.startsWith("\\x"))
    return Buffer.from(x.slice(2), "hex");
  return Buffer.from(x.replace(
    /\\(?:\\|[0-3][0-7]{2})/g,
    (escape) => escape.length === 2 ? "\\" : String.fromCharCode(parseInt(escape.slice(1), 8))
  ), "latin1");
}
var dates = { 1082: parseDate, 1114: parseTimestamp, 1184: parseTimestamptz };
var elementsOf = { 1e3: 16, 1005: 21, 1007: 23, 1016: 20 };
var readers = {
  16: binaryArray((x, i) => x[i] === 1),
  21: binaryArray((x, i) => (x[i] << 24 | x[i + 1] << 16) >> 16),
  23: binaryArray((x, i) => x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3]),
  20: binaryArray((x, i) => x.readBigInt64BE(i).toString())
};
function bytes(x, i, end) {
  return Buffer.from(x.subarray(i, end));
}
function binaryArray(read2) {
  return function(x, i) {
    const dims = int32(x, i);
    if (dims === 0)
      return [];
    const sizes = new Array(dims);
    for (let d2 = 0; d2 < dims; d2++)
      sizes[d2] = int32(x, i + 12 + d2 * 8);
    let at = i + 12 + dims * 8;
    return level(0);
    function level(d2) {
      const n = sizes[d2], xs = new Array(n);
      if (d2 < dims - 1) {
        for (let k = 0; k < n; k++)
          xs[k] = level(d2 + 1);
        return xs;
      }
      for (let k = 0; k < n; k++) {
        const length = int32(x, at);
        at += 4;
        if (length === -1) {
          xs[k] = null;
        } else {
          xs[k] = read2(x, at);
          at += length;
        }
      }
      return xs;
    }
  };
}
function int32(x, i) {
  return x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3];
}
function integer(x, i, end) {
  const negative = x[i] === 45;
  let n = 0;
  for (negative && i++; i < end; i++)
    n = n * 10 + x[i] - 48;
  return negative ? -n : n;
}
function boolean(x, i) {
  return x[i] === 116;
}
var latin1 = typeof Buffer.prototype.latin1Slice === "function" ? (x, start2, end) => x.latin1Slice(start2, end) : (x, start2, end) => x.toString("latin1", start2, end);
function digits(x, i, n) {
  let v = 0;
  for (const end = i + n; i < end; i++) {
    const d2 = x[i] - 48;
    if (d2 < 0 || d2 > 9)
      return -1;
    v = v * 10 + d2;
  }
  return v;
}
function clock(x, i, end, zoned) {
  const year = digits(x, i, 4);
  if (year < 1e3 || x[i + 4] !== 45 || x[i + 7] !== 45)
    return NaN;
  const month = digits(x, i + 5, 2), day2 = digits(x, i + 8, 2);
  if (end - i === 10)
    return zoned || month < 1 || day2 < 1 ? NaN : Date.UTC(year, month - 1, day2);
  if (x[i + 10] !== 32 || x[i + 13] !== 58 || x[i + 16] !== 58)
    return NaN;
  const hour = digits(x, i + 11, 2), minute = digits(x, i + 14, 2), second = digits(x, i + 17, 2);
  let at = i + 19, ms = 0;
  if (x[at] === 46) {
    let scale = 100;
    for (at++; at < end && x[at] >= 48 && x[at] <= 57; at++) {
      ms += (x[at] - 48) * scale;
      scale = scale / 10 | 0;
    }
  }
  let offset = 0;
  if (zoned) {
    const sign = x[at];
    if (sign !== 43 && sign !== 45 || end - at !== 3 && (end - at !== 6 || x[at + 3] !== 58))
      return NaN;
    const h = digits(x, at + 1, 2), m = end - at === 6 ? digits(x, at + 4, 2) : 0;
    if (h < 0 || m < 0)
      return NaN;
    offset = h * 60 + m;
    sign === 45 && (offset = -offset);
    at = end;
  }
  if (at !== end || month < 1 || day2 < 1 || hour < 0 || minute < 0 || second < 0)
    return NaN;
  return Date.UTC(year, month - 1, day2, hour, minute, second, ms) - offset * 6e4;
}
function timestamptz(x, i, end) {
  const t2 = clock(x, i, end, true);
  return Number.isNaN(t2) ? parseTimestamptz(latin1(x, i, end)) : new Date(t2);
}
function utcStamp(x, i, end) {
  const t2 = clock(x, i, end, false);
  return Number.isNaN(t2) ? parseDate(latin1(x, i, end)) : new Date(t2);
}
var shaped = (is, serialize) => (x) => is(x) ? serialize(x) : string(x);
var shapedTypes = {
  ...types,
  boolean: { ...types.boolean, serialize: shaped((x) => typeof x === "boolean", types.boolean.serialize) },
  date: { ...types.date, serialize: shaped((x) => x instanceof Date || typeof x === "number", types.date.serialize) },
  bytea: { ...types.bytea, serialize: shaped((x) => x instanceof Uint8Array, types.bytea.serialize) }
};
function Types(options = {}) {
  const parsers = {}, serializers = {}, elements = {}, decoders = {}, undefinedValue = options.transform && options.transform.undefined;
  Object.entries(arrays).forEach(([oid, array]) => elements[array] = [+oid, +oid === 603 ? ";" : ","]);
  register(options.infer === false ? shapedTypes : types);
  Object.assign(parsers, dates);
  options.infer === false && (parsers[1114] = parseDate);
  const custom = Object.values(options.types || {}), named = custom.filter((x) => [x.to].concat(x.from || []).some((y) => typeof y === "string")), oids = {}, own3 = /* @__PURE__ */ new Set();
  register(custom.filter((x) => !named.includes(x)));
  custom.forEach((x) => [x.to].concat(x.from || []).forEach((oid) => own3.add(oid)));
  const keys = options.transform && options.transform.json && options.transform.column.to;
  keys && [114, 3802].forEach((oid) => own3.has(oid) || (serializers[oid] = renamed(serializers[oid], keys)));
  const bases = {};
  return {
    parser,
    decoder,
    known,
    unknown: unknown2,
    binary,
    serializer,
    load,
    infer,
    resolve,
    named: named.length > 0,
    plain: !custom.some((x) => x.serialize),
    parsers,
    serializers
  };
  function binary(oid) {
    if (own3.has(oid))
      return null;
    if (oid === 17)
      return parsers[17] === types.bytea.parse ? bytes : null;
    const element = elementsOf[oid];
    return element !== void 0 && !own3.has(element) && (element !== 20 || !(20 in parsers)) ? readers[element] : null;
  }
  function unknown2(oids2) {
    for (let i = 0; i < oids2.length; i++) {
      const oid = oids2[i];
      if (oid >= 16384 && !(oid in parsers) && !(oid in serializers) && !(oid in elements) && !(oid in bases))
        return true;
    }
    return false;
  }
  function known(oid) {
    return oid in serializers || oid in elements;
  }
  function resolve(type) {
    return typeof type === "string" ? oids[type] || 0 : type;
  }
  function decoder(oid, parse4) {
    return parse4 === number && (oid === 21 || oid === 23 || oid === 26) ? integer : parse4 === bool && oid === 16 ? boolean : parse4 === parseTimestamptz && oid === 1184 ? timestamptz : parse4 === parseDate && (oid === 1114 || oid === 1082) ? utcStamp : oid in decoders && decoders[oid].parse === parse4 ? decoders[oid].decode : null;
  }
  function register(xs) {
    Object.values(xs).forEach((x) => {
      const from = [].concat(x.from || []);
      x.parse && from.forEach((oid) => parsers[oid] = x.parse);
      x.parse && x.decode && from.forEach((oid) => decoders[oid] = x);
      if (x.serialize) {
        serializers[x.to] = x.serialize;
        from.forEach((oid) => serializers[oid] = x.serialize);
      }
    });
  }
  function parser(oid) {
    if (oid in parsers)
      return parsers[oid];
    if (oid in bases)
      return parsers[oid] = parser(bases[oid]);
    if (oid in elements) {
      const [element, delimiter] = elements[oid], parse4 = parser(element);
      return parsers[oid] = (x) => parseArray(x, parse4 === identity ? null : parse4, delimiter);
    }
    return identity;
  }
  function serializer(oid) {
    if (oid in serializers)
      return serializers[oid];
    if (oid in bases)
      return serializers[oid] = serializer(bases[oid]);
    if (oid in elements) {
      const [element, delimiter] = elements[oid], serialize = serializer(element);
      return serializers[oid] = (xs) => Array.isArray(xs) ? serializeArray(xs, serialize, delimiter, undefinedValue) : serialize(xs);
    }
    return string;
  }
  function load(run2) {
    return Promise.all([fetched(run2), named.length && names(run2)]);
  }
  async function names(run2) {
    const wanted = [...new Set(named.flatMap((x) => [x.to].concat(x.from || [])).filter((x) => typeof x === "string"))], list2 = wanted.map((x) => "'" + x.split(".").pop().replace(/'/g, "''") + "'").join(","), rows = await run2(
      "select t.oid::int, t.typarray::int as array, t.typdelim as delimiter, t.typname as name, n.nspname as schema, pg_catalog.pg_type_is_visible(t.oid) as visible from pg_catalog.pg_type t join pg_catalog.pg_namespace n on n.oid = t.typnamespace where t.typname in (" + list2 + ")"
    ), missing = [];
    wanted.forEach((x) => {
      const [schema, name] = x.includes(".") ? x.split(".") : [null, x], row = rows.find((r) => r.name === name && (schema ? r.schema === schema : r.visible));
      row ? (oids[x] = row.oid, row.array && !(row.array in elements) && (elements[row.array] = [row.oid, row.delimiter])) : missing.push(x);
    });
    if (missing.length) {
      throw Errors.generic("TYPE_NOT_FOUND", missing.length > 1 ? "The types " + missing.join(", ") + " do not exist" : "The type " + missing[0] + " does not exist");
    }
    register(named.map((x) => ({ ...x, to: resolve(x.to), from: [].concat(x.from || []).map(resolve) })));
    named.forEach((x) => [x.to].concat(x.from || []).forEach((y) => own3.add(resolve(y))));
  }
  function fetched(run2) {
    return run2(
      "select oid::int, typelem::int as element, typdelim as delimiter, typbasetype::int as base, typtype as kind from pg_catalog.pg_type where typtype = 'd' or (typcategory = 'A' and oid >= 16384)"
    ).then((rows) => rows.forEach(({ oid, element, delimiter, base, kind: kind2 }) => {
      if (oid in parsers || oid in serializers)
        return;
      kind2 === "d" ? bases[oid] = base : element && !(oid in elements) && (elements[oid] = [element, delimiter]);
    }));
  }
}
var identity = (x) => x;
identity.identity = true;
var Parameter = class {
  constructor(value2, type) {
    this.value = value2;
    this.type = type;
  }
};
function infer(x) {
  return x instanceof Parameter ? x.type : x instanceof Date ? 1184 : x instanceof Uint8Array ? 17 : temporal(x) ? temporals.get(x[Symbol.toStringTag])[0] : x === true || x === false ? 16 : typeof x === "bigint" ? 20 : Array.isArray(x) ? arrays[infer(x[0])] || 0 : 0;
}
function parseArray(x, parse4, delimiter = ",") {
  let i = x[0] === "[" ? x.indexOf("=") + 1 : 0, slash = 0;
  return level();
  function level() {
    const xs = [];
    i++;
    while (i < x.length && x[i] !== "}") {
      if (x[i] === "{") {
        xs.push(level());
      } else if (x[i] === '"') {
        let start2 = ++i, s = "", quote = x.indexOf('"', start2);
        if (slash !== -1 && slash < start2)
          slash = x.indexOf("\\", start2);
        while (slash !== -1 && slash < quote) {
          s += x.slice(start2, slash);
          start2 = slash + 1;
          if (quote === start2)
            quote = x.indexOf('"', start2 + 1);
          slash = x.indexOf("\\", start2 + 1);
        }
        if (quote === -1)
          break;
        s = s ? s + x.slice(start2, quote) : x.slice(start2, quote);
        i = quote + 1;
        xs.push(parse4 ? parse4(s) : s);
      } else {
        const start2 = i;
        while (x[i] !== delimiter && x[i] !== "}" && i < x.length)
          i++;
        const s = x.slice(start2, i);
        xs.push(s === "NULL" ? null : parse4 ? parse4(s) : s);
      }
      x[i] === delimiter && i++;
    }
    i++;
    return xs;
  }
}
function escapeArrayElement(s) {
  if (s.indexOf("\\") === -1 && s.indexOf('"') === -1)
    return '"' + s + '"';
  return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
}
function serializeArray(xs, serialize = string, delimiter = ",", undefinedValue) {
  const items = new Array(xs.length);
  for (let i = 0; i < items.length; i++) {
    let x = xs[i];
    const typed = x instanceof Parameter;
    typed && (x = x.value);
    x === void 0 && (x = undefinedValue);
    if (x === void 0)
      throw Errors.generic("UNDEFINED_VALUE", "Undefined values are not allowed");
    items[i] = Array.isArray(x) && !typed ? serializeArray(x, serialize, delimiter, undefinedValue) : x === null ? "NULL" : escapeArrayElement("" + serialize(x));
  }
  return "{" + items.join(delimiter) + "}";
}
function serializeDate(x) {
  if (x === Infinity || x === -Infinity)
    return x === Infinity ? "infinity" : "-infinity";
  if (temporal(x))
    return serializeTemporal(x);
  const date = x instanceof Date ? x : new Date(x), iso = date.toISOString(), year = date.getUTCFullYear();
  return year > 0 && year < 1e4 ? iso : String(year > 0 ? year : 1 - year).padStart(4, "0") + iso.slice(-20) + (year > 0 ? "" : " BC");
}
function temporal(x) {
  return x !== null && typeof x === "object" && temporals.has(x[Symbol.toStringTag]);
}
function serializeTemporal(x) {
  return temporals.get(x[Symbol.toStringTag])[1](x);
}
function years(iso) {
  const end = iso.indexOf("-", 1), year = +iso.slice(0, end);
  return year > 0 && year < 1e4 ? iso : String(year > 0 ? year : 1 - year).padStart(4, "0") + iso.slice(end) + (year > 0 ? "" : " BC");
}
var timestamp = /^(\d{4,})-(\d\d)-(\d\d)(?: (\d\d):(\d\d):(\d\d)(?:\.(\d+))?)?(?:([+-])(\d\d)(?::(\d\d))?(?::(\d\d))?)?( BC)?$/;
function parts(x) {
  const m = x.match(timestamp);
  if (!m)
    return null;
  const year = m[12] ? 1 - m[1] : +m[1], ms = m[7] ? +(m[7] + "00").slice(0, 3) : 0, offset = m[8] ? (m[8] === "-" ? -1 : 1) * ((m[9] * 60 + +(m[10] || 0)) * 60 + +(m[11] || 0)) * 1e3 : 0;
  return { year, month: m[2] - 1, day: +m[3], hour: +(m[4] || 0), minute: +(m[5] || 0), second: +(m[6] || 0), ms, offset };
}
function infinite(x) {
  return x === "infinity" ? Infinity : x === "-infinity" ? -Infinity : null;
}
function utc(x) {
  const date = new Date(Date.UTC(2e3, x.month, x.day, x.hour, x.minute, x.second, x.ms));
  date.setUTCFullYear(x.year);
  return date;
}
function plain(x) {
  const n = x.length;
  return x.charCodeAt(0) !== 48 && x.charCodeAt(n - 1) !== 67 && !(x.charCodeAt(n - 3) === 58 && x.charCodeAt(n - 6) === 58) && x.charCodeAt(0) !== 45 && x.charCodeAt(0) !== 105;
}
function parseTimestamptz(x) {
  if (plain(x))
    return new Date(x);
  const p2 = infinite(x) || parts(x);
  if (!p2)
    return new Date(x);
  if (typeof p2 === "number")
    return p2;
  const date = utc(p2);
  date.setTime(date.getTime() - p2.offset);
  return date;
}
function parseDate(x) {
  const p2 = infinite(x) || parts(x);
  return !p2 ? new Date(x) : typeof p2 === "number" ? p2 : utc(p2);
}
function parseTimestamp(x) {
  const p2 = infinite(x) || parts(x);
  if (!p2 || typeof p2 === "number")
    return p2 || new Date(x);
  if (p2.year >= 100)
    return new Date(p2.year, p2.month, p2.day, p2.hour, p2.minute, p2.second, p2.ms);
  const date = new Date(2e3, 0, 1);
  date.setFullYear(p2.year, p2.month, p2.day);
  date.setHours(p2.hour, p2.minute, p2.second, p2.ms);
  return date;
}
var toCamel = (x) => {
  let idx = x.indexOf("_", 1);
  if (idx === -1)
    return x;
  let str2 = "", start2 = 0;
  while (idx !== -1 && idx < x.length - 1) {
    str2 += x.slice(start2, idx) + x[idx + 1].toUpperCase();
    start2 = idx + 2;
    idx = x.indexOf("_", start2);
  }
  return str2 + x.slice(start2);
};
var toPascal = (x) => {
  if (!x)
    return "";
  const first = x[0].toUpperCase();
  let idx = x.indexOf("_", 1);
  if (idx === -1)
    return first + x.slice(1);
  let str2 = first, start2 = 1;
  while (idx !== -1 && idx < x.length - 1) {
    str2 += x.slice(start2, idx) + x[idx + 1].toUpperCase();
    start2 = idx + 2;
    idx = x.indexOf("_", start2);
  }
  return str2 + x.slice(start2);
};
var toKebab = (x) => x.replace(/_/g, "-");
var fromCamel = (x) => x.replace(/([A-Z])/g, "_$1").toLowerCase();
var fromPascal = (x) => (x.slice(0, 1) + x.slice(1).replace(/([A-Z])/g, "_$1")).toLowerCase();
var fromKebab = (x) => x.replace(/-/g, "_");
function renamed(serialize, fn) {
  return (x) => serialize(rename(x, fn));
}
function rename(x, fn) {
  if (Array.isArray(x))
    return x.map((x2) => rename(x2, fn));
  if (x === null || typeof x !== "object" || Object.getPrototypeOf(x) !== Object.prototype && Object.getPrototypeOf(x) !== null)
    return x;
  const out = {};
  for (const k in x)
    Object.hasOwn(x, k) && Object.defineProperty(out, fn(k), { value: rename(x[k], fn), enumerable: true, writable: true, configurable: true });
  return out;
}
function createJsonTransform(fn) {
  jsonTransform.keys = true;
  return jsonTransform;
  function jsonTransform(x, column2) {
    if (typeof x !== "object" || x === null || column2.type !== 114 && column2.type !== 3802)
      return x;
    if (Array.isArray(x))
      return x.map((v) => jsonTransform(v, column2));
    const out = {};
    for (const k in x) {
      if (Object.hasOwn(x, k)) {
        const key2 = fn(k), val = jsonTransform(x[k], column2);
        key2 === "__proto__" ? Object.defineProperty(out, key2, { value: val, enumerable: true, writable: true, configurable: true }) : out[key2] = val;
      }
    }
    return out;
  }
}
toCamel.column = { from: toCamel };
toCamel.value = { from: createJsonTransform(toCamel) };
fromCamel.column = { to: fromCamel };
var camel = { ...toCamel };
camel.column.to = fromCamel;
toPascal.column = { from: toPascal };
toPascal.value = { from: createJsonTransform(toPascal) };
fromPascal.column = { to: fromPascal };
var pascal = { ...toPascal };
pascal.column.to = fromPascal;
toKebab.column = { from: toKebab };
toKebab.value = { from: createJsonTransform(toKebab) };
fromKebab.column = { to: fromKebab };
var kebab = { ...toKebab };
kebab.column.to = fromKebab;

// ../nm/node_modules/postgres/src/build.js
var isQuery = /* @__PURE__ */ Symbol("query");
var NotTagged = class {
  then() {
    notTagged();
  }
  catch() {
    notTagged();
  }
  finally() {
    notTagged();
  }
};
var Identifier = class extends NotTagged {
  constructor(value2) {
    super();
    this.value = value2;
  }
};
var Join = class {
  constructor(separator, items) {
    this.separator = separator;
    this.items = items;
  }
};
var joinStrings = Object.assign(["", ""], { raw: ["", ""] });
var Builder = class extends NotTagged {
  constructor(first, rest2) {
    super();
    this.first = first;
    this.rest = rest2;
  }
};
function build(query2, options) {
  const values2 = [], oids = [], o = { transform: options.transform, infer: options.infer !== false, resolve: options.resolve, values: values2, oids, dynamic: !query2.tagged };
  const text3 = query2.tagged ? stringify(query2, o) : (query2.args.forEach((x) => value(x, o)), "" + query2.strings[0]);
  if (values2.length >= 65534)
    throw Errors.generic("MAX_PARAMETERS_EXCEEDED", "Max number of parameters (65534) exceeded");
  return { strings: query2.strings, dynamic: o.dynamic, text: text3, values: values2, oids };
}
function stringify(q, o) {
  let string2 = q.strings[0];
  for (let i = 1; i < q.strings.length; i++)
    string2 += part(string2, q.args[i - 1], o, q.strings[i]) + q.strings[i];
  return string2;
}
function part(before, x, o, after2 = "") {
  if (x instanceof Builder || x instanceof Identifier || isFragment(x) || Array.isArray(x) && isFragment(x[0]))
    o.dynamic = true;
  return isFragment(x) && x.strings === joinStrings ? joined(x.args[0], o, before, after2) : x instanceof Join ? joined(x, o, "", "") : x instanceof Builder ? helper(before, x, o) : isFragment(x) ? fragment(x, o) : x instanceof Identifier ? x.value : Array.isArray(x) && isFragment(x[0]) ? x.reduce((acc, x2) => acc + " " + fragment(x2, o), "") : value(x, o);
}
function joined(join2, o, before, after2) {
  let text3 = "";
  join2.items.forEach((item, i) => {
    i > 0 && (text3 = spaced(text3, fragment(join2.separator, o)));
    text3 = spaced(text3, part("", item, o));
  });
  before && text3 && !/\s$/.test(before) && !/^\s/.test(text3) && (text3 = " " + text3);
  after2 && text3 && !/^\s/.test(after2) && !/\s$/.test(text3) && (text3 = text3 + " ");
  return text3;
}
function spaced(a, b) {
  return a && b && !/\s$/.test(a) && !/^\s/.test(b) ? a + " " + b : a + b;
}
function isFragment(x) {
  return !!x && x[isQuery] === true;
}
function fragment(q, o) {
  return q.tagged ? stringify(q, o) : q.strings[0];
}
function value(x, o) {
  let v = x instanceof Parameter ? x.value : x;
  if (v === void 0) {
    v = o.transform.undefined;
    if (v === void 0)
      throw Errors.generic("UNDEFINED_VALUE", "Undefined values are not allowed");
    x instanceof Parameter || (x = v);
  }
  o.values.push(v);
  o.oids.push(x instanceof Parameter ? o.resolve(x.type) : o.infer ? infer(x) : 0);
  return "$" + o.values.length;
}
var builders = {
  values,
  in: (...xs) => {
    const x = values(...xs);
    return x === "()" ? "(null)" : x;
  },
  select,
  update,
  insert,
  call
};
function call(first, rest2, o) {
  if (first === null || typeof first !== "object" || Array.isArray(first) || isFragment(first))
    return select(first, rest2, o);
  return columns(first, rest2).map(
    (x) => escapeIdentifier(column(x, o)) + " => " + part("values", first[x], o)
  ).join(",");
}
var clauses = Object.assign(/* @__PURE__ */ Object.create(null), { in: "in", values: "values", select: "select", returning: "select", set: "update", distinct: "select" });
var stops = /* @__PURE__ */ new Set([
  "from",
  "where",
  "on",
  "to",
  "join",
  "group",
  "order",
  "by",
  "having",
  "limit",
  "offset",
  "union",
  "intersect",
  "except",
  "using",
  "with",
  "table",
  "grant",
  "revoke",
  "delete",
  "update",
  "conflict",
  "do",
  "nothing",
  "window",
  "over",
  "partition",
  "filter",
  "lateral",
  "cross",
  "inner",
  "left",
  "right",
  "full",
  "outer",
  "natural",
  "into"
]);
var operators = /* @__PURE__ */ new Set([
  "and",
  "or",
  "not",
  "is",
  "like",
  "ilike",
  "between",
  "case",
  "when",
  "then",
  "else",
  "exists",
  "in"
]);
var calls = /* @__PURE__ */ new Set(["left", "right", "filter", "over"]);
var compounds = Object.assign(/* @__PURE__ */ Object.create(null), { from: ["distinct"], to: ["similar"], group: ["within"], distinct: ["is", "not"] });
function helper(before, x, o) {
  const kind2 = context(before);
  return kind2 ? builders[kind2](x.first, x.rest, o) : identifiers(typeof x.first === "string" ? [x.first].concat(x.rest) : x.first, o);
}
function context(sql2) {
  const words = [];
  let i = sql2.length - 1, depth = 0, bare = true, ends = 0, expectInsert = false, cuts, cut, spans;
  const dashes = [];
  for (let j = sql2.indexOf("--"); j > -1; j = sql2.indexOf("--", j + 2))
    dashes.push(j);
  let dash = dashes.length - 1, eol = dash > -1 ? sql2.indexOf("\n", dashes[dash]) : -1;
  while (i >= 0) {
    const c2 = sql2[i];
    if ((c2 === "'" || c2 === "$") && (spans || (spans = quoted(sql2))).has(i)) {
      bare = false;
      i = spans.get(i) - 1;
    } else if (c2 === ")") {
      depth++;
      bare = false;
      i--;
    } else if (c2 === "(") {
      if (depth === 0) {
        const word2 = previous(sql2, i - 1);
        if (words.length === 0)
          return word2 === "in" || word2 === "values" ? word2 : word2 && !clauses[word2] && !stops.has(word2) && !operators.has(word2) ? "call" : "select";
        return "select";
      }
      depth--;
      i--;
    } else if (c2 === "'" || c2 === '"') {
      const end = i;
      bare = false;
      i--;
      while (i >= 0 && !(sql2[i] === c2 && sql2[i - 1] !== c2))
        sql2[i] === c2 ? i -= 2 : i--;
      i--;
      if (sql2[i] === ".")
        i--;
      else if (depth === 0 && c2 === '"' && sql2[end + 1] === "." && words.length)
        words[words.length - 1] = sql2.slice(i + 1, end + 1) + words[words.length - 1];
      else if (depth === 0 && c2 === '"')
        words.push(sql2.slice(i + 1, end + 1));
    } else if (isWord(c2)) {
      const end = i + 1;
      while (i >= 0 && (isWord(sql2[i]) || sql2[i] === "."))
        i--;
      const word2 = depth === 0 && sql2.slice(i + 1, end).toLowerCase();
      if (word2 && expectInsert)
        return word2 === "insert" ? "insert" : null;
      if (word2 && clauses[word2] && (word2 !== "in" || bare) && !compound(word2, sql2, i, end))
        return clauses[word2];
      if (word2 === "into") {
        if (words.length !== 1 && (words.length !== 3 || words[1] !== "as"))
          return null;
        expectInsert = true;
      }
      if (word2 === "insert" && !words.length)
        return "insert";
      if (word2 && bare && operators.has(word2))
        return null;
      if (word2 === "end")
        ends++;
      else if (word2 === "case" && !ends--)
        return null;
      if (word2 && !expectInsert && stops.has(word2) && !(calls.has(word2) && following(sql2, end) === "(") && !compound(word2, sql2, i, end))
        return null;
      word2 && words.push(word2);
      bare = false;
    } else if (c2 === "/" && sql2[i - 1] === "*") {
      i -= 2;
      for (let n = 1; i > 0 && n; )
        sql2[i] === "/" && sql2[i - 1] === "*" ? (n++, i -= 2) : sql2[i] === "*" && sql2[i - 1] === "/" ? (n--, i -= 2) : i--;
    } else if (c2 === "\n" && dash > -1) {
      if (dashes[dash] > i) {
        while (dashes[dash] > i)
          dash--;
        eol = dash > -1 ? sql2.indexOf("\n", dashes[dash]) : -1;
      }
      if (eol === i) {
        const start2 = sql2.lastIndexOf("\n", i - 1) + 1;
        if (cuts || /['"]|\*\//.test(sql2.slice(start2, i))) {
          cuts || (cuts = comments(sql2, i), cut = cuts.length - 1);
          while (cuts[cut] >= i)
            cut--;
          cuts[cut] >= start2 && (i = cuts[cut]);
        } else {
          i = sql2.indexOf("--", start2);
        }
      }
      i--;
    } else {
      /\s/.test(c2) || (bare = false);
      i--;
    }
  }
  return null;
}
function following(sql2, i) {
  while (i < sql2.length && /\s/.test(sql2[i]))
    i++;
  return sql2[i];
}
function quoted(sql2) {
  const xs = /* @__PURE__ */ new Map();
  if (/[eE]'|\$\D/.test(sql2))
    comments(sql2, sql2.length, xs);
  return xs;
}
var dollar = /\$(?:[A-Za-z_\x80-\uffff][\w\x80-\uffff]*)?\$/y;
function comments(sql2, end, spans) {
  const xs = [];
  for (let i = 0, c2, n, s, m; i < end; i++) {
    c2 = sql2.charCodeAt(i);
    if (c2 === 45 && sql2.charCodeAt(i + 1) === 45) {
      xs.push(i);
      i = sql2.indexOf("\n", i);
      i < 0 && (i = end);
    } else if (c2 === 39 && (sql2[i - 1] === "e" || sql2[i - 1] === "E") && !isWord(sql2[i - 2] || " ")) {
      for (s = i++; i < end && (sql2[i] !== "'" || sql2[i + 1] === "'"); i++)
        (sql2[i] === "\\" || sql2[i] === "'") && i++;
      spans && spans.set(i, s - 1);
    } else if (c2 === 36 && !isWord(sql2[i - 1] || " ") && (dollar.lastIndex = i, m = dollar.exec(sql2))) {
      s = i;
      i = sql2.indexOf(m[0], i + m[0].length);
      i < 0 ? i = end : (i += m[0].length - 1, spans && spans.set(i, s));
    } else if (c2 === 39 || c2 === 34) {
      i = sql2.indexOf(sql2[i], i + 1);
      i < 0 && (i = end);
    } else if (c2 === 47 && sql2.charCodeAt(i + 1) === 42) {
      for (n = 1, i += 2; n && i < end; i++)
        sql2.startsWith("/*", i) ? (n++, i++) : sql2.startsWith("*/", i) && (n--, i++);
      i--;
    }
  }
  return xs;
}
function isWord(x) {
  return x >= "a" ? x <= "z" || x >= "" : x >= "A" ? x <= "Z" || x === "_" : x >= "0" ? x <= "9" : x === "$";
}
function compound(word2, sql2, i, end) {
  const x = compounds[word2];
  return x && x.includes(previous(sql2, i)) || word2 === "with" && /^\s+time\s+zone\b/i.test(sql2.slice(end));
}
function previous(sql2, i) {
  while (i >= 0 && /\s/.test(sql2[i]))
    i--;
  if (sql2[i] === '"')
    return '"';
  const end = i + 1;
  while (i >= 0 && (isWord(sql2[i]) || sql2[i] === "."))
    i--;
  return sql2.slice(i + 1, end).toLowerCase();
}
function valuesBuilder(first, columns2, o) {
  return first.map(
    (row) => "(" + columns2.map((x) => part("values", row[x], o)).join(",") + ")"
  ).join(",");
}
function isRow(x) {
  return x !== null && typeof x === "object" && !isFragment(x) && !(x instanceof Date || x instanceof Uint8Array || x instanceof Parameter || temporal(x));
}
function values(first, rest2, o) {
  const rows = Array.isArray(first) && first.length > 0 && isRow(first[0]), picked = columns(rows ? first[0] : first, rest2);
  return valuesBuilder(rows ? first : [first], picked, o);
}
function update(first, rest2, o) {
  const picked = columns(first, rest2);
  picked.length || empty("update");
  return picked.map(
    (x) => escapeIdentifier(column(x, o)) + "=" + part("values", first[x], o)
  );
}
function insert(first, rest2, o) {
  if (Array.isArray(first) && !first.length && !rest2.length)
    empty("insert");
  if (Array.isArray(first) && first.every((x) => typeof x === "string"))
    return "(" + escapeIdentifiers(first.concat(rest2.flat()), o) + ")";
  const picked = columns(Array.isArray(first) ? first[0] || {} : first, rest2);
  picked.length || empty("insert");
  return "(" + escapeIdentifiers(picked, o) + ")values" + valuesBuilder(Array.isArray(first) ? first : [first], picked, o);
}
function columns(first, rest2) {
  return rest2.length ? rest2.flat() : Object.keys(first);
}
function empty(x) {
  throw Errors.generic("NO_COLUMNS", "The " + x + " helper got no columns");
}
function identifiers(first, o) {
  return Array.isArray(first) ? first.map((x) => member(x, o)).join(",") : member(first, o);
}
function member(x, o) {
  return isFragment(x) ? fragment(x, o) : x instanceof Identifier ? x.value : escapeIdentifier(column(x, o));
}
function select(first, rest2, o) {
  typeof first === "string" && (first = [first].concat(rest2));
  if (Array.isArray(first))
    return identifiers(first, o);
  return columns(first, rest2).map((x) => {
    const v = first[x];
    return (isFragment(v) ? fragment(v, o) : v instanceof Identifier ? v.value : value(v, o)) + " as " + escapeIdentifier(column(x, o));
  }).join(",");
}
function column(x, o) {
  return o.transform.column.to ? o.transform.column.to(x) : x;
}
function escapeIdentifiers(xs, o) {
  return xs.map((x) => escapeIdentifier(column(x, o))).join(",");
}
function escapeIdentifier(x) {
  return '"' + x.replace(/"/g, '""').replace(/\./g, '"."') + '"';
}
function notTagged() {
  throw Errors.generic("NOT_TAGGED_CALL", "Query not called as a tagged template literal");
}

// ../nm/node_modules/postgres/src/query.js
import util from "util";

// ../nm/node_modules/postgres/src/diagnostics.js
import dc from "diagnostics_channel";
var channels = {
  query: tracing("postgres:query"),
  connect: tracing("postgres:connect"),
  transaction: tracing("postgres:transaction"),
  pool: plain2("postgres:pool"),
  notice: plain2("postgres:notice")
};
var done = /* @__PURE__ */ Symbol("done");
var now = () => performance.now();
var userName = (options) => typeof options.user === "function" ? null : options.user;
function active(t2) {
  return !!t2 && (t2.hasSubscribers !== void 0 ? t2.hasSubscribers : t2.start.hasSubscribers || t2.end.hasSubscribers || t2.asyncStart.hasSubscribers || t2.asyncEnd.hasSubscribers || t2.error.hasSubscribers);
}
function listened(channel) {
  return !!channel && channel.hasSubscribers;
}
function start(t2, context4, fn) {
  return typeof t2.start.runStores === "function" ? t2.start.runStores(context4, run2) : (t2.start.publish(context4), run2());
  function run2() {
    try {
      return fn();
    } finally {
      t2.end.publish(context4);
    }
  }
}
function finish(t2, context4, error2, result) {
  if (context4[done])
    return;
  context4[done] = true;
  if (error2) {
    context4.error = error2;
    t2.error.publish(context4);
  } else {
    context4.result = result;
  }
  t2.asyncStart.publish(context4);
  t2.asyncEnd.publish(context4);
}
function tracing(name) {
  try {
    return typeof dc.tracingChannel === "function" ? dc.tracingChannel(name) : null;
  } catch (error2) {
    return null;
  }
}
function plain2(name) {
  try {
    return dc.channel(name);
  } catch (error2) {
    return null;
  }
}

// ../nm/node_modules/postgres/src/result.js
var Result = class extends Array {
  #count = null;
  #state = null;
  #command = null;
  #columns = null;
  #statement = null;
  get count() {
    return this.#count;
  }
  set count(x) {
    this.#count = x;
  }
  get state() {
    return this.#state;
  }
  set state(x) {
    this.#state = x;
  }
  get command() {
    return this.#command;
  }
  set command(x) {
    this.#command = x;
  }
  get columns() {
    return this.#columns;
  }
  set columns(x) {
    this.#columns = x;
  }
  get statement() {
    const x = this.#statement;
    return x && x.kind ? this.#statement = statement(x) : x;
  }
  set statement(x) {
    this.#statement = x;
  }
  static get [Symbol.species]() {
    return Array;
  }
};
function statement(item) {
  const x = item.statement;
  return {
    name: x ? x.name : "",
    string: x ? x.text : item.text || "",
    types: item.params || item.entry && item.entry.oids || x && x.oids || [],
    columns: item.columns || []
  };
}

// ../nm/node_modules/postgres/src/query.js
var noop = () => {
};
var CLOSE = {};
async function chained(error2) {
  await null;
  await null;
  error2 instanceof Error && Error.captureStackTrace(error2, chained);
  throw error2;
}
var Query = class _Query extends Promise {
  constructor(strings, args, handler, options = {}) {
    let resolve, reject;
    super((a, b) => {
      resolve = a;
      reject = b;
    });
    this.fulfil = resolve;
    this.fail = reject;
    this[isQuery] = true;
    this.tagged = Array.isArray(strings) && Array.isArray(strings.raw);
    this.strings = strings;
    this.args = args;
    this.handler = handler;
    this.options = options;
    this.untransformed = false;
    this.state = null;
    this.source = null;
    this.active = false;
    this.executed = false;
    this.settled = false;
    this.built = null;
    this.trace = null;
    this.aborts = null;
    this.timer = null;
    this.timedOut = false;
    this.alone = void 0;
    this.cost = void 0;
    this.wire = void 0;
    this.connection = void 0;
    this.onwrite = void 0;
    this.parts = void 0;
    this.isRaw = void 0;
    this.cursorFn = void 0;
    this.cursorRows = void 0;
    this.forEachFn = void 0;
    this.streaming = void 0;
    this.onlyDescribe = void 0;
    this.ownParsers = void 0;
    this.cancelled = void 0;
    this.aborted = void 0;
  }
  static get [Symbol.species]() {
    return Promise;
  }
  join(items) {
    const kept = [...items].filter((x) => x !== false && x !== null && x !== void 0), joined2 = new _Query(joinStrings, [new Join(this, kept)], this.handler);
    Object.defineProperty(joined2, "length", { value: kept.length });
    return joined2;
  }
  resolve(x) {
    this.timer && untime(this);
    this.aborts && this.aborts();
    this.active = false;
    this.settled = true;
    this.trace && traced(this, null, x);
    this.fulfil(x);
  }
  reject(x) {
    this.timer && untime(this);
    this.timedOut && x && timedOut(x) && (x = late(this, x));
    this.aborts && this.aborts();
    this.active = false;
    this.settled = true;
    this.trace && traced(this, x);
    this.fail(x);
  }
  get statement() {
    return this.source && statement(this.source);
  }
  build() {
    return this.built || (this.built = build(this, this.handler.options));
  }
  get text() {
    return this.build().text;
  }
  get parameters() {
    return this.build().values;
  }
  [util.inspect.custom](depth, options, inspect) {
    if (!this.handler.debug)
      return "Query {}";
    let x;
    try {
      x = this.build();
    } catch (error2) {
      return "Query { " + error2.message + " }";
    }
    return "Query " + inspect({ text: x.text, parameters: x.values }, options);
  }
  cancel() {
    return this.handler.cancel ? this.handler.cancel(this) : Promise.resolve();
  }
  signal(signal) {
    if (!signal || this.settled)
      return this;
    this.aborts && this.aborts();
    if (signal.aborted)
      return this.cancel().catch(noop), this;
    const abort = () => this.cancel().catch(noop);
    signal.addEventListener("abort", abort, { once: true });
    this.aborts = () => (this.aborts = null, signal.removeEventListener("abort", abort));
    return this;
  }
  transform(transform) {
    this.untransformed = transform === false;
    return this;
  }
  simple() {
    this.options.simple = true;
    this.options.prepare = false;
    return this;
  }
  async readable() {
    this.simple();
    this.streaming = true;
    return this;
  }
  async writable() {
    this.simple();
    this.streaming = true;
    return this;
  }
  cursor(rows = 1, fn) {
    this.options.simple = false;
    if (typeof rows === "function") {
      fn = rows;
      rows = 1;
    }
    this.cursorRows = rows;
    if (typeof fn === "function")
      return this.cursorFn = fn, this;
    let prev, error2 = null, closed = false;
    return {
      [Symbol.asyncIterator]: () => ({
        next: () => {
          if (error2) {
            const x = error2;
            error2 = null;
            return chained(x);
          }
          if (this.executed && !this.active)
            return { done: true };
          prev && prev();
          let waiting = true;
          const promise = new Promise((resolve, reject) => {
            this.cursorFn = (value2) => {
              waiting = false;
              resolve({ value: value2, done: false });
              return closed ? CLOSE : new Promise((r) => prev = r);
            };
            this.fulfil = () => resolve({ done: true });
            this.fail = (x) => waiting ? reject(x) : error2 = x;
          });
          this.execute();
          return promise.then(void 0, chained);
        },
        return() {
          closed = true;
          prev && prev(CLOSE);
          return { done: true };
        }
      })
    };
  }
  describe() {
    this.options.simple = false;
    this.onlyDescribe = this.options.prepare = true;
    return this;
  }
  stream() {
    throw new Error(".stream has been renamed to .forEach");
  }
  forEach(fn) {
    this.forEachFn = fn;
    this.handle();
    return this;
  }
  raw() {
    this.isRaw = true;
    return this;
  }
  values() {
    this.isRaw = "values";
    return this;
  }
  parsers(parsers) {
    this.ownParsers = parsers || null;
    return this;
  }
  handle() {
    if (this.executed)
      return;
    this.executed = true;
    queueMicrotask(() => this.run());
  }
  run() {
    active(channels.query) ? start(channels.query, this.trace = context2(this), () => this.handler(this)) : this.handler(this);
  }
  execute() {
    this.handle();
    return this;
  }
  then(fulfilled, rejected) {
    this.handle();
    return super.then(fulfilled, (error2) => chained(error2).then(fulfilled, rejected));
  }
  watch(fulfilled, rejected) {
    this.handle();
    return super.then(fulfilled, rejected);
  }
  catch(rejected) {
    this.handle();
    return super.catch(rejected);
  }
  finally(fn) {
    this.handle();
    return super.finally(fn);
  }
};
function untime(q) {
  q.handler.options.timers.clearTimeout(q.timer);
  q.timer = null;
}
function timedOut(x) {
  return x.code === "57014" || x.code === "CONNECTION_DESTROYED" && !!x.cause && x.cause.code === "CANCEL_UNANSWERED";
}
function late(q, error2) {
  const x = Errors.generic("QUERY_TIMEOUT", "The query did not finish within query_timeout (" + q.handler.options.query_timeout + " seconds)");
  x.cause = error2.code === "CONNECTION_DESTROYED" ? error2.cause : error2;
  return queryError(x, q, q.handler.debug);
}
function context2(q) {
  const options = q.handler.options || {};
  let text3 = null;
  if (q.strings.length) {
    try {
      text3 = q.text;
    } catch (error2) {
      text3 = null;
    }
  }
  return {
    query: text3,
    parameters: void 0,
    database: options.database,
    user: userName(options),
    host: null,
    port: null,
    connection: null,
    statement: null,
    command: null,
    count: null,
    queued: now(),
    sent: null,
    firstByte: null,
    complete: null
  };
}
function traced(q, error2, result) {
  const x = q.trace;
  q.trace = null;
  x.complete = now();
  if (result && typeof result === "object" && "command" in result) {
    x.command = result.command;
    x.count = result.count;
  }
  finish(channels.query, x, error2, result);
}

// ../nm/node_modules/postgres/src/startup.js
import crypto from "crypto";
import fs from "fs";

// ../nm/node_modules/postgres/src/protocol.js
var Out = class {
  constructor(size) {
    this.size = size;
    this.b = Buffer.allocUnsafe(size);
    this.length = 0;
    this.at = 0;
  }
  type(x) {
    this.fit(5);
    const i = this.at = this.length;
    this.b[i] = x;
    this.length = i + 5;
    return this;
  }
  untyped() {
    this.fit(4);
    this.at = this.length;
    this.length += 4;
    return this;
  }
  end() {
    const v = this.length - this.at - 1, i = this.at + 1, b = this.b;
    b[i] = v >>> 24;
    b[i + 1] = v >>> 16;
    b[i + 2] = v >>> 8;
    b[i + 3] = v;
    return this;
  }
  endUntyped() {
    const v = this.length - this.at, i = this.at, b = this.b;
    b[i] = v >>> 24;
    b[i + 1] = v >>> 16;
    b[i + 2] = v >>> 8;
    b[i + 3] = v;
    return this;
  }
  str(x) {
    this.fit(x.length * 3 + 1);
    const i = this.length + this.b.write(x, this.length);
    this.b[i] = 0;
    this.length = i + 1;
    return this;
  }
  bytes(x) {
    if (typeof x === "string") {
      this.fit(x.length * 3);
      this.length += this.b.write(x, this.length);
    } else {
      this.fit(x.length);
      this.b.set(x, this.length);
      this.length += x.length;
    }
    return this;
  }
  value(x) {
    if (x === null || x === void 0)
      return this.i32(-1);
    this.fit(4);
    const n = this.length;
    this.length = n + 4;
    this.bytes(x);
    const v = this.length - n - 4, b = this.b;
    b[n] = v >>> 24;
    b[n + 1] = v >>> 16;
    b[n + 2] = v >>> 8;
    b[n + 3] = v;
    return this;
  }
  u8(x) {
    this.fit(1);
    this.b[this.length++] = x;
    return this;
  }
  i16(x) {
    this.fit(2);
    const i = this.length, b = this.b;
    b[i] = x >>> 8;
    b[i + 1] = x;
    this.length = i + 2;
    return this;
  }
  u16(x) {
    this.fit(2);
    const i = this.length, b = this.b;
    b[i] = x >>> 8;
    b[i + 1] = x;
    this.length = i + 2;
    return this;
  }
  i32(x) {
    this.fit(4);
    const i = this.length, b = this.b;
    b[i] = x >>> 24;
    b[i + 1] = x >>> 16;
    b[i + 2] = x >>> 8;
    b[i + 3] = x;
    this.length = i + 4;
    return this;
  }
  truncate(n) {
    this.length = n;
    return this;
  }
  take() {
    const i = this.length, out = i < 4096 ? Buffer.from(this.b.subarray(0, i)) : this.b.subarray(0, i);
    i >= 4096 && (this.b = Buffer.allocUnsafe(this.size));
    this.length = this.at = 0;
    return out;
  }
  fit(n) {
    if (this.b.length - this.length >= n)
      return;
    const prev = this.b;
    this.b = Buffer.allocUnsafe(Math.max(this.size, prev.length * 2, this.length + n));
    prev.copy(this.b, 0, 0, this.length);
  }
};
function Writer(size = 16384) {
  return new Out(size);
}
var own = Writer(1024);
var S = 83;
var H = 72;
var X = 88;
var c = 99;
var Q = 81;
var p = 112;
var d = 100;
var f = 102;
var D = 68;
var C = 67;
var E = 69;
var P = 80;
var B = 66;
var sync = (w) => w.type(S).end();
var flush = (w) => w.type(H).end();
var terminate = (w) => w.type(X).end();
var copyDone = (w) => w.type(c).end();
var sslRequest = (w) => w.untyped().i32(80877103).endUntyped();
var query = (w, text3) => w.type(Q).str(text3).end();
var password = (w, x) => w.type(p).str(x).end();
var saslResponse = (w, x) => w.type(p).bytes(x).end();
var copyData = (w, x) => w.type(d).bytes(x).end();
var copyFail = (w, x) => w.type(f).str(x).end();
var describe = (w, kind2, name) => w.type(D).u8(kind2.charCodeAt(0)).str(name).end();
var close = (w, kind2, name) => w.type(C).u8(kind2.charCodeAt(0)).str(name).end();
var execute = (w, portal, rows = 0) => w.type(E).str(portal).i32(rows).end();
var cancel = (w, pid, secret) => w.untyped().i32(80877102).i32(pid).i32(secret).endUntyped();
var Sync = one(sync);
var Flush = one(flush);
var Terminate = one(terminate);
var CopyDone = one(copyDone);
var SSLRequest = one(sslRequest);
var Query2 = one(query);
var Password = one(password);
var SASLResponse = one(saslResponse);
var CopyData = one(copyData);
var CopyFail = one(copyFail);
var Describe = one(describe);
var Close = one(close);
var Execute = one(execute);
var Cancel = one(cancel);
var Startup = one(startup);
var SASL = one(sasl);
var Parse = one(parse);
var Bind = one(bind);
var Run = one(run);
function one(fn) {
  return (...xs) => {
    try {
      fn(own, ...xs);
    } catch (error2) {
      own.truncate(0);
      throw error2;
    }
    return own.take();
  };
}
function startup(w, parameters) {
  w.untyped().i32(196608);
  for (const k in parameters)
    parameters[k] && w.str(unbroken(k, k)).str(unbroken(k, "" + parameters[k]));
  return w.u8(0).endUntyped();
}
function unbroken(k, x) {
  if (x.indexOf("\0") !== -1)
    throw Object.assign(new Error("The connection parameter " + k + " contains a NUL character"), { code: "NUL_CHARACTER" });
  return x;
}
function sasl(w, mechanism, initial) {
  return w.type(p).str(mechanism).i32(Buffer.byteLength(initial)).bytes(initial).end();
}
function parse(w, name, text3, oids = []) {
  w.type(P).str(name).str(text3).u16(oids.length);
  for (let j = 0; j < oids.length; j++)
    w.i32(oids[j] | 0);
  return w.end();
}
function bind(w, portal, name, values2 = [], formats = [], resultFormats = []) {
  w.type(B).str(portal).str(name).i16(formats.length);
  for (let j = 0; j < formats.length; j++)
    w.i16(formats[j]);
  w.u16(values2.length);
  for (let j = 0; j < values2.length; j++)
    w.value(values2[j]);
  w.i16(resultFormats.length);
  for (let j = 0; j < resultFormats.length; j++)
    w.i16(resultFormats[j]);
  return w.end();
}
function run(w, portal, name, values2, rows, flushing, formats) {
  bind(w, portal, name, values2, void 0, formats || void 0);
  execute(w, portal, rows);
  return flushing ? flush(w) : sync(w);
}
var largest = 1073741824;
var long = /* @__PURE__ */ new Set([68, 84, 116, 100, 69, 78, 65, 86]);
function Frames(onframe, shared = false, onerror = null) {
  const chunks = [], owned = /* @__PURE__ */ new WeakSet();
  let data = null, owning = false, at = 0, part2 = null, filled = 0, paused = false, running = false, broken = false;
  return {
    push(x) {
      if (broken)
        return;
      chunks.push(shared && (paused || owning) ? own3(x) : x);
      run2();
    },
    paused() {
      return paused;
    },
    owns(x) {
      return !shared || owned.has(x);
    },
    own(x) {
      owning = x;
      x && settle();
    },
    pause() {
      paused = true;
      settle();
    },
    resume() {
      paused = false;
      run2();
    }
  };
  function own3(x) {
    const copy2 = Buffer.from(x);
    owned.add(copy2);
    return copy2;
  }
  function settle() {
    if (!shared)
      return;
    data && at < data.length && !owned.has(data) && (data = own3(data.subarray(at)), at = 0);
    for (let i = 0; i < chunks.length; i++)
      owned.has(chunks[i]) || (chunks[i] = own3(chunks[i]));
  }
  function run2() {
    if (running)
      return;
    running = true;
    try {
      while (true) {
        if (broken || paused || !(data && at < data.length || next()))
          break;
        part2 ? fill() : frame2();
      }
    } finally {
      running = false;
    }
  }
  function invalid(type, length) {
    if (length >= 4 && (length <= 3e4 || length <= largest && long.has(type)))
      return false;
    broken = true;
    chunks.length = 0;
    data = part2 = null;
    at = filled = 0;
    const error2 = Object.assign(new Error("The server sent a " + String.fromCharCode(type) + " message with an invalid length (" + length + ")"), { code: "PROTOCOL_ERROR" });
    onerror && onerror(error2);
    return true;
  }
  function next() {
    data = chunks.shift() || null;
    at = 0;
    return data !== null;
  }
  function frame2() {
    const left = data.length - at;
    if (left < 5)
      return start2(5);
    const length = data[at + 1] << 24 | data[at + 2] << 16 | data[at + 3] << 8 | data[at + 4];
    if (invalid(data[at], length))
      return;
    const end = at + 1 + length;
    if (end > data.length)
      return start2(end - at);
    const begin = at;
    at = end;
    onframe(data[begin], data, begin, end);
  }
  function start2(length) {
    part2 = Buffer.allocUnsafe(length);
    shared && owned.add(part2);
    filled = data.copy(part2, 0, at);
    at = data.length;
  }
  function fill() {
    const n = data.copy(part2, filled, at, at + part2.length - filled);
    filled += n;
    at += n;
    if (filled < part2.length)
      return;
    if (part2.length === 5) {
      const head = part2, length = head.readInt32BE(1);
      if (invalid(head[0], length))
        return;
      part2 = Buffer.allocUnsafe(1 + length);
      shared && owned.add(part2);
      filled = head.copy(part2);
      return filled === part2.length && done2();
    }
    done2();
  }
  function done2() {
    const x = part2;
    part2 = null;
    onframe(x[0], x, 0, x.length);
  }
}
var errorFields = {
  83: "severity_local",
  86: "severity",
  67: "code",
  77: "message",
  68: "detail",
  72: "hint",
  80: "position",
  112: "internal_position",
  113: "internal_query",
  87: "where",
  115: "schema_name",
  116: "table_name",
  99: "column_name",
  100: "data_type_name",
  110: "constraint_name",
  70: "file",
  76: "line",
  82: "routine"
};
function error(x, start2, end) {
  const fields = {};
  for (let i = start2 + 5; i < end - 1; ) {
    const zero = x.indexOf(0, i + 1), stop2 = zero === -1 || zero > end ? end : zero;
    fields[errorFields[x[i]] || String.fromCharCode(x[i])] = x.toString("utf8", i + 1, stop2);
    i = stop2 + 1;
  }
  fields.severity || (fields.severity = fields.severity_local);
  return fields;
}
var text = typeof Buffer.prototype.utf8Slice === "function" ? (x, start2, end) => x.utf8Slice(start2, end) : (x, start2, end) => x.toString("utf8", start2, end);
var u32 = (x, i) => (x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3]) >>> 0;
var u16 = (x, i) => x[i] << 8 | x[i + 1];
var field = (name, table, number2, type) => ({ name, table, number: number2, type });
function rowDescription(x, start2, end, make = field) {
  const columns2 = new Array(x[start2 + 5] << 8 | x[start2 + 6]);
  for (let i = start2 + 7, j = 0; j < columns2.length; j++) {
    let zero = i;
    while (zero < end && x[zero] !== 0)
      zero++;
    if (zero + 19 > end)
      throw malformed("T");
    columns2[j] = make(text(x, i, zero), u32(x, zero + 1), u16(x, zero + 5), u32(x, zero + 7));
    i = zero + 19;
  }
  return columns2;
}
function malformed(type) {
  return Object.assign(new Error("The server sent a malformed " + type + " message"), { code: "PROTOCOL_ERROR" });
}
function parameterDescription(x, start2) {
  const oids = new Array(x.readUInt16BE(start2 + 5));
  for (let j = 0; j < oids.length; j++)
    oids[j] = x.readUInt32BE(start2 + 7 + j * 4);
  return oids;
}
function digits2(x, start2, end) {
  let n = 0;
  for (let i = start2; i < end; i++)
    n = n * 10 + x[i] - 48;
  return n;
}
function word(x, start2, end) {
  if (end - start2 !== 6 || x[start2 + 2] !== 76 && x[start2 + 2] !== 83 && x[start2 + 2] !== 68)
    return text(x, start2, end);
  const a = x[start2], b = x[start2 + 1], c2 = x[start2 + 2], d2 = x[start2 + 3], e = x[start2 + 4], f2 = x[start2 + 5];
  return a === 83 && b === 69 && c2 === 76 && d2 === 69 && e === 67 && f2 === 84 ? "SELECT" : a === 73 && b === 78 && c2 === 83 && d2 === 69 && e === 82 && f2 === 84 ? "INSERT" : a === 85 && b === 80 && c2 === 68 && d2 === 65 && e === 84 && f2 === 69 ? "UPDATE" : a === 68 && b === 69 && c2 === 76 && d2 === 69 && e === 84 && f2 === 69 ? "DELETE" : text(x, start2, end);
}
function commandComplete(x, start2, end) {
  const first = start2 + 5;
  let e = end - 1, count = null;
  while (true) {
    let s = e - 1;
    while (s >= first && x[s] >= 48 && x[s] <= 57)
      s--;
    if (s === e - 1 || s < first || x[s] !== 32)
      break;
    count === null && (count = e - s > 16 ? +text(x, s + 1, e) : digits2(x, s + 1, e));
    e = s;
  }
  return { command: word(x, first, e), count };
}
function readyForQuery(x, start2) {
  return String.fromCharCode(x[start2 + 5]);
}
function notification(x, start2) {
  const zero = x.indexOf(0, start2 + 9);
  return {
    pid: x.readInt32BE(start2 + 5),
    channel: x.toString("utf8", start2 + 9, zero),
    payload: x.toString("utf8", zero + 1, x.indexOf(0, zero + 1))
  };
}
function parameterStatus(x, start2) {
  const zero = x.indexOf(0, start2 + 5);
  return [x.toString("utf8", start2 + 5, zero), x.toString("utf8", zero + 1, x.indexOf(0, zero + 1))];
}
function backendKeyData(x, start2) {
  return { pid: x.readInt32BE(start2 + 5), secret: x.readInt32BE(start2 + 9) };
}

// ../nm/node_modules/postgres/src/socket.js
import net from "net";
import tls from "tls";
var noop2 = () => {
};
var agent = globalThis.navigator && globalThis.navigator.userAgent || "";
var workers = agent.startsWith("Cloudflare-Workers");
var deno = /^Deno\/(\d+)\.(\d+)/.exec(agent || "");
var onreadSafe = !agent || agent.startsWith("Node.js") || agent.startsWith("Bun") || !!deno && deno[1] * 1e3 + +deno[2] >= 2008;
var node = !agent || agent.startsWith("Node.js");
var contexts = /* @__PURE__ */ new WeakMap();
async function Socket(options, host, port, track = noop2) {
  const raw2 = options.socket ? await options.socket(options, host, port) : await connect(options, host, port, track);
  return wrap(raw2, host);
}
function secureOptions(ssl) {
  return ssl === "require" || ssl === "allow" || ssl === "prefer" ? workers ? {} : { rejectUnauthorized: false } : typeof ssl === "object" ? context3(ssl) : {};
}
function context3(ssl) {
  if (!node || ssl.secureContext || !ssl.ca)
    return ssl;
  const values2 = { ...ssl };
  let last = contexts.get(ssl);
  last && same(values2, last.values) || contexts.set(ssl, last = { values: values2, secureContext: tls.createSecureContext(values2) });
  return { ...values2, secureContext: last.secureContext };
}
function same(a, b) {
  return [...Object.keys(a), ...Object.keys(b)].every((k) => a[k] === b[k]);
}
var secured = (options) => !!options.ssl && options.ssl !== "disable";
var direct = (options) => secured(options) && options.sslnegotiation === "direct";
function connect(options, host, port, track) {
  return new Promise((resolve, reject) => {
    const tlsNow = direct(options), plain3 = !secured(options), reads = (plain3 || tlsNow) && onreadSafe && options.onread !== false && {
      buffer: Buffer.allocUnsafe(65536),
      callback: (n, b) => socket.ondata(b.subarray(0, n))
    }, target = options.path ? { path: options.path } : { port, host }, socket = tlsNow ? tls.connect({
      ...target,
      servername: net.isIP(host || "") || options.path ? void 0 : host,
      ...secureOptions(options.ssl),
      ALPNProtocols: ["postgresql"],
      ...reads ? { onread: reads } : {}
    }) : net.connect({ ...target, ...reads ? { onread: reads } : {} });
    track(socket);
    socket.shared = !!reads;
    socket.secure = tlsNow;
    socket.ondata = noop2;
    socket.once("error", reject);
    socket.once(tlsNow ? "secureConnect" : "connect", () => {
      socket.off("error", reject);
      socket.setNoDelay(true);
      resolve(socket);
    });
  });
}
function wrap(socket, host) {
  let closed = false, failure = null;
  socket.shared && (socket.ondata = data);
  const x = {
    ondata: noop2,
    ondrain: noop2,
    onclose: noop2,
    get raw() {
      return socket;
    },
    get closed() {
      return closed;
    },
    get shared() {
      return !!socket.shared;
    },
    get negotiated() {
      return !!socket.secure || !!socket.negotiated;
    },
    get serial() {
      return workers || !!socket.serial;
    },
    certificate() {
      const x2 = typeof socket.getPeerCertificate === "function" && socket.getPeerCertificate();
      return x2 && x2.raw || null;
    },
    write: (data2) => !closed && socket.write(data2),
    upgrade,
    pause: () => socket.pause(),
    resume: () => socket.resume(),
    ref: () => socket.ref && socket.ref(),
    unref: () => socket.unref && socket.unref(),
    end(data2) {
      closed || (data2 ? socket.end(data2) : socket.end());
    },
    destroy(error3) {
      error3 && !failure && (failure = error3);
      socket.destroy();
    },
    keepAlive(seconds) {
      seconds && socket.setKeepAlive && socket.setKeepAlive(true, 1e3 * seconds);
    }
  };
  listen();
  return x;
  function listen() {
    socket.on("data", data);
    socket.on("drain", drain);
    socket.on("error", error2);
    socket.on("close", close3);
  }
  function unlisten() {
    socket.off("data", data);
    socket.off("drain", drain);
    socket.off("error", error2);
    socket.off("close", close3);
  }
  function data(buffer) {
    x.ondata(buffer);
  }
  function drain() {
    x.ondrain();
  }
  function error2(err) {
    failure || (failure = err);
    socket.destroy();
    close3();
  }
  function close3() {
    if (closed)
      return;
    closed = true;
    x.onclose(failure);
  }
  function upgrade(options = {}) {
    return new Promise((resolve, reject) => {
      unlisten();
      const secure = tls.connect({
        socket,
        host: host || void 0,
        servername: net.isIP(host || "") ? void 0 : host,
        ...options
      });
      const fail2 = (err) => {
        secure.off("secureConnect", ready);
        reject(err);
      };
      function ready() {
        secure.off("error", fail2);
        socket = secure;
        listen();
        resolve(x);
      }
      secure.once("secureConnect", ready);
      secure.once("error", fail2);
    });
  }
}

// ../nm/node_modules/postgres/src/startup.js
var noop3 = () => {
};
var R = 82;
var S2 = 83;
var K = 75;
var E2 = 69;
var N = 78;
var D2 = 68;
var Z = 90;
async function open(options, signal = { aborted: false, sockets: /* @__PURE__ */ new Set() }, first = 0) {
  const hosts2 = options.path ? [null] : options.host, wanted = options.target_session_attrs, passes = wanted === "prefer-standby" ? ["standby", "any"] : [wanted || "any"];
  let last;
  for (const want of passes) {
    for (let n = 0; n < hosts2.length; n++) {
      const i = (first + n) % hosts2.length, host = hosts2[i], port = options.port[i] || options.port[0], [failed, error2, ready] = await traced2(options, host, port, signal).then((x) => [false, null, x], (x) => [true, x]);
      if (!failed && fits(want, ready.attributes))
        return ready.index = i, ready;
      failed || ready.socket.end(Terminate());
      last = failed ? error2 : Errors.connection("CONNECTION_DESTROYED", options, host, port);
      if (signal.aborted)
        throw last;
    }
  }
  throw last;
}
function traced2(options, host, port, signal) {
  if (!active(channels.connect))
    return attempt(options, host, port, signal);
  const context4 = {
    host: options.path ? null : host,
    port: options.path ? null : port,
    path: options.path || null,
    database: options.database,
    user: userName(options),
    ssl: secured(options),
    sslnegotiation: options.sslnegotiation || "postgres"
  };
  let promise;
  start(channels.connect, context4, () => promise = attempt(options, host, port, signal));
  return promise.then((ready) => {
    finish(channels.connect, context4, null, {
      pid: ready.backend.pid,
      status: ready.status,
      readOnly: ready.attributes.readOnly,
      standby: ready.attributes.standby
    });
    return ready;
  }, (error2) => {
    finish(channels.connect, context4, error2);
    throw error2;
  });
}
function fits(want, { readOnly, standby }) {
  return want === "any" || want === "read-write" && !readOnly || want === "read-only" && readOnly || want === "primary" && !standby || want === "standby" && standby;
}
function attempt(options, host, port, signal) {
  const { setTimeout: setTimeout2, clearTimeout: clearTimeout2 } = options.timers, fail2 = (code) => Errors.connection(code, options, host, port);
  return new Promise((resolve, reject) => {
    const timer = options.connect_timeout && setTimeout2(() => done2(true, fail2("CONNECT_TIMEOUT")), options.connect_timeout * 1e3);
    let socket = null, raw2 = null, settled = false;
    session2().then((x) => done2(false, null, x), (e) => done2(true, e));
    function done2(failed, error2, ready) {
      if (settled)
        return;
      settled = true;
      timer && clearTimeout2(timer);
      socket && signal.sockets.delete(socket);
      signal.aborted && !failed && (failed = true, error2 = fail2("CONNECTION_DESTROYED"));
      if (failed) {
        socket ? socket.destroy() : raw2 && raw2.destroy();
        return reject(error2);
      }
      ready.socket.onclose = () => {
      };
      resolve(ready);
    }
    async function session2() {
      socket = await Socket(options, host, port, (x) => raw2 = x);
      if (settled || signal.aborted)
        return socket.destroy(), done2(true, fail2("CONNECTION_DESTROYED"));
      signal.sockets.add(socket);
      socket.onclose = (error2) => done2(true, signal.aborted ? fail2("CONNECTION_DESTROYED") : error2 && error2.code ? error2 : fail2("CONNECTION_CLOSED"));
      socket.keepAlive(options.keep_alive);
      await negotiate(socket, options);
      const user2 = typeof options.user === "function" ? await options.user() : options.user;
      return startup2(user2, options.database || user2);
    }
    function startup2(user2, database) {
      return new Promise((resolve2, reject2) => {
        const stored = () => pgpass(options.passfile, options.path ? "localhost" : host, port, database, user2) || "", auth2 = Auth({ user: user2, pass: options.pass || stored, binding: options.channel_binding, require: options.require_auth, socket }), parameters = {}, backend = { pid: null, secret: null }, frames = Frames(frame2, false, reject2), rows = [];
        let probing = false, status = null, authing = Promise.resolve();
        socket.ondata = (x) => frames.push(x);
        socket.write(Startup({ user: user2, database, client_encoding: "UTF8", ...options.connection }));
        function frame2(type, x, start2, end) {
          try {
            type === R ? authenticate(Buffer.from(x.subarray(start2, end))) : type === S2 ? (([k, v]) => parameters[k] = v)(parameterStatus(x, start2)) : type === K ? Object.assign(backend, backendKeyData(x, start2)) : type === E2 ? reject2(Errors.postgres(error(x, start2, end))) : type === N ? notice(error(x, start2, end)) : type === D2 ? rows.push(x.toString("utf8", start2 + 11, start2 + 11 + x.readInt32BE(start2 + 7))) : type === Z && settled2(readyForQuery(x, start2), Buffer.from(x.subarray(end)));
          } catch (error2) {
            reject2(error2);
          }
        }
        function notice(x) {
          try {
            options.onnotice ? options.onnotice(x) : options.onnotice === false || console.log(x);
          } catch (error2) {
            noop3(error2);
          }
        }
        function authenticate(x) {
          authing = authing.then(() => auth2(x)).then((reply2) => reply2 && socket.write(reply2));
          authing.catch(reject2);
        }
        function settled2(x, rest2) {
          authing.then(() => ready(x, rest2), () => {
          });
        }
        function ready(x, rest2) {
          if (!auth2.authenticated)
            return reject2(Errors.generic("AUTHENTICATION_INCOMPLETE", "The server was ready before it accepted the authentication"));
          status = x;
          const known = "in_hot_standby" in parameters && "default_transaction_read_only" in parameters;
          if (options.target_session_attrs && !known && !probing) {
            probing = true;
            return socket.write(Query2("show transaction_read_only; select pg_catalog.pg_is_in_recovery()"));
          }
          const later = [];
          frames.pause();
          socket.ondata = (x2) => later.push(Buffer.from(x2));
          resolve2({
            socket,
            get rest() {
              return later.length ? Buffer.concat([rest2, ...later]) : rest2;
            },
            backend,
            parameters,
            status,
            attributes: {
              readOnly: known ? parameters.default_transaction_read_only === "on" || parameters.in_hot_standby === "on" : rows[0] === "on",
              standby: known ? parameters.in_hot_standby === "on" : rows[1] === "t"
            },
            host,
            port,
            cancel: () => cancel2(options, host, port, backend)
          });
        }
      });
    }
  });
}
async function negotiate(socket, options) {
  if (!secured(options) || socket.negotiated)
    return;
  const ssl = options.ssl, tls2 = secureOptions(ssl);
  if (options.sslnegotiation === "direct")
    return socket.upgrade({ ...tls2, ALPNProtocols: ["postgresql"] });
  const answer = new Promise((r) => socket.ondata = (x) => r(x[0]));
  socket.write(SSLRequest());
  if (await answer === S2)
    return socket.upgrade(tls2);
  if (ssl !== "prefer" && ssl !== "allow")
    throw Errors.generic("SSL_NOT_SUPPORTED", "The server does not support SSL connections");
}
function cancel2(options, host, port, { pid, secret }) {
  const { setTimeout: setTimeout2, clearTimeout: clearTimeout2 } = options.timers;
  return new Promise((resolve, reject) => {
    let socket = null, raw2 = null, written = false, settled = false;
    const limit3 = options.cancel_timeout || options.connect_timeout, timer = limit3 && setTimeout2(() => done2(!written && Errors.connection("CONNECT_TIMEOUT", options, host, port)), limit3 * 1e3);
    Socket(options, host, port, (x) => raw2 = x).then(async (x) => {
      socket = x;
      if (settled)
        return socket.destroy();
      await negotiate(socket, options);
      socket.onclose = () => done2(null, true);
      written = true;
      socket.write(Cancel(pid, secret));
    }).catch(done2);
    function done2(error2, closed) {
      if (settled)
        return;
      settled = true;
      timer && clearTimeout2(timer);
      socket ? socket.destroy() : raw2 && raw2.destroy();
      error2 ? reject(error2) : resolve(!!closed);
    }
  });
}
var salted = /* @__PURE__ */ new Map();
var methods = { 3: "password", 5: "md5", 7: "gss", 9: "sspi", 10: "scram-sha-256" };
var requested = {
  none: "server did not complete authentication",
  password: "server requested a cleartext password",
  md5: "server requested a hashed password",
  gss: "server requested GSSAPI authentication",
  sspi: "server requested SSPI authentication",
  "scram-sha-256": "server requested SASL authentication"
};
function refuse(require2, method) {
  const list2 = require2.split(",").map((x) => x.trim()), negated = list2[0][0] === "!", listed = list2.includes(negated ? "!" + method : method);
  if (negated === listed)
    throw Errors.generic("AUTH_METHOD_REFUSED", 'authentication method requirement "' + require2 + '" failed: ' + requested[method]);
}
function Auth({ user: user2, pass, binding: binding2 = "prefer", require: require2 = null, socket }) {
  let nonce, used = null, signature2, verified = true, bound = false, header = "n,,";
  respond.authenticated = false;
  return respond;
  async function respond(x) {
    const type = x.readInt32BE(5), method = type === 0 ? used === null && "none" : methods[type];
    require2 && method && refuse(require2, method);
    method && method !== "none" && (used = method);
    if ((type === 3 || type === 5) && binding2 === "require")
      throw unbound("the server asked for " + (type === 3 ? "a cleartext" : "an MD5") + " password");
    if (type === 10 && nonce || type === 11 && (!nonce || signature2))
      throw Errors.generic("PROTOCOL_ERROR", "The server sent SASL authentication messages out of order");
    return type === 0 ? ok() : type === 3 ? Password(await password2()) : type === 5 ? Password("md5" + md5(Buffer.concat([Buffer.from(md5(await password2() + user2)), x.subarray(9, 13)]))) : type === 10 ? start2(x) : type === 11 ? proceed(x, await password2()) : type === 12 ? finish2(x) : unsupported(type);
  }
  function start2(x) {
    const offered = x.toString("utf8", 9).split("\0"), certificate = binding2 !== "disable" && socket && socket.certificate && socket.certificate(), hash = certificate && endpoint(certificate), plus = !!hash && offered.includes("SCRAM-SHA-256-PLUS");
    if (binding2 === "require" && !plus)
      throw unbound(offered.includes("SCRAM-SHA-256-PLUS") ? "the server certificate could not be hashed for it" : "the server did not offer it");
    if (!plus && !offered.includes("SCRAM-SHA-256"))
      throw Errors.generic("SASL_MECHANISM_NOT_SUPPORTED", "The server offered no supported SASL mechanism");
    header = plus ? "p=tls-server-end-point,," : hash ? "y,," : "n,,";
    bound = plus ? hash : false;
    nonce = crypto.randomBytes(18).toString("base64");
    verified = false;
    return SASL(plus ? "SCRAM-SHA-256-PLUS" : "SCRAM-SHA-256", header + "n=*,r=" + nonce);
  }
  async function proceed(x, pass2) {
    const res = x.toString("utf8", 9).split(",").reduce((acc, x2) => (acc[x2[0]] = x2.slice(2), acc), {}), key2 = sha256(pass2 + "\0" + res.s + "\0" + res.i).toString("base64");
    if (!res.r.startsWith(nonce))
      throw Errors.generic("SASL_NONCE_MISMATCH", "The server nonce does not start with the client nonce");
    if (!/^[1-9][0-9]{0,9}$/.test(res.i) || res.i > 2147483647)
      throw Errors.generic("PROTOCOL_ERROR", "The server sent an invalid SCRAM iteration count");
    if (!salted.has(key2)) {
      salted.size >= 64 && salted.delete(salted.keys().next().value);
      salted.set(key2, new Promise(
        (resolve, reject) => crypto.pbkdf2(pass2, Buffer.from(res.s, "base64"), +res.i, 32, "sha256", (error2, x2) => error2 ? reject(error2) : resolve(x2))
      ));
    }
    const saltedPassword = await salted.get(key2), clientKey = hmac(saltedPassword, "Client Key"), channel = (bound ? Buffer.concat([Buffer.from(header), bound]) : Buffer.from(header)).toString("base64"), auth2 = "n=*,r=" + nonce + ",r=" + res.r + ",s=" + res.s + ",i=" + res.i + ",c=" + channel + ",r=" + res.r;
    signature2 = hmac(hmac(saltedPassword, "Server Key"), auth2).toString("base64");
    return SASLResponse("c=" + channel + ",r=" + res.r + ",p=" + xor(clientKey, hmac(sha256(clientKey), auth2)).toString("base64"));
  }
  function finish2(x) {
    if (!signature2 || x.toString("utf8", 9).split("\0", 1)[0].slice(2) !== signature2)
      throw Errors.generic("SASL_SIGNATURE_MISMATCH", "The server did not return the correct signature");
    verified = true;
    return null;
  }
  function ok() {
    if (!verified)
      throw Errors.generic("SASL_SIGNATURE_MISMATCH", "The server ended SCRAM authentication without proving it knows the password");
    if (binding2 === "require" && !bound)
      throw unbound("the server authenticated without it");
    respond.authenticated = true;
    return null;
  }
  function unsupported(type) {
    throw Errors.generic("AUTH_TYPE_NOT_IMPLEMENTED", "Authentication type " + type + " is not supported");
  }
  function password2() {
    return Promise.resolve(typeof pass === "function" ? pass() : pass);
  }
}
function unbound(reason) {
  return Errors.generic("CHANNEL_BINDING_REQUIRED", "channel_binding is require, but " + reason);
}
var signatures = {
  "2a864886f70d010104": "sha256",
  "2a864886f70d010105": "sha256",
  "2a864886f70d01010e": "sha224",
  "2a864886f70d01010b": "sha256",
  "2a864886f70d01010c": "sha384",
  "2a864886f70d01010d": "sha512",
  "2a8648ce3d0401": "sha256",
  "2a8648ce3d040301": "sha224",
  "2a8648ce3d040302": "sha256",
  "2a8648ce3d040303": "sha384",
  "2a8648ce3d040304": "sha512",
  "2a8648ce380403": "sha256",
  "608648016503040302": "sha256"
};
var digests = {
  "2b0e03021a": "sha256",
  "608648016503040201": "sha256",
  "608648016503040202": "sha384",
  "608648016503040203": "sha512",
  "608648016503040204": "sha224"
};
function endpoint(certificate) {
  try {
    const x = Buffer.from(certificate), algorithm = signature(x);
    return algorithm ? crypto.createHash(algorithm).update(x).digest() : null;
  } catch (_) {
    return null;
  }
}
function signature(x) {
  const certificate = der(x, 0), tbs = der(x, certificate.body), algorithm = der(x, tbs.end), oid = der(x, algorithm.body), name = x[oid.start] === 6 && x.toString("hex", oid.body, oid.end);
  if (name !== "2a864886f70d01010a")
    return signatures[name];
  if (oid.end >= algorithm.end)
    return "sha256";
  const params = der(x, oid.end), first = params.body < params.end && der(x, params.body);
  if (!first || x[first.start] !== 160)
    return "sha256";
  const hash = der(x, der(x, first.body).body);
  return digests[x.toString("hex", hash.body, hash.end)];
}
function der(x, start2) {
  let length = x[start2 + 1], body = start2 + 2;
  if (length & 128) {
    const n = length & 127;
    length = 0;
    for (let i = 0; i < n; i++)
      length = length * 256 + x[body + i];
    body += n;
  }
  if (body + length > x.length)
    throw new Error("Truncated certificate");
  return { start: start2, body, end: body + length };
}
function md5(x) {
  return crypto.createHash("md5").update(x).digest("hex");
}
function hmac(key2, x) {
  return crypto.createHmac("sha256", key2).update(x).digest();
}
function sha256(x) {
  return crypto.createHash("sha256").update(x).digest();
}
function xor(a, b) {
  const x = Buffer.allocUnsafe(a.length);
  for (let i = 0; i < a.length; i++)
    x[i] = a[i] ^ b[i];
  return x;
}
function pgpass(file2, host, port, database, user2) {
  if (!file2)
    return null;
  let text3;
  try {
    const stat = fs.statSync(file2);
    if (!stat.isFile() || process.platform !== "win32" && stat.mode & 63)
      return null;
    text3 = fs.readFileSync(file2, "utf8");
  } catch (_) {
    return null;
  }
  const wanted = [host, String(port), database, user2];
  for (const line of text3.split(/\r?\n/)) {
    const fields = line && line[0] !== "#" ? split(line) : [];
    if (fields.length === 5 && wanted.every((x, i) => fields[i] === "*" || fields[i] === x))
      return fields[4];
  }
  return null;
}
function split(line) {
  const fields = [];
  let field2 = "";
  for (let i = 0; i < line.length; i++) {
    const c2 = line[i];
    if (c2 === "\\" && i + 1 < line.length)
      field2 += line[++i];
    else if (c2 === ":" && fields.length < 4)
      fields.push(field2), field2 = "";
    else
      field2 += c2;
  }
  fields.push(field2);
  return fields;
}

// ../nm/node_modules/postgres/src/connection.js
import Stream from "stream";
var slow = 100;
var notable = 5;
var text2 = text;
var noop4 = () => {
};
var ending = /^\s*(commit|end|abort|rollback(?!\s+to\b)|prepare\s+transaction)\b/i;
var limit = 1e3;
var refused = "postgres.js: query could not be built";
var skip = /* @__PURE__ */ Symbol("skip");
var held = /* @__PURE__ */ Symbol("held");
var unknown = 100;
var states = /* @__PURE__ */ new WeakMap();
var after = 16;
var variety = 16;
var ids = 1;
var compiles = true;
function Connection(ready, options, events) {
  const { socket } = ready, timers = options.timers, defer = timers.nextTick || process.nextTick, { transform } = options, sent = [], unflushed = [], pending = [], running = /* @__PURE__ */ new Set(), open2 = /* @__PURE__ */ new Set(), prepared = /* @__PURE__ */ new Map(), plains = /* @__PURE__ */ new WeakMap(), out = Writer(), frames = Frames(frame2, socket.shared, (error2) => (connection2.fatal = error2, socket.destroy()));
  let stash = null, heard = timers.now(), at = heard, rolling = false, fence = null, drained = null, status = ready.status, flushing = false, closed = null, closing = null, portals = 0, traced3 = 0, epoch2 = 0;
  const connection2 = {
    id: ids++,
    host: ready.host,
    port: ready.port,
    backend: ready.backend,
    parameters: ready.parameters,
    prepared,
    sent,
    pending,
    status,
    closed: null,
    closing: false,
    blocker: null,
    cancelling: 0,
    headSince: 0,
    weight: 0,
    heavies: 0,
    notables: 0,
    lease: null,
    loading: false,
    typing: null,
    releasing: false,
    retiring: false,
    retired: null,
    index: 0,
    idleSince: 0,
    idleTimer: null,
    lifeTimer: null,
    fatal: null,
    uncertain: false,
    onended: null,
    send,
    batch,
    simple,
    describe: describe2,
    local,
    cancel: cancel3,
    close: close3,
    destroy,
    go,
    ref: () => socket.ref(),
    unref: () => socket.unref()
  };
  socket.ondata = (x) => (heard = at = timers.now(), frames.push(x));
  socket.ondrain = ondrain;
  socket.onclose = onclose;
  ready.rest && ready.rest.length && frames.push(ready.rest);
  socket.resume();
  return connection2;
  function ondrain() {
    const x = drained;
    drained = null;
    x && x();
  }
  function schedule(now2) {
    if (now2 || out.length >= 65536)
      return flush2();
    flushing || (flushing = true, defer(flush2));
    return true;
  }
  function flush2() {
    flushing = false;
    unflushed.length && stamp();
    if (closed)
      return out.take(), true;
    return out.length ? socket.write(out.take()) : true;
  }
  function holds(x) {
    return x.describing || x.described && socket.serial && !x.nosync && !x.done || x.gate && x.learn && !x.error || !!x.error && !x.done || x.flushing && !x.synced || x.streaming && x.open || x.alone && !x.done;
  }
  function refresh() {
    connection2.blocker && !holds(connection2.blocker) && (connection2.blocker = null);
    release();
  }
  function queue2(x) {
    if (closed)
      return settleError(x, copy(closed));
    if (connection2.blocker && connection2.blocker.streaming && connection2.blocker.open)
      return settleError(x, Errors.generic("COPY_IN_PROGRESS", "You cannot execute queries during copy"));
    x.query && (x.query.state = connection2.backend);
    if (fence)
      pending.splice(pending.indexOf(fence), 0, x);
    else if (x.ends && open2.size)
      pending.push(fence = x);
    else if (connection2.blocker || connection2.cancelling || pending.length)
      pending.push(x);
    else
      return write(x), schedule();
    release();
  }
  function release() {
    while (!connection2.blocker && !connection2.cancelling && pending.length && pending[0] !== fence)
      write(pending.shift());
    schedule();
  }
  function write(x) {
    if (x.kind === "local" && sent.length === 0)
      return queueMicrotask(() => settle(x));
    prepared.size > limit && (!x.batch || x.batch.parts[0] === x.query) && evict();
    const mark = out.length;
    let result;
    try {
      result = x.write(x);
    } catch (error2) {
      x.own = error2;
      result = skip;
    }
    if (result === held) {
      out.truncate(mark);
      x.loose = false;
      connection2.blocker = sent.find((y) => y.gate && holds(y)) || null;
      connection2.blocker && connection2.blocker.nosync && !connection2.blocker.flushed && (connection2.blocker.flushed = true, flush(out), schedule());
      return pending.unshift(x);
    }
    if (result === skip) {
      out.truncate(mark);
      x.fresh = null;
      x.parses = [];
      x.portal = "";
      x.describing = x.synced = x.flushing = x.open = false;
      if (x.batch) {
        x.entry = null;
        parse(out, "", refused);
        x.parses = [""];
        abort(x);
      } else if (!x.own || x.kind === "step" || !connection2.lease) {
        x.kind = "local";
        uncost(x);
        x.cost = void 0;
        return sent.length === 0 ? queueMicrotask(() => settle(x)) : sent.push(x);
      } else {
        x.kind = "simple";
        x.text = refused;
        x.results = [];
        x.entry = null;
        sync2(x, true);
      }
    }
    x.fresh && register(x.fresh);
    x.portal && x.kind === "query" && open2.add(x);
    x.query && (x.query.active = sent.length === 0);
    x.ends && epoch2++;
    x.epoch = epoch2;
    options.scheduler && sent.length === 0 && (connection2.headSince = timers.now());
    sent.push(x);
    holds(x) && (connection2.blocker = x);
    x.trace && wrote(x);
  }
  function sync2(x, refuse2) {
    if (x.synced)
      return;
    x.synced = true;
    refuse2 ? query(out, refused) : sync(out);
    schedule();
  }
  function register(entry) {
    const current = prepared.get(entry.name);
    current && prepared.delete(entry.name);
    prepared.set(entry.name, entry);
    entry.owner.entry = entry;
    entry.owner.fresh = null;
  }
  function evict() {
    for (const [name, x] of prepared) {
      if (prepared.size <= limit)
        return;
      if (x.state !== "parsing") {
        prepared.delete(name);
        close(out, "S", name);
      }
    }
  }
  function drop(entry) {
    prepared.get(entry.name) === entry && prepared.delete(entry.name);
  }
  function send(query2) {
    const { statement: statement2 } = query2.wire, x = Exchange("query", query2, connection2.lease, extended);
    x.statement = statement2;
    x.ends = statement2.ends === void 0 ? statement2.ends = ending.test(statement2.text) : statement2.ends;
    options.scheduler && cost(x);
    queue2(x);
  }
  function batch(query2, parts3) {
    const b = {
      query: query2,
      parts: parts3,
      results: new Array(parts3.length),
      settled: new Array(parts3.length).fill(false),
      left: parts3.length,
      error: null,
      index: -1,
      aborted: null
    };
    parts3.forEach((part3, i) => {
      part3.resolve = (result) => batched(b, i, null, result);
      part3.reject = (error2) => batched(b, i, error2);
      if (b.aborted)
        return batched(b, i, skipped(b.aborted, i));
      const x = Exchange("query", part3, connection2.lease, extended);
      x.statement = part3.wire.statement;
      x.ends = x.statement.ends === void 0 ? x.statement.ends = ending.test(x.statement.text) : x.statement.ends;
      x.batch = b;
      x.nosync = i < parts3.length - 1;
      i === 0 && (x.trace = query2.trace);
      options.scheduler && cost(x);
      queue2(x);
    });
  }
  function batched(b, i, error2, result) {
    if (b.settled[i])
      return;
    b.settled[i] = true;
    b.left--;
    error2 ? (b.error === null || i < b.index && !error2.skipped) && (b.error = error2, b.index = i) : b.results[i] = result;
    if (b.left)
      return;
    const { query: query2, parts: parts3, results } = b;
    if (b.error) {
      b.error.index = b.index;
      parts3.forEach((part3, j) => {
        Query.prototype.reject.call(part3, j === b.index ? b.error : skipped(b.error, b.index));
        part3.catch(noop4);
      });
      return query2.reject(b.error);
    }
    parts3.forEach((part3, j) => Query.prototype.resolve.call(part3, results[j]));
    query2.resolve(results);
  }
  function skipped(error2, index) {
    const x = copy(error2);
    x.index = index;
    x.skipped = true;
    return x;
  }
  function part2(x) {
    sent.shift();
    options.scheduler && timed(x);
    x.done = true;
    x.open = false;
    x.trace && traced3--;
    connection2.blocker === x && (connection2.blocker = null);
    settle(x);
    const next = sent[0];
    if (next && next.query) {
      next.query.active = true;
      next.cancel && turn(next);
    }
    release();
  }
  function abort(x) {
    if (x.aborted)
      return;
    x.aborted = true;
    const b = x.batch, error2 = x.own || x.error;
    b.aborted = error2;
    let synced = !x.nosync && x.synced;
    const at2 = sent.indexOf(x);
    for (let i = at2 === -1 ? sent.length : at2 + 1; i < sent.length; ) {
      const y = sent[i];
      if (y.batch === b) {
        sent.splice(i, 1);
        synced = synced || !y.nosync && y.synced;
        drop2(y);
        connection2.blocker === y && (connection2.blocker = null);
      } else {
        i++;
      }
    }
    for (let i = 0; i < pending.length; ) {
      const y = pending[i];
      y.batch === b ? (pending.splice(i, 1), drop2(y)) : i++;
    }
    synced || sync(out);
    x.nosync = false;
    x.synced = true;
    schedule();
    function drop2(y) {
      y.entry && y.entry.owner === y && y.entry.state === "parsing" && (y.entry.state = "stale");
      y.done = true;
      y.trace && traced3--;
      uncost(y);
      settleError(y, skipped(error2, b.parts.indexOf(y.query)));
    }
  }
  function cost(x) {
    const { query: query2 } = x;
    query2.cost && !query2.cursorFn && !query2.streaming && (x.cost = query2.cost.est === void 0 ? unknown : query2.cost.est);
    if (x.cost === void 0)
      return;
    connection2.weight += x.cost;
    x.cost >= slow && connection2.heavies++;
    x.cost >= notable && connection2.notables++;
  }
  function uncost(x) {
    if (x.cost === void 0)
      return;
    connection2.weight -= x.cost;
    x.cost >= slow && connection2.heavies--;
    x.cost >= notable && connection2.notables--;
  }
  function timed(x) {
    const t2 = at;
    if (x.cost !== void 0) {
      uncost(x);
      const sample = t2 - connection2.headSince, c2 = x.query.cost;
      c2.est = c2.est === void 0 || sample > c2.est ? sample : c2.est + (sample - c2.est) * 0.1;
      events.ontimed && events.ontimed(sample, t2);
    }
    connection2.headSince = t2;
  }
  function extended(x) {
    const { query: query2 } = x, { built } = query2.wire, statement2 = x.statement, name = statement2.name, current = name ? prepared.get(name) : null;
    if (query2.cursorFn) {
      x.rows = query2.cursorRows;
      x.portal = transaction2() ? "c" + portals++ : "";
      x.flushing = !x.portal;
    }
    x.streaming = x.open = !!query2.streaming;
    if (current && current.state === "parsing" && current.oids === null && current.owner && !current.owner.error) {
      if (!current.owner.loose)
        throw Errors.generic("STATEMENT_PENDING", "A statement was used before its description arrived");
      current.owner.gate = true;
      return held;
    }
    if (current && current !== x.previous && usable2(current, statement2)) {
      const b = query2.isRaw === true || query2.ownParsers ? null : binaries(current);
      x.entry = current;
      x.columns = b ? b.columns : current.columns;
      x.formats = b ? b.formats : null;
      x.values = serialize(current.oids, built, current);
      return run2(x, name);
    }
    if (x.retried) {
      x.verify = true;
      parse(out, "", statement2.text, built.oids);
      describe(out, "S", "");
      flush(out);
      x.describing = true;
      return;
    }
    const typed = !inferred(built);
    name && (x.fresh = Entry(name, x, typed ? built.oids : null));
    current && close(out, "S", name);
    parse4(x, name, statement2.text, built.oids);
    describe(out, "S", name);
    if (!typed && !loose(x, built)) {
      flush(out);
      x.describing = true;
      return;
    }
    x.learn = true;
    x.values = typed ? serialize(built.oids, built, x.fresh || {}) : untyped(x, built);
    run2(x, name);
  }
  function binaries(entry) {
    if (entry.binaryOf === entry.columns)
      return entry.binary;
    const columns2 = entry.columns, formats = new Array(columns2.length);
    let binary = null;
    for (let i = 0; i < columns2.length; i++) {
      const decode2 = events.binary(columns2[i].type);
      formats[i] = decode2 ? 1 : 0;
      decode2 && ((binary || (binary = columns2.slice()))[i] = { ...columns2[i], decode: decode2 });
    }
    entry.binaryOf = columns2;
    return entry.binary = binary && { columns: binary, formats };
  }
  function loose(x, built) {
    if (!events.plain || x.query.cursorFn || x.streaming)
      return false;
    const { oids, values: values2 } = built, seen = x.statement.seen.params;
    for (let i = 0; i < oids.length; i++) {
      if (!oids[i] && values2[i] !== null && !(seen && seen[i] && typeof values2[i] === "number" && isFinite(values2[i])))
        return false;
    }
    return x.loose = true;
  }
  function untyped(x, built) {
    const { oids, values: values2 } = built, seen = x.statement.seen.params, out2 = new Array(values2.length);
    for (let i = 0; i < values2.length; i++) {
      out2[i] = values2[i] === null ? null : oids[i] ? events.serializer(oids[i])(values2[i]) : seen && seen[i] && (typeof values2[i] === "number" || dated(seen[i])) ? events.serializer(seen[i])(values2[i]) : "" + values2[i];
    }
    return out2;
  }
  function parse4(x, name, text3, oids) {
    parse(out, name, text3, oids);
    x.parses.push(name);
  }
  function run2(x, name) {
    const mark = out.length;
    try {
      x.nosync ? (bind(out, x.portal, name, x.values, void 0, x.formats || void 0), execute(out, x.portal, x.rows)) : run(out, x.portal, name, x.values, x.rows, x.flushing, x.formats);
    } catch (error2) {
      out.truncate(mark);
      throw error2;
    }
    x.flushing || (x.synced = true);
    const oids = x.entry ? x.entry.oids : x.params || (x.loose ? null : x.query.wire.built.oids);
    oids ? debug(x.statement.text, x.values, oids) : x.later = true;
  }
  function logged(item, oids) {
    item.later && oids && (item.later = false, debug(item.statement.text, item.values, oids));
  }
  function usable2(entry, statement2) {
    return entry.oids !== null && (entry.state === "parsing" || entry.state === "ready" && entry.version === statement2.version);
  }
  function learned(entry, statement2) {
    const shape = entry.oids.join() + ":" + entry.columns.map((x) => x.type).join();
    if (statement2.shape !== shape) {
      statement2.shape === void 0 || statement2.version++;
      statement2.shape = shape;
    }
    entry.version = statement2.version;
  }
  function inferred(built) {
    for (let i = 0; i < built.oids.length; i++) {
      if (!built.oids[i])
        return true;
    }
    return false;
  }
  function serialize(oids, built, cache) {
    const serializers = cache.serializers || (cache.serializers = oids.map((x, i) => events.serializer(built.oids[i] || x))), values2 = built.values, out2 = new Array(values2.length);
    for (let i = 0; i < values2.length; i++) {
      out2[i] = values2[i] === null ? null : serializers[i](values2[i]);
      out2[i] === null || out2[i] === void 0 || typeof out2[i] === "string" || out2[i] instanceof Uint8Array || Buffer.byteLength(out2[i]);
    }
    return out2;
  }
  function transaction2() {
    return !!connection2.lease && connection2.lease.kind === "transaction";
  }
  function described(x) {
    x.describing = false;
    x.described = true;
    if (x.halted)
      return x.own = x.halted, sync2(x, !!connection2.lease);
    const { built } = x.query.wire, name = x.statement.name, params = x.params || [], columns2 = x.columns || [];
    try {
      if (x.verify) {
        const previous2 = x.previous, invalidated = x.original && x.original.code === "0A000" && x.original.routine === "RevalidateCachedQuery";
        if (previous2 && !invalidated && same2(previous2, params, columns2)) {
          if (x.original) {
            x.own = x.original;
            return sync2(x);
          }
        } else if (previous2) {
          stale(previous2);
          x.statement.version++;
        }
        x.values = serialize(params, built, {});
        return run2(x, "");
      }
      const entry = x.entry;
      entry && (entry.oids = params, entry.columns = columns2, learned(entry, x.statement));
      x.values = serialize(params, built, entry || {});
      run2(x, name);
    } catch (error2) {
      x.own = error2;
      x.batch ? (parse(out, "", refused), x.parses.push(""), abort(x)) : sync2(x, !!connection2.lease);
    }
  }
  function same2(entry, params, columns2) {
    const a = entry.oids || [], b = entry.columns;
    return !!b && a.length === params.length && params.every((x, i) => x === a[i]) && b.length === columns2.length && columns2.every((x, i) => x.type === b[i].type);
  }
  function describe2(statement2, oids, query2) {
    return new Promise((resolve, reject) => {
      const x = Exchange("describe", null, connection2.lease, (x2) => {
        parse(out, "", statement2.text, oids);
        describe(out, "S", "");
        sync2(x2);
      });
      x.for = query2 || null;
      x.trace = query2 && query2.trace || null;
      x.resolve = resolve;
      x.reject = reject;
      queue2(x);
    });
  }
  function simple(query2, sql2) {
    const x = Exchange("simple", query2, connection2.lease, (x2) => {
      debug(sql2, [], []);
      query(out, sql2);
      x2.synced = true;
    });
    x.text = sql2;
    x.results = [];
    x.ends = ending.test(sql2);
    x.streaming = x.open = !!query2.streaming;
    options.scheduler && cost(x);
    queue2(x);
  }
  function local(query2, error2) {
    queue2(Exchange("query", query2, connection2.lease, () => {
      throw error2;
    }));
  }
  function cancel3(query2) {
    if (query2.parts)
      return cancelBatch(query2);
    if (stash && sent[0] && sent[0].query === query2) {
      sent[0].own = Errors.generic("57014", "canceling statement due to user request");
      go();
      return Promise.resolve();
    }
    if (running.has(query2) || sent[0] && sent[0].query === query2 && sent[0].awaiting)
      return query2.aborted = Errors.generic("57014", "canceling statement due to user request"), Promise.resolve();
    const i = pending.findIndex((x2) => x2.query === query2 || x2.for === query2);
    if (i !== -1) {
      const [x2] = pending.splice(i, 1);
      x2 === fence && (fence = null);
      uncost(x2);
      settleError(x2, Errors.generic("57014", "canceling statement due to user request"));
      x2.origin && unfence(x2.origin);
      release();
      return Promise.resolve();
    }
    const x = sent.find((x2) => x2.query === query2 || x2.for === query2);
    if (!x)
      return Promise.resolve();
    query2.cursorFn && (query2.aborted = Errors.generic("57014", "canceling statement due to user request"));
    if (x.describing && (x === sent[0] || !query2.timedOut))
      return x.halted = Errors.generic("57014", "canceling statement due to user request"), x === sent[0] ? cancelling(x) : Promise.resolve();
    if (x === sent[0] && x.completed)
      return expect(x), Promise.resolve();
    if (x === sent[0] && (query2.active || x.for))
      return cancelling(x);
    quiet(x);
    return new Promise((resolve, reject) => x.cancel = { resolve, reject });
  }
  function turn(x) {
    x.silence && (timers.clearTimeout(x.silence), x.silence = null);
    const go2 = () => {
      x.silence = null;
      if (closed || x.done || sent[0] !== x)
        return x.cancel.resolve();
      if (x.completed)
        return expect(x), x.cancel.resolve();
      if (x.awaiting)
        return x.query.aborted = Errors.generic("57014", "canceling statement due to user request"), x.cancel.resolve();
      cancelling(x).then(x.cancel.resolve, x.cancel.reject);
    };
    x.query && x.query.timedOut && options.query_timeout ? x.silence = timers.setTimeout(go2, options.query_timeout * 1e3) : defer(go2);
  }
  function quiet(x) {
    if (!options.cancel_timeout || x.silence)
      return;
    const ms = options.cancel_timeout * 1e3, check = () => {
      x.silence = null;
      const query2 = x.query || x.for;
      if (closed || x.done || !query2 || query2.settled)
        return;
      const idle2 = timers.now() - heard;
      idle2 >= ms ? destroy(Errors.generic("CANCEL_UNANSWERED", "The server sent nothing within cancel_timeout (" + options.cancel_timeout + " seconds) while a canceled query waited, so whether it ran is unknown")) : x.silence = timers.setTimeout(check, ms - idle2);
    };
    x.silence = timers.setTimeout(check, ms);
  }
  function cancelling(x) {
    expect(x);
    connection2.cancelling++;
    return ready.cancel().then(landed, (error2) => {
      landed(true);
      throw error2;
    });
  }
  function landed(done2) {
    connection2.cancelling--;
    if (closed)
      return;
    if (!done2) {
      destroy(Errors.generic(
        "CANCEL_UNANSWERED",
        "The server did not close a cancel request in time, so the connection was closed rather than reused"
      ));
    } else if (!connection2.cancelling) {
      release();
      events.onready(connection2);
    }
  }
  function expect(x) {
    options.cancel_timeout && !x.unanswered && (x.unanswered = timers.setTimeout(() => unanswered(x), options.cancel_timeout * 1e3));
  }
  function unanswered(x) {
    x.unanswered = null;
    const query2 = x.batch ? x.batch.query : x.query || x.for;
    if (closed || x.done && !x.batch || !query2 || query2.settled)
      return;
    destroy(Errors.generic(
      "CANCEL_UNANSWERED",
      "The server did not answer within cancel_timeout (" + options.cancel_timeout + " seconds) after a query was canceled, so whether it ran is unknown"
    ));
  }
  function answered(x) {
    x.silence && (timers.clearTimeout(x.silence), x.silence = null);
    x.unanswered && (!x.batch || x.batch.query.settled) && (timers.clearTimeout(x.unanswered), x.unanswered = null);
  }
  function cancelBatch(query2) {
    const x = sent.find((x2) => x2.batch && x2.batch.query === query2);
    if (x) {
      if (x === sent[0])
        return cancelling(x);
      quiet(x);
      return new Promise((resolve, reject) => x.cancel = { resolve, reject });
    }
    const first2 = pending.find((x2) => x2.batch && x2.batch.query === query2);
    if (first2) {
      first2.own = Errors.generic("57014", "canceling statement due to user request");
      first2.write = () => {
        throw first2.own;
      };
    }
    return Promise.resolve();
  }
  function close3() {
    closing || (connection2.closing = true, closing = new Promise((r) => {
      connection2.onended = r;
      idle() && terminate2();
    }));
    return closing;
  }
  function idle() {
    return sent.length === 0 && pending.length === 0;
  }
  function terminate2() {
    if (closed)
      return connection2.onended && connection2.onended();
    flush2();
    socket.end(Terminate());
  }
  function destroy(error2) {
    closing || (connection2.closing = true, closing = Promise.resolve());
    socket.destroy(error2);
  }
  function onclose(error2) {
    if (closed)
      return;
    out.take();
    connection2.blocker = null;
    fence = null;
    connection2.notables = 0;
    connection2.weight = 0;
    connection2.heavies = 0;
    const head = sent[0], failed2 = head && head.error && head.error.severity === "FATAL" ? head.error : null, fatal = connection2.fatal || failed2;
    connection2.uncertain = !!(fatal && head && head.ends);
    connection2.closed = closed = Errors.connection(closing ? "CONNECTION_DESTROYED" : "CONNECTION_CLOSED", options, ready.host, ready.port);
    closed.cause = fatal || error2 || void 0;
    sent.concat(pending).forEach((x) => x.cancel && x.cancel.resolve());
    sent.splice(0).forEach((x) => {
      x.stream && x.stream.destroy(closed);
      x.own ? settle(x) : failed2 ? settleError(x, x === head ? failed2 : copy(failed2)) : settleError(x, copy(closed));
    });
    pending.splice(0).forEach((x) => x.own ? settle(x) : settleError(x, copy(closed)));
    running.forEach((query2) => query2.settled || query2.reject(decorate(query2, copy(closed))));
    running.clear();
    open2.clear();
    connection2.onended && connection2.onended();
    events.onclose(connection2, closed);
  }
  function decorate(query2, error2) {
    return queryError(error2, query2, options.debug);
  }
  function settleError(x, error2) {
    answered(x);
    x.kind === "describe" ? x.reject(error2) : x.query && !x.query.settled && x.query.reject(decorate(x.query, error2));
  }
  function debug(text3, values2, oids) {
    typeof options.debug === "function" && options.debug(connection2.id, text3, values2, oids);
  }
  function wrote(x) {
    const trace = x.trace;
    traced3++;
    if (x.query && x.query.trace === trace) {
      trace.query = x.text || (x.statement ? x.statement.text : "");
      trace.statement = x.statement ? x.statement.name : "";
      trace.parameters = options.debug && x.query.built ? x.query.built.values : void 0;
    }
    trace.connection = connection2.id;
    trace.host = connection2.host;
    trace.port = connection2.port;
    unflushed.push(trace);
  }
  function stamp() {
    const at2 = now();
    for (const trace of unflushed)
      trace.sent = at2;
    unflushed.length = 0;
  }
  function first() {
    const x = sent[0];
    x && x.trace && x.trace.firstByte === null && (x.trace.firstByte = now());
  }
  function frame2(type, x, start2, end) {
    let peeked;
    if (!events.typed && stash === null && (type === 84 || type === 116) && (peeked = peek2(type, x, start2, end)) && events.unknown(peeked)) {
      stash = { type, x: Buffer.from(x.subarray(start2, end)) };
      frames.pause();
      return events.need(connection2);
    }
    dispatch(type, x, start2, end);
  }
  function peek2(type, x, start2, end) {
    try {
      return type === 84 ? rowDescription(x, start2, end, oidOf) : parameterDescription(x, start2);
    } catch (_) {
      return null;
    }
  }
  function go() {
    if (!stash)
      return;
    const { type, x } = stash;
    at = timers.now();
    dispatch(type, x, 0, x.length);
    stash = null;
    wake();
  }
  function wake() {
    at = timers.now();
    frames.resume();
  }
  function dispatch(type, x, start2, end) {
    traced3 && first();
    try {
      type === 68 ? DataRow(x, start2) : type === 100 ? CopyData2(x, start2, end) : type === 90 ? ReadyForQuery(x, start2) : type === 67 ? CommandComplete(x, start2, end) : type === 50 ? BindComplete() : type === 49 ? ParseComplete() : type === 51 ? null : type === 116 ? ParameterDescription(x, start2) : type === 84 ? RowDescription(x, start2, end) : type === 110 ? NoData() : type === 69 ? ErrorResponse(x, start2, end) : type === 115 ? PortalSuspended() : type === 73 ? EmptyQueryResponse() : type === 65 ? NotificationResponse(x, start2) : type === 78 ? NoticeResponse(x, start2, end) : type === 83 ? ParameterStatus(x, start2) : type === 71 ? CopyInResponse() : type === 72 ? CopyOutResponse() : type === 87 ? CopyBothResponse() : type === 99 ? CopyDone2() : type === 86 ? unsupported("FunctionCallResponse") : type === 118 ? unsupported("NegotiateProtocolVersion") : null;
    } catch (error2) {
      const x2 = sent[0];
      x2 ? fail2(x2, error2) : destroy(error2);
    }
    connection2.blocker && !holds(connection2.blocker) && (connection2.blocker = null, release());
    out.length && schedule();
  }
  function fail2(x, error2) {
    x.error = x.error || error2;
    x.describing = false;
    x.open = false;
    x.batch ? abort(x) : sync2(x);
  }
  function unsupported(x) {
    sent[0] && fail2(sent[0], Errors.notSupported(x));
  }
  function ParseComplete() {
    const x = sent[0], name = x.parses.shift();
    name && x.entry && x.entry.name === name && x.entry.owner === x && x.entry.state === "parsing" && (x.entry.state = "ready");
  }
  function BindComplete() {
    const x = sent[0];
    x.bound = true;
    if (!x.columns && x.entry) {
      x.columns = x.entry.columns;
      x.result.columns = shown(x, x.columns);
    }
  }
  function ParameterDescription(x, start2) {
    const item = sent[0];
    item.params = parameterDescription(x, start2);
    item.statement && item.statement.seen && remember(item);
    item.loose && item.entry && item.entry.owner === item && item.entry.oids === null && (item.entry.oids = item.params);
    logged(item, item.params);
  }
  function remember({ statement: statement2, query: query2, params }) {
    const { oids } = query2.wire.built, seen = statement2.seen.params;
    statement2.seen.params = params.map((x, i) => oids[i] ? seen && seen[i] || 0 : x);
  }
  function RowDescription(x, start2, end) {
    received(sent[0], rowDescription(x, start2, end, column2));
  }
  function NoData() {
    received(sent[0], []);
  }
  function received(x, columns2) {
    if (x.kind === "simple" && x.result.command !== null) {
      x.results.push(x.result);
      x.result = new Result();
    }
    x.columns = columns2;
    x.result.columns = shown(x, columns2);
    if (x.learn) {
      x.learn = false;
      x.entry && x.entry.owner === x && (x.entry.columns = columns2, learned(x.entry, x.statement));
    }
    x.describing && described(x);
  }
  function column2(name, table, number2, type) {
    const parser = events.parser(type), x = {
      name: transform.column.from ? transform.column.from(name) : name,
      parser: parser.identity ? null : parser,
      decode: events.decoder(type, parser),
      table,
      number: number2,
      type
    };
    transform.column.from && (x._name = name);
    return x;
  }
  function shown(x, columns2) {
    if (!x.query || !x.query.untransformed || !columns2)
      return columns2;
    let plain3 = plains.get(columns2);
    plain3 || plains.set(columns2, plain3 = transform.column.from ? columns2.map((c2) => ({ ...c2, name: c2._name })) : columns2.slice());
    return plain3;
  }
  function DataRow(x, start2) {
    const item = sent[0], { query: query2 } = item, raw2 = query2.isRaw, from = raw2 !== true && !query2.untransformed ? transform.value.from : null, shape = item.shaped === item.columns ? item.reader : (item.shaped = item.columns, item.reader = query2.ownParsers && raw2 !== true ? Parsed(shown(item, item.columns), query2.ownParsers, events.decoder) : Rows(shown(item, item.columns))), columns2 = shape.columns, fast = raw2 !== true && read(shape, !!raw2, text2, from), n = columns2.length, result = item.result;
    let row;
    if (fast) {
      row = fast(x, start2 + 7);
    } else {
      row = raw2 ? new Array(n) : {};
      let i = start2 + 7;
      for (let j = 0; j < n; j++) {
        const length = x[i] << 24 | x[i + 1] << 16 | x[i + 2] << 8 | x[i + 3], column3 = columns2[j];
        i += 4;
        let value2 = null;
        if (length !== -1) {
          value2 = raw2 === true ? Buffer.from(x.subarray(i, i + length)) : column3.decode ? column3.decode(x, i, i + length) : column3.parser ? column3.parser(text2(x, i, i + length)) : text2(x, i, i + length);
          i += length;
        }
        from && (value2 = from(value2, column3));
        raw2 ? row[j] = value2 : column3.name === "__proto__" ? own2(row, column3.name, value2) : row[column3.name] = value2;
      }
    }
    const out2 = transform.row.from && !query2.untransformed ? transform.row.from(row) : row;
    query2.forEachFn ? query2.forEachFn(out2, result) : result[result.length] = out2;
  }
  function CommandComplete(x, start2, end) {
    const item = sent[0], { command, count } = commandComplete(x, start2, end), result = item.result;
    result.command = command;
    result.count = count;
    result.state = connection2.backend;
    result.statement = item;
    item.query && (item.query.source = item);
    item.kind === "simple" || (result.columns = result.columns || shown(item, item.columns));
    item.final && (item.stream && Object.assign(item.stream, { count, command }), item.final(), item.final = null);
    item.kind !== "simple" && (item.completed = true);
    if (item.kind === "simple") {
      item.results.push(item.result);
      item.result = new Result();
      return;
    }
    if (item.rows) {
      item.finished = true;
      item.flushing && sync2(item);
      if (result.count || result.length)
        (item.last = new Promise((r) => r(item.query.cursorFn(result)))).catch(noop4);
    }
    item.nosync && !item.error && part2(item);
  }
  function unsafe(item) {
    const error2 = () => Errors.generic("UNSAFE_TRANSACTION", "Only use sql.begin, sql.reserved or max: 1");
    rolling = true;
    item.own = error2();
    sent.forEach((x) => x.kind !== "local" && (x.own = error2()));
    pending.unshift(Exchange("internal", null, null, (x) => (query(out, "rollback"), x.synced = true)));
  }
  function EmptyQueryResponse() {
    const item = sent[0];
    item.kind === "simple" && (item.results.push(item.result), item.result = new Result());
    item.nosync && !item.error && part2(item);
  }
  async function PortalSuspended() {
    const item = sent[0];
    if (!item.flushing)
      return item.suspended = true;
    answered(item);
    try {
      item.awaiting = true;
      const next = await item.query.cursorFn(item.result);
      item.awaiting = false;
      item.result = new Result();
      if (closed || item.synced || sent[0] !== item)
        return;
      if (item.query.aborted)
        throw item.query.aborted;
      next === CLOSE ? (close(out, "P", ""), sync2(item)) : (execute(out, "", item.rows), flush(out), schedule());
    } catch (error2) {
      item.awaiting = false;
      if (closed || item.synced || sent[0] !== item)
        return;
      fail2(item, error2);
    }
    refresh();
  }
  function ErrorResponse(x, start2, end) {
    const item = sent[0], error2 = Errors.postgres(error(x, start2, end));
    if (!item)
      return connection2.fatal = error2;
    const stream = item.stream;
    item.stream = null;
    stream && timers.setImmediate(() => stream.destroy(error2));
    item.final && (item.final(error2), item.final = null);
    fail2(item, error2);
  }
  function ReadyForQuery(x, start2) {
    connection2.status = status = readyForQuery(x, start2);
    frames.own(false);
    const item = sent.shift();
    options.scheduler && timed(item);
    item.done = true;
    item.open = false;
    item.trace && traced3--;
    item.kind === "internal" && (rolling = false);
    status !== "I" && !rolling && !item.lease && !connection2.lease && options.max !== 1 && unsafe(item);
    connection2.blocker === item && (connection2.blocker = null);
    settle(item);
    item.entry && item.entry.owner === item && (item.entry.owner = null);
    while (sent.length && sent[0].kind === "local")
      settle(sent.shift());
    release();
    const next = sent[0];
    if (next && next.query) {
      next.query.active = true;
      next.cancel && turn(next);
    }
    closing && idle() && terminate2();
    events.onready(connection2);
  }
  function settle(x) {
    answered(x);
    settling(x);
    x.batch && answered(x);
  }
  function settling(x) {
    if (x.kind === "internal")
      return;
    if (x.kind === "describe") {
      return x.error ? x.reject(x.error) : x.resolve({ params: x.params || [], columns: x.columns });
    }
    const { query: query2 } = x, cursor = x.origin || (x.portal ? x : null);
    cursor && (x.own || x.error || !x.suspended) && unfence(cursor);
    if (x.own)
      return query2.reject(decorate(query2, x.own));
    if (x.error)
      return failed(x);
    if (x.suspended)
      return suspended(x);
    x.last ? x.last.then(() => query2.settled || finish2(x), (error2) => query2.settled || query2.reject(decorate(query2, error2))) : query2.settled || finish2(x);
  }
  function unfence(cursor) {
    if (!open2.delete(cursor) || open2.size || !fence)
      return;
    fence = null;
    release();
  }
  function failed(x) {
    const entry = x.kind === "query" ? x.entry : null;
    const parsing = x.fresh || entry && entry.owner === x && entry.state === "parsing";
    if (x.error.code === "42P05" && x.kind === "query" && x.statement.name && parsing) {
      entry && drop(entry);
      x.statement.name += "_";
      return retryable(x) ? again(x, null) : settleError(x, x.error);
    }
    if (!entry)
      return settleError(x, x.error);
    if (entry.owner === x && entry.state === "parsing")
      return drop(entry), settleError(x, x.error);
    if (x.bound)
      return settleError(x, x.error);
    if (x.error.code === "26000") {
      drop(entry);
      return retryable(x) ? again(x, null) : settleError(x, x.error);
    }
    if (retryable(x))
      return again(x, x.error);
    stale(entry);
    settleError(x, x.error);
  }
  function stale(entry) {
    prepared.get(entry.name) === entry && (entry.state = "stale");
  }
  function retryable(x) {
    return !x.retried && !x.batch && !x.cancel && !x.query.cancelled && !x.query.cursorFn && !x.streaming && x.lease === connection2.lease && status === "I" && !closing && (sent.length === 0 || !x.lease && options.max !== 1);
  }
  function again(x, original) {
    const retry = Exchange("query", x.query, x.lease, extended);
    retry.statement = x.statement;
    retry.ends = x.ends;
    retry.retried = true;
    retry.original = original;
    retry.previous = x.entry;
    retry.trace = x.trace;
    retry.cost = x.cost;
    if (sent.length)
      return queue2(retry);
    pending.unshift(retry);
    release();
  }
  function suspended(x) {
    const cursor = x.origin || x, { query: query2 } = x;
    running.add(query2);
    new Promise((r) => r(query2.cursorFn(x.result))).then((next) => {
      running.delete(query2);
      if (query2.settled)
        return unfence(cursor);
      queue2(step(cursor, next === CLOSE || !!query2.aborted, query2.aborted || null));
    }, (error2) => {
      running.delete(query2);
      if (query2.settled)
        return unfence(cursor);
      queue2(step(cursor, true, error2));
    });
  }
  function step(cursor, end, failure) {
    const x = Exchange("step", cursor.query, cursor.lease, stepped);
    x.origin = cursor;
    x.statement = cursor.statement;
    x.entry = cursor.entry;
    x.columns = cursor.columns;
    x.portal = cursor.portal;
    x.rows = cursor.rows;
    x.end = end;
    x.failure = failure;
    return x;
  }
  function stepped(x) {
    const cursor = x.origin;
    if (connection2.lease !== cursor.lease || cursor.epoch !== epoch2) {
      if (x.failure)
        throw x.failure;
      if (!x.end)
        throw outlived();
      return skip;
    }
    x.own = x.failure;
    x.end ? close(out, "P", x.portal) : execute(out, x.portal, x.rows);
    sync2(x);
  }
  function outlived() {
    return Errors.generic("UNSAFE_TRANSACTION", "The cursor outlived its transaction");
  }
  function finish2(x) {
    const { query: query2 } = x;
    if (x.kind === "simple") {
      x.result.command !== null && x.results.push(x.result);
      const results = x.results;
      return query2.resolve(results.length > 1 ? results : results[0] || x.result);
    }
    query2.resolve(x.result);
  }
  function NotificationResponse(x, start2) {
    const { pid, channel, payload } = notification(x, start2);
    events.onnotify && guard(events.onnotify, channel, payload, pid);
  }
  function guard(fn, ...xs) {
    try {
      fn(...xs);
    } catch (error2) {
      noop4(error2);
    }
  }
  function NoticeResponse(x, start2, end) {
    const notice = error(x, start2, end);
    listened(channels.notice) && channels.notice.publish({
      notice,
      connection: connection2.id,
      host: connection2.host,
      port: connection2.port,
      database: options.database
    });
    options.onnotice ? guard(options.onnotice, notice) : options.onnotice === false || console.log(notice);
  }
  function ParameterStatus(x, start2) {
    const [k, v] = parameterStatus(x, start2);
    connection2.parameters[k] = v;
    events.onparameter && guard(events.onparameter, k, v);
  }
  function writeData(chunk, callback) {
    const mark = out.length;
    try {
      copyData(out, chunk);
    } catch (error2) {
      out.truncate(mark);
      return callback(error2);
    }
    flush2() ? callback() : drained = callback;
  }
  function writable(item) {
    return {
      autoDestroy: true,
      write(chunk, encoding, callback) {
        writeData(chunk, callback);
      },
      destroy(error2, callback) {
        callback(error2);
        item.stream = null;
        if (!item.copied && !closed && !item.error) {
          copyFail(out, (error2 || "The COPY stream was destroyed") + "");
          item.copied = true;
          item.open = false;
          schedule(true);
          refresh();
        }
      },
      final(callback) {
        copyDone(out);
        item.copied = true;
        item.open = false;
        item.final = callback;
        schedule(true);
        refresh();
      }
    };
  }
  function CopyInResponse() {
    const item = sent[0];
    item.stream = new Stream.Writable(writable(item));
    item.query.resolve(item.stream);
  }
  function readable(item) {
    return () => {
      item.wanted = true;
      if (!frames.paused())
        return;
      wake();
      frames.paused() || socket.resume();
    };
  }
  function abandoned(item) {
    return (error2, callback) => {
      callback(error2);
      if (!item.stream)
        return;
      item.stream = null;
      if (frames.paused()) {
        wake();
        frames.paused() || socket.resume();
      }
    };
  }
  function CopyOutResponse() {
    const item = sent[0];
    item.stream = new Stream.Readable({ read: readable(item), destroy: abandoned(item) });
    item.open = false;
    frames.own(true);
    item.query.resolve(item.stream);
  }
  function CopyBothResponse() {
    const item = sent[0];
    item.stream = new Stream.Duplex({ ...writable(item), read: readable(item) });
    frames.own(true);
    item.query.resolve(item.stream);
  }
  function CopyData2(x, start2, end) {
    const item = sent[0];
    if (!item.stream)
      return;
    item.wanted = false;
    if (!item.stream.push(frames.owns(x) ? x.subarray(start2 + 5, end) : Buffer.from(x.subarray(start2 + 5, end))) && !item.wanted) {
      frames.pause();
      socket.pause();
    }
  }
  function CopyDone2() {
    frames.own(false);
    const item = sent[0];
    item.stream && item.stream.push(null);
    item.stream = null;
  }
}
function oidOf(name, table, number2, type) {
  return type;
}
function copy(error2) {
  const x = Object.create(Object.getPrototypeOf(error2), Object.getOwnPropertyDescriptors(error2));
  Object.defineProperty(x, "stack", { value: error2.stack, writable: true, configurable: true });
  ["query", "parameters", "args", "types"].forEach((k) => delete x[k]);
  return x;
}
function key(name) {
  const x = JSON.stringify(String(name));
  return name === "__proto__" ? "[" + x + "]" : x;
}
function own2(row, name, value2) {
  Object.defineProperty(row, name, { value: value2, writable: true, enumerable: true, configurable: true });
}
function Exchange(kind2, query2, lease, write) {
  return {
    kind: kind2,
    query: query2,
    lease,
    write,
    trace: query2 && query2.trace || null,
    statement: null,
    text: "",
    entry: null,
    fresh: null,
    previous: null,
    parses: [],
    values: null,
    params: null,
    columns: null,
    shaped: null,
    reader: null,
    result: new Result(),
    results: null,
    origin: null,
    portal: "",
    rows: 0,
    end: false,
    failure: null,
    flushing: false,
    streaming: false,
    open: false,
    alone: !!(query2 && query2.alone),
    describing: false,
    learn: false,
    batch: null,
    nosync: false,
    aborted: false,
    flushed: false,
    loose: false,
    gate: false,
    later: false,
    formats: null,
    verify: false,
    synced: false,
    bound: false,
    suspended: false,
    finished: false,
    done: false,
    ends: false,
    epoch: 0,
    retried: false,
    original: null,
    error: null,
    own: null,
    cancel: null,
    halted: null,
    unanswered: null,
    silence: null,
    completed: false,
    for: null,
    stream: null,
    copied: false,
    wanted: false,
    final: null,
    resolve: null,
    reject: null,
    cost: void 0
  };
}
function dated(oid) {
  return oid === 1184 || oid === 1114 || oid === 1082;
}
function Entry(name, owner, oids) {
  return { name, owner, oids, columns: null, serializers: null, binary: null, binaryOf: null, state: "parsing", version: -1 };
}
function Rows(columns2) {
  let state = states.get(columns2);
  if (state === void 0) {
    state = {
      columns: columns2,
      seen: 0,
      object: null,
      array: null,
      variants: null,
      compilable: compiles && columns2.length <= 512 && !columns2.some((x) => String(x.name) === "__proto__")
    };
    states.set(columns2, state);
  }
  return state;
}
function Parsed(columns2, parsers, decoder) {
  const state = Rows(columns2), list2 = columns2.map(
    typeof parsers === "function" ? (c2, i) => parsers(c2, i) || null : (c2) => c2.type in parsers ? parsers[c2.type] || null : c2.parser
  );
  if (list2.every((x, i) => x === columns2[i].parser))
    return state;
  const variants = state.variants || (state.variants = []), found = variants.find((v) => v.list.every((x, i) => x === list2[i]));
  if (found)
    return found.state;
  const variant = { list: list2, state: Rows(columns2.map((c2, i) => list2[i] === c2.parser ? c2 : { ...c2, parser: list2[i], decode: list2[i] && decoder(c2.type, list2[i]) })) };
  variants.length === variety && variants.shift();
  variants.push(variant);
  return variant.state;
}
function read(state, array, text3, from) {
  const key2 = array ? "array" : "object";
  if (state[key2] !== null)
    return state[key2];
  if (!state.compilable || ++state.seen < after)
    return null;
  try {
    return state[key2] = compile(state.columns, array, text3, from);
  } catch (_) {
    compiles = state.compilable = false;
    return null;
  }
}
function compile(columns2, array, text3, from) {
  const locals = [], body = ["let l = 0"], at = "x, i, i + l";
  columns2.forEach((c2, j) => {
    c2.decode ? locals.push("d" + j + " = c[" + j + "].decode") : c2.parser && locals.push("p" + j + " = c[" + j + "].parser");
    const value2 = c2.decode ? "d" + j + "(" + at + ")" : c2.parser ? "p" + j + "(text(" + at + "))" : "text(" + at + ")";
    body.push(
      "l = (x[i] << 24) | (x[i + 1] << 16) | (x[i + 2] << 8) | x[i + 3]",
      "i += 4",
      "let v" + j + " = null",
      "l !== -1 && (v" + j + " = " + value2 + ", i += l)",
      from ? "v" + j + " = from(v" + j + ", c[" + j + "])" : ""
    );
  });
  body.push(
    array ? "return [" + columns2.map((c2, j) => "v" + j).join(",") + "]" : "return {" + columns2.map((c2, j) => key(c2.name) + ":v" + j).join(",") + "}"
  );
  return new Function(
    "c",
    "text",
    "from",
    // eslint-disable-line
    (locals.length ? "const " + locals.join(", ") + "\n" : "") + "return function row(x, i) {\n" + body.filter(Boolean).join("\n") + "\n}"
  )(columns2, text3, from);
}

// ../nm/node_modules/postgres/src/pool.js
var begins = /\bbegin\b/i;
var noop5 = () => {
};
var starts = /\bstart\b/gi;
var transaction = /^transaction\b/i;
function Pool(options, types2) {
  const { setTimeout: setTimeout2, clearTimeout: clearTimeout2, now: now2 } = options.timers, statements = Statements(options.scheduler), connections = /* @__PURE__ */ new Set(), list2 = [], waiting = Queue(), events = {
    parser: types2.parser,
    decoder: types2.decoder,
    binary: types2.binary,
    serializer: types2.serializer,
    plain: types2.plain,
    onready,
    onclose,
    onnotify: options.onnotify,
    onparameter,
    ontimed,
    typed: options.fetch_types === false,
    unknown: (oids) => !typesLoaded && types2.unknown(oids),
    need
  }, work = { fast: 0, slow: 0, at: 0 };
  const signal = { aborted: false, sockets: /* @__PURE__ */ new Set() }, replacing = [], eager = types2.named || !!options.eager_types, paused = /* @__PURE__ */ new Set();
  let opening = 0, ending2 = null, used = false, endTimer = null, retries = 0, failingSince = null, nextAttempt = 0, retryTimer = null, typesLoaded = options.fetch_types === false, typesError = null, typesFailed = 0, failure = null, typesLoading = false, retryTypes = null, typeRetries = 0, typesFailing = null;
  const pool = {
    query: query2,
    lease,
    withdraw,
    cancel: cancel3,
    end,
    close: close3,
    stats() {
      return {
        connections: connections.size,
        opening,
        idle: [...connections].filter((x) => inflight(x) === 0 && !x.lease).length,
        leased: [...connections].filter((x) => x.lease).length,
        waiting: waiting.length
      };
    }
  };
  return pool;
  function query2(q, lease2) {
    options.query_timeout && !q.timer && !q.settled && !q.cursorFn && !q.streaming && deadline(q);
    if (ending2 && !lease2)
      return q.reject(queryError(Errors.connection("CONNECTION_ENDED", options, options.host[0], options.port[0]), q, options.debug));
    if (q.parts)
      return batch(q, lease2);
    let built;
    try {
      built = q.build();
    } catch (error2) {
      return unbuilt(q, error2, lease2);
    }
    const free = !lease2 && options.max !== 1;
    if (q.options.simple && !built.values.length) {
      const known = (free || options.scheduler) && statements.known(built.text);
      q.alone = free && alone(known);
      options.scheduler && (q.cost = known);
      return place({ q, simple: built.text, exclusive: !!q.streaming || q.alone }, lease2);
    }
    if (q.onlyDescribe)
      return describeOnly(q, built, lease2);
    const statement2 = statements.get(built, options.prepare && q.options.prepare !== false);
    q.alone = free && alone(statement2.live ? statement2 : statements.known(built.text));
    q.wire = { statement: statement2, built };
    options.scheduler && (q.cost = statement2.cost);
    place({ q, statement: statement2, typed: !typesLoaded && unknown2(built.oids), exclusive: !!q.cursorFn || !!q.streaming || q.alone }, lease2);
  }
  function unknown2(oids) {
    for (let i = 0; i < oids.length; i++) {
      if (oids[i] && !types2.known(oids[i]))
        return true;
    }
    return false;
  }
  function deadline(q) {
    q.timer = setTimeout2(() => {
      q.timer = null;
      q.settled || (q.timedOut = true, cancel3(q).catch(noop5));
    }, options.query_timeout * 1e3);
  }
  function batch(q, lease2) {
    const parts3 = q.parts;
    if (!parts3.length)
      return q.resolve([]);
    for (let i = 0; i < parts3.length; i++) {
      try {
        parts3[i].build();
      } catch (error2) {
        error2 && typeof error2 === "object" && (error2.index = i);
        return unbuilt(q, error2, lease2);
      }
    }
    parts3.forEach((x) => {
      const built = x.built;
      x.wire = { statement: statements.get(built, options.prepare && x.options.prepare !== false), built };
    });
    const run3 = (c2) => (q.connection = c2, c2.batch(q, parts3), q.onwrite && q.onwrite());
    place({ q, run: run3, typed: !typesLoaded && parts3.some((x) => unknown2(x.built.oids)) }, lease2);
  }
  function describeOnly(q, built, lease2) {
    const statement2 = { name: "", text: built.text, oids: built.oids, columns: null }, run3 = (c2) => (q.connection = c2, c2.describe(statement2, built.oids, q).then(
      ({ params, columns: columns2 }) => q.resolve({ string: built.text, types: params, name: "", columns: columns2 }),
      (error2) => q.reject(queryError(error2, q, options.debug))
    ), q.onwrite && q.onwrite());
    lease2 ? run3(lease2.connection) : place({ run: run3, q, reject: (error2) => q.reject(queryError(error2, q, options.debug)) });
  }
  function unbuilt(q, error2, lease2) {
    error2 = queryError(error2, q, options.debug);
    if (!lease2 || lease2.released || lease2.connection.closed)
      return q.reject(error2);
    q.connection = lease2.connection;
    lease2.connection.local(q, error2);
    q.onwrite && q.onwrite();
  }
  function place(job2, lease2) {
    used = true;
    const missing = !lease2 && retype();
    if (missing)
      return reject(job2, missing);
    if (job2.q && job2.q.cancelled) {
      job2.q.reject(queryError(Errors.generic("57014", "canceling statement due to user request"), job2.q, options.debug));
      return job2.q.onwrite && job2.q.onwrite();
    }
    if (lease2) {
      return lease2.connection.closed ? job2.q.reject(queryError(lease2.connection.closed, job2.q, options.debug)) : lease2.released ? job2.q.reject(queryError(ended(lease2), job2.q, options.debug)) : run2(lease2.connection, job2);
    }
    if (signal.aborted)
      return reject(job2, Errors.connection("CONNECTION_DESTROYED", options, options.host[0], options.port[0]));
    if (failingFast())
      return reject(job2, copy2(failure.error));
    const c2 = waiting.length === 0 && pick(job2);
    if (c2)
      return run2(c2, job2);
    waiting.push(wait(job2));
    drain();
  }
  function wait(job2) {
    if (!options.queue_timeout)
      return job2;
    job2.timer = setTimeout2(() => {
      job2.timer = null;
      waiting.remove((x) => x === job2) && reject(job2, Errors.generic(
        "QUEUE_TIMEOUT",
        "Waited more than " + options.queue_timeout + " seconds for a connection"
      ));
    }, options.queue_timeout * 1e3);
    typeof job2.timer.unref === "function" && job2.timer.unref();
    return job2;
  }
  function started(job2) {
    job2.timer && (clearTimeout2(job2.timer), job2.timer = null);
  }
  function run2(c2, job2) {
    started(job2);
    hold(c2);
    if (job2.run)
      return job2.run(c2);
    job2.q.connection = c2;
    job2.simple !== void 0 ? c2.simple(job2.q, job2.simple) : c2.send(job2.q);
    job2.q.onwrite && job2.q.onwrite();
  }
  function drain() {
    while (waiting.length) {
      const job2 = waiting.peek(), c2 = pick(job2);
      if (!c2 && !copying(job2))
        break;
      waiting.shift();
      !c2 ? reject(job2, Errors.generic("COPY_IN_PROGRESS", "You cannot execute queries during copy")) : job2.lease ? grant(c2, job2) : run2(c2, job2);
    }
    waiting.length && listened(channels.pool) && event("wait", null, { waiting: waiting.length });
    grow();
  }
  function plain3(job2) {
    return !!job2.q && !job2.lease && !job2.exclusive && !job2.run;
  }
  function copying(job2) {
    if (!job2.q || connections.size + opening < options.max || connections.size === 0)
      return false;
    for (let i = 0; i < list2.length; i++) {
      const x = list2[i].blocker;
      if (!(x && x.streaming && x.open))
        return false;
    }
    return true;
  }
  function pick(job2) {
    const statement2 = job2.statement, any = !statement2 || !statement2.name, pipelined = !job2.lease && !job2.exclusive;
    if (!typesLoaded && (eager ? job2.lease || job2.typed : job2.typed))
      return eager || need(), null;
    let best = null, load = 0, free = false, soon = false, notables = false;
    for (let i = 0; i < list2.length; i++) {
      const c2 = list2[i];
      c2.loading && !c2.closed && (soon = true);
      c2.notables > 0 && (notables = true);
      const n = usable(c2) ? inflight(c2) : -1;
      if (n === 0 || n === 1 && typing(c2)) {
        if (any || c2.prepared.has(statement2.name))
          return c2;
        free || (best = c2, load = n, free = true);
      } else if (n > 0 && pipelined && n < options.max_pipeline && (!best || n < load)) {
        best = c2;
        load = n;
      }
    }
    if (free)
      return best;
    if (soon || connections.size + opening < options.max && (!failingSince || now2() >= nextAttempt))
      return null;
    best && options.scheduler && job2.q && (notables || needed(job2)) && (best = scheduled(job2) || best);
    return best && opening && inflight(best) >= Math.ceil(waiting.length / (opening + 1)) ? null : best;
  }
  function needed(job2) {
    return !job2.q.cost || job2.q.cost.est === void 0 || job2.q.cost.est >= notable;
  }
  function scheduled(job2) {
    const t2 = now2(), e = job2.q.cost ? job2.q.cost.est : void 0;
    if (e === void 0 || e < slow)
      return soonest(t2, Infinity, false);
    let heavy = 0;
    for (let i = 0; i < list2.length; i++)
      list2[i].heavies > 0 && inflight(list2[i]) && heavy++;
    decay(t2);
    const reserve = Math.max(1, Math.min(Math.ceil(work.fast / 2e3 * 1.5) + 1, connections.size - Math.ceil(work.slow / 2e3)));
    return heavy < connections.size - reserve ? soonest(t2, Infinity, false) : soonest(t2, 2 * e, true) || soonest(t2, Infinity, false);
  }
  function soonest(t2, most, heavy) {
    let best = null, value2 = Infinity, ties = 0;
    for (let i = 0; i < list2.length; i++) {
      const c2 = list2[i], v = usable(c2) && inflight(c2) < options.max_pipeline && (!heavy || c2.heavies > 0) ? backlog(c2, t2) : Infinity;
      if (v <= most && v < value2)
        best = c2, value2 = v, ties = 1;
      else if (v <= most && v === value2 && v !== Infinity && Math.random() * ++ties < 1)
        best = c2;
    }
    return best;
  }
  function ontimed(sample, t2) {
    decay(t2);
    sample < slow ? work.fast += sample : work.slow += sample;
  }
  function decay(t2) {
    const d2 = Math.exp((work.at - t2) / 2e3);
    work.fast *= d2;
    work.slow *= d2;
    work.at = t2;
  }
  function grow() {
    if (ending2 && waiting.length === 0)
      return;
    if (failingSince !== null) {
      if (opening || !waiting.length || retryTimer || [...connections].some((x) => x.loading))
        return;
      const wait2 = nextAttempt - now2();
      return wait2 > 0 ? retryTimer = setTimeout2(() => (retryTimer = null, grow()), wait2) : connect2();
    }
    let loading = 0;
    for (const c2 of connections)
      c2.loading && loading++;
    const wanted = Math.max(
      Math.min(waiting.length - opening - loading, options.max - connections.size - opening),
      used && !ending2 ? Math.min(options.min, options.max) - connections.size - opening : 0
    );
    for (let i = 0; i < wanted; i++)
      connect2();
  }
  function connect2() {
    opening++;
    retryTimer && (clearTimeout2(retryTimer), retryTimer = null);
    (options.open || open)(options, signal, replacing.length ? replacing.shift() : 0).then(opened, failed);
  }
  function copy2(error2) {
    if (!error2 || typeof error2 !== "object")
      return error2;
    const x = Object.create(Object.getPrototypeOf(error2), Object.getOwnPropertyDescriptors(error2));
    Object.defineProperty(x, "stack", { value: error2.stack, writable: true, configurable: true });
    ["query", "parameters", "args", "types"].forEach((k) => delete x[k]);
    return x;
  }
  function failingFast() {
    return !!failure && retries > 1 && opening === 0 && now2() < nextAttempt && stuck();
  }
  function stuck() {
    for (const c2 of connections) {
      if (!c2.lease)
        return false;
    }
    return true;
  }
  function opened(ready) {
    opening--;
    if (signal.aborted || ending2 && waiting.length === 0) {
      ready.socket.destroy();
      return finishing();
    }
    Object.entries(ready.parameters).forEach(([k, v]) => onparameter(k, v));
    const c2 = Connection(ready, options, events);
    c2.index = ready.index || 0;
    connections.add(c2);
    list2.push(c2);
    lifetime(c2);
    listened(channels.pool) && event("open", c2);
    typesLoaded || !eager || (typesLoading ? c2.loading = true : loadTypes(c2));
    c2.loading || c2.typing || eager && typesLoading || recovered();
    drain();
  }
  function recovered() {
    retries = 0;
    failingSince = null;
    failure = null;
  }
  function need(c2) {
    c2 && paused.add(c2);
    if (typesLoaded)
      return resume();
    if (typesLoading)
      return;
    typesLoading = true;
    const idle2 = [...connections].find((x) => !paused.has(x) && usable(x) && inflight(x) === 0);
    idle2 ? fetched(types2.load(runner(idle2))) : (options.open || open)(options, signal, 0).then((ready) => {
      const c3 = Connection(ready, options, {
        ...events,
        onready: noop5,
        onclose: () => signal.sockets.delete(ready.socket),
        onparameter: noop5,
        ontimed: noop5,
        need: noop5
      });
      signal.sockets.add(ready.socket);
      signal.aborted && c3.destroy();
      fetched(types2.load(runner(c3)).finally(() => c3.closed || c3.close()));
    }, (error2) => fetched(Promise.reject(error2)));
  }
  function fetched(loading) {
    let failure2 = null;
    loading.then(() => typesLoaded = true, (error2) => answered(error2) ? typesLoaded = true : failure2 = error2).then(() => {
      typesLoading = false;
      events.typed = typesLoaded;
      if (typesLoaded) {
        typeRetries = 0;
        typesFailing = null;
        return resume();
      }
      if (signal.aborted)
        return;
      typesFailing === null && (typesFailing = now2());
      typeRetries++;
      if (options.connect_timeout && now2() - typesFailing >= options.connect_timeout * 1e3) {
        typeRetries = 0;
        typesFailing = null;
        return [...paused].forEach((x) => {
          paused.delete(x);
          x.destroy(failure2 || Errors.connection("CONNECTION_CLOSED", options, x.host, x.port));
        });
      }
      const wait2 = 1e3 * (typeof options.backoff === "function" ? options.backoff(typeRetries) : options.backoff);
      paused.size && (retryTypes = setTimeout2(() => (retryTypes = null, need()), wait2));
    });
  }
  function answered(error2) {
    return error2 instanceof PostgresError && !/^(08|57P)/.test(error2.code);
  }
  function resume() {
    const xs = [...paused];
    paused.clear();
    xs.forEach((x) => x.closed || x.go());
    drain();
  }
  function runner(c2) {
    return (text3) => new Promise((resolve, reject2) => {
      const q = new Query([text3], [], Object.assign(() => {
      }, { options }), { simple: true });
      q.executed = true;
      q.watch(resolve, reject2);
      bound(c2, q);
      c2.simple(q, text3);
    });
  }
  function bound(c2, q) {
    if (!options.query_timeout)
      return;
    const timer = setTimeout2(() => q.settled || c2.cancel(q).catch(noop5), options.query_timeout * 1e3);
    q.watch(() => clearTimeout2(timer), () => clearTimeout2(timer));
  }
  function retype() {
    if (!typesError)
      return null;
    if (now2() - typesFailed < 1e3)
      return copy2(typesError);
    typesError = null;
    connections.forEach((x) => x.loading = true);
    [...connections].some((x) => !x.closed && (loadTypes(x), true));
    return null;
  }
  function loadTypes(c2) {
    hold(c2);
    typesLoading = true;
    c2.loading = types2.named;
    c2.typing = null;
    types2.load((text3) => new Promise((resolve, reject2) => {
      const q = new Query([text3], [], Object.assign(() => {
      }, { options }), { simple: true });
      q.executed = true;
      q.watch(resolve, reject2);
      types2.named || (c2.typing = q);
      bound(c2, q);
      c2.simple(q, text3);
    })).then(
      () => typesLoaded = true,
      (error2) => answered(error2) ? typesLoaded = true : error2 && error2.code === "TYPE_NOT_FOUND" && (typesError = error2, typesFailed = now2())
    ).then(() => {
      typesLoading = false;
      events.typed = typesLoaded;
      c2.typing = null;
      connections.forEach((x) => x.loading = !typesLoaded && !typesError);
      (typesLoaded || typesError) && recovered();
      typesError ? waiting.take().forEach((job2) => reject(job2, copy2(typesError))) : typesLoaded || [...connections].some((x) => !x.closed && !x.typing && (loadTypes(x), true));
      drain();
    });
  }
  function failed(error2) {
    opening--;
    if (signal.aborted)
      return finishing();
    attempted(error2);
    ending2 ? finishing() : grow();
  }
  function attempted(error2) {
    failingSince === null && (failingSince = now2());
    retries++;
    nextAttempt = now2() + 1e3 * (typeof options.backoff === "function" ? options.backoff(retries) : options.backoff);
    const transient = !!error2 && (error2.code === "CONNECTION_CLOSED" || error2.code === "53300"), expired = options.connect_timeout && now2() - failingSince >= options.connect_timeout * 1e3;
    failure = !transient || expired ? { error: error2 } : null;
    stuck() && opening === 0 && (failure || ending2) && waiting.take().forEach((job2, i) => reject(job2, i ? copy2(error2) : error2));
  }
  function reject(job2, error2) {
    started(job2);
    job2.lease ? job2.reject(error2) : job2.q ? job2.q.reject(queryError(error2, job2.q, options.debug)) : job2.reject(error2);
  }
  function lifetime(c2) {
    const life = typeof options.max_lifetime === "function" ? options.max_lifetime() : options.max_lifetime;
    life && (c2.lifeTimer = unref(setTimeout2(() => {
      c2.retiring = true;
      inflight(c2) === 0 && !c2.lease && c2.close();
    }, life * 1e3)));
    idle(c2);
  }
  function event(name, c2, extra) {
    channels.pool.publish({
      event: name,
      connection: c2 ? c2.id : null,
      host: c2 ? c2.host : null,
      port: c2 ? c2.port : null,
      database: options.database,
      stats: pool.stats(),
      ...extra
    });
  }
  function idle(c2) {
    listened(channels.pool) && event("idle", c2);
    if (inflight(c2) || c2.lease)
      return;
    options.unref_sockets && !c2.loading && waiting.length === 0 && c2.unref();
    if (!options.idle_timeout)
      return;
    c2.idleSince = now2();
    c2.idleTimer || (c2.idleTimer = unref(setTimeout2(() => idled(c2), options.idle_timeout * 1e3)));
  }
  function hold(c2) {
    options.unref_sockets && c2.ref();
  }
  function unref(timer) {
    options.unref_sockets && timer && typeof timer.unref === "function" && timer.unref();
    return timer;
  }
  function idled(c2) {
    c2.idleTimer = null;
    if (inflight(c2) || c2.lease || c2.closed)
      return;
    if (connections.size <= options.min)
      return;
    const left = options.idle_timeout * 1e3 - (now2() - c2.idleSince);
    left >= 1 ? c2.idleTimer = unref(setTimeout2(() => idled(c2), left)) : c2.close();
  }
  function onready(c2) {
    if (c2.releasing) {
      if (inflight(c2))
        return;
      c2.releasing = false;
      if (c2.status !== "I")
        return c2.close();
    }
    if (inflight(c2) === 0 && !c2.lease && (c2.retiring || ending2 && waiting.length === 0))
      return c2.close();
    idle(c2);
    while (waiting.length > connections.size + opening && usable(c2) && inflight(c2) < options.max_pipeline && plain3(waiting.peek()))
      run2(c2, waiting.shift());
    waiting.length && !c2.lease && inflight(c2) < options.max_pipeline && drain();
    ending2 && waiting.length === 0 && finishing();
  }
  function onclose(c2, error2) {
    connections.delete(c2) && list2.splice(list2.indexOf(c2), 1);
    (c2.loading || c2.typing) && !signal.aborted && attempted(copy2(error2));
    paused.delete(c2);
    ending2 || replacing.push((c2.index + 1) % (options.path ? 1 : options.host.length));
    replacing.length > options.max && replacing.shift();
    c2.retired && c2.retired.forEach((r) => r());
    c2.idleTimer && clearTimeout2(c2.idleTimer);
    c2.lifeTimer && clearTimeout2(c2.lifeTimer);
    c2.lease && c2.lease.onclose && c2.lease.onclose(
      error2.cause && error2.cause.severity === "FATAL" && !c2.uncertain ? error2.cause : error2.code === "CONNECTION_DESTROYED" ? Errors.connection("CONNECTION_CLOSED", options, c2.host, c2.port) : error2
    );
    options.onclose && options.onclose(c2.id, error2);
    listened(channels.pool) && event("close", c2, { error: error2 });
    connections.size === 0 && opening === 0 && statements.clear();
    drain();
    ending2 && finishing();
  }
  function onparameter(k, v) {
    options.parameters[k] !== v && (options.parameters[k] = v, options.onparameter && options.onparameter(k, v));
  }
  async function lease(kind2, handle) {
    used = true;
    await 1;
    if (handle && handle.cancelled)
      throw withdrawn(kind2);
    if (ending2)
      throw Errors.connection("CONNECTION_ENDED", options, options.host[0], options.port[0]);
    if (failingFast())
      throw copy2(failure.error);
    const missing = retype();
    if (missing)
      throw missing;
    return new Promise((resolve, reject2) => {
      const job2 = wait({ lease: true, kind: kind2, resolve, reject: reject2, queued: listened(channels.pool) ? now2() : 0 });
      handle && (handle.job = job2);
      waiting.push(job2);
      drain();
    });
  }
  function grant(c2, job2) {
    started(job2);
    hold(c2);
    c2.idleTimer && (clearTimeout2(c2.idleTimer), c2.idleTimer = null);
    let chain = Promise.resolve(), released = false, lost;
    const queries = /* @__PURE__ */ new Set(), closed = new Promise((_, reject2) => lost = reject2);
    closed.catch(() => {
    });
    const x = {
      kind: job2.kind,
      error: null,
      connection: c2,
      closed,
      released: false,
      send(q) {
        if (c2.closed)
          return q.reject(queryError(c2.closed, q, options.debug));
        if (released)
          return q.reject(queryError(ended(x), q, options.debug));
        queries.add(q);
        chain = chain.then(() => new Promise((resolve) => {
          const done2 = () => (queries.delete(q), resolve());
          q.onwrite = resolve;
          q.watch(done2, done2);
          query2(q, x);
        }));
      },
      cancel() {
        return Promise.all([...queries].filter((y) => !y.settled).map(cancel3)).then(noop5);
      },
      release() {
        if (released)
          return;
        x.released = released = true;
        queries.clear();
        c2.lease === x && (c2.lease = null);
        listened(channels.pool) && event("release", c2, { kind: job2.kind });
        if (c2.closed)
          return;
        if (inflight(c2))
          return c2.releasing = true;
        c2.status === "I" ? onready(c2) : c2.close();
      },
      onclose(error2) {
        x.error = error2;
        lost(error2);
      }
    };
    c2.lease = x;
    listened(channels.pool) && event("lease", c2, { kind: job2.kind, waited: job2.queued ? now2() - job2.queued : 0 });
    job2.resolve(x);
  }
  function ended(lease2) {
    return Errors.generic("UNSAFE_TRANSACTION", "The " + lease2.kind + " has ended");
  }
  function withdraw(handle) {
    handle.cancelled = true;
    const job2 = handle.job;
    job2 && waiting.remove((x) => x === job2) && reject(job2, withdrawn(job2.kind));
    return Promise.resolve();
  }
  function withdrawn(kind2) {
    return Errors.generic("57014", "canceling the " + kind2 + " waiting for a connection due to user request");
  }
  function cancel3(q) {
    if (waiting.remove((x) => x.q === q && (started(x), true))) {
      q.reject(queryError(Errors.generic("57014", "canceling statement due to user request"), q, options.debug));
      return Promise.resolve();
    }
    if (q.connection)
      return q.connection.cancel(q);
    q.cancelled = true;
    return Promise.resolve();
  }
  function end({ timeout = null } = {}) {
    if (ending2)
      return ending2;
    ending2 = new Promise((resolve) => {
      pool.ended = resolve;
      timeout !== null && (endTimer = setTimeout2(destroy, timeout * 1e3));
      retryTimer && (clearTimeout2(retryTimer), retryTimer = null);
      Promise.resolve().then(finishing);
    });
    return ending2;
  }
  function finishing() {
    if (!pool.ended)
      return;
    if (waiting.length === 0)
      connections.forEach((c2) => inflight(c2) === 0 && !c2.lease && c2.close());
    if (connections.size === 0 && opening === 0 && waiting.length) {
      const error2 = Errors.connection("CONNECTION_ENDED", options, options.host[0], options.port[0]);
      waiting.take().forEach((job2) => reject(job2, error2));
    }
    if (connections.size === 0 && (opening === 0 || signal.aborted) && waiting.length === 0) {
      endTimer && clearTimeout2(endTimer);
      retryTimer && clearTimeout2(retryTimer);
      retryTypes && clearTimeout2(retryTypes);
      const resolve = pool.ended;
      pool.ended = null;
      resolve();
    }
  }
  function destroy() {
    endTimer = null;
    signal.aborted = true;
    signal.sockets.forEach((x) => x.destroy());
    const error2 = Errors.connection("CONNECTION_DESTROYED", options, options.host[0], options.port[0]);
    waiting.take().forEach((job2) => reject(job2, error2));
    connections.forEach((c2) => c2.destroy());
    connections.size === 0 && finishing();
  }
  function close3() {
    used = false;
    return Promise.all([...connections].map(
      (c2) => c2.lease ? new Promise((r) => (c2.retiring = true, (c2.retired || (c2.retired = [])).push(r))) : c2.close()
    ));
  }
}
var Waiting = class {
  constructor() {
    this.xs = [];
    this.head = 0;
  }
  get length() {
    return this.xs.length - this.head;
  }
  push(x) {
    return this.xs.push(x);
  }
  peek() {
    return this.xs[this.head];
  }
  shift() {
    const xs = this.xs, x = xs[this.head];
    xs[this.head++] = void 0;
    this.head === xs.length ? (this.xs = [], this.head = 0) : this.head > 1024 && this.head * 2 > xs.length && (this.xs = xs.slice(this.head), this.head = 0);
    return x;
  }
  take() {
    const all = this.xs.slice(this.head);
    this.xs = [];
    this.head = 0;
    return all;
  }
  remove(fn) {
    for (let i = this.head; i < this.xs.length; i++) {
      if (fn(this.xs[i]))
        return this.xs.splice(i, 1), true;
    }
    return false;
  }
};
function Queue() {
  return new Waiting();
}
var limit2 = 2e3;
function alone(x) {
  return x.alone === void 0 ? x.alone = opens(x.text) : x.alone;
}
function opens(text3) {
  if (begins.test(text3))
    return true;
  starts.lastIndex = 0;
  let match;
  while (match = starts.exec(text3)) {
    const from = match.index + 5;
    let i = from;
    while (true) {
      while (i < text3.length && /\s/.test(text3[i]))
        i++;
      if (text3[i] !== "/" || text3[i + 1] !== "*")
        break;
      const end = text3.indexOf("*/", i + 2);
      if (end === -1)
        return false;
      i = end + 2;
    }
    if (i > from && transaction.test(text3.slice(i, i + 12)))
      return true;
    starts.lastIndex = Math.max(starts.lastIndex, i);
  }
  return false;
}
function Statements(scheduler) {
  const prefix = Math.random().toString(36).slice(2, 10), map = /* @__PURE__ */ new Map(), templates = /* @__PURE__ */ new WeakMap();
  let counter = 1, clock3 = 0;
  const texts = /* @__PURE__ */ new Map();
  return { get, clear, known };
  function known(text3) {
    let x = texts.get(text3);
    if (x)
      return x;
    texts.set(text3, x = { text: text3, est: void 0, alone: void 0, params: void 0 });
    texts.size > limit2 && texts.delete(texts.keys().next().value);
    return x;
  }
  function get(built, prepare) {
    if (!prepare)
      return unnamed(built.text);
    const tagged = !built.dynamic && (templates.get(built.strings) || set(built.strings)), oids = built.oids;
    if (tagged && tagged.last && tagged.last.live && same2(tagged.oids, oids))
      return tagged.last.used = clock3++, tagged.last;
    const types2 = oids.join(), cached = tagged && tagged.map.get(types2);
    if (cached && cached.live)
      return cached.used = clock3++, tagged.oids = oids, tagged.last = cached;
    const key2 = types2 + "\0" + built.text;
    let statement2 = map.get(key2);
    statement2 ? statement2.used = clock3++ : statement2 = add(key2, built.text);
    tagged && (tagged.map.set(types2, statement2), tagged.oids = oids, tagged.last = statement2);
    return statement2;
  }
  function same2(a, b) {
    if (a.length !== b.length)
      return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i])
        return false;
    }
    return true;
  }
  function unnamed(text3) {
    return {
      key: null,
      live: false,
      name: "",
      text: text3,
      ends: void 0,
      shape: void 0,
      version: 0,
      used: 0,
      cost: scheduler ? known(text3) : null,
      seen: known(text3)
    };
  }
  function add(key2, text3) {
    const statement2 = {
      key: key2,
      live: true,
      name: prefix + counter++,
      text: text3,
      ends: void 0,
      shape: void 0,
      version: 0,
      used: clock3++,
      cost: { est: void 0 },
      alone: void 0,
      seen: known(text3)
    };
    map.set(key2, statement2);
    map.size > limit2 && evict();
    return statement2;
  }
  function evict() {
    let oldest = null;
    for (const x of map.values())
      (!oldest || x.used < oldest.used) && (oldest = x);
    oldest.live = false;
    map.delete(oldest.key);
  }
  function set(strings) {
    const x = { map: /* @__PURE__ */ new Map(), oids: null, last: null };
    templates.set(strings, x);
    return x;
  }
  function clear() {
    map.forEach((x) => x.live = false);
    map.clear();
  }
}
function inflight(c2) {
  return c2.sent.length + c2.pending.length;
}
function typing(c2) {
  return !!c2.typing && !c2.typing.settled;
}
function exclusive(c2) {
  const x = c2.blocker;
  return x !== null && !!(x.flushing || x.streaming || x.alone);
}
function usable(c2) {
  return !c2.closed && !c2.closing && !c2.cancelling && !c2.lease && !c2.releasing && !c2.retiring && !c2.loading && !exclusive(c2);
}
function backlog(c2, t2) {
  const sent = c2.sent;
  if (sent.length === 0)
    return c2.pending.length === 0 ? (c2.weight = 0, c2.heavies = 0, 0) : c2.weight;
  const e = sent[0].cost || 0, elapsed = t2 - c2.headSince;
  return c2.weight - e + (elapsed < e ? e - elapsed : elapsed);
}

// ../nm/node_modules/postgres/src/subscribe.js
var noop6 = () => {
};
var statusInterval = 1e4;
var epoch = BigInt(Date.UTC(2e3, 0, 1)) * 1000n;
var lsnToString = (x) => (x >> 32n).toString(16).toUpperCase() + "/" + (x & 0xFFFFFFFFn).toString(16).toUpperCase();
function Subscribe(postgres2, options) {
  const subscribers = /* @__PURE__ */ new Map(), persistent = !!options.slot, slot = options.slot || "postgresjs_" + Math.random().toString(36).slice(2), state = {}, timers = options.timers;
  let connection2, current = null, ended = false, retries = 0, timer = null, wake = null;
  const sql2 = subscribe.sql = postgres2({
    ...options,
    query_timeout: 0,
    transform: { column: {}, value: {}, row: {} },
    max: 1,
    idle_timeout: null,
    max_lifetime: null,
    connection: {
      ...options.connection,
      replication: "database"
    },
    onclose: () => {
      current && current.stop();
      current = null;
      state.pid = state.secret = void 0;
      ended || restart();
    },
    no_subscribe: true,
    eager_types: true
  });
  const end = sql2.end, close3 = sql2.close;
  sql2.end = async () => {
    ended = true;
    timer && (timers.clearTimeout(timer), timer = null, wake());
    current && await current.finish();
    return end();
  };
  sql2.close = async () => {
    current && await current.finish();
    return close3();
  };
  return subscribe;
  async function subscribe(event, fn, onsubscribe = noop6, onerror) {
    event = parseEvent(event);
    connection2 || (connection2 = init());
    const subscriber = { fn, onsubscribe, onerror };
    const fns = subscribers.has(event) ? subscribers.get(event).add(subscriber) : subscribers.set(event, /* @__PURE__ */ new Set([subscriber])).get(event);
    const unsubscribe = () => {
      fns.delete(subscriber);
      fns.size === 0 && subscribers.delete(event);
    };
    return connection2.then(() => {
      onsubscribe();
      return { unsubscribe, state, sql: sql2 };
    }, (error2) => {
      unsubscribe();
      connection2 = null;
      throw error2;
    });
  }
  function restart() {
    if (timer)
      return;
    const delay = Math.min(100 * 2 ** retries++, 1e4);
    connection2 = new Promise((r) => {
      wake = r;
      timer = timers.setTimeout(() => {
        timer = null;
        r();
      }, retries === 1 ? 0 : delay);
    }).then(() => ended || init()).then(
      (x) => {
        retries = 0;
        ended || subscribers.forEach((event) => event.forEach(({ onsubscribe }) => onsubscribe()));
        return x;
      },
      (error2) => {
        report(error2);
        ended || restart();
      }
    );
    connection2.catch(noop6);
  }
  async function init() {
    if (!options.publications)
      throw new Error("Missing publication names");
    await sql2.unsafe(`CREATE_REPLICATION_SLOT ${slot}${persistent ? "" : " TEMPORARY"} LOGICAL pgoutput NOEXPORT_SNAPSHOT`).catch((error2) => {
      if (!persistent || error2.code !== "42710")
        throw error2;
    });
    const query2 = sql2.unsafe(`START_REPLICATION SLOT ${slot} LOGICAL 0/0 (proto_version '1', publication_names '${options.publications}')`);
    query2.watch(null, noop6);
    const stream = await query2.writable();
    current = Stream3(stream);
    state.pid = query2.state && query2.state.pid;
    state.secret = query2.state && query2.state.secret;
    return current;
  }
  function Stream3(stream) {
    const relations2 = {};
    let acked = 0n, received = 0n, transaction2 = null, queue2 = null, failed = false, stopped = false, timer2 = timers.setTimeout(tick, statusInterval), soon = null;
    stream.on("data", data);
    stream.on("error", (error2) => failed || report(error2));
    stream.on("close", () => {
      const unexpected = !stopped;
      stop2();
      unexpected && close3();
    });
    return { stop: stop2, finish: finish2 };
    function data(x) {
      if (x[0] === 119) {
        received = max(received, x.readBigUInt64BE(9));
        parse2(x.subarray(25), relations2, sql2.options.parsers, message, options.transform);
      } else if (x[0] === 107) {
        received = max(received, x.readBigUInt64BE(1));
        idle() && (acked = max(acked, received));
        x[17] && status();
      }
    }
    function message(kind2, x, info) {
      if (kind2 === "begin")
        return transaction2 = { lsn: x.lsn, end: null, time: x.time, xid: x.xid };
      if (kind2 === "commit") {
        const done2 = transaction2;
        done2.end = x.end;
        transaction2 = null;
        return run2(() => commit(done2));
      }
      const at = transaction2 || {};
      info.lsn = at.lsn && lsnToString(at.lsn);
      info.time = at.time;
      info.xid = at.xid;
      run2(() => handle(x, info));
    }
    function run2(fn) {
      if (failed || stopped)
        return;
      if (queue2) {
        queue2 = queue2.then(() => failed || stopped ? null : fn());
        return;
      }
      const result = fn();
      if (result && typeof result.then === "function") {
        queue2 = result;
        stream.pause();
        drain();
      }
    }
    function drain() {
      const at = queue2;
      at.then(() => {
        if (queue2 !== at)
          return queue2 && drain();
        queue2 = null;
        stopped || failed || stream.resume();
      }, noop6);
    }
    function commit(done2) {
      acked = max(acked, done2.end);
      persistent && !soon && (soon = timers.setImmediate(() => (soon = null, status())));
    }
    function handle(row, info) {
      const path2 = info.relation.schema + "." + info.relation.table, key2 = row && info.relation.keys.length ? "=" + info.relation.keys.map((x) => row[x.name]) : "", pending = [];
      call2(pending, "*", row, info);
      call2(pending, "*:" + path2, row, info);
      key2 && call2(pending, "*:" + path2 + key2, row, info);
      call2(pending, info.command, row, info);
      call2(pending, info.command + ":" + path2, row, info);
      key2 && call2(pending, info.command + ":" + path2 + key2, row, info);
      return pending.length ? Promise.all(pending) : null;
    }
    function call2(pending, event, row, info) {
      subscribers.has(event) && subscribers.get(event).forEach((subscriber) => {
        let result;
        try {
          result = subscriber.fn(row, info, event);
        } catch (error2) {
          return fail2(error2, subscriber);
        }
        result && typeof result.then === "function" && pending.push(result.catch((error2) => fail2(error2, subscriber)));
      });
    }
    function fail2(error2, subscriber) {
      report(error2, subscriber);
      if (!persistent || failed)
        return;
      failed = true;
      queue2 = null;
      stop2();
      stream.destroy(new Error("A subscriber failed, so the transaction is delivered again"));
      close3();
    }
    function idle() {
      return !transaction2 && !queue2;
    }
    function tick() {
      timer2 = null;
      if (stopped)
        return;
      status();
      timer2 = timers.setTimeout(tick, statusInterval);
    }
    function status() {
      if (stopped || stream.destroyed || !stream.writable)
        return;
      const x = Buffer.alloc(34);
      x[0] = 114;
      x.writeBigUInt64BE(acked, 1);
      x.writeBigUInt64BE(acked, 9);
      x.writeBigUInt64BE(acked, 17);
      x.writeBigInt64BE(BigInt(Date.now()) * 1000n - epoch, 25);
      stream.write(x);
    }
    async function finish2() {
      queue2 && await queue2.catch(noop6);
      if (!failed) {
        idle() && (acked = max(acked, received));
        status();
      }
      stop2();
      stream.destroyed || await new Promise((r) => (stream.once("close", r), stream.end()));
    }
    function stop2() {
      if (stopped)
        return;
      stopped = true;
      timer2 && timers.clearTimeout(timer2);
      soon && timers.clearImmediate(soon);
      timer2 = soon = null;
    }
  }
  function report(error2, subscriber) {
    const handlers = subscriber ? [subscriber.onerror] : [...subscribers.values()].flatMap((x) => [...x].map((x2) => x2.onerror));
    const listeners = handlers.filter(Boolean);
    listeners.length ? listeners.forEach((fn) => fn(error2)) : console.error("postgres.js: logical replication error", error2);
  }
}
function max(a, b) {
  return a > b ? a : b;
}
function Time(x) {
  return new Date(Date.UTC(2e3, 0, 1) + Number(x / 1000n));
}
function parse2(x, relations2, parsers, message, transform) {
  const type = x[0];
  if (type === 82) {
    let i = 1;
    const r = relations2[x.readUInt32BE(i)] = {
      schema: x.toString("utf8", i += 4, i = x.indexOf(0, i)) || "pg_catalog",
      table: x.toString("utf8", i + 1, i = x.indexOf(0, i + 1)),
      columns: Array(x.readUInt16BE(i += 2)),
      keys: []
    };
    i += 2;
    let columnIndex = 0, column2;
    while (i < x.length) {
      column2 = r.columns[columnIndex++] = {
        key: x[i++],
        name: transform.column.from ? transform.column.from(x.toString("utf8", i, i = x.indexOf(0, i))) : x.toString("utf8", i, i = x.indexOf(0, i)),
        type: x.readUInt32BE(i += 1),
        parser: parsers[x.readUInt32BE(i)],
        atttypmod: x.readUInt32BE(i += 4)
      };
      column2.key && r.keys.push(column2);
      i += 4;
    }
  } else if (type === 66) {
    message("begin", { lsn: x.readBigUInt64BE(1), time: Time(x.readBigInt64BE(9)), xid: x.readUInt32BE(17) });
  } else if (type === 67) {
    message("commit", { lsn: x.readBigUInt64BE(2), end: x.readBigUInt64BE(10) });
  } else if (type === 73) {
    const relation = relations2[x.readUInt32BE(1)];
    message("change", tuples(x, relation.columns, 8, transform).row, { command: "insert", relation });
  } else if (type === 68) {
    let i = 1;
    const relation = relations2[x.readUInt32BE(i)];
    i += 4;
    const key2 = x[i] === 75;
    message(
      "change",
      key2 || x[i] === 79 ? tuples(x, relation.columns, i += 3, transform).row : null,
      { command: "delete", relation, key: key2 }
    );
  } else if (type === 85) {
    let i = 1;
    const relation = relations2[x.readUInt32BE(i)];
    i += 4;
    const key2 = x[i] === 75;
    const xs = key2 || x[i] === 79 ? tuples(x, relation.columns, i += 3, transform) : null;
    xs && (i = xs.i);
    const { row } = tuples(x, relation.columns, i + 3, transform);
    message("change", row, { command: "update", relation, key: key2, old: xs && xs.row });
  } else if (type === 84) {
    const count = x.readUInt32BE(1), flags = x[5];
    for (let i = 0; i < count; i++) {
      message("change", null, {
        command: "truncate",
        relation: relations2[x.readUInt32BE(6 + i * 4)],
        cascade: (flags & 1) === 1,
        restartIdentity: (flags & 2) === 2
      });
    }
  }
}
function tuples(x, columns2, xi, transform) {
  let type, column2, value2;
  const row = {};
  for (let i = 0; i < columns2.length; i++) {
    type = x[xi++];
    column2 = columns2[i];
    value2 = type === 110 ? null : type === 117 ? void 0 : column2.parser(x.toString("utf8", xi + 4, xi += 4 + x.readUInt32BE(xi)));
    value2 = transform.value.from ? transform.value.from(value2, column2) : value2;
    column2.name === "__proto__" ? own2(row, column2.name, value2) : row[column2.name] = value2;
  }
  return { i: xi, row: transform.row.from ? transform.row.from(row) : row };
}
function parseEvent(x) {
  const [, command, path2, key2] = x.match(/^(\*|(?:insert|update|delete|truncate)(?=:|$))?:?([^=]+)?=?(.+)?/i);
  return (command ? command.toLowerCase() : "*") + (path2 ? ":" + (path2.indexOf(".") === -1 ? "public." + path2 : path2) : "") + (key2 ? "=" + key2 : "");
}

// ../nm/node_modules/postgres/src/large.js
import Stream2 from "stream";
function largeObject(sql2, oid, mode = 131072 | 262144) {
  return new Promise(async (resolve, reject) => {
    await sql2.begin(async (sql3) => {
      let finish2, fail2;
      !oid && ([{ oid }] = await sql3`select lo_creat(-1) as oid`);
      const [{ fd }] = await sql3`select lo_open(${oid}, ${mode}) as fd`;
      const lo = {
        writable,
        readable,
        close: () => sql3`select lo_close(${fd})`.then(finish2, (error2) => (fail2(error2), Promise.reject(error2))),
        tell: () => sql3`select lo_tell64(${fd})`,
        read: (x) => sql3`select loread(${fd}, ${x}) as data`,
        write: (x) => sql3`select lowrite(${fd}, ${x})`,
        truncate: (x) => sql3`select lo_truncate64(${fd}, ${x})`,
        seek: (x, whence = 0) => sql3`select lo_lseek64(${fd}, ${x}, ${whence})`,
        size: () => sql3`
          select
            lo_lseek64(${fd}, location, 0) as position,
            seek.size
          from (
            select
              lo_lseek64($1, 0, 2) as size,
              tell.location
            from (select lo_tell64($1) as location) tell
          ) seek
        `
      };
      resolve(lo);
      return new Promise((resolve2, reject2) => (finish2 = resolve2, fail2 = reject2));
      async function readable({
        highWaterMark = 2048 * 8,
        start: start2 = 0,
        end = Infinity
      } = {}) {
        let max2 = end - start2;
        start2 && await lo.seek(start2);
        return new Stream2.Readable({
          highWaterMark,
          read(size) {
            const l = Math.min(size, max2);
            max2 -= l;
            lo.read(l).then(([{ data }]) => {
              data.length && this.push(data);
              if (data.length < l || max2 === 0)
                this.push(null);
            }, (error2) => this.destroy(error2));
          }
        });
      }
      async function writable({
        highWaterMark = 2048 * 8,
        start: start2 = 0
      } = {}) {
        start2 && await lo.seek(start2);
        return new Stream2.Writable({
          highWaterMark,
          write(chunk, encoding, callback) {
            lo.write(chunk).then(() => callback(), callback);
          }
        });
      }
    }).catch(reject);
  });
}

// ../nm/node_modules/postgres/src/index.js
Object.assign(Postgres, {
  PostgresError,
  toPascal,
  pascal,
  toCamel,
  camel,
  toKebab,
  kebab,
  fromPascal,
  fromCamel,
  fromKebab,
  BigInt: {
    to: 20,
    from: [20],
    parse: (x) => BigInt(x),
    serialize: (x) => x.toString()
  }
});
var src_default = Postgres;
function Postgres(a, b) {
  const options = parseOptions(a, b), types2 = options.shared_types || Types(options), pool = Pool(options, types2), subscribe = options.no_subscribe || Subscribe(Postgres, { ...options, shared_types: types2 }), listener = Listen(options);
  if (types2.named && options.fetch_types === false)
    throw Errors.generic("TYPE_NOT_FOUND", "Custom types given by name need fetch_types to look them up");
  options.resolve = types2.resolve;
  options.parsers = view(types2.parsers, types2.parser);
  options.serializers = view(types2.serializers, types2.serializer);
  const sql2 = Sql(handler);
  Object.defineProperties(sql2, {
    parameters: { get: () => options.parameters, enumerable: true },
    stats: { get: () => pool.stats(), enumerable: true }
  });
  Object.assign(sql2, {
    largeObject: largeObject.bind(null, sql2),
    subscribe,
    CLOSE,
    END: CLOSE,
    PostgresError,
    options,
    reserve,
    listen: listener.listen,
    begin,
    close: close3,
    end
  });
  Symbol.asyncDispose && (sql2[Symbol.asyncDispose] = () => end());
  return sql2;
  function handler(q) {
    pool.query(q);
  }
  function Sql(handler2) {
    handler2.debug = options.debug;
    handler2.options = options;
    handler2.cancel = handler2.cancel || pool.cancel;
    const typed = (value2, type) => new Parameter(value2, type);
    Object.entries(options.types).forEach(([name, type]) => typed[name] = (x) => new Parameter(x, type.to));
    Object.assign(sql3, {
      types: typed,
      typed,
      unsafe,
      identifier: (...parts3) => {
        if (!parts3.length)
          throw Errors.generic("NO_PARTS", "sql.identifier needs at least one part");
        return new Identifier(parts3.map(identifier).join("."));
      },
      batch,
      notify,
      array,
      json: json2,
      file: file2
    });
    return sql3;
    function sql3(strings, ...args) {
      return Array.isArray(strings) && Array.isArray(strings.raw) ? new Query(strings, args, handler2) : typeof strings === "string" && !args.length ? new Identifier(escapeIdentifier(options.transform.column.to ? options.transform.column.to(strings) : strings)) : new Builder(strings, args);
    }
    function unsafe(string2, args = [], options2 = {}) {
      arguments.length === 2 && !Array.isArray(args) && (options2 = args, args = []);
      return new Query([string2], args, handler2, {
        prepare: false,
        ...options2,
        simple: "simple" in options2 ? options2.simple : args.length === 0
      });
    }
    function batch(queries) {
      if (!Array.isArray(queries))
        throw Errors.generic("BATCH_NOT_ARRAY", "sql.batch takes an array of queries");
      const seen = /* @__PURE__ */ new Set();
      queries.forEach((x, i) => {
        if (!(x instanceof Query))
          throw Errors.generic("BATCH_NOT_QUERY", "Item " + i + " of the batch is not a query");
        if (x.executed)
          throw Errors.generic("BATCH_EXECUTED", "Item " + i + " of the batch has already run");
        if (seen.has(x))
          throw Errors.generic("BATCH_EXECUTED", "Item " + i + " of the batch is listed twice");
        seen.add(x);
        if (x.cursorFn || x.cursorRows || x.streaming || x.forEachFn || x.onlyDescribe || !x.strings.length)
          throw Errors.generic("BATCH_UNSUPPORTED", "Item " + i + " of the batch is a cursor, stream, forEach, describe, file or batch");
      });
      const q = new Query([], [], handler2, {});
      q.parts = queries;
      queries.forEach((x) => (x.executed = true, x.cancel = () => q.cancel()));
      return q;
    }
    async function notify(channel, payload) {
      return await sql3`select pg_notify(${channel}, ${"" + payload})`;
    }
    function file2(path2, args = [], options2 = {}) {
      arguments.length === 2 && !Array.isArray(args) && (options2 = args, args = []);
      const fileHandler = (query2) => fs2.readFile(path2, "utf8", (err, string2) => {
        if (err)
          return query2.reject(err);
        query2.strings = [string2.replace(/^\ufeff/, "")];
        handler2(query2);
      });
      Object.assign(fileHandler, handler2);
      return new Query([], args, fileHandler, {
        ...options2,
        simple: "simple" in options2 ? options2.simple : args.length === 0
      });
    }
  }
  function json2(x) {
    return new Parameter(x, 3802);
  }
  function array() {
    throw Errors.generic("ARRAY_REMOVED", "sql.array() is removed in v4, pass the array as it is");
  }
  function reserve() {
    const handle = {};
    return cancellable(pool.lease("reserve", handle).then((lease) => {
      const reserved = Sql(Object.assign((q) => lease.send(q), { cancel: pool.cancel }));
      reserved.release = () => lease.release();
      reserved.cancel = () => lease.cancel();
      Symbol.dispose && (reserved[Symbol.dispose] = reserved.release);
      Symbol.asyncDispose && (reserved[Symbol.asyncDispose] = async () => reserved.release());
      return reserved;
    }, chained), handle);
  }
  function cancellable(promise, handle) {
    promise.cancel = () => pool.withdraw(handle);
    promise.signal = (signal) => {
      if (!signal)
        return promise;
      if (signal.aborted)
        return promise.cancel(), promise;
      const abort = () => promise.cancel(), remove = () => signal.removeEventListener("abort", abort);
      signal.addEventListener("abort", abort, { once: true });
      promise.then(remove, remove);
      return promise;
    };
    return promise;
  }
  function begin(mode, fn) {
    !fn && (fn = mode, mode = "");
    const handle = {};
    if (!active(channels.transaction))
      return cancellable(transaction2(mode, fn, null, handle), handle);
    const context4 = {
      mode,
      database: options.database,
      user: userName(options),
      connection: null,
      host: null,
      port: null,
      outcome: null
    };
    let promise;
    start(channels.transaction, context4, () => promise = transaction2(mode, fn, context4, handle));
    return cancellable(promise.then(
      (result) => (finish(channels.transaction, context4, null, result), result),
      (error2) => {
        finish(channels.transaction, context4, error2);
        throw error2;
      }
    ), handle);
  }
  async function transaction2(mode, fn, context4, handle) {
    const lease = await pool.lease("transaction", handle).catch(chained);
    let savepoints = 0, prepare = null;
    context4 && Object.assign(context4, {
      connection: lease.connection.id,
      host: lease.connection.host,
      port: lease.connection.port
    });
    try {
      await control(lease, "begin " + mode.replace(/[^a-z ]/ig, ""));
      return await new Promise((resolve, reject) => {
        scope(fn).then(resolve, reject);
        lease.closed.then(null, reject);
      });
    } finally {
      lease.release();
    }
    async function scope(fn2, name, inside, above = () => false, outer = () => false) {
      let uncaught, result, rolled = null, after2 = null, ending2 = false;
      if (above())
        throw rolledBack();
      const stopped = () => !!rolled || above(), over = () => ending2 || outer(), scoped = Sql(Object.assign((q) => {
        if (stopped())
          return q.reject(after2 || (after2 = rolledBack()));
        if (over())
          return q.reject(Errors.generic("UNSAFE_TRANSACTION", "The transaction has ended"));
        q.watch(null, (e) => uncaught || (uncaught = e));
        lease.send(q);
      }, { cancel: pool.cancel }));
      scoped.savepoint = savepoint;
      scoped.cancel = () => lease.cancel();
      scoped.begin = nested;
      scoped.rollback = () => rolled || (rolled = control(lease, name ? "rollback to " + identifier(name) : "rollback").then(() => {
      }));
      scoped.prepare = (x) => {
        if (inside)
          throw Errors.generic("NESTED_TRANSACTION_MODE", "A nested transaction can not be prepared, only the outermost one");
        prepare = x.replace(/[^a-z0-9$\-_. ]/gi, "");
      };
      name && await control(lease, "savepoint " + identifier(name));
      try {
        result = await new Promise((resolve, reject) => {
          const x = fn2(scoped);
          Promise.resolve(Array.isArray(x) ? Promise.all(x) : x).then(resolve, reject);
        });
        if (uncaught && !stopped())
          throw uncaught;
        if (lease.connection.closed)
          throw lease.error || lease.connection.closed;
      } catch (error2) {
        ending2 = true;
        context4 && !name && (context4.outcome = "rollback");
        stopped() ? rolled && await rolled.catch(() => {
        }) : lease.connection.closed || await control(lease, name ? "rollback to " + identifier(name) : "rollback");
        throw error2 instanceof PostgresError && error2.code === "25P02" && uncaught || error2;
      }
      if (stopped()) {
        rolled && await rolled;
        context4 && !name && (context4.outcome = "rollback");
        if (after2)
          throw after2;
        return result;
      }
      if (!name) {
        ending2 = true;
        const done2 = await control(lease, prepare ? "prepare transaction '" + prepare.replace(/'/g, "''") + "'" : "commit");
        context4 && (context4.outcome = prepare ? "prepare" : done2.command === "COMMIT" ? "commit" : "rollback");
        if (!prepare && done2.command !== "COMMIT")
          throw Errors.generic("TRANSACTION_ROLLED_BACK", "The server rolled back the transaction instead of committing it");
      }
      return result;
      function savepoint(name2, fn3) {
        if (Array.isArray(name2) && Array.isArray(name2.raw))
          return savepoint((sql3) => sql3.apply(sql3, arguments));
        arguments.length === 1 && (fn3 = name2, name2 = null);
        return scope(fn3, "s" + savepoints++ + (name2 ? "_" + name2 : ""), false, stopped, over);
      }
      async function nested(inner, fn3) {
        !fn3 && (fn3 = inner, inner = "");
        if (normal(inner) && normal(inner) !== normal(mode))
          throw Errors.generic("NESTED_TRANSACTION_MODE", "A nested transaction runs in a savepoint, which can not change the transaction mode");
        return scope(fn3, "s" + savepoints++, true, stopped, over);
      }
    }
  }
  function rolledBack() {
    return Errors.generic("TRANSACTION_ROLLED_BACK", "The query was not sent, the transaction was rolled back with sql.rollback()");
  }
  function normal(x) {
    return (x || "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
  }
  function identifier(x) {
    return '"' + x.replace(/"/g, '""') + '"';
  }
  function control(lease, text3) {
    const q = new Query([text3], [], Object.assign((q2) => lease.send(q2), { options, cancel: pool.cancel }), { simple: true });
    return q.execute();
  }
  async function end(options2) {
    await Promise.all([
      listener.end(),
      subscribe.sql ? subscribe.sql.end({ timeout: 0 }) : null
    ]);
    return pool.end(options2);
  }
  function close3() {
    return pool.close();
  }
}
function Listen(options) {
  const channels2 = /* @__PURE__ */ new Map();
  let sql2 = null, closing = null, alive = null, open2 = false;
  return {
    listen,
    end: () => {
      release();
      channels2.forEach((channel) => channel.timer && options.timers.clearTimeout(channel.timer));
      return closing || (sql2 ? closing = sql2.end({ timeout: 0 }) : Promise.resolve());
    }
  };
  function connection2() {
    return sql2 || (sql2 = Postgres({
      ...options,
      query_timeout: 0,
      max: 1,
      idle_timeout: null,
      max_lifetime: null,
      unref_sockets: true,
      fetch_types: false,
      types: {},
      no_subscribe: true,
      onclose(id3, error2) {
        open2 = false;
        if (closing)
          return;
        channels2.forEach((channel) => failed(channel, error2));
        channels2.forEach((channel, name) => relisten(channel, name));
      },
      onnotify(channel, payload) {
        channels2.has(channel) && [...channels2.get(channel).listeners].forEach((l) => l.fn(payload));
      }
    }));
  }
  function failed(channel, error2) {
    channel.listeners.forEach((l) => l.onerror && l.onerror(error2));
  }
  function relisten(channel, name, retries = 0) {
    const listeners = [...channel.listeners];
    channel.timer = null;
    channel.result = start2(name);
    channel.result.then((result) => {
      open2 = true;
      if (!channels2.has(name))
        return sql2`unlisten ${sql2.identifier(name)}`.catch(() => {
        });
      Object.assign(channel.state, result.state);
      listeners.forEach((l) => channel.listeners.has(l) && l.onlisten && l.onlisten());
    }, (error2) => {
      if (closing || channels2.get(name) !== channel)
        return;
      failed(channel, error2);
      retries++;
      const seconds = typeof options.backoff === "function" ? options.backoff(retries) : options.backoff;
      channel.timer = options.timers.setTimeout(() => !closing && channels2.get(name) === channel && relisten(channel, name, retries), seconds * 1e3);
    });
  }
  function hold() {
    alive || (alive = setInterval(() => {
    }, 1 << 30));
  }
  function release() {
    alive && (clearInterval(alive), alive = null);
  }
  function start2(name) {
    const x = connection2();
    return x`listen ${x.identifier(name)}`;
  }
  async function listen(name, fn, onlisten, onerror) {
    const listener = { fn, onlisten, onerror };
    if (!channels2.has(name))
      channels2.set(name, { listeners: /* @__PURE__ */ new Set(), result: start2(name), state: {} });
    const channel = channels2.get(name);
    channel.listeners.add(listener);
    hold();
    let result;
    try {
      result = await channel.result;
    } catch (error2) {
      channel.listeners.delete(listener);
      channel.listeners.size || channels2.delete(name);
      channels2.size || release();
      throw error2;
    }
    open2 = true;
    Object.assign(channel.state, result.state);
    listener.onlisten && listener.onlisten();
    return { state: channel.state, unlisten };
    async function unlisten() {
      if (!channel.listeners.delete(listener) || channel.listeners.size)
        return;
      if (channels2.get(name) === channel) {
        channels2.delete(name);
        channel.timer && options.timers.clearTimeout(channel.timer);
      }
      channels2.size || release();
      const x = sql2;
      if (closing || !x || !open2)
        return;
      await x`unlisten ${x.identifier(name)}`.catch(() => {
      });
    }
  }
}
function parseOptions(a, b) {
  if (a && a.shared)
    return a;
  const env = process.env, o = (!a || typeof a === "string" ? b : a) || {}, url = parseUrl(a), query2 = [...url.url.searchParams].reduce((a2, [b2, c2]) => (a2[b2] = c2, a2), {}), targets = hosts(o, query2, url, env), port = ports(o.port || query2.port || env.PGPORT || 5432, targets, o.port || query2.port), user2 = o.user || o.username || query2.user || url.url.username || env.PGUSERNAME || env.PGUSER || osUsername();
  o.no_prepare && (o.prepare = false);
  query2.sslmode && (query2.ssl = query2.sslmode, delete query2.sslmode);
  "timeout" in o && (console.log("The timeout option is deprecated, use idle_timeout instead"), o.idle_timeout = o.timeout);
  const files = certificates(query2);
  const ints = [
    "idle_timeout",
    "connect_timeout",
    "max_lifetime",
    "max_pipeline",
    "backoff",
    "keep_alive",
    "max",
    "min",
    "queue_timeout",
    "query_timeout",
    "cancel_timeout"
  ];
  const defaults = {
    max: globalThis.Cloudflare ? 3 : 10,
    min: 0,
    ssl: false,
    sslnegotiation: null,
    channel_binding: "prefer",
    require_auth: null,
    idle_timeout: null,
    connect_timeout: 30,
    queue_timeout: 0,
    query_timeout: 0,
    cancel_timeout: 5,
    max_lifetime,
    max_pipeline: 100,
    scheduler: true,
    backoff,
    keep_alive: 60,
    prepare: true,
    debug: false,
    fetch_types: true,
    infer: false,
    publications: "alltables",
    slot: null,
    target_session_attrs: null
  };
  const options = {
    host: targets.map((x) => x[0]),
    port,
    path: o.path || targets[0][0].indexOf("/") > -1 && targets[0][0] + "/.s.PGSQL." + (port[0] === void 0 ? targets[0][1] || "" : port[0]),
    database: o.database || o.db || query2.dbname || (url.url.pathname || "").slice(1) || env.PGDATABASE || (typeof user2 === "function" ? null : user2),
    user: user2,
    pass: o.pass || o.password || query2.password || url.url.password || env.PGPASSWORD || "",
    ...Object.entries(defaults).reduce(
      (acc, [k, d2]) => {
        const fromEnv = k === "ssl" && env.PGSSLMODE || env["PG" + k.toUpperCase()];
        const raw2 = k in query2 ? query2[k] : fromEnv;
        const value2 = k in o && o[k] !== void 0 ? o[k] : k in query2 || fromEnv ? raw2 === "disable" || raw2 === "false" ? false : raw2 : d2;
        acc[k] = typeof value2 === "string" && ints.includes(k) ? +value2 : value2;
        return acc;
      },
      {}
    ),
    connection: {
      application_name: env.PGAPPNAME || "postgres.js",
      ...o.connection,
      ...Object.entries(query2).reduce((acc, [k, v]) => (k in defaults || ["host", "port", "user", "password", "dbname"].includes(k) || o.connection && o.connection[k] !== void 0 || (acc[k] = v), acc), {})
    },
    types: o.types || {},
    target_session_attrs: tsa(o, url.url, env),
    channel_binding: binding(o, url.url, env),
    require_auth: requireAuth(o, url.url, env),
    onnotice: o.onnotice,
    onnotify: o.onnotify,
    onclose: o.onclose,
    onparameter: o.onparameter,
    socket: o.socket,
    onread: o.onread !== false,
    open: o.open,
    no_subscribe: o.no_subscribe,
    unref_sockets: !!o.unref_sockets,
    passfile: passfile(env),
    shared_types: o.shared_types,
    eager_types: !!o.eager_types,
    transform: parseTransform(o.transform || { undefined: void 0 }),
    parameters: {},
    shared: { retries: 0 },
    timers: o.timers || {
      setTimeout,
      clearTimeout,
      setImmediate,
      clearImmediate,
      now: () => performance.now()
    }
  };
  options.ssl = withCertificates(options.ssl, files);
  options.infer = options.infer === true || options.infer === "true";
  options.max === 1 && (options.scheduler = false);
  options.max_pipeline >= 1 || (options.max_pipeline = 1);
  return options;
}
function certificates(query2) {
  const { sslrootcert, sslcert, sslkey } = query2, files = {};
  delete query2.sslrootcert;
  delete query2.sslcert;
  delete query2.sslkey;
  sslrootcert === "system" && (query2.ssl = "verify-full");
  sslrootcert && sslrootcert !== "system" && (files.ca = fs2.readFileSync(sslrootcert));
  sslcert && (files.cert = fs2.readFileSync(sslcert));
  sslkey && (files.key = fs2.readFileSync(sslkey));
  Object.keys(files).length && !query2.ssl && (query2.ssl = process.env.PGSSLMODE || process.env.PGSSL || "require");
  return files;
}
function withCertificates(ssl, files) {
  if (!ssl || ssl === "disable" || !Object.keys(files).length)
    return ssl;
  return typeof ssl === "object" ? { ...files, ...ssl } : ssl === true || ssl === "true" || ssl === "verify-full" ? files : files.ca ? { ...files, checkServerIdentity: () => void 0 } : { ...files, rejectUnauthorized: false };
}
function tsa(o, url, env) {
  const x = o.target_session_attrs || url.searchParams.get("target_session_attrs") || env.PGTARGETSESSIONATTRS;
  if (x === "any")
    return null;
  if (!x || ["read-write", "read-only", "primary", "standby", "prefer-standby"].includes(x))
    return x;
  throw new Error("target_session_attrs " + x + " is not supported");
}
function binding(o, url, env) {
  const x = o.channel_binding || url.searchParams.get("channel_binding") || env.PGCHANNELBINDING || "prefer";
  if (["disable", "prefer", "require"].includes(x))
    return x;
  throw new Error("channel_binding " + x + " is not supported");
}
var authMethods = ["password", "md5", "gss", "sspi", "scram-sha-256", "none"];
function requireAuth(o, url, env) {
  const x = o.require_auth || url.searchParams.get("require_auth") || env.PGREQUIREAUTH || null;
  if (!x)
    return null;
  const methods2 = x.split(",").map((x2) => x2.trim()), negated = methods2[0][0] === "!";
  if (methods2.every((m) => m[0] === "!" === negated && authMethods.includes(negated ? m.slice(1) : m)))
    return x;
  throw new Error("require_auth " + x + " is not supported");
}
function backoff(retries) {
  return (0.5 + Math.random() / 2) * Math.min(3 ** retries / 100, 20);
}
function max_lifetime() {
  return 60 * (30 + Math.random() * 30);
}
function parseTransform(x) {
  const value2 = typeof x.value === "function" ? x.value : x.value && x.value.from;
  return {
    undefined: x.undefined,
    json: x.json === true || (x.json === false ? false : void 0),
    column: {
      from: typeof x.column === "function" ? x.column : x.column && x.column.from,
      to: x.column && x.column.to
    },
    value: {
      from: x.json === false && value2 && value2.keys ? void 0 : value2,
      to: x.value && x.value.to
    },
    row: {
      from: typeof x.row === "function" ? x.row : x.row && x.row.from,
      to: x.row && x.row.to
    }
  };
}
function parseUrl(url) {
  if (!url || typeof url !== "string")
    return { url: { searchParams: /* @__PURE__ */ new Map() }, targets: [] };
  const rest2 = url.slice(url.indexOf("://") + 3), end = rest2.search(/[/?]/), authority = end === -1 ? rest2 : rest2.slice(0, end), at = authority.lastIndexOf("@"), userinfo = at === -1 ? "" : authority.slice(0, at), colon = userinfo.indexOf(":"), tail = new URL("postgres://x" + (end === -1 ? "" : rest2.slice(end)));
  return {
    url: {
      username: decode(colon === -1 ? userinfo : userinfo.slice(0, colon)),
      password: colon === -1 ? "" : decode(userinfo.slice(colon + 1)),
      pathname: decode(tail.pathname),
      searchParams: tail.searchParams
    },
    targets: authority.slice(at + 1) ? split2(authority.slice(at + 1), decode) : []
  };
}
function decode(x) {
  try {
    return decodeURIComponent(x);
  } catch (_) {
    return x;
  }
}
function ports(port, targets, given) {
  if (Array.isArray(port))
    return port;
  const list2 = String(port).split(",").map((x) => +x);
  if (list2.length > 1 && list2.length !== targets.length)
    throw new Error("could not match " + list2.length + " port numbers to " + targets.length + " hosts");
  return targets.map((x, i) => {
    const p2 = list2.length > 1 ? list2[i] : list2[0];
    return given ? p2 : x[1] || p2;
  });
}
function hosts(o, query2, url, env) {
  const given = o.hostname || o.host || query2.host;
  if (given)
    return Array.isArray(given) ? given.map((x) => [x, null]) : split2(given);
  if (url.targets.some(([x]) => x))
    return url.targets;
  return split2(env.PGHOST || "localhost").map(([x, p2], i) => [x, p2 || url.targets[i] && url.targets[i][1] || null]);
}
function split2(x, decoded = (x2) => x2) {
  return x.split(",").filter(Boolean).map((x2) => {
    const m = x2.match(/^\[([^\]]*)\](?::(\d*))?$/) || x2.match(/^([^:]*)(?::(\d*))?$/) || [x2, x2];
    return [decoded(m[1]), m[2] ? +m[2] : null];
  });
}
function passfile(env) {
  try {
    return env.PGPASSFILE || (process.platform === "win32" ? (env.APPDATA || "") + "\\postgresql\\pgpass.conf" : os.homedir() + "/.pgpass");
  } catch (_) {
    return null;
  }
}
function osUsername() {
  try {
    return os.userInfo().username;
  } catch (_) {
    return process.env.USERNAME || process.env.USER || process.env.LOGNAME;
  }
}
function view(known, get) {
  return new Proxy(known, {
    get: (x, oid) => typeof oid === "symbol" ? x[oid] : get(+oid)
  });
}

// ../build/src/embed.mjs
async function relations(sql2) {
  const R3 = /* @__PURE__ */ new Map(), add = (a, b, r) => {
    const k = a + ">" + b;
    if (R3.has(k)) R3.set(k, null);
    else R3.set(k, r);
  };
  for (const r of await sql2`select c.conname n, a.relname a, b.relname b, (select array_agg(x.attname::text order by k.i) from unnest(c.conkey) with ordinality k(n, i) join pg_attribute x on x.attrelid = a.oid and x.attnum = k.n) ac,
    (select array_agg(x.attname::text order by k.i) from unnest(c.confkey) with ordinality k(n, i) join pg_attribute x on x.attrelid = b.oid and x.attnum = k.n) bc
    from pg_constraint c join pg_class a on a.oid = c.conrelid join pg_class b on b.oid = c.confrelid where c.contype = 'f' and a.relnamespace = 'public'::regnamespace and b.relnamespace = 'public'::regnamespace`) {
    add(r.a, r.b, { one: true, on: r.ac.map((x, i) => [x, r.bc[i]]) });
    add(r.b, r.a, { one: false, on: r.bc.map((x, i) => [x, r.ac[i]]) });
  }
  return R3;
}
function parse3(s, bad) {
  let i = 0;
  const level = (d2) => {
    const o2 = [];
    if (d2 > 6) throw bad("select is too deep");
    for (; ; ) {
      const m = /^(?:([\w]+):)?(\*|\w+)(?:!(inner|left))?/.exec(s.slice(i));
      if (!m) throw bad("failed to parse select");
      i += m[0].length;
      if (s[i] === "(") {
        i++;
        const kids = level(d2 + 1);
        if (s[i] !== ")") throw bad("failed to parse select");
        i++;
        o2.push({ name: m[2], as: m[1] || m[2], inner: m[3] === "inner", kids });
      } else {
        if (m[3]) throw bad("failed to parse select");
        o2.push({ col: m[2], as: m[1] });
      }
      if (s[i] !== ",") return o2;
      i++;
    }
  };
  const o = level(0);
  if (i !== s.length) throw bad("failed to parse select");
  return o;
}
function build2(h, table, tree, filters) {
  let n = 0;
  const go = (t2, a, nodes, fs4, join2) => {
    const cols = [], w = [...join2];
    for (const [k, v] of fs4) if (!k.includes(".")) w.push(h.cond(t2, k, v, h.arg, a + "."));
    const names = new Set(nodes.filter((x) => x.kids).map((x) => x.name));
    for (const [k] of fs4) if (k.includes(".") && !names.has(k.split(".")[0])) throw h.bad(`'${k.split(".")[0]}' is not an embedded resource in this request`);
    for (const x of nodes) {
      if (!x.kids) {
        if (x.col === "*") for (const c2 of h.T.get(t2)) cols.push([c2, `${a}.${h.id(c2)}`]);
        else cols.push([x.as || x.col, `${a}.${h.col(t2, x.col)}`]);
        continue;
      }
      const r = h.R.get(t2 + ">" + x.name);
      if (!r) throw h.bad(`Could not find a relationship between '${t2}' and '${x.name}'`);
      const b = "e" + ++n, on = r.on.map(([p2, q2]) => `${b}.${h.id(q2)} = ${a}.${h.id(p2)}`), sub = fs4.filter((f2) => f2[0].startsWith(x.name + ".")).map(([k, v]) => [k.slice(x.name.length + 1), v]);
      const q = go(x.name, b, x.kids, sub, on);
      cols.push([x.as, r.one ? `(select ${q.json} from public.${h.id(x.name)} ${b}${q.where} limit 1)` : `(select coalesce(json_agg(${q.json}), '[]') from public.${h.id(x.name)} ${b}${q.where})`]);
      if (x.inner) w.push(`exists (select 1 from public.${h.id(x.name)} ${b}${q.where})`);
    }
    const parts3 = [];
    for (let i = 0; i < cols.length; i += 40) parts3.push(`jsonb_build_object(${cols.slice(i, i + 40).map(([k, v]) => `'${k.replace(/'/g, "''")}', ${v}`).join(", ")})`);
    return { json: parts3.join(" || ") || "'{}'::jsonb", where: w.length ? " where " + w.join(" and ") : "" };
  };
  return go(table, "t", tree, filters, []);
}

// ../build/src/live.mjs
import crypto2 from "node:crypto";
var ALL = /* @__PURE__ */ new Set();
var MAX = 3e3;
var frame = (op, d2) => {
  const n = d2.length, h = n < 126 ? Buffer.from([128 | op, n]) : Buffer.from([128 | op, 126, n >> 8, n & 255]);
  return Buffer.concat([h, d2]);
};
var say = (c2, o) => {
  if (!c2.destroyed) c2.write(frame(1, Buffer.from(JSON.stringify(o))));
};
function join(q, c2, head) {
  const k = q.headers["sec-websocket-key"];
  if (String(q.headers.upgrade).toLowerCase() !== "websocket" || !k || ALL.size >= MAX) return c2.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
  c2.write(`HTTP/1.1 101 Switching Protocols\r
Upgrade: websocket\r
Connection: Upgrade\r
Sec-WebSocket-Accept: ${crypto2.createHash("sha1").update(k + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64")}\r
\r
`);
  let b = Buffer.alloc(0), topic = "";
  c2.setNoDelay?.(true);
  c2.setTimeout(9e4, () => c2.destroy());
  const off = () => ALL.delete(c2);
  c2.on("close", off);
  c2.on("error", () => {
    off();
    c2.destroy();
  });
  const read2 = (d2) => {
    b = Buffer.concat([b, d2]);
    if (b.length > 65536) return c2.destroy();
    for (; ; ) {
      if (b.length < 2) return;
      const op = b[0] & 15;
      let n = b[1] & 127, i = 2;
      if (!(b[1] & 128) || n === 127) return c2.destroy();
      if (n === 126) {
        if (b.length < 4) return;
        n = b.readUInt16BE(2);
        i = 4;
      }
      if (b.length < i + 4 + n) return;
      const m = b.subarray(i, i + 4), p2 = Buffer.from(b.subarray(i + 4, i + 4 + n));
      for (let j = 0; j < n; j++) p2[j] ^= m[j % 4];
      b = b.subarray(i + 4 + n);
      if (op === 8) {
        c2.end(frame(8, p2.subarray(0, 2)));
        return;
      }
      if (op === 9) {
        c2.write(frame(10, p2));
        continue;
      }
      if (op !== 1) continue;
      let x;
      try {
        x = JSON.parse(p2.toString());
      } catch {
        return c2.destroy();
      }
      if (x.event === "phx_join") {
        topic = String(x.topic).slice(0, 80);
        c2.topic = topic;
        ALL.add(c2);
        say(c2, { topic, event: "phx_reply", payload: { status: "ok", response: {} }, ref: x.ref });
      } else if (x.event === "heartbeat") say(c2, { topic: "phoenix", event: "phx_reply", payload: { status: "ok", response: {} }, ref: x.ref });
    }
  };
  c2.on("data", read2);
  if (head?.length) read2(head);
}
var t = null;
var tell = () => {
  t ||= setTimeout(() => {
    t = null;
    for (const c2 of ALL) say(c2, { topic: c2.topic, event: "postgres_changes", payload: {}, ref: null });
  }, 250);
};
var close2 = () => {
  for (const c2 of ALL) c2.destroy();
};

// ../build/src/dia.mjs
import crypto3 from "node:crypto";
import { promisify } from "node:util";

// ../build/src/site.mjs
var LANGS = ["ru", "kk", "en"];
var HEX = /^#[0-9a-fA-F]{6}$/;
var DAY = /^\d{4}-\d\d-\d\d$/;
var URL_ = /^https:\/\/[^\s"'<>\\`]{3,400}$/;
var PIC = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]{20,}$/;
var ACTS = ["", "bot", "svc", "shop", "mp", "gal", "rev", "contact", "me", "about", "help", "wa", "tel", "kaspi", "share", "url"];
var SECTIONS = ["hero", "promo", "ads", "btn", "svc", "shop", "works", "rev", "bonus", "mp", "contacts", "b1", "b2", "b3", "b4", "b5", "b6"];
var HOLIDAYS = ["newyear", "valentine", "women", "nauryz", "unity", "victory", "father", "capital", "republic", "independence", "ait", "own"];
var MENU = ["svc", "mp", "shop", "gal", "rev", "me", "about", "contact", "help"];
var FX = ["", "snow", "petals", "tulips", "hearts", "stars", "confetti", "leaves", "gold"];
var str = (x, n) => typeof x === "string" ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]/g, "").trim().slice(0, n) : "";
var obj = (x) => x && typeof x === "object" && !Array.isArray(x) ? x : {};
var arr = (x, n) => Array.isArray(x) ? x.slice(0, n) : [];
var T = (x, n) => {
  const o = {};
  for (const l of LANGS) {
    const v = str(obj(x)[l], n);
    if (v) o[l] = v;
  }
  return o;
};
var one2 = (x, l, d2 = "") => l.includes(x) ? x : d2;
var bit = (x) => x ? 1 : 0;
var hex = (x) => HEX.test(x) ? x.toLowerCase() : "";
var day = (x) => typeof x === "string" && DAY.test(x) && !isNaN(Date.parse(x)) ? x : "";
var int = (x, a, b, d2) => typeof x === "number" && isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : d2;
var pic = (x) => typeof x === "string" && x.length < 7e5 && PIC.test(x) ? x : "";
var act = (o) => {
  const a = one2(o.act, ACTS), u = typeof o.url === "string" && URL_.test(o.url.trim()) ? o.url.trim() : "";
  return a === "url" ? u ? { act: a, url: u } : { act: "" } : { act: a };
};
var id = (x, i) => typeof x === "string" && /^[a-z0-9]{1,16}$/.test(x) ? x : "n" + i;
var span = (o) => ({ from: day(o.from), to: day(o.to) });
function cleanSite(x) {
  x = obj(x);
  const th = obj(x.th), hol = obj(x.hol), own3 = obj(hol.own), hero = obj(x.hero), menu = obj(x.menu), bar = obj(x.bar), shop = obj(x.shop), seen = /* @__PURE__ */ new Set();
  const o = {
    id: "main",
    th: { a: hex(th.a), h1: hex(th.h1), h2: hex(th.h2), bg: hex(th.bg), pal: str(th.pal, 12).replace(/[^a-z]/g, ""), mode: one2(th.mode, ["", "light", "dark"]), font: one2(th.font, ["", "modern", "strict", "soft"]), r: int(th.r, 0, 28, 16), pat: th.pat === 0 ? 0 : 1, sz: int(th.sz, 90, 130, 100) },
    hol: { m: one2(hol.m, ["auto", "off", ...HOLIDAYS], "auto"), fx: hol.fx === 0 ? 0 : 1, lamp: hol.lamp === 0 ? 0 : 1, off: arr(hol.off, 20).filter((k) => HOLIDAYS.includes(k)), txt: {}, own: { n: T(own3.n, 60), h: T(own3.h, 90), p: T(own3.p, 240), ...span(own3), fx: one2(own3.fx, FX), c1: hex(own3.c1), c2: hex(own3.c2), ic: str(own3.ic, 8) } },
    brand: str(x.brand, 24),
    hero: { h: T(hero.h, 80), p: T(hero.p, 300), bt: T(hero.bt, 40), ...act(hero), im: pic(hero.im) },
    sec: arr(x.sec, 40).filter((s) => Array.isArray(s) && SECTIONS.includes(s[0]) && !seen.has(s[0]) && seen.add(s[0])).map((s) => [s[0], bit(s[1])]),
    tit: {},
    name: {},
    hide: arr(menu.hide || x.hide, 20).filter((k) => MENU.includes(k)),
    blk: arr(x.blk, 6).map(obj).filter((b) => /^b[1-6]$/.test(b.id)).map((b) => ({ id: b.id, h: T(b.h, 80), p: T(b.p, 1200), im: pic(b.im), bt: T(b.bt, 40), ...act(b) })),
    btn: arr(x.btn, 8).map(obj).map((b, i) => ({ id: id(b.id, i), on: bit(b.on), t: T(b.t, 40), ic: str(b.ic, 8), st: one2(b.st, ["gold", "line"], "gold"), ...act(b) })),
    bar: { on: bit(bar.on), t: T(bar.t, 200), ...span(bar), ...act(bar) },
    prm: arr(x.prm, 12).map(obj).map((p2, i) => ({ id: id(p2.id, i), on: bit(p2.on), h: T(p2.h, 80), p: T(p2.p, 400), im: pic(p2.im), pct: int(p2.pct, 0, 60, 0), sc: one2(p2.sc, ["none", "shop", "svc", "all"], "none"), bt: T(p2.bt, 40), ...span(p2), ...act(p2) })),
    ads: arr(x.ads, 12).map(obj).map((p2, i) => ({ id: id(p2.id, i), on: bit(p2.on), h: T(p2.h, 80), p: T(p2.p, 300), im: pic(p2.im), pl: one2(p2.pl, ["home", "shop", "both"], "home"), bt: T(p2.bt, 40), ...span(p2), ...act(p2) })),
    shop: { h: T(shop.h, 60), p: T(shop.p, 300), v: one2(shop.v, ["list", "grid"], "list"), kaspi: shop.kaspi === 0 ? 0 : 1, wa: shop.wa === 0 ? 0 : 1, app: shop.app === 0 ? 0 : 1, srt: one2(shop.srt, ["", "new", "cheap", "dear", "sale"]) }
  };
  for (const k of SECTIONS) {
    const t2 = T(obj(x.tit)[k], 60);
    if (Object.keys(t2).length) o.tit[k] = t2;
  }
  for (const k of [...MENU, "home", "bot"]) {
    const t2 = T(obj(x.name)[k], 28);
    if (Object.keys(t2).length) o.name[k] = t2;
  }
  for (const k of HOLIDAYS) {
    const t2 = obj(obj(hol.txt)[k]), h = T(t2.h, 90), p2 = T(t2.p, 240);
    if (Object.keys(h).length || Object.keys(p2).length) o.hol.txt[k] = { h, p: p2 };
  }
  return o;
}
var promoPct = (s, sc, today) => Math.max(0, ...(s?.prm || []).filter((p2) => p2.on && p2.pct && (p2.sc === sc || p2.sc === "all") && (!p2.from || p2.from <= today) && (!p2.to || p2.to >= today)).map((p2) => p2.pct));

// ../build/src/dia.mjs
var OPEN = ["C", "S", "V", "P", "MP", "GL", "GH"];
var ID = /^[A-Za-z0-9_.-]{1,64}$/;
var DAY2 = 864e5;
var STEP = 180;
var STAFF = 30 * DAY2;
function dia({ sql: sql2, key: key2, www, Bad: Bad2, reply: reply2, busy: busy2, peek: peek2, clear }) {
  const mac = (x) => crypto3.createHmac("sha256", key2).update("dia|" + x).digest("base64url"), same2 = (a, b) => {
    const x = Buffer.from(String(a)), y = Buffer.from(String(b));
    return x.length === y.length && crypto3.timingSafeEqual(x, y);
  };
  const give2 = (role, uid, ms) => {
    const t2 = `${role}~${uid}~${(Date.now() + ms).toString(36)}`;
    return `d1.${Buffer.from(t2).toString("base64url")}.${mac(t2)}`;
  };
  const secret = (uid) => crypto3.createHmac("sha256", key2).update("dia-code|" + uid).digest("hex").slice(0, 32);
  const code = (uid, off) => {
    const c2 = Buffer.alloc(8);
    c2.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1e3 / STEP) + off));
    const h = crypto3.createHmac("sha1", secret(uid)).update(c2).digest(), o = h[19] & 15;
    return String((h.readUInt32BE(o) & 2147483647) % 1e6).padStart(6, "0");
  };
  const scrypt = promisify(crypto3.scrypt), SC = { N: 32768, r: 8, p: 3, maxmem: 80 << 20 }, sha2 = (x) => crypto3.createHash("sha256").update(x).digest("hex");
  let line = Promise.resolve();
  const slow2 = (pw, salt) => {
    const x = line.then(() => scrypt(pw.normalize("NFC"), salt, 32, SC));
    line = x.catch(() => {
    });
    return x;
  };
  const pwHash = async (pw) => {
    const salt = crypto3.randomBytes(16);
    return `s1$${salt.toString("base64url")}$${(await slow2(pw, salt)).toString("base64url")}`;
  };
  const pwOk = async (pw, h) => {
    const [, a, b] = /^s1\$([\w-]+)\$([\w-]+)$/.exec(h || "") || [, "AAAAAAAAAAAAAAAAAAAAAA", ""];
    const x = (await slow2(pw.slice(0, 200), Buffer.from(a, "base64url"))).toString("base64url");
    return !!b && same2(x, b);
  };
  const dev = (w) => {
    if (w.role !== "d") throw new Bad2(403, "Only the developer", "signin");
  };
  const ASK = (q) => q`case when st = 'new' and at < now() - interval '15 minutes' then 'old' when st = 'ok' and until < now() then 'late' when st = 'ok' and tries >= 5 then 'many' else st end st, case when st = 'ok' then greatest(0, extract(epoch from until - now()))::int else 0 end "left"`;
  const device = (ua) => {
    const u = String(ua || ""), f2 = (l) => (l.find((x) => x[0].test(u)) || [, ""])[1];
    return [f2([[/iPad/, "iPad"], [/iPhone/, "iPhone"], [/Android/, "Android"], [/Windows/, "Windows"], [/Mac/, "Mac"], [/Linux/, "Linux"]]), f2([[/Edg/, "Edge"], [/OPR/, "Opera"], [/YaBrowser/, "Яндекс Браузер"], [/SamsungBrowser/, "Samsung Internet"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]])].filter(Boolean).join(", ") || "Устройство";
  };
  const row = async (id3, t2 = sql2) => (await t2`select data from public.dia where id = ${id3}`)[0]?.data, person = async (uid, t2) => {
    const u = await row("U/" + uid, t2);
    return u && !u.del ? u : null;
  };
  const save = (t2, n, d2) => t2`insert into public.dia(id, coll, data, u) values (${n + "/" + d2.id}, ${n}, ${t2.json(d2)}, ${d2.u}) on conflict (id) do update set data = excluded.data, u = excluded.u`;
  async function who2(req) {
    const m = /^Bearer d1\.([\w-]+)\.([\w-]+)$/.exec(req.headers.get("authorization") || "");
    if (!m) return { role: "g" };
    const t2 = Buffer.from(m[1], "base64url").toString(), [role, uid, exp] = t2.split("~");
    if (!same2(mac(t2), m[2]) || parseInt(exp, 36) < Date.now()) throw new Bad2(401, "Sign in again", "signin");
    if (role === "m" || role === "d") {
      const [s] = await sql2`select ver from home.dia_staff where role = ${role === "m" ? "admin" : "dev"}`;
      if (!s || String(s.ver) !== uid) throw new Bad2(401, "Sign in again", "signin");
    }
    if (role === "c" && !await person(uid)) throw new Bad2(401, "Sign in again", "signin");
    return { role, uid };
  }
  const now2 = () => new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
  function view2(w, n, d2) {
    if (n === "C" && d2.id === "mkey") return null;
    if (w.role === "m") return n === "U" && !d2.del ? { ...d2, sec: secret(d2.id) } : d2;
    if (OPEN.includes(n)) return d2;
    const mine2 = w.role === "c" && (n === "U" ? d2.id === w.uid : d2.uid === w.uid), gone = { id: d2.id, del: 1, u: d2.u };
    if (n === "U") {
      if (!mine2) return null;
      const { sec, ...x } = d2;
      return x;
    }
    if (mine2) return d2;
    if (n === "B") return d2.del || d2.st === "x" ? gone : d2.date >= now2() ? { id: d2.id, date: d2.date, time: d2.time, dur: d2.dur, st: "new", u: d2.u } : null;
    if (n === "R") return d2.pub && !d2.del ? { id: d2.id, name: d2.name, stars: d2.stars, text: d2.text, img: d2.img, pub: 1, u: d2.u } : gone;
    return null;
  }
  const IDX = /* @__PURE__ */ new Map();
  let run2 = null;
  const fresh = () => run2 ||= (async () => {
    const l = await sql2`select id, u from public.dia where coll <> 'ping' limit 50000`, need = l.filter((r) => IDX.get(r.id)?.u !== +r.u).map((r) => r.id);
    for (let i = 0; i < need.length; i += 500) for (const r of await sql2`select id, coll, u, jsonb_build_object('id', data->'id', 'uid', data->'uid', 'del', data->'del', 'st', data->'st', 'date', data->'date', 'pub', data->'pub') d from public.dia where id in ${sql2(need.slice(i, i + 500))}`) IDX.set(r.id, { id: r.id, coll: r.coll, u: +r.u, d: r.d });
    if (IDX.size > l.length) {
      const has = new Set(l.map((r) => r.id));
      for (const k of IDX.keys()) if (!has.has(k)) IDX.delete(k);
    }
  })().finally(() => {
    run2 = null;
  });
  const siteU = async () => +(await sql2`select u from home.dia_site where id = 'main'`)[0]?.u || 0;
  async function saveSite(t2, x) {
    const d2 = cleanSite(x);
    if (Buffer.byteLength(JSON.stringify(d2)) > 4 << 20) throw new Bad2(413, "Too many pictures", "big");
    await t2`select pg_advisory_xact_lock(hashtext('dia-s'))`;
    const [c2] = await t2`select u from home.dia_site where id = 'main'`;
    d2.u = Math.max(Date.now(), +(c2?.u || 0) + 1);
    await t2`insert into home.dia_site(id, data, u) values ('main', ${t2.json(d2)}, ${d2.u}) on conflict (id) do update set data = excluded.data, u = excluded.u`;
    await t2`insert into home.dia_site_log(u, data) values (${d2.u}, ${t2.json(d2)})`;
    await t2`delete from home.dia_site_log where u not in (select u from home.dia_site_log order by u desc limit 20)`;
    return d2;
  }
  async function read2(req, q, w) {
    const sel = q.get("select") || "", f2 = q.get("id");
    if (sel === "id" || sel === "id,u") {
      if (run2) await run2;
      await fresh();
      const l = [...IDX.values()];
      const o2 = l.filter((r) => view2(w, r.coll, r.d)).map((r) => ({ id: r.id, u: r.u })), su = await siteU();
      if (su) o2.push({ id: "D/main", u: su });
      return reply2(q.get("limit") === "1" ? o2.slice(0, 1) : o2);
    }
    if (sel !== "*" || !f2 || !/^in\.\(/.test(f2)) throw new Bad2(400, "Unknown request");
    const ids2 = f2.slice(4, -1).split(",").map((x) => x.replace(/^"|"$/g, "")).slice(0, 60), o = [];
    for (const r of await sql2`select id, coll, data, u from public.dia where id in ${sql2(ids2.length ? ids2 : [""])}`) {
      const d2 = view2(w, r.coll, r.data);
      if (d2) o.push({ id: r.id, coll: r.coll, data: d2, u: +r.u });
    }
    if (ids2.includes("D/main")) for (const r of await sql2`select data, u from home.dia_site where id = 'main'`) o.push({ id: "D/main", coll: "D", data: r.data, u: +r.u });
    return reply2(o);
  }
  const text3 = (x, n) => typeof x === "string" ? x.slice(0, n) : "", pic2 = (x) => typeof x === "string" && x.length < 15e5 && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]{20,}$/.test(x) ? x : "", num = (x) => typeof x === "number" && isFinite(x) ? x : 0;
  async function mine(t2, w, n, d2, ip) {
    const u = w.role === "c" ? await person(w.uid, t2) : null, old = await row(n + "/" + d2.id, t2), at = { id: d2.id, u: Date.now() };
    if (!u) return w.role === "g" && n === "M" && !old && !d2.uid && !busy2("dm:" + ip, 10, 36e5) ? { ...at, uid: "", name: text3(d2.name, 100), ph: "", text: text3(d2.text, 2e3), nw: 1 } : null;
    if (n === "U") return old && d2.id === u.id && ["ru", "kk", "en"].includes(d2.lang) && old.lang !== d2.lang ? { ...old, lang: d2.lang, u: at.u } : null;
    if (old ? old.uid !== u.id || old.del : busy2("dw:" + u.id, 120, 36e5)) return null;
    const me = { ...at, uid: u.id, name: u.name, ph: u.phone };
    if (n === "M") return old ? null : { ...me, text: text3(d2.text, 4e3), img: pic2(d2.img), from: "c", nw: 1 };
    if (n === "O") {
      if (old) return d2.st === "x" && (old.st || "new") === "new" ? { ...old, st: "x", nw: 0, ad: at.u, u: at.u } : null;
      const [site] = await t2`select data from home.dia_site where id = 'main'`, cf = await row("C/main", t2) || {}, vis = +(await t2`select count(*) n from public.dia where coll = 'B' and data->>'uid' = ${u.id} and data->>'st' = 'done' and data->'del' is null`)[0].n;
      const extra = promoPct(site?.data, "shop", now2()), loy = vis >= (cf.after ?? 5) ? num(cf.pct ?? 10) : 0, it = [];
      for (const i of (Array.isArray(d2.it) ? d2.it : []).slice(0, 50)) {
        const q = Math.min(99, Math.max(1, Math.round(num(i?.q)) || 1)), P2 = typeof i?.id === "string" ? await row("P/" + i.id, t2) : null;
        if (P2?.del) continue;
        it.push(P2 ? { n: text3(P2.n, 200), q, p: Math.round(num(P2.p) * (1 - Math.min(60, Math.max(num(P2.d), extra) + loy) / 100)) } : { n: text3(i?.n, 200), q, p: Math.max(0, num(i?.p)) });
      }
      return it.length ? { ...me, it, tot: it.reduce((a, x) => a + x.q * x.p, 0), st: "new", nw: 1 } : null;
    }
    if (n === "R") {
      if (old) return d2.del ? { ...old, del: 1, u: at.u } : old.img && !d2.img ? { ...old, img: "", u: at.u } : null;
      return { ...at, uid: u.id, name: u.name, stars: Math.min(5, Math.max(1, Math.round(num(d2.stars)) || 5)), text: text3(d2.text, 4e3), img: pic2(d2.img), ok: d2.ok ? 1 : 0, pub: 0, nw: 1 };
    }
    return null;
  }
  async function write(req, w, ip) {
    const l = JSON.parse(await req.text() || "[]"), rows = Array.isArray(l) ? l : [l];
    if (rows.length > 5e3) throw new Bad2(413, "Too many rows");
    await sql2.begin(async (t2) => {
      for (const r of rows) {
        const d2 = r?.data, n = r?.coll;
        if (!d2 || typeof d2 !== "object" || Array.isArray(d2) || !ID.test(String(d2.id)) || r.id !== n + "/" + d2.id || n === "ping") continue;
        if (w.role !== "m" && !(w.role === "d" && (n === "P" || r.id === "D/main"))) {
          const x = await mine(t2, w, n, d2, ip);
          if (x) await save(t2, n, x);
          continue;
        }
        if (r.id === "D/main") {
          await saveSite(t2, d2);
          continue;
        }
        if (!Number.isSafeInteger(d2.u) || !(await t2`select public.dia_ok(${r.id}, ${n}, ${t2.json(d2)}, ${d2.u}) ok`)[0].ok) throw new Bad2(400, "Bad row");
        if (r.id === "C/mkey") continue;
        if (n === "U") delete d2.sec;
        delete d2.sig;
        await save(t2, n, d2);
      }
    });
    return new Response(null, { status: 201, headers: { "Access-Control-Allow-Origin": "*" } });
  }
  const M = (s) => {
    const [a, b] = String(s).split(":");
    return +a * 60 + +b;
  }, phone = (x) => {
    const d2 = String(x || "").replace(/\D/g, "");
    if (!/^7\d{10}$/.test(d2)) throw new Bad2(400, "Bad phone", "phone");
    return d2;
  };
  const RPC = {
    // Клиент просит код. Мастер видит просьбу в чате и сам отправляет код. Ответ одинаковый для нового и старого номера.
    async dia_ask(p2, w, ip) {
      const ph = phone(p2.phone);
      if (busy2("dn:" + ip, 60, 36e5)) throw new Bad2(429, "Too many attempts", "wait");
      if ((await sql2`select 1 from home.dia_staff where phone = ${ph}`).length) return { staff: 1 };
      if (p2.probe) return { staff: 0 };
      const name = text3(p2.name, 100).trim(), lang = ["ru", "kk", "en"].includes(p2.lang) ? p2.lang : "ru";
      if (!name) throw new Bad2(400, "No name", "name");
      if (busy2("da:" + ip, 30, 36e5)) throw new Bad2(429, "Too many attempts", "wait");
      if (busy2("dp:" + ph, 1, 6e4) || busy2("dq:" + ph, 10, 36e5)) return { ok: 1 };
      await sql2.begin(async (t2) => {
        await t2`select pg_advisory_xact_lock(hashtext('dia-u'))`;
        let [r] = await t2`select data from public.dia where coll = 'U' and data->>'phone' = ${ph} and data->'del' is null order by u desc limit 1`, u = r?.data;
        const at = Date.now();
        if (!u) {
          u = { id: "u" + at + crypto3.randomBytes(2).toString("hex"), phone: ph, name, created: at, lang, u: at };
          await save(t2, "U", u);
        }
        await save(t2, "M", { id: "m" + at, uid: u.id, name: u.name, ph, text: "🔐 Просит код для входа в приложение", nw: 1, req: 1, u: at });
      });
      return { ok: 1 };
    },
    async dia_code(p2, w, ip) {
      const ph = phone(p2.phone), c2 = String(p2.code || "").replace(/\D/g, "");
      if (busy2("dc:" + ip, 40, 6e5) || peek2("df:" + ph, 6)) throw new Bad2(429, "Too many attempts", "wait");
      const [r] = await sql2`select data from public.dia where coll = 'U' and data->>'phone' = ${ph} and data->'del' is null order by u desc limit 1`, u = r?.data;
      if (!u || !(same2(code(u.id, 0), c2) || same2(code(u.id, -1), c2))) {
        busy2("df:" + ph, 6, 9e5);
        throw new Bad2(403, "Wrong code", "code");
      }
      clear("df:" + ph);
      const { sec, ...me } = u;
      return { token: give2("c", u.id, 400 * DAY2), uid: u.id, u: me };
    },
    // Вход админа и разработчика: номер и пароль. Пароль задаёт владелец на ноутбуке: sudo diamond parol
    async dia_in(p2, w, ip) {
      const ph = phone(p2.phone), pw = String(p2.pass || "");
      if (busy2("si:" + ip, 8, 9e5) || busy2("sp:" + ph, 20, 9e5)) throw new Bad2(429, "Too many attempts", "wait");
      const [s] = await sql2`select role, hash, ver from home.dia_staff where phone = ${ph}`, good = await pwOk(pw, s?.hash);
      if (!s) throw new Bad2(403, "Unknown number", "who");
      if (!good) throw new Bad2(403, "Wrong password", "pass");
      clear("si:" + ip);
      clear("sp:" + ph);
      if (s.role === "dev") return { role: "d", token: give2("d", s.ver, STAFF) };
      const [d2] = await sql2`select phone from home.dia_staff where role = 'dev'`;
      if (!d2) return { role: "m", token: give2("m", s.ver, STAFF), solo: 1 };
      const id3 = crypto3.randomBytes(9).toString("base64url"), k = crypto3.randomBytes(24).toString("base64url");
      await sql2.begin(async (t2) => {
        await t2`update home.dia_ask set st = 'old', code = null where st in ('new', 'ok')`;
        await t2`delete from home.dia_ask where at < now() - interval '30 days'`;
        await t2`insert into home.dia_ask(id, key, device) values (${id3}, ${sha2(k)}, ${device(p2.ua)})`;
      });
      return { role: "m", ask: id3, key: k, wa: d2.phone };
    },
    async dia_wait(p2) {
      const [a] = await sql2`select ${ASK(sql2)} from home.dia_ask where id = ${String(p2.ask)} and key = ${sha2(String(p2.key))}`;
      if (!a) throw new Bad2(404, "No request", "old");
      return a;
    },
    // Код разработчика: 5 минут, один раз, 5 попыток.
    async dia_code2(p2, w, ip) {
      if (busy2("s2:" + ip, 30, 9e5)) throw new Bad2(429, "Too many attempts", "wait");
      const id3 = String(p2.ask), c2 = String(p2.code || "").replace(/\D/g, "");
      const r = await sql2.begin(async (t2) => {
        const [a] = await t2`select *, until > now() live from home.dia_ask where id = ${id3} and key = ${sha2(String(p2.key))} for update`;
        if (!a || a.st !== "ok") return a?.st === "new" ? "new" : "old";
        if (!a.live) return "late";
        if (a.tries >= 5) return "many";
        if (c2.length === 6 && same2(sha2(id3 + ":" + c2), a.code)) {
          await t2`update home.dia_ask set st = 'used', code = null, used = now() where id = ${id3}`;
          return "yes";
        }
        await t2`update home.dia_ask set tries = tries + 1 where id = ${id3}`;
        return a.tries >= 4 ? "many" : "code";
      });
      if (r !== "yes") throw new Bad2(403, "Code is not accepted", r);
      const [s] = await sql2`select ver from home.dia_staff where role = 'admin'`;
      return { token: give2("m", s.ver, STAFF) };
    },
    // Редактор: публикация, прежние версии и возврат. Только админ.
    async dia_site(p2, w) {
      if (w.role !== "m" && w.role !== "d") throw new Bad2(401, "Sign in again", "signin");
      const u = await siteU();
      if (!p2.force && u !== (+p2.base || 0)) throw new Bad2(409, "Another version is published", "other");
      const d2 = await sql2.begin((t2) => saveSite(t2, p2.data));
      return { data: d2 };
    },
    async dia_sites(p2, w) {
      if (w.role !== "m" && w.role !== "d") throw new Bad2(401, "Sign in again", "signin");
      return p2.u ? (await sql2`select data from home.dia_site_log where u = ${+p2.u || 0}`)[0]?.data || null : (await sql2`select u from home.dia_site_log order by u desc`).map((r) => +r.u);
    },
    // Кабинет разработчика: только разрешение входа админа. Данных клиентов здесь нет.
    async dia_asks(p2, w) {
      dev(w);
      const [s] = await sql2`select phone from home.dia_staff where role = 'admin'`;
      return { wa: s?.phone || "", list: await sql2`select id, device, extract(epoch from at)::bigint::int at, ${ASK(sql2)} from home.dia_ask where at > now() - interval '30 days' order by dia_ask.at desc limit 12` };
    },
    async dia_allow(p2, w) {
      dev(w);
      const id3 = String(p2.ask), c2 = String(crypto3.randomInt(1e6)).padStart(6, "0");
      const [a] = await sql2`update home.dia_ask set st = 'ok', code = ${sha2(id3 + ":" + c2)}, until = now() + interval '5 minutes', tries = 0 where id = ${id3} and st in ('new', 'ok') and at > now() - interval '15 minutes' returning id`;
      if (!a) throw new Bad2(409, "Request is closed", "old");
      return { code: c2 };
    },
    async dia_deny(p2, w) {
      dev(w);
      await sql2`update home.dia_ask set st = 'no', code = null where id = ${String(p2.ask)} and st in ('new', 'ok')`;
      return { ok: 1 };
    },
    async dia_kick(p2, w) {
      dev(w);
      await sql2`update home.dia_staff set ver = ver + 1 where role = 'admin'`;
      await sql2`update home.dia_ask set st = 'old', code = null where st in ('new', 'ok')`;
      return { ok: 1 };
    },
    // Каждый меняет только свой пароль. Все прежние входы этой роли закрываются.
    async dia_pass(p2, w, ip) {
      const role = { m: "admin", d: "dev" }[w.role];
      if (!role) throw new Bad2(401, "Sign in again", "signin");
      if (busy2("cp:" + role, 8, 9e5)) throw new Bad2(429, "Too many attempts", "wait");
      const [s] = await sql2`select phone, hash from home.dia_staff where role = ${role}`;
      if (!await pwOk(String(p2.old || ""), s?.hash)) throw new Bad2(403, "Wrong password", "pass");
      const n = String(p2.pass || "");
      if (n.length < 10 || n.length > 200 || !new RegExp("\\p{L}", "u").test(n) || !/\d/.test(n) || n.includes(s.phone.slice(-7))) throw new Bad2(400, "Weak password", "weak");
      const [x] = await sql2`update home.dia_staff set hash = ${await pwHash(n)}, ver = ver + 1, at = now() where role = ${role} returning ver`;
      clear("cp:" + role);
      return { token: give2(w.role, x.ver, STAFF) };
    },
    // Запись: сервер сам проверяет график и занятое время. Два клиента не займут одно время.
    async dia_book(p2, w) {
      if (w.role === "g" || w.role === "d") throw new Bad2(401, "Sign in again", "signin");
      const uid = w.role === "m" ? String(p2.uid || "") : w.uid, k = String(p2.date), t0 = String(p2.time), n = num(p2.dur);
      if (!/^\d{4}-\d\d-\d\d$/.test(k) || !/^\d\d:\d\d$/.test(t0) || !Number.isInteger(n) || n < 5 || n > 600 || k < now2() || k > new Date(Date.now() + 62 * DAY2).toISOString().slice(0, 10) || busy2("db:" + uid, 12, 36e5)) throw new Bad2(400, "Bad booking", "book");
      return sql2.begin(async (t2) => {
        await t2`select pg_advisory_xact_lock(hashtext('dia-b'))`;
        const u = await person(uid, t2);
        if (!u) throw new Bad2(401, "Sign in again", "signin");
        const s = await row("S/main", t2), i = ((/* @__PURE__ */ new Date(k + "T00:00Z")).getUTCDay() + 6) % 7, d2 = s?.W ? s.W[i] : { on: i < 6, f: "10:00", t: "19:00" }, x = s?.X?.[k], a = M(t0), b = a + n;
        if (!d2 || x === "off" || !d2.on && x !== "on" || a < M(d2.f) || b > M(d2.t)) throw new Bad2(409, "Closed", "taken");
        for (const r of await t2`select data d from public.dia where coll = 'B' and data->>'date' = ${k} and data->'del' is null and coalesce(data->>'st', '') <> 'x'`) {
          const c2 = M(r.d.time);
          if (a < c2 + num(r.d.dur) && b > c2) throw new Bad2(409, "Taken", "taken");
        }
        const at = Date.now(), o = { id: "b" + at + crypto3.randomBytes(2).toString("hex"), uid, date: k, time: t0, svc: text3(p2.svc, 200), dur: n, name: u.name, ph: u.phone, nw: 1, st: "new", u: at };
        await save(t2, "B", o);
        return o;
      });
    }
  };
  return async (req, url, ip) => {
    const n = decodeURIComponent(url.pathname.slice(9)), m = req.method, w = await who2(req);
    if (n === "dia") {
      if (m === "GET") return read2(req, url.searchParams, w);
      if (m === "POST") return write(req, w, ip);
      throw new Bad2(405, "Method not allowed");
    }
    const f2 = n.startsWith("rpc/") && Object.hasOwn(RPC, n.slice(4)) && RPC[n.slice(4)];
    if (!f2 || m !== "POST") throw new Bad2(404, "Not found");
    return reply2(await f2(JSON.parse(await req.text() || "{}"), w, ip));
  };
}

// app:app:parts
var parts2 = {};

// ../build/src/server.mjs
var E3 = process.env;
var FILES = E3.SHOP_FILES;
var WWW = E3.SHOP_WWW;
var SOCK = E3.SHOP_SOCK;
var BASE = E3.SHOP_BASE.replace(/\/+$/, "");
var IN = "http://home";
var TG = E3.SHOP_TELEGRAM || "https://api.telegram.org";
var DB = { host: E3.SHOP_PGHOST || "/var/run/postgresql", port: +E3.SHOP_PGPORT || 5432, database: E3.SHOP_DB, username: E3.SHOP_DB, onnotice: () => {
}, prepare: false, connection: { statement_timeout: 2e4, idle_in_transaction_session_timeout: 3e4 } };
var sql = src_default({ ...DB, max: 8, idle_timeout: 120 });
var SERVICE = "home-" + crypto4.randomBytes(32).toString("hex");
var log = (...a) => console.log(...a);
var br = promisify2(zlib.brotliCompress);
var gz = promisify2(zlib.gzip);
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var JWT;
var LIVE = false;
var IS = { rise: false, wood: false, jasmin: false, bot: false, zharnama: false, market: false, diamond: true };
var CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, prefer, accept, range, range-unit, x-client-info, accept-profile, content-profile, x-supabase-api-version", "Access-Control-Allow-Methods": "GET, HEAD, POST, PATCH, PUT, DELETE, OPTIONS", "Access-Control-Max-Age": "86400", "Access-Control-Expose-Headers": "content-range" };
var raw = (text3, status = 200, h = {}) => new Response(text3, { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...h } });
var reply = (x, status = 200) => raw(JSON.stringify(x), status);
var Bad = class extends Error {
  constructor(status, message, code = "") {
    super(message);
    this.status = status;
    this.code = code;
  }
};
var PG = { 42501: 0, 23505: 409, 23503: 409, "42P01": 404, 42883: 404, 40001: 409, 57014: 504 };
function fail(e, who2) {
  if (e instanceof Bad) return reply({ code: e.code, error_code: e.code, message: e.message, msg: e.message }, e.status);
  if (e?.severity_local || e?.severity) return reply({ code: e.code, message: e.message, details: null, hint: null }, e.code === "42501" ? who2?.role === "anon" ? 401 : 403 : PG[e.code] ?? (/^(08|53|57|58|XX)/.test(e.code) ? 503 : 400));
  console.error("Ошибка:", e?.message || e);
  return reply({ code: "server", message: "Server error" }, 500);
}
var b64 = (x) => Buffer.from(x).toString("base64url");
var hmac2 = (x) => crypto4.createHmac("sha256", JWT).update(x).digest("base64url");
var eq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto4.timingSafeEqual(x, y);
};
var ANON = { role: "anon", claims: '{"role":"anon"}' };
var ROOT = { role: "service_role", claims: '{"role":"service_role"}' };
function token(u) {
  const now2 = Math.floor(Date.now() / 1e3), body = `${b64('{"alg":"HS256","typ":"JWT"}')}.${b64(JSON.stringify({ iss: "home", sub: u.id, aud: "authenticated", role: "authenticated", email: u.email, iat: now2, exp: now2 + 3600 }))}`;
  return body + "." + hmac2(body);
}
function who(h) {
  const key2 = h.get("apikey") || "", t2 = (h.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (eq(key2, SERVICE) || eq(t2, SERVICE)) return ROOT;
  if (!t2 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(t2)) return ANON;
  const [a, b, c2] = t2.split(".");
  let p2;
  try {
    p2 = JSON.parse(Buffer.from(b, "base64url"));
  } catch {
    throw new Bad(401, "Invalid JWT", "PGRST301");
  }
  if (p2.role === "anon") return ANON;
  if (!eq(hmac2(`${a}.${b}`), c2) || p2.role !== "authenticated") throw new Bad(401, "Invalid JWT", "PGRST301");
  if (p2.exp < Date.now() / 1e3) throw new Bad(401, "JWT expired", "PGRST303");
  return { role: "authenticated", sub: p2.sub, claims: JSON.stringify({ sub: p2.sub, role: p2.role, email: p2.email }) };
}
var as = (w, f2) => sql.begin(async (t2) => {
  await t2`select set_config('role', ${w.role}, true), set_config('request.jwt.claims', ${w.claims}, true)`;
  return f2(t2);
});
var R2;
var T2 = /* @__PURE__ */ new Map();
var F = /* @__PURE__ */ new Map();
var id2 = (x) => '"' + String(x).replace(/"/g, '""') + '"';
async function catalog() {
  T2.clear();
  F.clear();
  R2 = await relations(sql);
  for (const r of await sql`select c.relname t, array_agg(a.attname::text) c from pg_class c join pg_attribute a on a.attrelid = c.oid where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped group by 1`) T2.set(r.t, new Set(r.c));
  for (const r of await sql`select p.proname n, coalesce(p.proargnames, '{}') a, array(select format_type(x, null) from unnest(p.proargtypes) with ordinality q(x, i) order by i) t, p.prorettype = 'void'::regtype v from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype`) F.set(r.n, { args: r.t.map((t2, i) => [r.a[i], t2]), void: r.v });
}
var col = (t2, c2) => {
  if (!T2.get(t2).has(c2)) throw new Bad(400, `column ${t2}.${c2} does not exist`, "42703");
  return id2(c2);
};
var OPS = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" };
function cond(t2, c2, x, arg, a = "") {
  const m = /^(not\.)?(eq|neq|gt|gte|lt|lte|like|ilike|is|in)\.([\s\S]*)$/.exec(x);
  if (!m) throw new Bad(400, "failed to parse filter", "PGRST100");
  const [, no, op, v] = m, k = a + col(t2, c2);
  let s;
  if (op === "is") {
    if (!/^(null|true|false)$/.test(v)) throw new Bad(400, "failed to parse filter", "PGRST100");
    s = `${k} is ${v}`;
  } else if (op === "in") {
    const l = list(v.replace(/^\(|\)$/g, ""));
    s = l.length ? `${k}::text in (${l.map(arg).join(",")})` : "false";
  } else if (op === "like" || op === "ilike") s = `${k}::text ${op} ${arg(v.replace(/\*/g, "%"))}`;
  else s = `${k} ${OPS[op]} (json_populate_record(null::public.${id2(t2)}, json_build_object('${c2.replace(/'/g, "''")}', ${arg(v)}))).${id2(c2)}`;
  return no ? `not (${s})` : s;
}
function list(s) {
  const o = [];
  let c2 = "", q = false, any = false;
  for (let i = 0; i < s.length; i++) {
    const x = s[i];
    if (q && x === "\\") c2 += s[++i] ?? "";
    else if (x === '"') {
      q = !q;
      any = true;
    } else if (x === "," && !q) {
      o.push(c2);
      c2 = "";
    } else c2 += x;
  }
  if (c2 || any || o.length) o.push(c2);
  return o;
}
function where(t2, q, arg) {
  const w = [];
  for (const [k, v] of q) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    if (k === "or" || k === "and") {
      w.push("(" + orlist(v).map((x) => {
        const i = x.indexOf(".");
        return cond(t2, x.slice(0, i), x.slice(i + 1), arg);
      }).join(` ${k} `) + ")");
      continue;
    }
    w.push(cond(t2, k, v, arg));
  }
  return w.length ? " where " + w.join(" and ") : "";
}
function orlist(v) {
  const s = v.replace(/^\(|\)$/g, ""), o = [];
  let c2 = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const x = s[i];
    if (x === "\\" && q) {
      c2 += s[++i] ?? "";
      continue;
    }
    if (x === '"') {
      q = !q;
      continue;
    }
    if (x === "," && !q) {
      o.push(c2);
      c2 = "";
    } else c2 += x;
  }
  o.push(c2);
  return o;
}
var LIM = 1e3;
function one3(req, text3, st) {
  if (!/vnd\.pgrst\.object/.test(req.headers.get("accept") || "")) return raw(text3, st);
  const l = JSON.parse(text3);
  if (l.length !== 1) throw new Bad(406, "JSON object requested, multiple (or no) rows returned", "PGRST116");
  return raw(JSON.stringify(l[0]), st);
}
async function deep(req, name, q, w) {
  const A = [], arg = (v) => {
    A.push(String(v));
    return `$${A.length}::text`;
  }, bad = (x2) => new Bad(400, x2, "PGRST100"), skip2 = ["select", "order", "limit", "offset", "on_conflict", "columns"];
  const fs4 = [...q].filter(([k]) => !skip2.includes(k));
  if (fs4.some(([k]) => !/^\w+(\.\w+)*$/.test(k) || k === "or" || k === "and")) throw bad("failed to parse filter");
  const x = build2({ T: T2, R: R2, id: id2, col, cond, arg, bad }, name, parse3((q.get("select") || "*").replace(/\s+/g, ""), bad), fs4), from = `from public.${id2(name)} t${x.where}`;
  const n = (k) => {
    const v = q.get(k);
    if (v === null) return null;
    if (!/^\d{1,9}$/.test(v)) throw bad("bad " + k);
    return +v;
  };
  const count = /count=exact/.test(req.headers.get("prefer") || "");
  const ord = (q.get("order") || "").split(",").filter(Boolean).map((o2) => {
    const [c2, ...d2] = o2.split(".");
    return `t.${col(name, c2)}${d2.includes("desc") ? " desc" : ""}${d2.includes("nullsfirst") ? " nulls first" : d2.includes("nullslast") ? " nulls last" : ""}`;
  });
  const [rows, all] = await as(w, async (t2) => [
    req.method === "HEAD" ? [{ r: "[]" }] : await t2.unsafe(`select coalesce(json_agg(x.j), '[]')::text r from (select ${x.json} j ${from}${ord.length ? " order by " + ord.join(", ") : ""} limit ${Math.min(n("limit") ?? LIM, LIM)} offset ${n("offset") ?? 0}) x`, A),
    count ? +(await t2.unsafe(`select count(*) n from (select ${x.json} j ${from}) x`, A))[0].n : null
  ]);
  const o = one3(req, rows[0].r, 200);
  if (count) o.headers.set("Content-Range", `*/${all}`);
  return o;
}
async function rest(req, url, w) {
  const name = decodeURIComponent(url.pathname.slice(9)), q = url.searchParams, m = req.method;
  if (name.startsWith("rpc/")) {
    const f2 = F.get(name.slice(4));
    if (!f2 || m !== "POST") throw new Bad(404, `Could not find the function public.${name.slice(4)}`, "PGRST202");
    const p2 = JSON.parse(await req.text() || "{}"), keys2 = Object.keys(p2);
    if (keys2.some((k) => !f2.args.some((a) => a[0] === k))) throw new Bad(404, `Could not find the function public.${name.slice(4)}(${keys2})`, "PGRST202");
    const use = f2.args.filter((a) => keys2.includes(a[0])), call2 = `public.${id2(name.slice(4))}(${use.map((a) => `${id2(a[0])} := x.${id2(a[0])}`).join(", ")})`;
    const src = use.length ? `from json_to_record($1::text::json) x(${use.map((a) => `${id2(a[0])} ${a[1]}`).join(", ")})` : "";
    const r = await as(w, (t2) => t2.unsafe(f2.void ? `select ${call2}::text r ${src}` : `select to_json(${call2})::text r ${src}`, use.length ? [JSON.stringify(p2)] : []));
    return f2.void ? new Response(null, { status: 204, headers: CORS }) : raw(r[0].r ?? "null");
  }
  if (!T2.has(name)) throw new Bad(404, `Could not find the table 'public.${name}'`, "PGRST205");
  if (IS.market && (m === "GET" || m === "HEAD")) return deep(req, name, q, w);
  const tab = `public.${id2(name)}`, A = [], arg = (v) => {
    A.push(String(v));
    return `$${A.length}::text`;
  }, sel = q.get("select") || "*", cols = sel === "*" ? "*" : sel.split(",").map((c2) => col(name, c2.trim())).join(", ");
  const back = /return=representation/.test(req.headers.get("prefer") || "");
  const out = async (text3, st) => {
    const r = await as(w, (t2) => t2.unsafe(text3, A));
    return back || m === "GET" ? one3(req, r[0].r, st) : new Response(null, { status: st === 200 ? 204 : st, headers: CORS });
  };
  const wrap2 = (s) => back ? `with x as (${s} returning ${cols}) select coalesce(json_agg(x), '[]')::text r from x` : s;
  if (m === "GET" || m === "HEAD") {
    const ord = (q.get("order") || "").split(",").filter(Boolean).map((o) => {
      const [c2, ...d2] = o.split(".");
      return `${col(name, c2)}${d2.includes("desc") ? " desc" : ""}${d2.includes("nullsfirst") ? " nulls first" : d2.includes("nullslast") ? " nulls last" : ""}`;
    });
    const n = (k) => {
      const v = q.get(k);
      if (v === null) return null;
      if (!/^\d{1,9}$/.test(v)) throw new Bad(400, "bad " + k, "PGRST100");
      return +v;
    };
    return out(`select coalesce(json_agg(x), '[]')::text r from (select ${cols} from ${tab}${where(name, q, arg)}${ord.length ? " order by " + ord.join(", ") : ""} limit ${Math.min(n("limit") ?? LIM, LIM)} offset ${n("offset") ?? 0}) x`, 200);
  }
  if (m === "DELETE") {
    const c2 = where(name, q, arg);
    if (!c2) throw new Bad(400, "DELETE requires a WHERE clause", "21000");
    return out(wrap2(`delete from ${tab}${c2}`), 200);
  }
  const body = JSON.parse(await req.text() || "null"), rows = Array.isArray(body) ? body : [body];
  if (!rows.length || rows.some((r) => !r || typeof r !== "object")) throw new Bad(400, "Empty or invalid json", "PGRST102");
  const keys = Object.keys(rows[0]), names = keys.map((k) => col(name, k));
  if (m === "PATCH") {
    if (!keys.length) throw new Bad(400, "Empty update", "PGRST102");
    const p2 = arg(JSON.stringify(rows[0])), c2 = where(name, q, arg);
    if (!c2) throw new Bad(400, "UPDATE requires a WHERE clause", "21000");
    return out(wrap2(`update ${tab} set ${names.map((k) => `${k} = (json_populate_record(null::${tab}, ${p2}::json)).${k}`).join(", ")}${c2}`), 200);
  }
  if (m !== "POST") throw new Bad(405, "Method not allowed");
  let conf = "";
  const on = q.get("on_conflict");
  if (/resolution=merge-duplicates/.test(req.headers.get("prefer") || "")) {
    const k = (on || "id").split(",").map((c2) => col(name, c2));
    conf = ` on conflict (${k}) do update set ${names.map((c2) => `${c2} = excluded.${c2}`).join(", ")}`;
  }
  return out(wrap2(`insert into ${tab}(${names}) select ${names} from json_populate_recordset(null::${tab}, ${arg(JSON.stringify(rows))}::json)${conf}`), 201);
}
var sha = (x) => crypto4.createHash("sha256").update(x).digest();
var HITS = /* @__PURE__ */ new Map();
setInterval(() => {
  const n = Date.now();
  for (const [k, v] of HITS) if (v.end < n) HITS.delete(k);
}, 6e4).unref();
function busy(k, max2, ms) {
  const n = Date.now(), v = HITS.get(k);
  if (!v || v.end < n) {
    HITS.set(k, { n: 1, end: n + ms });
    return false;
  }
  return ++v.n > max2;
}
var peek = (k, max2) => {
  const v = HITS.get(k);
  return !!v && v.end > Date.now() && v.n >= max2;
};
var user = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", ...IS.market ? { phone: u.email.split("@")[0], app_metadata: {}, user_metadata: {} } : { email: u.email }, email_confirmed_at: u.email_confirmed_at, created_at: u.created_at, updated_at: u.updated_at });
async function session(t2, u, family) {
  const rt = crypto4.randomBytes(24).toString("base64url");
  await t2`insert into auth.tokens(hash, user_id, family) values (${sha(rt)}, ${u.id}, ${family || crypto4.randomUUID()})`;
  await t2`update auth.users set last_sign_in_at = now() where id = ${u.id}`;
  return reply({ access_token: token(u), token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1e3) + 3600, refresh_token: rt, user: user(u) });
}
async function auth(req, url, w, ip) {
  const a = url.pathname.slice(9), m = req.method, p2 = m === "GET" ? {} : JSON.parse(await req.text() || "{}"), mail = String(p2.email || "").trim().toLowerCase(), pass = p2.password;
  if (a === "health") return reply({ ok: true });
  if (IS.market) {
    const ph = "+" + String(p2.phone || "").replace(/\D/g, "");
    if (a === "otp" && m === "POST") {
      if (!/^\+7\d{10}$/.test(ph)) throw new Bad(400, "Invalid phone", "validation_failed");
      if (busy("otp:" + ip, 20, 36e5) || busy("ot:" + ph, 10, 36e5)) throw new Bad(429, "Too many attempts", "over_request_rate_limit");
      const [x] = await sql`select home.sign_ask(${ph}, ${String(p2.data?.full_name || "")}) ok`;
      if (!x.ok) throw new Bad(503, "Shop has no owner yet", "not_ready");
      return reply({});
    }
    if (a === "verify" && m === "POST") {
      if (busy("vf:" + ip, 30, 6e5)) throw new Bad(429, "Too many attempts", "over_request_rate_limit");
      const [x] = await sql`select home.sign_in(${ph}, ${String(p2.token || "").replace(/\D/g, "").slice(0, 6)}) u`;
      if (!x.u) throw new Bad(403, "Token has expired or is invalid", "otp_expired");
      return sql.begin(async (t2) => {
        const [u] = await t2`select * from auth.users where id = ${x.u}`;
        return session(t2, u);
      });
    }
    if (a === "signup" || a === "token" && url.searchParams.get("grant_type") === "password" || a === "user" && m !== "GET") throw new Bad(404, "Not found");
  }
  if (a === "token" && m === "POST" && url.searchParams.get("grant_type") === "password") {
    const wrong = () => new Bad(400, "Invalid login credentials", "invalid_credentials");
    if (peek("f:" + mail, 10) || busy("ip:" + ip, 60, 6e5)) throw new Bad(429, "Too many attempts. Wait 10 minutes.", "over_request_rate_limit");
    if (typeof pass !== "string" || pass.length > 200) throw wrong();
    const [u] = await sql`select *, encrypted_password = extensions.crypt(${pass}, encrypted_password) ok from auth.users where email = ${mail} and encrypted_password <> ''`;
    if (!u?.ok) {
      busy("f:" + mail, 10, 6e5);
      throw wrong();
    }
    if (!u.email_confirmed_at) throw new Bad(400, "Email not confirmed", "email_not_confirmed");
    HITS.delete("f:" + mail);
    return sql.begin((t2) => session(t2, u));
  }
  if (a === "token" && m === "POST" && url.searchParams.get("grant_type") === "refresh_token") {
    if (busy("rt:" + ip, 300, 6e5)) throw new Bad(429, "Too many attempts", "over_request_rate_limit");
    const r = await sql.begin(async (t2) => {
      const [k] = await t2`select * from auth.tokens where hash = ${sha(String(p2.refresh_token || ""))} for update`;
      if (!k) return null;
      if (k.used_at && Date.now() - new Date(k.used_at) > 6e4) {
        await t2`delete from auth.tokens where family = ${k.family}`;
        return null;
      }
      const [u] = await t2`select * from auth.users where id = ${k.user_id}`;
      await t2`update auth.tokens set used_at = coalesce(used_at, now()) where hash = ${k.hash}`;
      return session(t2, u, k.family);
    });
    if (!r) throw new Bad(400, "Invalid Refresh Token: Refresh Token Not Found", "refresh_token_not_found");
    return r;
  }
  if (a === "signup" && m === "POST") {
    if (busy("up:" + ip, 20, 6e5)) throw new Bad(429, "Too many attempts", "over_request_rate_limit");
    if (!/^7\d{10}@otbasy\.app$/.test(mail)) throw new Bad(400, "Unable to validate email address", "email_address_invalid");
    if (typeof pass !== "string" || pass.length < 6 || pass.length > 72) throw new Bad(422, "Password should be at least 6 characters.", "weak_password");
    try {
      return await sql.begin(async (t2) => {
        const [u] = await t2`insert into auth.users(email, encrypted_password, email_confirmed_at) values (${mail}, extensions.crypt(${pass}, extensions.gen_salt('bf', 10)), now()) returning *`;
        return session(t2, u);
      });
    } catch (e) {
      if (e.code === "23505") throw new Bad(422, "User already registered", "user_already_exists");
      if (e.code === "P0001") throw new Bad(500, e.message, "unexpected_failure");
      throw e;
    }
  }
  if (a === "user") {
    if (w.role !== "authenticated") throw new Bad(401, "This endpoint requires a valid Bearer token", "no_authorization");
    if (m === "PUT") {
      if (typeof pass !== "string" || pass.length < 6 || pass.length > 72) throw new Bad(422, "Password should be at least 6 characters.", "weak_password");
      await sql`update auth.users set encrypted_password = extensions.crypt(${pass}, extensions.gen_salt('bf', 10)), updated_at = now() where id = ${w.sub}`;
    } else if (m !== "GET") throw new Bad(405, "Method not allowed");
    const [u] = await sql`select * from auth.users where id = ${w.sub}`;
    if (!u) throw new Bad(403, "User from sub claim in JWT does not exist", "user_not_found");
    return reply(user(u));
  }
  if (a === "logout" && w.role === "authenticated") {
    await sql`delete from auth.tokens where user_id = ${w.sub}`;
    return new Response(null, { status: 204, headers: CORS });
  }
  throw new Bad(404, "Not found");
}
var BUCKETS = { rise: { media: { open: true, max: 6 << 20 }, private: { max: 6 << 20 } }, woodlasercut: { "wlc-media": { open: true, max: 6 << 20 }, "wlc-private": { max: 6 << 20 } }, jasmin: { photos: { open: true, max: 5 << 20 } }, zharnama: { ads: { open: true, max: 400 << 10 } }, market: { photos: { open: true, max: 3 << 20 } } }["diamond"] || {};
var file = (b, n) => {
  if (!Object.hasOwn(BUCKETS, b) || !/^(?:[A-Za-z0-9_-]+\/){0,3}[A-Za-z0-9_-]+\.[a-z0-9]{2,5}$/.test(n)) throw new Bad(400, "Invalid key", "InvalidKey");
  return path.join(FILES, b, n);
};
var kind = (b) => b[0] === 255 && b[1] === 216 && b[2] === 255 ? "image/jpeg" : b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "image/png" : b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" ? "image/webp" : "";
async function give(b, n, cache) {
  let d2;
  try {
    d2 = await fs3.promises.readFile(file(b, n));
  } catch (e) {
    if (e.code === "ENOENT" || e.code === "EISDIR") throw new Bad(404, "Object not found", "NoSuchKey");
    throw e;
  }
  return raw(d2, 200, { "Content-Type": kind(d2) || "application/octet-stream", "Cache-Control": cache, "Content-Security-Policy": "default-src 'none'", "X-Content-Type-Options": "nosniff" });
}
async function put(f2, d2) {
  await fs3.promises.mkdir(path.dirname(f2), { recursive: true });
  const tmp = `${f2}.${crypto4.randomBytes(4).toString("hex")}.tmp`, h = await fs3.promises.open(tmp, "wx", 384);
  try {
    await h.writeFile(d2);
    await h.sync();
  } finally {
    await h.close();
  }
  try {
    await fs3.promises.link(tmp, f2);
  } catch (e) {
    if (e.code === "EEXIST") throw new Bad(409, "The resource already exists", "Duplicate");
    throw e;
  } finally {
    await fs3.promises.unlink(tmp);
  }
}
async function storage(req, url, w, ip) {
  const p2 = decodeURIComponent(url.pathname.slice(12));
  let m;
  if ((m = /^object\/public\/([\w-]+)\/(.+)$/.exec(p2)) && (req.method === "GET" || req.method === "HEAD")) {
    if (!BUCKETS[m[1]]?.open) throw new Bad(404, "Bucket not found");
    return give(m[1], m[2], "public, max-age=31536000, immutable");
  }
  if (m = /^object\/sign\/([\w-]+)\/(.+)$/.exec(p2)) {
    file(m[1], m[2]);
    const mark = (x) => hmac2(`file|${m[1]}/${m[2]}|${x}`).slice(0, 43);
    if (req.method === "GET") {
      const [x, s] = (url.searchParams.get("token") || "").split(".");
      if (!x || !s || !eq(mark(x), s) || +x < Date.now()) throw new Bad(400, "InvalidJWT", "InvalidJWT");
      return give(m[1], m[2], "private, max-age=600");
    }
    if (req.method !== "POST" || w !== ROOT) throw new Bad(403, "Access denied");
    const t2 = Date.now() + 1e3 * Math.min(3600, +JSON.parse(await req.text() || "{}").expiresIn || 600);
    return reply({ signedURL: `/object/sign/${m[1]}/${m[2]}?token=${t2}.${mark(t2)}` });
  }
  if ((m = /^object\/([\w-]+)\/(.+)$/.exec(p2)) && req.method === "POST") {
    const guest = IS.zharnama && m[1] === "ads" && /^[0-9a-f-]{36}\.(webp|jpg)$/.test(m[2]);
    if (w !== ROOT && !guest && !(w.role === "authenticated" && m[1] === "photos")) throw new Bad(403, "new row violates row-level security policy", "AccessDenied");
    if (w !== ROOT && busy("up:" + (w.sub || ip), guest ? 60 : 300, 36e5)) throw new Bad(429, "Too many files");
    const f2 = file(m[1], m[2]), d2 = Buffer.from(await req.arrayBuffer());
    if (d2.length > BUCKETS[m[1]].max) throw new Bad(413, "The object exceeded the maximum allowed size", "EntityTooLarge");
    if (!kind(d2)) throw new Bad(415, "mime type is not supported", "InvalidMimeType");
    await put(f2, d2);
    return reply({ Key: `${m[1]}/${m[2]}`, Id: crypto4.randomUUID() });
  }
  throw new Bad(404, "Not found");
}
async function near(input, init) {
  const u = String(input?.url ?? input);
  if (u.startsWith(IN + "/telegram/")) return telegram(u.slice(IN.length + 9), init);
  if (IS.bot && u.startsWith(IN + "/local/")) {
    const f2 = path.join(FILES, "..", `watch-${u.slice(IN.length + 7).replace(/[^a-z]/g, "")}.json`);
    try {
      const st = await fs3.promises.stat(f2);
      return Date.now() - st.mtimeMs > 3e5 ? raw('{"error":"данные не обновляются"}') : raw(await fs3.promises.readFile(f2, "utf8"));
    } catch {
      return raw('{"error":"нет данных"}');
    }
  }
  if (u.startsWith(BASE + "/") || u.startsWith(IN + "/")) {
    const h = new Headers(init?.headers);
    if (h.get("apikey") === SERVICE || u.startsWith(IN)) return route(new Request(u.startsWith(IN) ? u : IN + u.slice(BASE.length), init), "home");
  }
  return fetch(input, init);
}
var FN = {};
globalThis.__home = near;
function boot() {
  const env = { SUPABASE_URL: BASE, SUPABASE_SERVICE_ROLE_KEY: SERVICE, ANTHROPIC_API_KEY: E3.ANTHROPIC_API_KEY, TELEGRAM_BOT_TOKEN: E3.TELEGRAM_BOT_TOKEN, TELEGRAM_API: IN + "/telegram" };
  for (const [n, f2] of Object.entries(parts2)) f2({ env: { get: (k) => env[k] || void 0 }, serve: (h) => {
    FN[n] = h;
  } }, near);
}
async function functions(req, url) {
  const n = url.pathname.slice(14).split("/")[0];
  if (!Object.hasOwn(FN, n)) throw new Bad(404, "Requested function was not found", "NOT_FOUND");
  return FN[n](req);
}
async function telegram(p2, init) {
  return /\/setWebhook$/.test(p2) ? reply({ ok: true, result: true }) : fetch(TG + p2, init);
}
async function poll() {
  const tk = E3.TELEGRAM_BOT_TOKEN;
  if (!tk || !IS.bot) return;
  const mark = crypto4.createHmac("sha256", tk).update("webhook").digest("hex").slice(0, 40);
  let off = 0, clean = false;
  const ask = (m, b, ms) => fetch(`${TG}/bot${tk}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(ms) }).then((r) => r.json());
  for (; ; ) {
    if (!LIVE) {
      await sleep(5e3);
      continue;
    }
    try {
      if (!clean) clean = !!(await ask("deleteWebhook", {}, 15e3)).ok;
      const r = await ask("getUpdates", { offset: off, timeout: 50, allowed_updates: ["message", "callback_query", "my_chat_member"] }, 65e3);
      if (!r.ok) {
        clean = false;
        await sleep(15e3);
        continue;
      }
      for (const u of r.result) {
        off = u.update_id + 1;
        const x = await FN["site-bot"](new Request(IN + "/functions/v1/site-bot?tg=1", { method: "POST", headers: { "Content-Type": "application/json", "x-telegram-bot-api-secret-token": mark }, body: JSON.stringify(u) }));
        await x.text();
      }
    } catch (e) {
      if (e.name !== "TimeoutError") await sleep(1e4);
    }
  }
}
var kv = async (k, v) => v === void 0 ? (await sql`select value from home.kv where key = ${k}`)[0]?.value : void await sql`insert into home.kv values (${k}, ${v}) on conflict (key) do update set value = excluded.value`;
var post = (n, body, h = {}) => FN[n](new Request(`${IN}/functions/v1/${n}`, { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: JSON.stringify(body) })).then((r) => r.text());
var queueing = null;
var queue = () => queueing ||= (async () => {
  for (; ; ) {
    const [q] = await sql`delete from net.queue where id = (select min(id) from net.queue) returning *`;
    if (!q) return;
    if (Date.now() - new Date(q.created_at) > 6 * 36e5) continue;
    try {
      const r = await near(q.url, { method: "POST", headers: q.headers || {}, body: JSON.stringify(q.body || {}) });
      await r.text();
    } catch (e) {
      console.error("Очередь:", e.message);
    }
  }
})().catch((e) => console.error("Очередь:", e.message)).finally(() => {
  queueing = null;
});
var job = async (n, f2) => {
  try {
    await f2();
  } catch (e) {
    console.error(`Расписание, ${n}:`, e.message);
  }
};
async function clock2() {
  let last = "";
  for (; ; ) {
    const d2 = /* @__PURE__ */ new Date(), min = d2.toISOString().slice(0, 16);
    if (min !== last) {
      last = min;
      await job("режим", async () => {
        LIVE = await kv("mode") === "live";
      });
      queue();
      if (LIVE) {
        const five = d2.getUTCMinutes() % 5 === 0;
        if (IS.rise && five) await job("напоминания", async () => {
          await sql`select rise.reminders()`;
          await post("rise", { action: "flush" });
        });
        if (IS.wood && five) await job("напоминания", async () => {
          await sql`select wlc.reminders()`;
          await post("wlc", { action: "flush" });
        });
        const day2 = d2.toISOString().slice(0, 10);
        if (IS.jasmin && d2.getUTCHours() >= 4) await job("долги", async () => {
          if (await kv("debts") !== day2) {
            await kv("debts", day2);
            await sql`select public.debt_reminders()`;
          }
        });
        if (IS.bot) job("бот", async () => {
          const [k] = await sql`select value from bot.settings where key = 'tick_key'`;
          await post("site-bot", { action: "tick" }, { "x-bot-key": k?.value || "" });
        });
      }
      if (d2.getUTCMinutes() === 17) await job("ключи входа", async () => {
        await sql`delete from auth.tokens where used_at < now() - interval '1 day' or created_at < now() - interval '180 days'`;
      });
    }
    await sleep(5e3);
  }
}
var MIME = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json; charset=utf-8", webmanifest: "application/manifest+json; charset=utf-8", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", ico: "image/x-icon", mp4: "video/mp4", txt: "text/plain; charset=utf-8" };
var PACK = /* @__PURE__ */ new Map();
async function pages(q, s, url) {
  let p2;
  try {
    p2 = decodeURIComponent(url.pathname);
  } catch {
    p2 = "/?";
  }
  const out = (c2, b, h2 = {}) => {
    s.writeHead(c2, { "X-Content-Type-Options": "nosniff", ...h2 });
    s.end(q.method === "HEAD" ? void 0 : b);
  };
  if (q.method !== "GET" && q.method !== "HEAD") return out(405, "");
  if (p2.endsWith("/")) p2 += "index.html";
  const none = () => out(404, "Страница не найдена", { "Content-Type": MIME.txt });
  if (IS.bot || !/^(\/[\w-]+)*\/[\w-][\w.-]*$/.test(p2)) return none();
  const type = MIME[p2.split(".").pop()];
  if (!type) return none();
  const f2 = WWW + p2;
  let st;
  try {
    st = await fs3.promises.stat(f2);
  } catch {
    return none();
  }
  if (!st.isFile()) return none();
  const tag = `"${st.ino.toString(36)}-${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, h = { "Content-Type": type, ETag: tag, Vary: "Accept-Encoding", "Cache-Control": /^(image|font|video)/.test(type) ? "public, max-age=604800" : "no-cache" };
  if ((q.headers["if-none-match"] || "").split(/\s*,\s*/).some((x) => x.replace(/^W\//, "") === tag)) return out(304, "", h);
  if (st.size > 900 && !/^(image\/(png|jpeg|webp|x-icon)|font|video)/.test(type)) {
    const ae = String(q.headers["accept-encoding"] || ""), e = /\bbr\b/.test(ae) ? "br" : /\bgzip\b/.test(ae) ? "gzip" : "";
    if (e) {
      const k = e + f2 + tag;
      let b = PACK.get(k);
      if (!b) {
        const d2 = await fs3.promises.readFile(f2);
        b = await (e === "br" ? br(d2, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }) : gz(d2));
        if (PACK.size > 400) PACK.clear();
        PACK.set(k, b);
      }
      return out(200, b, { ...h, "Content-Encoding": e, "Content-Length": b.length });
    }
  }
  if (q.method === "HEAD") return out(200, "", { ...h, "Content-Length": st.size });
  const rg = /^video/.test(type) && /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || "");
  if (/^video/.test(type)) h["Accept-Ranges"] = "bytes";
  if (rg && (rg[1] || rg[2])) {
    const a = rg[1] ? +rg[1] : Math.max(0, st.size - +rg[2]), b = rg[1] && rg[2] ? Math.min(+rg[2], st.size - 1) : st.size - 1;
    if (a > b) return out(416, "", { "Content-Range": `bytes */${st.size}` });
    s.writeHead(206, { "X-Content-Type-Options": "nosniff", ...h, "Content-Range": `bytes ${a}-${b}/${st.size}`, "Content-Length": b - a + 1 });
    return void fs3.createReadStream(f2, { start: a, end: b }).on("error", () => s.destroy()).pipe(s);
  }
  s.writeHead(200, { "X-Content-Type-Options": "nosniff", ...h, "Content-Length": st.size });
  fs3.createReadStream(f2).on("error", () => s.destroy()).pipe(s);
}
async function route(req, ip) {
  const url = new URL(req.url), p2 = url.pathname;
  let w;
  try {
    if (p2.startsWith("/functions/v1/")) return await functions(req, url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    w = IS.diamond || p2.startsWith("/auth/v1/token") || p2 === "/auth/v1/signup" || p2.startsWith("/storage/v1/object/public/") ? ANON : who(req.headers);
    if (IS.diamond) {
      if (p2.startsWith("/rest/v1/")) return await DIA(req, url, ip);
      throw new Bad(404, "Not found");
    }
    if (p2.startsWith("/rest/v1/")) return await rest(req, url, w);
    if ((IS.jasmin || IS.market) && p2.startsWith("/auth/v1/")) return await auth(req, url, w, ip);
    if (p2.startsWith("/storage/v1/")) return await storage(req, url, w, ip);
    throw new Bad(404, "Not found");
  } catch (e) {
    return e instanceof SyntaxError || e instanceof URIError ? reply({ message: "Invalid request" }, 400) : fail(e, w);
  }
}
var DIA;
var MAX2 = (IS.diamond ? 40 : 9) << 20;
async function serve(q, s) {
  const url = new URL(q.url, IN), p2 = url.pathname;
  if (p2 === "/health") {
    try {
      await sql`select 1 from home.kv limit 1`;
      s.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      return s.end('{"ok":true}');
    } catch (e) {
      console.error("База:", e.message);
      s.writeHead(503);
      return s.end('{"ok":false}');
    }
  }
  const own3 = { rise: ["api", "rise"], woodlasercut: ["wlc_api", "wlc"] }["diamond"], long2 = own3 && (p2 === "/api" ? "/rest/v1/rpc/" + own3[0] : p2 === "/fn" ? "/functions/v1/" + own3[1] : /^\/kaspi\/[0-9a-f]{64}\.xml$/.test(p2) ? `/functions/v1/${own3[1]}-kaspi/${p2.slice(7)}` : "");
  if (long2) {
    q.url = long2;
    return serve(q, s);
  }
  if (!LIVE && q.headers["tailscale-funnel-request"]) {
    s.writeHead(503, { ...CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    return s.end("Магазин ещё не открыт.");
  }
  if (!/^\/(rest|auth|storage|functions)\/v1\//.test(p2)) return pages(q, s, url);
  const ip = String(q.headers["x-forwarded-for"] || "").split(",").pop().trim() || "local", h = new Headers();
  if (busy("all:" + ip, 900, 6e4)) {
    s.writeHead(429, { ...CORS, "Retry-After": "60" });
    return s.end('{"message":"Too many requests"}');
  }
  for (const [k, v] of Object.entries(q.headers)) if (!/^(host|connection|transfer-encoding|content-length|expect|upgrade|keep-alive|x-forwarded-for)$/.test(k)) h.set(k, Array.isArray(v) ? v.join(", ") : v);
  h.set("x-forwarded-for", ip);
  if (h.get("apikey") === SERVICE) h.delete("apikey");
  const parts3 = [];
  let n = 0;
  for await (const c2 of q) {
    n += c2.length;
    if (n > MAX2) {
      s.writeHead(413, { ...CORS, Connection: "close" });
      s.end('{"message":"The object exceeded the maximum allowed size"}');
      return q.destroy();
    }
    parts3.push(c2);
  }
  if (n) h.set("content-length", n);
  const r = await route(new Request(IN + q.url, { method: q.method, headers: h, ...n && !/^(GET|HEAD)$/.test(q.method) ? { body: Buffer.concat(parts3) } : {} }), ip);
  s.writeHead(r.status, Object.fromEntries(r.headers));
  s.end(q.method === "HEAD" ? void 0 : Buffer.from(await r.arrayBuffer()));
}
fs3.mkdirSync(FILES, { recursive: true, mode: 448 });
for (let i = 0; ; i++) {
  try {
    await sql`select 1`;
    break;
  } catch (e) {
    if (i > 20) {
      console.error("База:", e.message);
      process.exit(1);
    }
    await sleep(1500);
  }
}
JWT = await kv("jwt");
if (!JWT) {
  await kv("jwt", crypto4.randomBytes(48).toString("base64url"));
  JWT = await kv("jwt");
}
if (IS.diamond) DIA = dia({ sql, key: JWT, Bad, reply, busy, peek, clear: (k) => HITS.delete(k) });
await catalog();
boot();
LIVE = await kv("mode") === "live";
await sql.listen("home_net", () => queue());
fs3.rmSync(SOCK, { force: true });
var srv = http.createServer((q, s) => serve(q, s).catch((e) => {
  console.error("Запрос:", e.message);
  if (!s.headersSent) s.writeHead(500, { ...CORS, "Content-Type": "application/json" });
  s.end('{"message":"Server error"}');
}));
if (IS.diamond) {
  await sql.listen("home_live", tell);
  srv.on("upgrade", (q, c2, head) => {
    if (!q.url.startsWith("/realtime/v1/websocket") || !LIVE && q.headers["tailscale-funnel-request"]) return c2.end("HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n");
    join(q, c2, head);
  });
}
srv.requestTimeout = 9e4;
srv.headersTimeout = 15e3;
srv.keepAliveTimeout = 65e3;
srv.listen(SOCK, () => {
  fs3.chmodSync(SOCK, 384);
  log(`Сервер ${"diamond"} готов. Режим: ${LIVE ? "рабочий" : "проверка"}.`);
});
clock2();
poll();
var stop = () => {
  close2();
  srv.close();
  srv.closeIdleConnections();
  setTimeout(() => process.exit(0), 4e3).unref();
  sql.end({ timeout: 3 }).finally(() => process.exit(0));
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
process.on("unhandledRejection", (e) => console.error("Ошибка:", e?.message || e));
