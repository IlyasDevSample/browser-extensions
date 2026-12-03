/* WhatColor - color picker for any page.
   Pick any pixel with Chrome's eyedropper, copy HEX / RGB / HSL, keep a history,
   and scan the page for its color palette. Running it again toggles it off.
   No innerHTML anywhere (pages like YouTube enforce Trusted Types). */
(function () {
  'use strict';

  if (window.__whatcolor) { window.__whatcolor.destroy(); return; }

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;margin:0;padding:0}',
    '.wc{position:fixed;top:16px;right:16px;width:272px;background:#fff;color:#1d1d1f;border-radius:12px;box-shadow:0 10px 34px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.06);font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;overflow:hidden}',
    '.head{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:#f5f5f7;border-bottom:1px solid #e5e5ea;cursor:move;user-select:none}',
    '.title{font-weight:600;font-size:13px}',
    '.x{border:0;background:none;font-size:18px;line-height:1;color:#86868b;cursor:pointer;padding:0 2px 0 8px}',
    '.x:hover{color:#1d1d1f}',
    '.body{padding:12px}',
    '.pick{width:100%;border:0;border-radius:8px;background:#1d1d1f;color:#fff;font-family:inherit;font-weight:600;font-size:13px;line-height:1;padding:10px;cursor:pointer}',
    '.pick:hover{background:#000}',
    '.msg{margin-top:8px;font-size:12px;color:#c0392b;display:none}',
    '.cur{display:none;margin-top:12px}',
    '.big{height:64px;border-radius:8px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);cursor:copy;display:flex;align-items:flex-end;justify-content:flex-end;padding:6px 8px;font-size:11px;font-weight:600}',
    '.rows{margin-top:8px}',
    '.row{display:flex;gap:10px;padding:4px 6px;border-radius:6px;cursor:copy}',
    '.row:hover{background:#f5f5f7}',
    '.k{flex:0 0 64px;color:#86868b;font-size:11px;text-transform:uppercase;letter-spacing:.03em;padding-top:1px}',
    '.v{flex:1;font-family:ui-monospace,Consolas,"Courier New",monospace;font-size:12.5px}',
    '.sec{margin-top:12px;padding-top:10px;border-top:1px solid #e5e5ea}',
    '.sh{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;color:#86868b;font-size:11px;text-transform:uppercase;letter-spacing:.03em}',
    '.link{border:0;background:none;color:#2563eb;font:inherit;text-transform:none;letter-spacing:0;font-size:12px;cursor:pointer}',
    '.link:hover{text-decoration:underline}',
    '.grid{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}',
    '.sw{aspect-ratio:1;border-radius:5px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14);cursor:pointer;border:0;padding:0}',
    '.sw:hover{transform:scale(1.12)}',
    '.empty{color:#aeaeb2;font-size:12px}',
    '.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#1d1d1f;color:#fff;padding:6px 12px;border-radius:6px;font-size:12px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;opacity:0;transition:opacity .15s;pointer-events:none}',
    '.toast.on{opacity:1}',
    '.pick.on{background:#2563eb}',
    '.alt{display:block;margin:8px auto 0;font-size:11.5px;color:#86868b}',
    '.tip{position:fixed;display:none;align-items:center;gap:7px;background:#1d1d1f;color:#fff;padding:5px 9px 5px 5px;border-radius:7px;font:12px/1.3 ui-monospace,Consolas,"Courier New",monospace;pointer-events:none;white-space:nowrap;box-shadow:0 3px 12px rgba(0,0,0,.3)}',
    '.tip i{width:22px;height:22px;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}',
    '.tip small{display:block;color:#aeaeb2;font:10.5px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}',
    '.wc{z-index:1}.tip,.toast{z-index:2}'
  ].join('\n');

  // ---------- color math ----------
  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (n) { return ('0' + Math.round(n).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }
  function luminance(rgb) {
    var c = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  // parse computed "rgb(...)"/"rgba(...)" -> hex, or null if transparent
  function cssToHex(c) {
    var m = c && c.match(/[\d.]+/g);
    if (!m || m.length < 3 || (m.length > 3 && +m[3] === 0)) return null;
    return rgbToHex(+m[0], +m[1], +m[2]);
  }

  // ---------- DOM helpers ----------
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    for (var i = 3; i < arguments.length; i++) if (arguments[i]) n.appendChild(arguments[i]);
    return n;
  }

  // ---------- UI ----------
  var host = document.createElement('div');
  host.setAttribute('data-whatcolor', '');
  host.style.cssText = 'position:fixed!important;top:0!important;left:0!important;width:0!important;height:0!important;z-index:2147483647!important;overflow:visible!important';
  var root = host.attachShadow({ mode: 'open' });
  var style = document.createElement('style');
  style.textContent = CSS;
  root.appendChild(style);

  var closeBtn = h('button', 'x', '×'); closeBtn.title = 'Close (Esc)';
  var head = h('div', 'head', null, h('div', 'title', 'WhatColor'), closeBtn);
  var pickBtn = h('button', 'pick', 'Pick a color');
  var pageBtn = h('button', 'link alt', 'Wrong colors? Pick from the page instead');
  var msg = h('div', 'msg');

  var big = h('div', 'big'); big.title = 'Click to copy HEX';
  var rowsEl = h('div', 'rows');
  var cur = h('div', 'cur', null, big, rowsEl);

  var histGrid = h('div', 'grid');
  var clearBtn = h('button', 'link', 'Clear');
  var histSec = h('div', 'sec', null, h('div', 'sh', null, h('span', '', 'History'), clearBtn), histGrid);

  var palGrid = h('div', 'grid');
  var scanBtn = h('button', 'link', 'Scan page');
  var palSec = h('div', 'sec', null, h('div', 'sh', null, h('span', '', 'Page colors'), scanBtn), palGrid);

  var panel = h('div', 'wc', null, head, h('div', 'body', null, pickBtn, pageBtn, msg, cur, histSec, palSec));
  var toast = h('div', 'toast');
  var tipSw = h('i'), tipHex = h('span'), tipSrc = h('small');
  var tip = h('div', 'tip', null, tipSw, h('div', '', null, tipHex, tipSrc));
  root.appendChild(panel);
  root.appendChild(tip);
  root.appendChild(toast);
  (document.body || document.documentElement).appendChild(host);

  var toastTimer;
  function showToast(text) {
    toast.textContent = text; toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 1100);
  }
  function copy(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      root.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(fallback);
    else fallback();
    showToast('Copied ' + text);
  }
  function showMsg(text) { msg.textContent = text; msg.style.display = text ? 'block' : 'none'; }

  // ---------- current color ----------
  function select(hex) {
    var rgb = hexToRgb(hex), hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    var onWhite = contrast(rgb, [255, 255, 255]), onBlack = contrast(rgb, [0, 0, 0]);
    big.style.background = hex;
    big.style.color = onWhite > onBlack ? '#fff' : '#000';
    big.textContent = hex;
    var rows = [
      ['HEX', hex],
      ['RGB', 'rgb(' + rgb.join(', ') + ')'],
      ['HSL', 'hsl(' + hsl[0] + ', ' + hsl[1] + '%, ' + hsl[2] + '%)'],
      ['Contrast', 'white ' + onWhite.toFixed(2) + ' · black ' + onBlack.toFixed(2), null]
    ];
    rowsEl.textContent = '';
    rows.forEach(function (r) {
      var row = h('div', 'row', null, h('div', 'k', r[0]), h('div', 'v', r[1]));
      if (r[2] === null) { row.style.cursor = 'default'; row.title = 'WCAG contrast ratio (4.5+ passes for normal text)'; }
      else { row.title = 'Click to copy'; row.addEventListener('click', function () { copy(r[1]); }); }
      rowsEl.appendChild(row);
    });
    cur.style.display = 'block';
  }
  big.addEventListener('click', function () { copy(big.textContent); });

  // ---------- history (remembered per site, best effort) ----------
  var KEY = 'whatcolor.history';
  var history = [];
  try { history = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  function saveHistory() { try { localStorage.setItem(KEY, JSON.stringify(history)); } catch (e) {} }
  function swatch(hex, title) {
    var b = h('button', 'sw');
    b.style.background = hex;
    b.title = title || hex;
    b.addEventListener('click', function () { select(hex); });
    return b;
  }
  function renderHistory() {
    histGrid.textContent = '';
    if (!history.length) { histGrid.appendChild(h('div', 'empty', 'Picked colors show up here.')); histGrid.style.display = 'block'; return; }
    histGrid.style.display = '';
    history.forEach(function (hex) { histGrid.appendChild(swatch(hex)); });
  }
  function addHistory(hex) {
    history = [hex].concat(history.filter(function (c) { return c !== hex; })).slice(0, 16);
    saveHistory(); renderHistory();
  }
  clearBtn.addEventListener('click', function () { history = []; saveHistory(); renderHistory(); });
  renderHistory();

  // ---------- helpers for mapping a point onto image/video pixels ----------
  // Where the content is drawn inside a box of size bw x bh, for object-fit / background-size.
  function fitBox(fit, bw, bh, nw, nh) {
    var s = fit === 'fill' ? null
      : fit === 'cover' ? Math.max(bw / nw, bh / nh)
      : fit === 'none' ? 1
      : fit === 'scale-down' ? Math.min(1, bw / nw, bh / nh)
      : Math.min(bw / nw, bh / nh); // contain
    var w = s === null ? bw : nw * s, hh = s === null ? bh : nh * s;
    return { x: (bw - w) / 2, y: (bh - hh) / 2, w: w, h: hh };
  }
  // Point (x,y) in viewport -> pixel in natural coords, or null if outside the drawn content.
  function mapPoint(r, box, nw, nh, x, y) {
    var u = (x - r.left - box.x) / box.w, v = (y - r.top - box.y) / box.h;
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return null;
    return [Math.floor(u * nw), Math.floor(v * nh)];
  }
  function pxToHex(d) { return d[3] === 0 ? null : rgbToHex(d[0], d[1], d[2]); }

  var oneCtx;
  function freshCanvas() {
    var c = document.createElement('canvas'); c.width = c.height = 1;
    oneCtx = c.getContext('2d', { willReadFrequently: true });
  }
  freshCanvas();
  // Draw one source pixel and read it. Returns undefined if the browser blocks reading
  // (cross-origin image without CORS, protected video).
  function sample(src, sx, sy) {
    try {
      oneCtx.clearRect(0, 0, 1, 1);
      oneCtx.drawImage(src, sx, sy, 1, 1, 0, 0, 1, 1);
      return pxToHex(oneCtx.getImageData(0, 0, 1, 1).data);
    } catch (e) {
      freshCanvas(); // a canvas stays "tainted" forever once it drew a blocked source
      return undefined;
    }
  }

  // Images: read pixels from the image file. Cross-origin images are re-fetched with CORS;
  // if the site doesn't allow that, the image can't be read.
  var imgCache = {}; // src -> {state:'ok'|'loading'|'fail', img}
  function imageEntry(src, el) {
    var e = imgCache[src];
    if (e) return e;
    if (el && el.complete && el.naturalWidth && sample(el, 0, 0) !== undefined) {
      return (imgCache[src] = { state: 'ok', img: el });
    }
    e = imgCache[src] = { state: 'loading' };
    // Try 1: same URL with CORS. Try 2: add a cache-busting param, because the browser may
    // reuse the copy it cached for the page (fetched without CORS headers) and refuse it.
    var urls = [src, src + (src.indexOf('?') === -1 ? '?' : '&') + 'whatcolor=1'];
    function done() { if (inspecting && lastPt) update(lastPt[0], lastPt[1]); }
    function attempt(k) {
      if (k >= urls.length || /^data:|^blob:/.test(src) && k > 0) { e.state = 'fail'; done(); return; }
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        if (sample(im, 0, 0) !== undefined) { e.state = 'ok'; e.img = im; done(); } else attempt(k + 1);
      };
      im.onerror = function () { attempt(k + 1); };
      im.src = urls[k];
    }
    attempt(0);
    return e;
  }
  function readImage(src, el, r, fit, x, y) {
    var e = imageEntry(src, el);
    if (e.state !== 'ok') return { state: e.state };
    var nw = e.img.naturalWidth, nh = e.img.naturalHeight;
    var p = mapPoint(r, fitBox(fit, r.width, r.height, nw, nh), nw, nh, x, y);
    if (!p) return { state: 'outside' };
    var hex = sample(e.img, p[0], p[1]);
    return hex === undefined ? { state: 'fail' } : { state: 'ok', hex: hex };
  }

  function textUnder(x, y) {
    var r = document.caretRangeFromPoint && document.caretRangeFromPoint(x, y);
    var n = r && r.startContainer;
    if (!n || n.nodeType !== 3 || !n.textContent.trim()) return null;
    var range = document.createRange();
    range.selectNodeContents(n);
    var rects = range.getClientRects();
    for (var i = 0; i < rects.length; i++) {
      var b = rects[i];
      if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return n.parentElement;
    }
    return null;
  }

  // The color at a viewport point: {hex, src} | {hex:null, src:message}
  function colorAt(x, y) {
    var t = textUnder(x, y);
    if (t && !host.contains(t)) {
      var th = cssToHex(getComputedStyle(t).color);
      if (th) return { hex: th, src: 'text' };
    }
    var stack = document.elementsFromPoint(x, y), overlays = [];
    function finish(res) {
      if (!res.hex || !overlays.length) return res;
      var c = hexToRgb(res.hex);
      for (var k = overlays.length - 1; k >= 0; k--) {
        var o = overlays[k][0], al = overlays[k][1];
        c = [0, 1, 2].map(function (j) { return o[j] * al + c[j] * (1 - al); });
      }
      return { hex: rgbToHex(c[0], c[1], c[2]), src: res.src + ' + highlight' };
    }
    for (var i = 0; i < stack.length; i++) {
      var el = stack[i];
      if (el === host) continue;
      var r = el.getBoundingClientRect(), cs = getComputedStyle(el), res;
      if (el.tagName === 'VIDEO' && el.videoWidth) {
        var p = mapPoint(r, fitBox(cs.objectFit, r.width, r.height, el.videoWidth, el.videoHeight), el.videoWidth, el.videoHeight, x, y);
        if (p) {
          var vh = sample(el, p[0], p[1]);
          if (vh) return finish({ hex: vh, src: 'video' });
          if (vh === undefined) return finish({ hex: null, src: 'this video is protected' });
        }
      } else if (el.tagName === 'IMG' && (el.currentSrc || el.src)) {
        res = readImage(el.currentSrc || el.src, el, r, cs.objectFit, x, y);
        if (res.state === 'ok' && res.hex) return finish({ hex: res.hex, src: 'image' });
        if (res.state === 'loading') return finish({ hex: null, src: 'reading image…' });
        if (res.state === 'fail') return finish({ hex: null, src: "this site blocks reading its image" });
      } else if (el.tagName === 'CANVAS') {
        var ch = sample(el, Math.floor((x - r.left) * el.width / r.width), Math.floor((y - r.top) * el.height / r.height));
        if (ch) return finish({ hex: ch, src: 'canvas' });
      }
      if (el instanceof SVGElement && el.tagName !== 'svg') {
        var fh = cssToHex(cs.fill);
        if (fh) return finish({ hex: fh, src: 'icon' });
      }
      var bg = cs.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
      var size = cs.backgroundSize;
      if (bg && (size === 'cover' || size === 'contain' || size === '100% 100%')) {
        res = readImage(bg[1], null, r, size === '100% 100%' ? 'fill' : size, x, y);
        if (res.state === 'ok' && res.hex) return finish({ hex: res.hex, src: 'background image' });
        if (res.state === 'loading') return finish({ hex: null, src: 'reading image…' });
      }
      var bh = cssToHex(cs.backgroundColor);
      if (bh) {
        var a = cs.backgroundColor.match(/[\d.]+/g);
        if (!a[3] || +a[3] >= 0.95) return finish({ hex: bh, src: 'background' });
        // see-through layer (hover highlight etc.): remember it and blend it over what's underneath
        overlays.push([hexToRgb(bh), +a[3]]);
      }
    }
    return finish({ hex: '#FFFFFF', src: 'page' });
  }

  // ---------- page picker (hover + click) ----------
  var inspecting = false, lastPt = null, lastRes = null;
  var cursorStyle = document.createElement('style');
  cursorStyle.textContent = '*{cursor:crosshair!important}';

  function ours(e) { return (e.composedPath ? e.composedPath() : [e.target]).indexOf(host) !== -1; }

  function update(x, y) {
    lastRes = colorAt(x, y);
    tipSw.style.background = lastRes.hex || 'transparent';
    tipSw.style.display = lastRes.hex ? '' : 'none';
    tipHex.textContent = lastRes.hex || '';
    tipSrc.textContent = lastRes.src;
    tip.style.display = 'flex';
    var tx = x + 16, ty = y + 18, tw = tip.offsetWidth, th = tip.offsetHeight;
    if (tx + tw > window.innerWidth - 4) tx = x - tw - 12;
    if (ty + th > window.innerHeight - 4) ty = y - th - 12;
    tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
  }
  function onMove(e) {
    if (ours(e)) { tip.style.display = 'none'; lastPt = null; return; }
    lastPt = [e.clientX, e.clientY];
    update(e.clientX, e.clientY);
  }
  function swallow(e) { if (!ours(e)) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } }
  function onClick(e) {
    if (ours(e)) return;
    swallow(e);
    var res = colorAt(e.clientX, e.clientY);
    if (!res.hex) { showToast(res.src); return; }
    stopInspect();
    select(res.hex); addHistory(res.hex); copy(res.hex);
  }
  function startInspect() {
    if (inspecting) return;
    inspecting = true; showMsg('');
    pageBtn.textContent = 'Picking from the page… click any color (Esc to stop)';
    (document.head || document.documentElement).appendChild(cursorStyle);
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('mousedown', swallow, true);
    document.addEventListener('mouseup', swallow, true);
  }
  function stopInspect() {
    if (!inspecting) return;
    inspecting = false; lastPt = null;
    pageBtn.textContent = 'Wrong colors? Pick from the page instead';
    tip.style.display = 'none';
    cursorStyle.remove();
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('mousedown', swallow, true);
    document.removeEventListener('mouseup', swallow, true);
  }
  pageBtn.addEventListener('click', function () { if (inspecting) stopInspect(); else startInspect(); });

  // ---------- Chrome's screen eyedropper (optional) ----------
  var picking = false, abort = null;

  // Videos are often drawn on a hardware overlay that screen sampling can't read (shows black).
  // While picking, cover each visible video with a canvas holding its current frame.
  var frames = h('div');
  root.appendChild(frames);
  function freezeVideos() {
    var vids = document.getElementsByTagName('video');
    var dpr = window.devicePixelRatio || 1;
    var vw = window.innerWidth, vh = window.innerHeight;
    for (var i = 0; i < vids.length; i++) {
      var v = vids[i];
      if (v.readyState < 2 || !v.videoWidth) continue;
      var r = v.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > vw || r.top > vh) continue;
      var c = document.createElement('canvas');
      c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
      c.style.cssText = 'position:fixed;pointer-events:none;left:' + r.left + 'px;top:' + r.top +
        'px;width:' + r.width + 'px;height:' + r.height + 'px';
      var b = fitBox(getComputedStyle(v).objectFit, r.width, r.height, v.videoWidth, v.videoHeight);
      try {
        var cx = c.getContext('2d');
        cx.scale(dpr, dpr);
        cx.drawImage(v, b.x, b.y, b.w, b.h);
        frames.appendChild(c);
      } catch (e) { /* protected (DRM) video */ }
    }
  }
  function unfreezeVideos() { frames.textContent = ''; }
  // auto = tried on launch; Chrome may refuse without a click, then we stay quiet
  function pick(auto) {
    if (!window.EyeDropper) { if (!auto) startInspect(); return; }
    if (picking) return;
    stopInspect();
    picking = true; showMsg('');
    panel.style.visibility = 'hidden';
    freezeVideos();
    abort = window.AbortController ? new AbortController() : null;
    new window.EyeDropper().open(abort ? { signal: abort.signal } : undefined).then(function (res) {
      var hex = res.sRGBHex;
      if (/^rgba?\(/.test(hex)) hex = cssToHex(hex) || '#000000';
      hex = hex.toUpperCase();
      select(hex); addHistory(hex); copy(hex);
    }).catch(function () { /* cancelled */ })
      .then(function () {
        picking = false; abort = null;
        unfreezeVideos();
        panel.style.visibility = '';
      });
  }
  pickBtn.addEventListener('click', function () { pick(false); });

  // ---------- page palette ----------
  function scan() {
    var counts = {}, els = document.body ? document.body.getElementsByTagName('*') : [];
    var max = Math.min(els.length, 6000);
    for (var i = 0; i < max; i++) {
      var el = els[i];
      if (el === host || !el.getClientRects().length) continue;
      var cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      var props = [cs.color, cs.backgroundColor];
      if (parseFloat(cs.borderTopWidth) > 0) props.push(cs.borderTopColor);
      if (el instanceof SVGElement) { props.push(cs.fill); props.push(cs.stroke); }
      props.forEach(function (c) {
        var hex = cssToHex(c);
        if (hex) counts[hex] = (counts[hex] || 0) + 1;
      });
    }
    var bodyBg = document.body && cssToHex(getComputedStyle(document.body).backgroundColor);
    if (bodyBg) counts[bodyBg] = (counts[bodyBg] || 0) + 1;
    var list = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 32);
    palGrid.textContent = '';
    if (!list.length) { palGrid.appendChild(h('div', 'empty', 'No colors found.')); palGrid.style.display = 'block'; return; }
    palGrid.style.display = '';
    list.forEach(function (hex) { palGrid.appendChild(swatch(hex, hex + ' · used ' + counts[hex] + '×')); });
    scanBtn.textContent = 'Rescan';
  }
  scanBtn.addEventListener('click', scan);
  palGrid.appendChild(h('div', 'empty', 'Find the colors this page uses.'));
  palGrid.style.display = 'block';

  // ---------- drag / close ----------
  head.addEventListener('mousedown', function (e) {
    if (e.target === closeBtn) return;
    e.preventDefault();
    var r = panel.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
    function mv(ev) {
      panel.style.left = Math.max(0, r.left + ev.clientX - sx) + 'px';
      panel.style.top = Math.max(0, r.top + ev.clientY - sy) + 'px';
      panel.style.right = 'auto';
    }
    function up() { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); }
    document.addEventListener('mousemove', mv, true);
    document.addEventListener('mouseup', up, true);
  });
  closeBtn.addEventListener('click', destroy);
  function onKey(e) {
    if (e.key !== 'Escape' || picking) return;
    e.preventDefault(); e.stopPropagation();
    if (inspecting) stopInspect(); else destroy();
  }
  document.addEventListener('keydown', onKey, true);

  function destroy() {
    if (abort) abort.abort();
    stopInspect();
    document.removeEventListener('keydown', onKey, true);
    host.remove();
    delete window.__whatcolor;
  }
  window.__whatcolor = { destroy: destroy };

  // Open the eyedropper right away when Chrome allows it; otherwise click "Pick a color".
  pick(true);
})();
