// Мгновенные обновления для DIAMOND: WebSocket с тем же видом сообщений, что и Supabase Realtime.
import crypto from 'node:crypto';
const ALL = new Set(), MAX = 3000;
const frame = (op, d) => { const n = d.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : Buffer.from([0x80 | op, 126, n >> 8, n & 255]); return Buffer.concat([h, d]); };
const say = (c, o) => { if (!c.destroyed) c.write(frame(1, Buffer.from(JSON.stringify(o)))); };
export function join(q, c, head) {
  const k = q.headers['sec-websocket-key']; if (String(q.headers.upgrade).toLowerCase() !== 'websocket' || !k || ALL.size >= MAX) return c.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
  c.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
  let b = Buffer.alloc(0), topic = ''; c.setNoDelay?.(true); c.setTimeout(90000, () => c.destroy());
  const off = () => ALL.delete(c); c.on('close', off); c.on('error', () => { off(); c.destroy(); });
  const read = d => {
    b = Buffer.concat([b, d]); if (b.length > 65536) return c.destroy();
    for (;;) {
      if (b.length < 2) return; const op = b[0] & 15; let n = b[1] & 127, i = 2; if (!(b[1] & 128) || n === 127) return c.destroy();
      if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); i = 4; } if (b.length < i + 4 + n) return;
      const m = b.subarray(i, i + 4), p = Buffer.from(b.subarray(i + 4, i + 4 + n)); for (let j = 0; j < n; j++) p[j] ^= m[j % 4]; b = b.subarray(i + 4 + n);
      if (op === 8) { c.end(frame(8, p.subarray(0, 2))); return; } if (op === 9) { c.write(frame(10, p)); continue; } if (op !== 1) continue;
      let x; try { x = JSON.parse(p.toString()); } catch { return c.destroy(); }
      if (x.event === 'phx_join') { topic = String(x.topic).slice(0, 80); c.topic = topic; ALL.add(c); say(c, { topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: x.ref }); }
      else if (x.event === 'heartbeat') say(c, { topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: x.ref });
    }
  };
  c.on('data', read); if (head?.length) read(head);
}
// Несколько изменений подряд дают одно сообщение.
let t = null; export const tell = () => { t ||= setTimeout(() => { t = null; for (const c of ALL) say(c, { topic: c.topic, event: 'postgres_changes', payload: {}, ref: null }); }, 250); };
export const close = () => { for (const c of ALL) c.destroy(); };
