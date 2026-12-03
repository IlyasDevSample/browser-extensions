// Build: copies the core script into extension/, generates icons, and writes bookmarklet.html.
// Usage: node build.js   (no dependencies)
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = __dirname;
const core = fs.readFileSync(path.join(ROOT, 'src', 'whatcolor.js'), 'utf8');

// 1. extension copy
fs.writeFileSync(path.join(ROOT, 'extension', 'whatcolor.js'), core);

// 2. icons: dark rounded square with a color-wheel dot
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function hsl(hh, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + hh / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0), f(8), f(4)];
}
function icon(size) {
  const px = (x, y) => {
    const u = x / size, v = y / size, r = 0.22;
    const dx = Math.max(r - u, 0, u - (1 - r)), dy = Math.max(r - v, 0, v - (1 - r));
    if (dx * dx + dy * dy > r * r) return [0, 0, 0, 0];
    const cx = u - 0.5, cy = v - 0.5, d = Math.sqrt(cx * cx + cy * cy);
    if (d < 0.3) {
      const ang = (Math.atan2(cy, cx) * 180 / Math.PI + 360) % 360;
      return hsl(ang, 0.9, 0.55).concat(255);
    }
    return [29, 29, 31, 255];
  };
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0, 0];
      for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
        const p = px(x + (sx + 0.5) / 4, y + (sy + 0.5) / 4);
        for (let i = 0; i < 3; i++) acc[i] += p[i] * p[3];
        acc[3] += p[3];
      }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      for (let i = 0; i < 3; i++) raw[o + i] = acc[3] ? Math.round(acc[i] / acc[3]) : 0;
      raw[o + 3] = Math.round(acc[3] / 16);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))
  ]);
}
const iconDir = path.join(ROOT, 'extension', 'icons');
fs.mkdirSync(iconDir, { recursive: true });
for (const s of [16, 48, 128]) fs.writeFileSync(path.join(iconDir, s + '.png'), icon(s));

// 3. bookmarklet page
const href = 'javascript:' + encodeURIComponent(core);
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>WhatColor bookmarklet</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body{font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:640px;margin:60px auto;padding:0 16px;color:#1d1d1f;background:#fff}
  h1{font-size:28px;margin:0 0 8px}
  a.bm{display:inline-block;margin:20px 0;padding:12px 22px;background:#1d1d1f;color:#fff;border-radius:10px;text-decoration:none;font-weight:600;font-size:18px;cursor:grab}
  ol li{margin:6px 0} code{background:#f2f2f5;padding:1px 6px;border-radius:4px}
  .try{display:flex;gap:10px;margin-top:32px}
  .try div{flex:1;height:60px;border-radius:10px}
</style></head><body>
<h1>WhatColor bookmarklet</h1>
<p>Drag this button to your bookmarks bar:</p>
<a class="bm" href="${href.replace(/"/g, '&quot;')}">WhatColor</a>
<ol>
  <li>Show the bookmarks bar with <code>Ctrl+Shift+B</code> if it is hidden.</li>
  <li>Drag the <b>WhatColor</b> button onto it.</li>
  <li>On any page, click the bookmark, then click <b>Pick a color</b> and click any pixel. The HEX is copied automatically.</li><li>If the eyedropper shows wrong colors somewhere, use <b>Pick from the page instead</b>: hover anything and click.</li>
  <li><b>Scan page</b> lists the colors the page uses. Press <code>Esc</code> or &times; to close.</li>
</ol>
<p>Try it on these:</p>
<div class="try"><div style="background:#2563eb"></div><div style="background:#f59e0b"></div><div style="background:#10b981"></div><div style="background:#ec4899"></div></div>
</body></html>
`;
fs.writeFileSync(path.join(ROOT, 'bookmarklet.html'), html);

console.log('Built: extension/whatcolor.js, extension/icons/*.png, bookmarklet.html (' + href.length + ' chars)');
