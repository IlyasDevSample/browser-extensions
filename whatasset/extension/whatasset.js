/* WhatAsset - hover any block to find the images, videos and files under the cursor,
   even when they are hidden under other layers. Click to list them with Copy / Open.
   Running it again toggles it off. No innerHTML anywhere (pages like YouTube enforce Trusted Types). */
(function () {
  'use strict';

  if (window.__whatasset) { window.__whatasset.destroy(); return; }

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;margin:0;padding:0}',
    '.wa{font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1d1d1f}',
    '.bar{position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#1d1d1f;color:#fff;padding:7px 14px;border-radius:999px;font-size:12px;box-shadow:0 4px 16px rgba(0,0,0,.25);cursor:pointer;white-space:nowrap}',
    '.bar b{font-weight:600}.bar span{opacity:.65;margin-left:6px}',
    '.box{position:fixed;pointer-events:none;outline:2px solid #f97316;outline-offset:-1px;background:rgba(249,115,22,.07);border-radius:2px}',
    '.box.top{outline-color:#2563eb;background:rgba(37,99,235,.08)}',
    '.tip{position:fixed;display:none;background:#1d1d1f;color:#fff;padding:5px 9px;border-radius:7px;font-size:12px;pointer-events:none;white-space:nowrap;box-shadow:0 3px 12px rgba(0,0,0,.3)}',
    '.tip small{color:#aeaeb2;margin-left:6px}',
    '.panel{position:fixed;top:56px;right:16px;width:380px;max-height:calc(100vh - 72px);display:none;flex-direction:column;background:#fff;border-radius:12px;box-shadow:0 10px 34px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.06);overflow:hidden}',
    '.head{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:#f5f5f7;border-bottom:1px solid #e5e5ea;cursor:move;user-select:none}',
    '.title{font-weight:600}',
    '.x{border:0;background:none;font-size:18px;line-height:1;color:#86868b;cursor:pointer;padding:0 2px 0 8px}.x:hover{color:#1d1d1f}',
    '.list{overflow:auto;padding:6px}',
    '.item{display:flex;gap:10px;padding:8px;border-radius:8px}.item:hover{background:#f5f5f7}',
    '.thumb{flex:0 0 56px;height:56px;border-radius:6px;background:#eee center/cover no-repeat;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#86868b;overflow:hidden}',
    '.thumb img{width:100%;height:100%;object-fit:cover}',
    '.info{flex:1;min-width:0}',
    '.meta{display:flex;gap:6px;align-items:center;margin-bottom:2px}',
    '.badge{font-size:10px;font-weight:700;letter-spacing:.04em;padding:1px 6px;border-radius:4px;background:#1d1d1f;color:#fff}',
    '.badge.BG{background:#7c3aed}.badge.VIDEO,.badge.AUDIO{background:#dc2626}.badge.POSTER{background:#ea580c}.badge.FRAME{background:#0891b2}.badge.SVG{background:#16a34a}.badge.CANVAS{background:#ca8a04}.badge.FILE{background:#2563eb}',
    '.dim{color:#86868b;font-size:11.5px}',
    '.name{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.url{color:#86868b;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.note{color:#b45309;font-size:11.5px}',
    '.btns{display:flex;gap:6px;margin-top:5px}',
    '.btn{border:0;border-radius:6px;background:#eef0f3;color:#1d1d1f;font-family:inherit;font-weight:600;font-size:11.5px;line-height:1;padding:5px 9px;cursor:pointer}.btn:hover{background:#e2e5ea}',
    '.empty{padding:16px;color:#86868b;text-align:center}',
    '.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#1d1d1f;color:#fff;padding:6px 12px;border-radius:6px;font-size:12px;opacity:0;transition:opacity .15s;pointer-events:none}',
    '.toast.on{opacity:1}',
    '.boxes{z-index:1}.panel{z-index:2}.bar{z-index:3}.tip,.toast{z-index:4}.boxes{position:fixed;inset:0;pointer-events:none}'
  ].join('\n');

  // ---------- DOM helpers ----------
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    for (var i = 3; i < arguments.length; i++) if (arguments[i]) n.appendChild(arguments[i]);
    return n;
  }
  function abs(u) { try { return new URL(u, document.baseURI).href; } catch (e) { return u; } }

  // ---------- UI ----------
  var host = document.createElement('div');
  host.setAttribute('data-whatasset', '');
  host.style.cssText = 'position:fixed!important;top:0!important;left:0!important;width:0!important;height:0!important;z-index:2147483647!important;overflow:visible!important';
  var root = host.attachShadow({ mode: 'open' });
  var style = document.createElement('style'); style.textContent = CSS; root.appendChild(style);
  var wrap = h('div', 'wa'); root.appendChild(wrap);

  var bar = h('div', 'bar', null, h('b', '', 'WhatAsset'), h('span', '', 'hover a block · click to list its assets · Esc to exit'));
  bar.title = 'Click to exit';
  var boxes = h('div', 'boxes');
  var tip = h('div', 'tip');
  var closeBtn = h('button', 'x', '×'); closeBtn.title = 'Close list';
  var title = h('div', 'title', 'Assets');
  var head = h('div', 'head', null, title, closeBtn);
  var list = h('div', 'list');
  var panel = h('div', 'panel', null, head, list);
  var toast = h('div', 'toast');
  [boxes, bar, panel, tip, toast].forEach(function (n) { wrap.appendChild(n); });
  (document.body || document.documentElement).appendChild(host);

  var toastTimer;
  function showToast(t) {
    toast.textContent = t; toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 1200);
  }
  function copy(text, label) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      root.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(fallback);
    else fallback();
    showToast(label || 'Copied URL');
  }

  // ---------- asset extraction ----------
  var FILE_RE = /\.(pdf|zip|rar|7z|gz|tar|png|jpe?g|gif|webp|avif|svg|bmp|ico|tiff?|mp4|webm|mov|mkv|avi|mp3|wav|ogg|m4a|flac|docx?|xlsx?|pptx?|csv|txt|json|xml|psd|ai|eps|ttf|otf|woff2?|exe|msi|dmg|apk)(\?|#|$)/i;

  function largestFromSrcset(srcset) {
    if (!srcset) return null;
    var best = null, bestW = -1;
    srcset.split(/,\s+(?=\S)/).forEach(function (part) {
      var bits = part.trim().split(/\s+/), u = bits[0], d = bits[1] || '1x';
      var w = parseFloat(d) * (/x$/.test(d) ? 1000 : 1);
      if (u && w > bestW) { bestW = w; best = u; }
    });
    return best && abs(best);
  }
  function cssUrls(value) {
    var out = [], re = /url\((['"]?)(.*?)\1\)/g, m;
    while ((m = re.exec(value || ''))) if (m[2]) out.push(abs(m[2]));
    return out;
  }
  function hasCssUrl(el) {
    var cs = getComputedStyle(el);
    if (cs.backgroundImage.indexOf('url(') !== -1) return true;
    var b = getComputedStyle(el, '::before'), a = getComputedStyle(el, '::after');
    return (b.content !== 'none' && (b.backgroundImage.indexOf('url(') !== -1 || b.content.indexOf('url(') !== -1)) ||
           (a.content !== 'none' && (a.backgroundImage.indexOf('url(') !== -1 || a.content.indexOf('url(') !== -1));
  }

  // Returns [{type, url, w, h, note, el, svg?}]
  function assetsOf(el) {
    var out = [], tag = el.tagName, t = tag && tag.toUpperCase();
    function add(type, url, extra) {
      if (!url) return;
      var a = { type: type, url: url, el: el };
      for (var k in extra) a[k] = extra[k];
      out.push(a);
    }
    if (t === 'IMG') {
      var cur = el.currentSrc || (el.src && abs(el.getAttribute('src')));
      add('IMG', cur, { w: el.naturalWidth, h: el.naturalHeight });
      var big = largestFromSrcset(el.getAttribute('srcset'));
      var pic = el.parentElement && el.parentElement.tagName === 'PICTURE' ? el.parentElement : null;
      if (pic) Array.prototype.forEach.call(pic.querySelectorAll('source'), function (s) {
        var b = largestFromSrcset(s.getAttribute('srcset')); if (b && !big) big = b;
      });
      if (big && big !== cur) add('IMG', big, { note: 'largest version' });
    } else if (t === 'VIDEO' || t === 'AUDIO') {
      var seen = {};
      [el.currentSrc, el.getAttribute('src') && abs(el.getAttribute('src'))].concat(
        Array.prototype.map.call(el.querySelectorAll('source'), function (s) { return s.getAttribute('src') && abs(s.getAttribute('src')); })
      ).forEach(function (u) {
        if (!u || seen[u]) return; seen[u] = 1;
        add(t, u, {
          w: el.videoWidth, h: el.videoHeight,
          note: /^blob:/.test(u) ? 'streamed by the site (blob) — no direct file to download' : null
        });
      });
      if (el.getAttribute('poster')) add('POSTER', abs(el.getAttribute('poster')));
    } else if (t === 'IFRAME' || t === 'EMBED' || t === 'FRAME') {
      add('FRAME', el.src || (el.getAttribute('src') && abs(el.getAttribute('src'))));
    } else if (t === 'OBJECT') {
      add('FRAME', el.data);
    } else if (t === 'IMAGE' && el instanceof SVGElement) {
      var hr = el.href && el.href.baseVal || el.getAttribute('href') || el.getAttribute('xlink:href');
      if (hr) add('IMG', abs(hr));
    } else if (t === 'SVG' && !(el.parentElement && el.parentElement.closest('svg'))) {
      out.push({ type: 'SVG', url: null, el: el, svg: true, w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) });
    } else if (t === 'CANVAS') {
      var data = null;
      try { data = el.toDataURL('image/png'); } catch (e) {}
      out.push({ type: 'CANVAS', url: data, el: el, w: el.width, h: el.height, note: data ? null : 'protected by the site, cannot export' });
    }
    // CSS backgrounds on the element and its ::before / ::after
    var cs = getComputedStyle(el);
    cssUrls(cs.backgroundImage).forEach(function (u) { add('BG', u, { note: 'CSS background' }); });
    ['::before', '::after'].forEach(function (p) {
      var ps = getComputedStyle(el, p);
      if (ps.content === 'none') return;
      cssUrls(ps.backgroundImage).concat(cssUrls(ps.content)).forEach(function (u) { add('BG', u, { note: 'CSS ' + p }); });
    });
    return out;
  }

  // ---------- index of every asset-bearing element (sees through layers) ----------
  var index = [], dirty = true, lastBuild = 0;
  var TAGS = { IMG: 1, VIDEO: 1, AUDIO: 1, IFRAME: 1, EMBED: 1, OBJECT: 1, CANVAS: 1, SVG: 1, IMAGE: 1, FRAME: 1 };
  function buildIndex() {
    var found = [];
    (function walk(rootNode) {
      var all = rootNode.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el === host) continue;
        if (TAGS[el.tagName.toUpperCase()] || hasCssUrl(el)) found.push(el);
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    })(document);
    index = found; dirty = false; lastBuild = Date.now();
  }
  var mo = new MutationObserver(function () { dirty = true; });
  mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'srcset', 'style', 'class', 'poster', 'href'] });

  function visible(el) {
    var cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }
  function inside(r, x, y) { return r.width > 0 && r.height > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }

  // Everything at a point: hit-testable stack first (topmost first), then hidden layers.
  function elementsAt(x, y) {
    if (dirty && Date.now() - lastBuild > 1000) buildIndex();
    var seen = new Set(), els = [];
    document.elementsFromPoint(x, y).forEach(function (el) {
      if (el !== host && !seen.has(el)) { seen.add(el); els.push(el); }
    });
    for (var i = index.length - 1; i >= 0; i--) {
      var el = index[i];
      if (seen.has(el) || !el.isConnected) continue;
      if (inside(el.getBoundingClientRect(), x, y) && visible(el)) { seen.add(el); els.push(el); }
    }
    return els;
  }

  function assetsAt(x, y) {
    var els = elementsAt(x, y), out = [], seen = {}, hits = [];
    els.forEach(function (el) {
      var list = assetsOf(el);
      if (list.length) hits.push(el);
      list.forEach(function (a) {
        var key = a.type + '|' + (a.url || ('svg' + out.length));
        if (seen[key]) return; seen[key] = 1; out.push(a);
      });
    });
    // file link around the topmost element
    var top = els[0], link = top && top.closest && top.closest('a[href]');
    if (link) {
      var href = link.href;
      if (href && (link.hasAttribute('download') || FILE_RE.test(new URL(href, document.baseURI).pathname))) {
        if (!seen['FILE|' + href]) out.push({ type: 'FILE', url: href, el: link, note: link.hasAttribute('download') ? 'download link' : 'link to a file' });
      }
    }
    return { assets: out, els: hits };
  }

  // ---------- hover ----------
  function drawBoxes(els) {
    boxes.textContent = '';
    els.slice(0, 8).forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      var b = h('div', 'box' + (i === 0 ? ' top' : ''));
      b.style.left = r.left + 'px'; b.style.top = r.top + 'px'; b.style.width = r.width + 'px'; b.style.height = r.height + 'px';
      boxes.appendChild(b);
    });
  }
  function summary(assets) {
    if (!assets.length) return ['No assets here', ''];
    var parts = assets.slice(0, 4).map(function (a) {
      return a.type + (a.w && a.h ? ' ' + a.w + '×' + a.h : '');
    });
    if (assets.length > 4) parts.push('+' + (assets.length - 4));
    return [assets.length + (assets.length === 1 ? ' asset' : ' assets'), parts.join(', ')];
  }
  function ours(e) { return (e.composedPath ? e.composedPath() : [e.target]).indexOf(host) !== -1; }
  function hideHover() { tip.style.display = 'none'; boxes.textContent = ''; }

  function onMove(e) {
    if (ours(e)) { hideHover(); return; }
    var res = assetsAt(e.clientX, e.clientY), s = summary(res.assets);
    drawBoxes(res.els);
    tip.textContent = s[0];
    if (s[1]) tip.appendChild(h('small', '', s[1]));
    tip.style.display = 'block';
    var tx = e.clientX + 16, ty = e.clientY + 18, tw = tip.offsetWidth, th = tip.offsetHeight;
    if (tx + tw > window.innerWidth - 4) tx = e.clientX - tw - 12;
    if (ty + th > window.innerHeight - 4) ty = e.clientY - th - 12;
    tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
  }

  // ---------- results panel ----------
  function fileName(u) {
    if (!u) return '';
    if (/^data:/.test(u)) return 'embedded ' + (u.slice(5).split(/[;,]/)[0] || 'data') + ' (no file URL)';
    if (/^blob:/.test(u)) return 'blob (streamed)';
    try {
      var p = new URL(u).pathname.split('/').filter(Boolean);
      return decodeURIComponent(p[p.length - 1] || new URL(u).hostname);
    } catch (e) { return u; }
  }
  function hostOf(u) { try { return /^(data|blob):/.test(u) ? '' : new URL(u).hostname; } catch (e) { return ''; } }
  function openUrl(u) { window.open(u, '_blank', 'noopener'); }

  function row(a) {
    var thumb = h('div', 'thumb');
    if (a.url && /^(IMG|BG|POSTER)$/.test(a.type) || a.type === 'CANVAS' && a.url) {
      var im = document.createElement('img');
      im.alt = '';
      im.onerror = function () { im.remove(); thumb.textContent = a.type; };
      im.onload = function () {
        if (!a.w && im.naturalWidth) { a.w = im.naturalWidth; a.h = im.naturalHeight; dim.textContent = a.w + '×' + a.h; }
      };
      im.src = a.url;
      thumb.appendChild(im);
    } else thumb.textContent = a.type;

    var dim = h('span', 'dim', a.w && a.h ? a.w + '×' + a.h : '');
    var meta = h('div', 'meta', null, h('span', 'badge ' + a.type, a.type), dim);
    var name = h('div', 'name', a.svg ? 'Inline SVG' : fileName(a.url));
    var info = h('div', 'info', null, meta, name);
    if (a.url && !/^data:/.test(a.url)) { var u = h('div', 'url', hostOf(a.url) || a.url); u.title = a.url; info.appendChild(u); }
    if (a.note) info.appendChild(h('div', 'note', a.note));

    var btns = h('div', 'btns');
    function btn(label, fn) { var b = h('button', 'btn', label); b.addEventListener('click', fn); btns.appendChild(b); }
    if (a.svg) {
      var code = function () {
        var s = a.el.cloneNode(true);
        if (!s.getAttribute('xmlns')) s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        return s.outerHTML;
      };
      btn('Copy code', function () { copy(code(), 'Copied SVG code'); });
      btn('Open', function () { openUrl(URL.createObjectURL(new Blob([code()], { type: 'image/svg+xml' }))); });
    } else if (a.url) {
      if (!/^blob:/.test(a.url)) btn('Copy URL', function () { copy(a.url, /^data:/.test(a.url) ? 'Copied image data' : 'Copied URL'); });
      btn('Open', function () {
        if (/^data:/.test(a.url)) { // browsers block opening data: URLs directly
          fetch(a.url).then(function (r) { return r.blob(); }).then(function (b) { openUrl(URL.createObjectURL(b)); });
        } else openUrl(a.url);
      });
    }
    var item = h('div', 'item', null, thumb, info);
    info.appendChild(btns);
    return item;
  }

  function showList(assets) {
    list.textContent = '';
    title.textContent = assets.length ? assets.length + (assets.length === 1 ? ' asset here' : ' assets here') : 'Assets';
    if (!assets.length) list.appendChild(h('div', 'empty', 'Nothing found at this spot. Try another block.'));
    assets.forEach(function (a) { list.appendChild(row(a)); });
    panel.style.display = 'flex';
  }

  // ---------- events ----------
  function swallow(e) { if (!ours(e)) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } }
  function onClick(e) {
    if (ours(e)) {
      if (e.composedPath().indexOf(bar) !== -1) destroy();
      return;
    }
    swallow(e);
    if (dirty) buildIndex();
    showList(assetsAt(e.clientX, e.clientY).assets);
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); destroy(); }
  }
  function onScroll() { hideHover(); }

  closeBtn.addEventListener('click', function () { panel.style.display = 'none'; });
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

  document.addEventListener('mousemove', onMove, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('mousedown', swallow, true);
  document.addEventListener('mouseup', swallow, true);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('scroll', onScroll, true);
  buildIndex();

  function destroy() {
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('mousedown', swallow, true);
    document.removeEventListener('mouseup', swallow, true);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('scroll', onScroll, true);
    mo.disconnect();
    host.remove();
    delete window.__whatasset;
  }
  window.__whatasset = { destroy: destroy, _assetsAt: assetsAt };
})();
