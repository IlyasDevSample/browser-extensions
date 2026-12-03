// Build: copies the core script into extension/, generates icons, and writes bookmarklet.html.
// Usage: node build.js   (no dependencies)
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = __dirname;
const core = fs.readFileSync(path.join(ROOT, 'src', 'whatasset.js'), 'utf8');

// 1. extension copy
fs.mkdirSync(path.join(ROOT, 'extension'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'extension', 'whatasset.js'), core);

// 2. icons: rounded square with a "picture" glyph (sun + mountains)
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
function icon(size) {
  const px = (x, y) => {
    const u = x / size, v = y / size, r = 0.22;
    const dx = Math.max(r - u, 0, u - (1 - r)), dy = Math.max(r - v, 0, v - (1 - r));
    if (dx * dx + dy * dy > r * r) return [0, 0, 0, 0];
    const sun = (u - 0.68) ** 2 + (v - 0.32) ** 2 < 0.1 ** 2;
    const m1 = v > 0.78 - 0.9 * (0.28 - Math.abs(u - 0.38)) && v < 0.8 && Math.abs(u - 0.38) < 0.28;
    const m2 = v > 0.8 - 0.9 * (0.2 - Math.abs(u - 0.66)) && v < 0.8 && Math.abs(u - 0.66) < 0.2;
    if (sun) return [253, 224, 71, 255];
    if (m1 || m2) return [255, 255, 255, 255];
    return [234, 88, 12, 255];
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

// 3. bookmarklet page (with demo blocks that hide assets under layers)
const svgImg = (c1, c2, label) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="400" height="240" fill="url(#g)"/><text x="20" y="220" font-family="sans-serif" font-size="22" fill="#fff">${label}</text></svg>`);
const href = 'javascript:' + encodeURIComponent(core);
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>WhatAsset bookmarklet</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body{font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:680px;margin:60px auto;padding:0 16px;color:#1d1d1f;background:#fff}
  h1{font-size:28px;margin:0 0 8px}
  a.bm{display:inline-block;margin:20px 0;padding:12px 22px;background:#ea580c;color:#fff;border-radius:10px;text-decoration:none;font-weight:600;font-size:18px;cursor:grab}
  ol li{margin:6px 0} code{background:#f2f2f5;padding:1px 6px;border-radius:4px}
  .demo{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}
  .card{position:relative;height:150px;border-radius:12px;overflow:hidden;background:#f2f2f5}
  .card img{width:100%;height:100%;object-fit:cover;display:block}
  .cover{position:absolute;inset:0;display:flex;align-items:flex-end;padding:10px 12px;color:#fff;font-weight:600;background:linear-gradient(transparent,rgba(0,0,0,.6))}
  .solid{position:absolute;inset:0;background:#1d1d1f;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600}
  .bglayer{position:absolute;inset:0;pointer-events:none;background:url("${svgImg('#7c3aed', '#ec4899', 'background layer')}") center/cover}
  .icon{display:flex;align-items:center;justify-content:center;gap:10px}
  .file{display:flex;align-items:center;justify-content:center;text-decoration:none;color:#2563eb;font-weight:600}
</style></head><body>
<h1>WhatAsset bookmarklet</h1>
<p>Drag this button to your bookmarks bar:</p>
<a class="bm" href="${href.replace(/"/g, '&quot;')}">WhatAsset</a>
<ol>
  <li>Show the bookmarks bar with <code>Ctrl+Shift+B</code> if it is hidden.</li>
  <li>Drag the <b>WhatAsset</b> button onto it.</li>
  <li>On any page, click the bookmark and hover a block. Everything with an image, video or file under the cursor is outlined.</li>
  <li>Click to list the assets with <b>Copy URL</b> and <b>Open</b>. Press <code>Esc</code> to exit.</li>
</ol>
<p>Try it on these. Each one hides its asset under another layer:</p>
<div class="demo">
  <div class="card"><img src="${svgImg('#2563eb', '#06b6d4', 'image under a gradient overlay')}" alt=""><div class="cover">Image under an overlay</div></div>
  <div class="card"><img src="${svgImg('#16a34a', '#facc15', 'image under a solid block')}" alt=""><div class="solid">Image completely covered</div></div>
  <div class="card"><div class="bglayer"></div><div class="cover">Background on a click-through layer</div></div>
  <div class="card icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg><span>Inline SVG icon</span></div>
  <a class="card file" href="files/report-2026.pdf">Link to a PDF file</a>
</div>
</body></html>
`;
fs.writeFileSync(path.join(ROOT, 'bookmarklet.html'), html);

console.log('Built: extension/whatasset.js, extension/icons/*.png, bookmarklet.html (' + href.length + ' chars)');
