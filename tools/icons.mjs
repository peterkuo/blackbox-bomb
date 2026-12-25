// Minimalist Dieter Rams blackbox radial dial emblem for Blackbox Bomb.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function mix(a, b, t) {
  const k = clamp01(t);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k)
  ];
}

function sdRoundRect(px, py, hw, hh, r) {
  const qx = Math.abs(px) - hw + r;
  const qy = Math.abs(py) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = clamp01((pax * bax + pay * bay) / (bax * bax + bay * bay));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

const bg = [0x14, 0x16, 0x19];       // matte anodized obsidian
const chassis = [0x20, 0x24, 0x29];  // machined graphite block
const bevel = [0x39, 0x3f, 0x48];    // subtle aluminum edge
const dialRing = [0x32, 0x37, 0x40]; // recessed pulse groove
const ivory = [0xf2, 0xef, 0xe8];    // Dieter Rams bone tick marks
const signal = [0xe2, 0x4a, 0x2b];   // Braun signal orange-red core

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const raw = Buffer.alloc((n * 3 + 1) * n);
  const aa = 1.25 / n;
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    raw[row] = 0;
    const ny = (y + 0.5) / n - 0.5;
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n - 0.5;
      let col = bg;

      // Outer anodized instrument body
      const dBody = sdRoundRect(nx, ny, 0.365, 0.365, 0.088);
      if (dBody < aa) {
        const a = clamp01((aa - dBody) / (2 * aa));
        let c = chassis;
        if (Math.abs(dBody + 0.008) < 0.007) c = mix(c, bevel, 0.72);
        col = mix(col, c, a);
      }

      const r = Math.hypot(nx, ny);

      // Recessed outer concentric ring
      const dRing = Math.abs(r - 0.258) - 0.0065;
      if (dRing < aa) {
        col = mix(col, dialRing, clamp01((aa - dRing) / (2 * aa)));
      }

      // Inner pulse halo ring (subtle muted terracotta hairline)
      const dInner = Math.abs(r - 0.145) - 0.006;
      if (dInner < aa) {
        col = mix(col, mix(chassis, signal, 0.52), clamp01((aa - dInner) / (2 * aa)));
      }

      // 12 precision machined radial ticks
      let dTick = 1;
      for (let i = 0; i < 12; i++) {
        const ang = (i * Math.PI) / 6 - Math.PI / 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const major = i % 3 === 0;
        const r0 = major ? 0.206 : 0.222;
        const r1 = 0.258;
        const thick = major ? 0.011 : 0.007;
        const d = sdSegment(nx, ny, ca * r0, sa * r0, ca * r1, sa * r1) - thick;
        if (d < dTick) dTick = d;
      }
      if (dTick < aa) {
        col = mix(col, ivory, clamp01((aa - dTick) / (2 * aa)));
      }

      // Top alignment red dot on outer edge
      const dTopDot = Math.hypot(nx, ny + 0.308) - 0.016;
      if (dTopDot < aa) {
        col = mix(col, signal, clamp01((aa - dTopDot) / (2 * aa)));
      }

      // Central armed button core (signal red circle with subtle dark bezel)
      const dCoreBezel = r - 0.088;
      if (dCoreBezel < aa) {
        col = mix(col, bg, clamp01((aa - dCoreBezel) / (2 * aa)));
      }
      const dCore = r - 0.068;
      if (dCore < aa) {
        col = mix(col, signal, clamp01((aa - dCore) / (2 * aa)));
      }

      const off = row + 1 + x * 3;
      raw[off] = col[0];
      raw[off + 1] = col[1];
      raw[off + 2] = col[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
