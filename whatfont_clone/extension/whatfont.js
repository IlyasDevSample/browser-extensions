/* WhatFont clone - hover any text to see its font, click to pin details, Esc to exit.
   Self-contained: works as a bookmarklet or as an injected extension content script.
   Running it a second time toggles it off. */
(function () {
  'use strict';

  if (window.__whatfont) { window.__whatfont.destroy(); return; }

  var GENERIC = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui',
    'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong',
    '-apple-system', 'blinkmacsystemfont'];

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;margin:0;padding:0}',
    '.wf{font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1d1d1f}',
    '.bar{position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#1d1d1f;color:#fff;padding:7px 14px;border-radius:999px;font-size:12px;box-shadow:0 4px 16px rgba(0,0,0,.25);pointer-events:auto;cursor:pointer;white-space:nowrap}',
    '.bar b{font-weight:600}',
    '.bar span{opacity:.65;margin-left:6px}',
    '.tip{position:fixed;background:#1d1d1f;color:#fff;padding:4px 9px;border-radius:6px;font-size:12px;font-weight:500;pointer-events:none;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.25);display:none}',
    '.hl{position:absolute;pointer-events:none;outline:2px solid #3b82f6;outline-offset:1px;border-radius:2px;background:rgba(59,130,246,.08);display:none}',
    '.panel{position:absolute;width:280px;background:#fff;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.22),0 0 0 1px rgba(0,0,0,.06);pointer-events:auto;overflow:hidden}',
    '.head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px 8px;background:#f5f5f7;border-bottom:1px solid #e5e5ea;cursor:move}',
    '.name{font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:copy}',
    '.x{border:0;background:none;font-size:18px;line-height:1;color:#86868b;cursor:pointer;padding:0 2px 0 8px}',
    '.x:hover{color:#1d1d1f}',
    '.preview{padding:10px 12px;font-size:28px;line-height:1.2;border-bottom:1px solid #e5e5ea;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#1d1d1f}',
    '.rows{padding:6px 0}',
    '.row{display:flex;padding:3px 12px;gap:10px;cursor:copy}',
    '.row:hover{background:#f5f5f7}',
    '.k{flex:0 0 82px;color:#86868b;font-size:11px;text-transform:uppercase;letter-spacing:.03em;padding-top:2px}',
    '.v{flex:1;word-break:break-word;font-size:12.5px}',
    '.sw{display:inline-block;width:11px;height:11px;border-radius:3px;vertical-align:-1px;margin-right:6px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}',
    '.stack s{color:#aeaeb2;text-decoration:line-through}',
    '.stack u{text-decoration:none;font-weight:600}',
    '.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#1d1d1f;color:#fff;padding:6px 12px;border-radius:6px;font-size:12px;opacity:0;transition:opacity .15s;pointer-events:none}',
    '.toast.on{opacity:1}',
    // stacking order: highlight < pinned panels < top bar < tooltip/toast
    '.hl{z-index:1}.panel{z-index:2}.bar{z-index:3}.tip,.toast{z-index:4}'
  ].join('\n');

  // ---------- font detection ----------
  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  var SAMPLE = 'mmmmmmmmmmlli1WQ@#&AaBbCc0123';
  var baseWidths = {};
  ['monospace', 'serif', 'sans-serif'].forEach(function (g) {
    ctx.font = '72px ' + g; baseWidths[g] = ctx.measureText(SAMPLE).width;
  });
  var availCache = {};

  function parseStack(ff) {
    var out = [], cur = '', q = null;
    for (var i = 0; i < ff.length; i++) {
      var c = ff[i];
      if (q) { if (c === q) q = null; else cur += c; }
      else if (c === '"' || c === "'") q = c;
      else if (c === ',') { out.push(cur.trim()); cur = ''; }
      else cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out.filter(Boolean);
  }

  function isGeneric(f) { return GENERIC.indexOf(f.toLowerCase()) !== -1; }

  function webFontLoaded(family) {
    if (!document.fonts) return false;
    var f = family.toLowerCase(), hit = false;
    try {
      document.fonts.forEach(function (face) {
        if (face.status === 'loaded' && face.family.replace(/^["']|["']$/g, '').toLowerCase() === f) hit = true;
      });
    } catch (e) {}
    return hit;
  }

  function available(family) {
    var key = family.toLowerCase();
    if (key in availCache) return availCache[key];
    var ok = webFontLoaded(family);
    if (!ok) {
      for (var g in baseWidths) {
        ctx.font = '72px "' + family.replace(/"/g, '\\"') + '", ' + g;
        if (ctx.measureText(SAMPLE).width !== baseWidths[g]) { ok = true; break; }
      }
    }
    // only cache positives; a web font may finish loading later
    if (ok) availCache[key] = true;
    return ok;
  }

  function renderedFont(stack) {
    for (var i = 0; i < stack.length; i++) {
      if (isGeneric(stack[i]) || available(stack[i])) return { name: stack[i], index: i };
    }
    return { name: stack[stack.length - 1] || 'unknown', index: stack.length - 1 };
  }

  // ---------- helpers ----------
  function toHex(rgb) {
    var m = rgb.match(/[\d.]+/g);
    if (!m || m.length < 3) return rgb;
    var hex = '#' + m.slice(0, 3).map(function (n) {
      return ('0' + Math.round(+n).toString(16)).slice(-2);
    }).join('');
    if (m.length > 3 && +m[3] < 1) hex += ' (' + Math.round(+m[3] * 100) + '% opacity)';
    return hex;
  }

  // Build DOM without innerHTML (sites like YouTube enforce Trusted Types and block innerHTML)
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    for (var i = 3; i < arguments.length; i++) if (arguments[i]) n.appendChild(arguments[i]);
    return n;
  }

  // Return the element whose text is under the cursor, or null (images, videos, empty space).
  function textElement(e) {
    var t = e.target;
    if (t && t.nodeType === 1 && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName)) return t;
    var r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY);
    var n = r && r.startContainer;
    if (!n || n.nodeType !== 3 || !n.textContent.trim()) return null;
    var range = document.createRange();
    range.selectNodeContents(n);
    var rects = range.getClientRects();
    for (var i = 0; i < rects.length; i++) {
      var b = rects[i];
      if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) {
        return n.parentElement;
      }
    }
    return null;
  }

  function info(el) {
    var cs = getComputedStyle(el);
    var stack = parseStack(cs.fontFamily);
    var r = renderedFont(stack);
    var weightNames = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium',
      600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
    var w = parseInt(cs.fontWeight, 10);
    return {
      font: r.name, index: r.index, stack: stack, fontFamily: cs.fontFamily,
      size: cs.fontSize,
      lineHeight: cs.lineHeight,
      weight: cs.fontWeight + (weightNames[w] ? ' (' + weightNames[w] + ')' : ''),
      style: cs.fontStyle,
      letterSpacing: cs.letterSpacing,
      color: cs.color,
      hex: toHex(cs.color)
    };
  }

  // ---------- UI ----------
  var host = document.createElement('div');
  host.setAttribute('data-whatfont', '');
  host.style.cssText = 'position:absolute!important;top:0!important;left:0!important;width:0!important;height:0!important;z-index:2147483647!important;overflow:visible!important';
  var root = host.attachShadow({ mode: 'open' });
  var style = document.createElement('style');
  style.textContent = CSS;
  root.appendChild(style);
  var wrap = document.createElement('div');
  wrap.className = 'wf';
  root.appendChild(wrap);

  var bar = document.createElement('div');
  bar.className = 'bar';
  bar.appendChild(h('b', '', 'WhatFont'));
  bar.appendChild(h('span', '', 'hover text · click for details · Esc to exit'));
  bar.title = 'Click to exit';
  wrap.appendChild(bar);

  var tip = document.createElement('div'); tip.className = 'tip'; wrap.appendChild(tip);
  var hl = document.createElement('div'); hl.className = 'hl'; wrap.appendChild(hl);
  var toast = document.createElement('div'); toast.className = 'toast'; wrap.appendChild(toast);
  (document.body || document.documentElement).appendChild(host);

  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg; toast.classList.add('on');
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
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(fallback);
    } else fallback();
    showToast('Copied: ' + (text.length > 40 ? text.slice(0, 40) + '…' : text));
  }

  function pin(el, x, y) {
    var d = info(el);
    var p = document.createElement('div');
    p.className = 'panel';
    var stack = h('span', 'stack');
    d.stack.forEach(function (f, i) {
      if (i) stack.appendChild(document.createTextNode(', '));
      stack.appendChild(i < d.index ? h('s', '', f) : i === d.index ? h('u', '', f) : document.createTextNode(f));
    });
    var sw = h('i', 'sw');
    sw.style.background = d.color;
    var color = h('span', '', null, sw, document.createTextNode(d.hex));
    var rows = [
      ['Family', stack, d.fontFamily],
      ['Size', d.size, d.size],
      ['Line height', d.lineHeight, d.lineHeight],
      ['Weight', d.weight, d.weight.split(' ')[0]],
      ['Style', d.style, d.style],
      ['Letter sp.', d.letterSpacing, d.letterSpacing],
      ['Color', color, d.hex.split(' ')[0]]
    ];

    var name = h('div', 'name', d.font); name.title = 'Click to copy';
    var closeBtn = h('button', 'x', '×'); closeBtn.title = 'Close';
    var head = h('div', 'head', null, name, closeBtn);
    var pv = h('div', 'preview', 'AaBbCc 0123');
    pv.style.fontFamily = d.fontFamily;
    pv.style.fontWeight = getComputedStyle(el).fontWeight;
    pv.style.fontStyle = d.style;
    var list = h('div', 'rows');
    rows.forEach(function (r) {
      var v = typeof r[1] === 'string' ? h('div', 'v', r[1]) : h('div', 'v', null, r[1]);
      var row = h('div', 'row', null, h('div', 'k', r[0]), v);
      row.title = 'Click to copy';
      row.addEventListener('click', function () { copy(r[2]); });
      list.appendChild(row);
    });
    p.appendChild(head); p.appendChild(pv); p.appendChild(list);

    closeBtn.addEventListener('click', function () { p.remove(); });
    name.addEventListener('click', function () { copy(d.font); });

    // drag by header
    head.addEventListener('mousedown', function (e) {
      if (e.target.closest('.x') || e.target.closest('.name')) return;
      e.preventDefault();
      var sx = e.pageX, sy = e.pageY, ox = parseFloat(p.style.left), oy = parseFloat(p.style.top);
      function mv(ev) { p.style.left = ox + ev.pageX - sx + 'px'; p.style.top = oy + ev.pageY - sy + 'px'; }
      function up() { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); }
      document.addEventListener('mousemove', mv, true);
      document.addEventListener('mouseup', up, true);
    });

    wrap.appendChild(p);
    // position near click, kept inside viewport
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var pw = p.offsetWidth, ph = p.offsetHeight;
    var cx = x + 14, cy = y + 14;
    if (cx + pw > vw - 8) cx = Math.max(8, x - pw - 14);
    if (cy + ph > vh - 8) cy = Math.max(8, vh - ph - 8);
    p.style.left = cx + window.scrollX + 'px';
    p.style.top = cy + window.scrollY + 'px';
  }

  // ---------- events ----------
  var current = null;

  function ours(e) {
    var path = e.composedPath ? e.composedPath() : [e.target];
    return path.indexOf(host) !== -1;
  }

  function onMove(e) {
    if (ours(e)) { tip.style.display = 'none'; hl.style.display = 'none'; current = null; return; }
    var el = textElement(e);
    if (!el) { onLeave(); return; }
    if (el !== current) {
      current = el;
      tip.textContent = info(el).font;
      var r = el.getBoundingClientRect();
      hl.style.cssText = 'display:block;left:' + (r.left + window.scrollX) + 'px;top:' + (r.top + window.scrollY) +
        'px;width:' + r.width + 'px;height:' + r.height + 'px';
    }
    tip.style.display = 'block';
    var tx = e.clientX + 14, ty = e.clientY + 18;
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    if (tx + tw > document.documentElement.clientWidth - 4) tx = e.clientX - tw - 10;
    if (ty + th > window.innerHeight - 4) ty = e.clientY - th - 10;
    tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
  }

  function swallow(e) {
    if (ours(e)) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  }

  function onClick(e) {
    if (ours(e)) {
      var path = e.composedPath();
      if (path.indexOf(bar) !== -1) destroy();
      return;
    }
    swallow(e);
    var el = textElement(e);
    if (el) pin(el, e.clientX, e.clientY);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); destroy(); }
  }

  function onLeave() { tip.style.display = 'none'; hl.style.display = 'none'; current = null; }

  document.addEventListener('mousemove', onMove, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('mousedown', swallow, true);
  document.addEventListener('mouseup', swallow, true);
  document.addEventListener('keydown', onKey, true);
  document.documentElement.addEventListener('mouseleave', onLeave);

  function destroy() {
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('mousedown', swallow, true);
    document.removeEventListener('mouseup', swallow, true);
    document.removeEventListener('keydown', onKey, true);
    document.documentElement.removeEventListener('mouseleave', onLeave);
    host.remove();
    delete window.__whatfont;
  }

  window.__whatfont = { destroy: destroy };
})();
