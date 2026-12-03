/* WhatFill - fill web forms with your own details (France / Morocco profiles).
   The details are embedded by the setup page. Nothing is sent anywhere and forms are never submitted.
   Running it again toggles it off. No innerHTML anywhere (pages like YouTube enforce Trusted Types). */
(function () {
  'use strict';

  if (window.__whatfill) { window.__whatfill.destroy(); return; }

  var DATA = __WHATFILL_DATA__;

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;margin:0;padding:0}',
    '.wf{position:fixed;top:16px;right:16px;width:284px;max-height:calc(100vh - 32px);display:flex;flex-direction:column;background:#fff;color:#1d1d1f;border-radius:12px;box-shadow:0 10px 34px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.06);font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;overflow:hidden}',
    '.head{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:#f5f5f7;border-bottom:1px solid #e5e5ea;cursor:move;user-select:none}',
    '.title{font-weight:600}',
    '.x{border:0;background:none;font-size:18px;line-height:1;color:#86868b;cursor:pointer;padding:0 2px 0 8px}.x:hover{color:#1d1d1f}',
    '.body{padding:12px;overflow:auto}',
    '.seg{display:flex;background:#eef0f3;border-radius:8px;padding:2px;margin-bottom:10px}',
    '.seg button{flex:1;border:0;background:none;border-radius:6px;padding:6px;font:inherit;font-weight:600;color:#86868b;cursor:pointer}',
    '.seg button.on{background:#fff;color:#1d1d1f;box-shadow:0 1px 3px rgba(0,0,0,.15)}',
    '.main{width:100%;border:0;border-radius:8px;background:#16a34a;color:#fff;font-family:inherit;font-weight:600;font-size:13px;line-height:1;padding:10px;cursor:pointer}.main:hover{background:#15803d}',
    '.two{display:flex;gap:6px;margin-top:6px}',
    '.btn{flex:1;border:0;border-radius:8px;background:#eef0f3;color:#1d1d1f;font-family:inherit;font-weight:600;font-size:12px;line-height:1;padding:9px 6px;cursor:pointer}.btn:hover{background:#e2e5ea}',
    '.btn.on{background:#2563eb;color:#fff}.btn:disabled{opacity:.45;cursor:default}',
    '.opt{display:flex;gap:6px;align-items:center;margin-top:10px;font-size:12px;color:#515154;cursor:pointer}',
    '.msg{margin-top:8px;font-size:12px;color:#515154;display:none}',
    '.sec{margin-top:12px;padding-top:10px;border-top:1px solid #e5e5ea}',
    '.sh{margin-bottom:4px;color:#86868b;font-size:11px;text-transform:uppercase;letter-spacing:.03em}',
    '.row{display:flex;gap:10px;padding:4px 6px;border-radius:6px;cursor:copy}.row:hover{background:#f5f5f7}',
    '.k{flex:0 0 72px;color:#86868b;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.v{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.empty{color:#86868b;font-size:12px}',
    '.box{position:fixed;pointer-events:none;border-radius:4px;outline:2px solid #16a34a;outline-offset:1px}',
    '.box.unknown{outline-color:#f59e0b}.box.hover{outline-color:#2563eb;background:rgba(37,99,235,.08)}',
    '.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#1d1d1f;color:#fff;padding:6px 12px;border-radius:6px;font:12px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;opacity:0;transition:opacity .15s;pointer-events:none}',
    '.toast.on{opacity:1}',
    '.boxes{position:fixed;inset:0;pointer-events:none;z-index:1}.wf{z-index:2}.toast{z-index:3}'
  ].join('\n');

  // ---------- helpers ----------
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    for (var i = 3; i < arguments.length; i++) if (arguments[i]) n.appendChild(arguments[i]);
    return n;
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  // "firstName" / "Prénom :" / "address-line1" -> "first name" / "prenom" / "address line 1"
  function norm(s) {
    return String(s || '')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .normalize('NFD').replace(/[̀-ͯـً-ٟ]/g, '')
      .toLowerCase()
      .replace(/([^\d\s])(\d)/g, '$1 $2').replace(/(\d)([^\d\s])/g, '$1 $2')
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  function has(text, phrase) { return (' ' + text + ' ').indexOf(' ' + phrase + ' ') !== -1; }
  function hasAny(text, phrases) { return phrases.some(function (p) { return has(text, p); }); }
  function list(s) { return s.split('|').map(norm).filter(Boolean); }
  function parentOf(n) { return n.parentElement || (n.getRootNode && n.getRootNode().host) || null; }

  // ---------- what a field is ----------
  // Never filled, whatever else matches (also wins over custom keywords).
  var NEVER = list('password|passwd|pwd|mot de passe|motdepasse|passcode|كلمة المرور|كلمة السر|' +
    'cvv|cvc|cvv2|csc|cryptogramme|iban|rib|bic|swift|card number|cardnumber|numero de carte|numero carte|cc number|ccnumber|cc num|' +
    'credit card|creditcard|carte bancaire|carte de credit|card holder|cardholder|card name|name on card|nom sur la carte|titulaire de la carte|card expiry|cc exp|' +
    'expiry date|expiration date|date d expiration|cc name|security code|code de securite|otp|one time code|verification code|code de verification|code sms|sms code|' +
    'captcha|recaptcha|hcaptcha|2fa|mfa|search|recherche|rechercher|بحث');
  var OTHER_PERSON = list('emergency|urgence|spouse|conjoint|conjointe|father|pere|mother|mere|maiden name|nom de jeune fille|referee|referrer|parrain|beneficiary|beneficiaire');
  var BIRTH = list('birth|birthday|birthdate|bday|dob|naissance|datenaissance|تاريخ الميلاد|تاريخ الازدياد');
  var BIRTH_NOT = list('place|lieu|city|ville|country|pays|name|nom');
  var PARTS = { birthDay: list('day|jour|jj|dd'), birthMonth: list('month|mois|mm'), birthYear: list('year|annee|aaaa|yyyy|yy') };

  // Ordered: specific first. Within one piece of text only the first matching rule counts. '' = leave alone.
  var RULES = [
    ['email', 'email|emails|e mail|mail|courriel|adresse electronique|البريد الإلكتروني|البريد'],
    ['', 'username|user name|nom d utilisateur|nom utilisateur|nomutilisateur|utilisateur|identifiant|login|pseudo|pseudonyme|nickname|اسم المستخدم|' +
      'middle name|deuxieme prenom|fax|siret|siren|tva|vat|ice|promo|coupon|ip address|adresse ip|mac address|web address|' +
      'company address|adresse de l entreprise|street number|house number|numero de rue|numero de voie'],
    ['subject', 'subject|sujet|objet'],
    ['linkedin', 'linkedin|linked in'],
    ['website', 'website|web site|site web|site internet|portfolio|homepage|url|الموقع'],
    ['phoneCode', 'country code|countrycode|dial code|dialcode|dialing code|calling code|phone code|phone country|indicatif|code pays'],
    ['phone', 'phone|phonenumber|telephone|tel|mobile|portable|gsm|cell|cellphone|whatsapp|الهاتف|هاتف|الجوال|رقم الهاتف'],
    ['job', 'job title|jobtitle|job|poste|fonction|profession|position|occupation|metier|المهنة|الوظيفة'],
    ['company', 'company|companyname|entreprise|societe|organization|organisation|employer|employeur|raison sociale|الشركة'],
    ['address1', 'postal address|adresse postale|mailing address'],
    ['postcode', 'postal code|postalcode|postcode|post code|postal|zip|zipcode|code postal|codepostal|cp|الرمز البريدي'],
    ['address2', 'address 2|address line 2|addressline 2|adresse 2|adresse ligne 2|line 2|ligne 2|street 2|complement d adresse|complement adresse|complement|apartment|appartement|apt|suite|batiment|etage'],
    ['city', 'city|ville|town|commune|localite|locality|المدينة|مدينة'],
    ['region', 'region|state|province|departement|county|الجهة|الإقليم'],
    ['country', 'country|pays|البلد|الدولة|بلد'],
    ['address1', 'address|adresse|street|rue|voie|addressline|addr|العنوان|عنوان'],
    ['fullName', 'full name|fullname|nom complet|nom et prenom|nom prenom|nom prenoms|nom et prenoms|prenom et nom|prenom nom|first and last name|name and surname|الاسم الكامل'],
    ['firstName', 'first name|firstname|fname|name first|given name|givenname|forename|prenom|prenoms|الاسم الشخصي|الاسم الأول'],
    ['lastName', 'last name|lastname|lname|name last|surname|family name|familyname|nom de famille|nomdefamille|الاسم العائلي|اللقب|النسب'],
    ['civility', 'civilite|civility|salutation|honorific|gender|sexe|genre|الجنس']
  ].map(function (r) { return [r[0], list(r[1])]; });
  // A bare "name" / "nom" only counts when nothing meaningful is next to it ("project name" is not yours).
  var NAME_WORDS = list('name|nom|الاسم|اسم');
  var NAME_FILLER = list('your|votre|my|mon|contact|form|field|input|txt|text|the|le|la|de|du|client|customer|billing|shipping|user|required|obligatoire|requis|champ|id');
  function isBareName(t) {
    var w = t.split(' ').filter(function (x) { return !/^\d+$/.test(x) && NAME_FILLER.indexOf(x) === -1; });
    return w.length === 1 && NAME_WORDS.indexOf(w[0]) !== -1;
  }

  var AUTOCOMPLETE = {
    'name': 'fullName', 'given-name': 'firstName', 'family-name': 'lastName', 'honorific-prefix': 'civility', 'sex': 'civility',
    'email': 'email', 'tel': 'phone', 'tel-national': 'phoneNational', 'tel-country-code': 'phoneCode',
    'organization': 'company', 'organization-title': 'job', 'url': 'website',
    'street-address': 'address1', 'address-line1': 'address1', 'address-line2': 'address2',
    'address-level2': 'city', 'address-level1': 'region', 'postal-code': 'postcode',
    'country': 'country', 'country-name': 'country',
    'bday': 'birthDate', 'bday-day': 'birthDay', 'bday-month': 'birthMonth', 'bday-year': 'birthYear',
    'username': '', 'additional-name': '', 'nickname': ''
  };

  // Visible text of a node, without the options/values of controls inside it.
  function textOf(node) {
    var out = '';
    (function walk(n) {
      if (out.length > 160) return;
      if (n.nodeType === 3) { out += ' ' + n.nodeValue; return; }
      if (n.nodeType !== 1 || /^(SELECT|TEXTAREA|INPUT|SCRIPT|STYLE|BUTTON)$/.test(n.tagName) || n === host) return;
      each(n.childNodes, walk);
    })(node);
    return out.slice(0, 160);
  }
  function labelText(el) {
    var t = '';
    if (el.labels) each(el.labels, function (l) { t += ' ' + textOf(l); });
    return t;
  }
  function ariaText(el) {
    var t = el.getAttribute('aria-label') || '', ids = el.getAttribute('aria-labelledby'), rootNode = el.getRootNode();
    if (ids && rootNode.getElementById) ids.split(/\s+/).forEach(function (id) {
      var n = rootNode.getElementById(id);
      if (n) t += ' ' + textOf(n);
    });
    return t;
  }
  function nearbyText(el) {
    var n = el;
    for (var up = 0; n && up < 3; up++, n = n.parentElement) {
      var p = n.previousElementSibling;
      if (p && !p.querySelector('input,select,textarea') && !/^(INPUT|SELECT|TEXTAREA)$/.test(p.tagName)) {
        var t = textOf(p).trim();
        if (t && t.length < 60) return t;
      }
      if (p) break; // another field sits before it: its text is not ours
    }
    return '';
  }
  function legendText(el) {
    var g = el.closest('fieldset,[role=radiogroup],[role=group]');
    if (!g) return '';
    var l = g.querySelector('legend');
    return (l ? textOf(l) : '') + ' ' + ariaText(g);
  }

  function sourcesOf(el) {
    var radio = el.type === 'radio', s = {
      label: radio ? '' : norm(labelText(el)),
      aria: radio ? '' : norm(ariaText(el)),
      name: norm(el.getAttribute('name')),
      id: radio ? '' : norm(el.id),
      hint: norm(el.getAttribute('placeholder')),
      title: norm(el.title)
    };
    s.own = [s.label, s.aria, s.name, s.id, s.hint, s.title];
    s.legend = norm(legendText(el));
    s.near = s.label || s.aria ? '' : norm(nearbyText(el));
    return s;
  }

  function ruleFor(text) {
    if (!text) return null;
    for (var i = 0; i < RULES.length; i++) if (hasAny(text, RULES[i][1])) return RULES[i][0];
    return isBareName(text) ? 'name' : null;
  }
  function birthType(el, s) {
    var ctx = s.own.some(function (t) { return hasAny(t, BIRTH); });
    var around = hasAny(s.legend, BIRTH) || hasAny(s.near, BIRTH);
    if (!ctx && !around) return null;
    if (s.own.some(function (t) { return hasAny(t, BIRTH) && hasAny(t, BIRTH_NOT); })) return '';
    if (el.type === 'date') return 'birthDate';
    var part = null, full = false;
    s.own.concat(s.near).forEach(function (t) {
      var hit = Object.keys(PARTS).filter(function (k) { return hasAny(t, PARTS[k]); });
      if (hit.length > 1) full = true;
      else if (hit.length && !part) part = hit[0];
    });
    if (part && !full) return part;
    return ctx || (full && around) || (around && s.near && !s.own.some(Boolean)) || hasAny(s.near, BIRTH) ? 'birthDate' : null;
  }

  // -> {type, custom?} ; type null = not recognised, '' = recognised but not ours, 'never' = off limits
  function classify(el) {
    var s = sourcesOf(el);
    var ac = (el.getAttribute('autocomplete') || '').toLowerCase().trim().split(/\s+/);
    if (el.type === 'password' || ac.some(function (a) { return /^cc-|^one-time-code$|password$|^transaction-/.test(a); })) return { type: 'never' };
    if (s.own.some(function (t) { return hasAny(t, NEVER); })) return { type: 'never' };
    if (s.near && hasAny(s.near, NEVER)) return { type: 'never' };

    var i, c;
    if (el.type !== 'radio') for (i = 0; i < CUSTOM.length; i++) {
      c = CUSTOM[i];
      if (s.own.concat(s.near).some(function (t) { return t && hasAny(t, c.keys); })) return { type: 'custom', value: c.value };
    }
    if (s.own.concat(s.legend).some(function (t) { return hasAny(t, OTHER_PERSON); })) return { type: '' };

    var known = AUTOCOMPLETE[ac[ac.length - 1]];
    if (known !== undefined) return { type: known };

    if (el.type === 'email') return { type: 'email' };
    var b = birthType(el, s);
    if (b !== null) return { type: b };

    var score = {}, best = null;
    [[s.label, 4], [s.aria, 4], [s.name, 3], [s.id, 2], [s.hint, 2], [s.title, 1]].forEach(function (p) {
      var r = ruleFor(p[0]);
      if (r === null) return;
      score[r] = (score[r] || 0) + p[1];
      if (best === null || score[r] > score[best]) best = r;
    });
    if (best === null) best = ruleFor(s.near);
    if (best === null && (el.tagName === 'SELECT' || el.type === 'radio')) {
      var all = s.own.concat(s.near, s.legend);
      if (all.some(function (t) { return hasAny(t, TITLE) || hasAny(t, GROUP); })) best = 'civility';
    }
    if (best === null && !s.label && !s.aria && !s.hint && !s.near) {
      if (el.type === 'tel') best = 'phone';
      else if (el.type === 'url') best = 'website';
    }
    return { type: best };
  }
  var TITLE = list('title|titre'), GROUP = list('civilite|civility|salutation|gender|sexe|genre');

  // ---------- values ----------
  var shared = DATA.shared || {};
  var CUSTOM = (DATA.custom || []).map(function (c) { return { keys: String(c.keys || '').split(/[,|]/).map(norm).filter(Boolean), value: String(c.value || ''), label: c.keys }; })
    .filter(function (c) { return c.keys.length && c.value; });
  var PLACES = {
    fr: { label: 'France', cc: '33', iso: 'FR', names: ['france', 'fr', 'fra', 'فرنسا'] },
    ma: { label: 'Morocco', cc: '212', iso: 'MA', names: ['morocco', 'maroc', 'ma', 'mar', 'المغرب'] }
  };
  var pageLang = (document.documentElement.lang || '').toLowerCase();
  var profile = /\.ma$/.test(location.hostname) || /-ma$/.test(pageLang) || /^ar/.test(pageLang) ? 'ma' : 'fr';
  var frenchPage = /\.(fr|ma)$/.test(location.hostname) || /^fr/.test(pageLang);

  function my(key) {
    var d = DATA[profile] || {};
    return String((d[key] != null && d[key] !== '' ? d[key] : shared[key]) || '').trim();
  }
  function isFemale() { return shared.civility === 'Mme'; }
  var M_WORDS = list('m|mr|monsieur|mister|male|man|homme|masculin|h|ذكر|السيد'), F_WORDS = list('mme|mrs|ms|madame|female|woman|femme|feminin|f|أنثى|السيدة');
  var MONTHS = [
    'janvier|january|jan|janv', 'fevrier|february|feb|fev|fevr', 'mars|march|mar', 'avril|april|apr|avr', 'mai|may', 'juin|june|jun',
    'juillet|july|jul|juil', 'aout|august|aug', 'septembre|september|sep|sept', 'octobre|october|oct', 'novembre|november|nov', 'decembre|december|dec'
  ].map(list);
  function birth() { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(shared.birthDate || ''); return m ? { y: m[1], m: m[2], d: m[3] } : null; }

  function phoneForms() {
    var raw = my('phone'), cc = PLACES[profile].cc;
    if (!raw) return null;
    var d = raw.replace(/\(0\)/, '').replace(/\D/g, '');
    if (/^\s*(\+|00)/.test(raw)) {
      d = d.replace(/^00/, '');
      if (d.indexOf(cc) !== 0) return { other: raw };
      d = d.slice(cc.length);
    }
    d = d.replace(/^0/, '');
    if (d.length !== 9) return { other: raw };
    var pairs = d.slice(1).replace(/(..)(?=.)/g, '$1 ');
    return { nsn: d, nat: '0' + d, natSp: '0' + d[0] + ' ' + pairs, intl: '+' + cc + d, intlSp: '+' + cc + ' ' + d[0] + ' ' + pairs, zero: '00' + cc + d };
  }
  function fits(el, v) {
    var max = el.maxLength;
    if (max > 0 && v.length > max) return false;
    if (el.pattern) { try { if (!new RegExp('^(?:' + el.pattern + ')$', 'u').test(v)) return false; } catch (e) {} }
    return true;
  }
  function phoneFor(el, hasCode, national) {
    var f = phoneForms();
    if (!f) return '';
    if (f.other) return fits(el, f.other) ? f.other : null;
    var hint = (el.placeholder || '').trim(), order;
    if (el.type === 'number') order = hasCode ? ['nsn', 'nat'] : ['nat', 'nsn'];
    else if (/^\+\d{1,3}\s*$/.test(el.value || '') || /^\(?\+/.test(hint)) order = /\s/.test(hint) ? ['intlSp', 'intl'] : ['intl'];
    else if (/^00/.test(hint)) order = ['zero'];
    else if (/^[67]/.test(hint)) order = ['nsn'];
    else if (/^0\d\s\d/.test(hint)) order = ['natSp', 'nat'];
    else if (hasCode || national || frenchPage || /^0\d/.test(hint)) order = ['nat'];
    else order = ['intl'];
    order = order.concat(el.type === 'number' ? [] : ['nat', 'intl', 'natSp', 'intlSp', 'nsn', 'zero']);
    for (var i = 0; i < order.length; i++) if (fits(el, f[order[i]])) return f[order[i]];
    return null;
  }
  function dateFor(el) {
    var b = birth();
    if (!b) return '';
    if (el.type === 'date') return b.y + '-' + b.m + '-' + b.d;
    var re = /(jj|dd|mm|aaaa|yyyy)(\W?)(jj|dd|mm)(\W?)(aaaa|yyyy|jj|dd)/i;
    var m = [el.placeholder, labelText(el), ariaText(el), el.title].map(function (t) { return re.exec((t || '').toLowerCase()); }).filter(Boolean)[0];
    var part = function (p) { return /^[jd]/.test(p) ? b.d : /^m/.test(p) ? b.m : b.y; };
    if (m) return part(m[1]) + m[2] + part(m[3]) + m[4] + part(m[5]);
    var v = pageLang === 'en-us' ? [b.m, b.d, b.y] : [b.d, b.m, b.y];
    return el.maxLength > 0 && el.maxLength < 10 ? v.join('') : v.join('/');
  }
  // '' = I have no value for it, null = I have one but it does not fit this field
  function valueFor(f, ctx) {
    var el = f.el, b = birth(), v;
    switch (f.type) {
      case 'custom': v = f.value; break;
      case 'phone': return phoneFor(el, ctx.phoneCode, false);
      case 'phoneNational': return phoneFor(el, ctx.phoneCode, true);
      case 'phoneCode': v = '+' + PLACES[profile].cc; break;
      case 'country': v = profile === 'ma' ? (/^en/.test(pageLang) ? 'Morocco' : 'Maroc') : 'France'; if (el.maxLength === 2) v = PLACES[profile].iso; break;
      case 'fullName': v = [my('firstName'), my('lastName')].filter(Boolean).join(' '); break;
      case 'civility': v = shared.civility ? (isFemale() ? 'Mme' : 'M.') : ''; break;
      case 'birthDate': v = dateFor(el); break;
      case 'birthDay': v = b ? b.d : ''; break;
      case 'birthMonth': v = b ? b.m : ''; break;
      case 'birthYear': v = b ? b.y : ''; break;
      case 'address1':
        v = my('address1');
        if (el.tagName === 'TEXTAREA' && my('address2') && !ctx.address2) v += '\n' + my('address2');
        break;
      default: v = my(f.type);
    }
    if (!v) return '';
    if (el.type === 'number' && !/^-?\d+(\.\d+)?$/.test(v)) return null;
    return el.tagName === 'SELECT' || fits(el, v) ? v : null;
  }

  // ---------- finding fields ----------
  var TEXT_TYPES = { text: 1, email: 1, tel: 1, url: 1, date: 1, number: 1 };
  function isField(el) {
    if (el.nodeType !== 1 || !el.tagName) return false;
    var t = el.tagName;
    if (t === 'INPUT' && el.type === 'file') return test.checked && !el.disabled && !el.webkitdirectory;
    if (t === 'INPUT') return (!!TEXT_TYPES[el.type] || el.type === 'radio') && !el.disabled && !el.readOnly;
    if (t === 'TEXTAREA') return !el.disabled && !el.readOnly;
    if (t === 'SELECT') return !el.disabled && !el.multiple;
    return el.isContentEditable && el.getAttribute('role') === 'textbox' && el.getAttribute('aria-readonly') !== 'true';
  }
  // Hidden and tiny fields are honeypots or data harvesting: never fill them.
  function shown(el) { return el.type === 'file' ? !!fileBox(el) : shownNode(el, el); }
  // Sites hide the real file input behind a styled label or drop zone.
  function fileBox(el) {
    return [el, el.labels && el.labels[0], el.parentElement].filter(function (n) { return n && shownNode(el, n); })[0];
  }
  function shownNode(el, node) {
    var r, win = el.ownerDocument.defaultView;
    if (!win) return false;
    if (el.type === 'radio') { // sites hide the real radio and style its label
      node = el.labels && el.labels[0] || el;
      r = node.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return false;
    } else {
      r = node.getBoundingClientRect();
      if (r.width < 20 || r.height < 8) return false;
    }
    var de = el.ownerDocument.documentElement;
    if (r.right + win.scrollX <= 0 || r.bottom + win.scrollY <= 0 || r.left + win.scrollX >= Math.max(de.scrollWidth, win.innerWidth)) return false;
    if (win.getComputedStyle(node).visibility !== 'visible') return false;
    for (var n = node; n; n = parentOf(n)) {
      var cs = win.getComputedStyle(n);
      if (parseFloat(cs.opacity) < 0.1 || cs.display === 'none') return false;
      if (n.getAttribute('aria-hidden') === 'true' || n.hasAttribute('data-whatfill-ignore')) return false;
      if (/inset\((50|100)%/.test(cs.clipPath) || (cs.position === 'absolute' && /^rect\((0|1)px/.test(cs.clip))) return false;
      if (n !== node && cs.overflow !== 'visible' && cs.display !== 'contents' && cs.display !== 'inline') {
        var b = n.getBoundingClientRect();
        if (b.width < 8 || b.height < 8) return false;
      }
    }
    var frame = win.frameElement;
    return !frame || win === window || shown(frame);
  }
  function scan() {
    var out = [], blocked = 0, docs = [document];
    (function walk(rootNode) {
      each(rootNode.querySelectorAll('*'), function (el) {
        if (el === host) return;
        if (isField(el)) { if (shown(el)) out.push(el); }
        else if (el.tagName === 'IFRAME' || el.tagName === 'FRAME') {
          var d = null;
          try { d = el.contentDocument; } catch (e) {}
          if (d) { docs.push(d); walk(d); }
          else { var r = el.getBoundingClientRect(); if (r.width > 60 && r.height > 40 && shown(el)) blocked++; }
        }
        if (el.shadowRoot) walk(el.shadowRoot);
      });
    })(document);
    return { els: out, blocked: blocked, docs: docs };
  }
  function scopeOf(el) { return el.form || el.closest('form') || el.getRootNode(); }

  // Classify everything, then settle bare "name" / "nom" using the other fields of the same form.
  function describe(els) {
    var fields = els.map(function (el) { var c = classify(el); return { el: el, type: c.type, value: c.value, scope: scopeOf(el) }; });
    fields.forEach(function (f) {
      if (f.type !== 'name') return;
      var sib = function (t) { return fields.some(function (o) { return o !== f && o.scope === f.scope && o.type === t; }); };
      var first = sib('firstName'), last = sib('lastName');
      f.resolved = first ? (last ? '' : 'lastName') : last ? 'firstName' : 'fullName';
    });
    fields.forEach(function (f) {
      if (f.resolved !== undefined) f.type = f.resolved;
      if (f.el.type === 'radio' && f.type !== 'never' && f.type !== '' && f.type !== 'civility') f.type = 'radio';
    });
    return fields;
  }
  function contextOf(f, fields) {
    var ctx = {};
    fields.forEach(function (o) { if (o.scope === f.scope) ctx[o.type] = true; });
    return ctx;
  }

  // ---------- filling ----------
  function current(el) { return el.isContentEditable ? el.textContent : el.value; }
  function isEmpty(el) {
    if (el.tagName === 'SELECT') return el.selectedIndex <= 0 || !el.value;
    var v = (current(el) || '').trim();
    return !v || (el.type === 'tel' && /^\+\d{1,3}$/.test(v));
  }
  function fire(el, names) {
    var w = el.ownerDocument.defaultView;
    names.forEach(function (n) {
      if (n === 'input') el.dispatchEvent(new w.InputEvent('input', { bubbles: true, composed: true }));
      else if (n === 'blur') {
        el.dispatchEvent(new w.FocusEvent('blur', { composed: true }));
        el.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true, composed: true }));
      } else el.dispatchEvent(new w.Event(n, { bubbles: true }));
    });
  }
  // Uses the browser's own setter so React / Vue / Angular see the change.
  function setValue(el, v) {
    if (el.isContentEditable) {
      var d = el.ownerDocument;
      el.focus();
      d.getSelection().selectAllChildren(el);
      if (v) d.execCommand('insertText', false, v); else d.execCommand('delete');
      return;
    }
    var w = el.ownerDocument.defaultView;
    var proto = { INPUT: w.HTMLInputElement, TEXTAREA: w.HTMLTextAreaElement, SELECT: w.HTMLSelectElement }[el.tagName].prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    fire(el, ['input', 'change', 'blur']);
  }
  function setChecked(el, on) {
    if (on) { el.click(); return; }
    var w = el.ownerDocument.defaultView;
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'checked').set.call(el, false);
    fire(el, ['input', 'change']);
  }

  function candidates(f, v) {
    var p = PLACES[profile], b = birth();
    switch (f.type) {
      case 'country': return p.names.map(norm);
      case 'phoneCode': return [p.cc, '00 ' + p.cc].concat(p.names.map(norm));
      case 'civility': return isFemale() ? F_WORDS : M_WORDS;
      case 'birthDay': return [b.d, String(+b.d)];
      case 'birthMonth': return [b.m, String(+b.m)].concat(MONTHS[+b.m - 1]);
      default: return [norm(v)];
    }
  }
  function matchOption(f, v) {
    var opts = Array.prototype.filter.call(f.el.options, function (o) { return !o.disabled; }), c = candidates(f, v), i;
    var find = function (test) { for (i = 0; i < opts.length; i++) if (test(opts[i])) return opts[i]; return null; };
    var exactText = find(function (o) { return c.indexOf(norm(o.text)) !== -1; });
    if (exactText) return exactText;
    // A month select may use zero-based values, so its values are not trusted when its options have names.
    var named = f.type === 'birthMonth' && opts.some(function (o) { return /[a-zA-Z؀-ۿ]/.test(o.text) && o.value !== ''; });
    if (!named) {
      var exactValue = find(function (o) { return c.indexOf(norm(o.value)) !== -1; });
      if (exactValue) return exactValue;
    }
    if (/^birth/.test(f.type)) return null;
    return find(function (o) {
      var t = norm(o.text);
      return c.some(function (x) { return (x.length > 3 || (f.type === 'phoneCode' && /^\d+$/.test(x))) && has(t, x); });
    });
  }

  // ---------- test content (optional): sample text, radio buttons and images ----------
  var LOREM = 'Ceci est un texte de démonstration. Il sert uniquement à vérifier la mise en page et le bon fonctionnement du formulaire.';
  var SAMPLES = [ // first match wins
    ['alt|texte alternatif|alternative text|decrivez l image', 'Image de démonstration'],
    ['surtitre|sur titre|overline', 'À la une'],
    ['sous titre|soustitre|subtitle', 'Un sous-titre de démonstration'],
    ['titre|title|headline|sujet|subject|objet', 'Titre de démonstration'],
    ['texte du bouton|libelle du bouton|button text|bouton|button|cta', 'En savoir plus'],
    ['lien|link|url|href', 'https://example.com'],
    ['texte|text|description|message|contenu|content|commentaire|comment|resume|summary', LOREM]
  ].map(function (r) { return [list(r[0]), r[1]]; });
  var CONSENT = list('consent|consentement|newsletter|conditions|cgu|cgv|rgpd|gdpr|accept|accepte|accepter|terms|privacy');
  var IMAGE_WORDS = list('image|images|photo|photos|picture|logo|visuel|banniere|banner|avatar|miniature|thumbnail|illustration');
  var attached = new WeakSet(); // sites often empty the input after uploading: do not upload twice

  function sampleFor(el) {
    var v = '', s = sourcesOf(el);
    if (el.type === 'number') v = el.min !== '' ? el.min : el.max !== '' && +el.max < 1 ? el.max : '1';
    else if (el.type === 'date') {
      var d = new Date();
      v = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      if (el.min && v < el.min) v = el.min;
      if (el.max && v > el.max) v = el.max;
    } else if (el.type === 'tel') v = '0639980012';
    else if (el.type === 'url') v = 'https://example.com';
    else {
      // "Ex. : Découvrir nos offres" -> use the site's own example
      var ex = /^\s*(?:ex|exemple|par exemple|e\.g|eg|example|for example)\s*[.:]\s*:?\s*(.+)$/i.exec(el.placeholder || '');
      if (ex) v = ex[1].trim();
      [s.label, s.aria, s.near, s.hint, s.name, s.id].forEach(function (t) {
        for (var i = 0; !v && t && i < SAMPLES.length; i++) if (hasAny(t, SAMPLES[i][0])) v = SAMPLES[i][1];
      });
      if (!v || (v === LOREM && el.tagName === 'INPUT')) v = el.tagName === 'INPUT' ? 'Texte de démonstration' : LOREM;
      while (el.minLength > 0 && v.length < el.minLength) v += ' ' + LOREM;
      if (el.maxLength > 0) v = v.slice(0, el.maxLength).trim();
    }
    return fits(el, v) ? v : null;
  }
  function testFile(el, force, batch) {
    var accept = (el.accept || '').toLowerCase(), s = sourcesOf(el), mime = null;
    if (accept) {
      if (/image\/\*|image\/png|\.png/.test(accept)) mime = 'image/png';
      else if (/image\/jpe?g|\.jpe?g/.test(accept)) mime = 'image/jpeg';
      else if (/image\/webp|\.webp/.test(accept)) mime = 'image/webp';
    } else if (s.own.concat(s.near, s.legend).some(function (t) { return hasAny(t, IMAGE_WORDS); })) mime = 'image/png';
    if (!mime) return 'never';
    if (!force && (el.files.length || attached.has(el))) return 'kept';
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 1200; c.height = 630;
    x.fillStyle = '#16a34a'; x.fillRect(0, 0, 1200, 630);
    x.fillStyle = '#fff'; x.font = '600 64px sans-serif'; x.textAlign = 'center';
    x.fillText('Image de test 1200 × 630', 600, 335);
    var bin = atob(c.toDataURL(mime).split(',')[1]), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var w = el.ownerDocument.defaultView, dt = new w.DataTransfer();
    dt.items.add(new w.File([bytes], 'image-test.' + mime.split('/')[1].replace('jpeg', 'jpg'), { type: mime }));
    batch.push({ el: el, file: true, old: el.files });
    attached.add(el);
    el.files = dt.files;
    fire(el, ['input', 'change']);
    return 'filled';
  }
  function testRadio(f, batch) {
    var el = f.el;
    if (!el.name) return 'never';
    var group = Array.prototype.filter.call(el.getRootNode().querySelectorAll('input[type=radio]'), function (o) { return o.name === el.name && o.form === el.form; });
    if (group.some(function (o) { return o.checked; })) return el.checked ? 'kept' : 'never';
    var texts = [norm(el.name), norm(legendText(el))];
    group.forEach(function (o) {
      var l = o.labels && o.labels[0];
      texts.push(norm(labelText(o)), norm(nearbyText(o)), l ? norm(nearbyText(l)) : '');
    });
    if (texts.some(function (t) { return hasAny(t, CONSENT) || hasAny(t, NEVER); })) return 'never';
    batch.push({ el: el, radio: true, was: null });
    setChecked(el, true);
    return 'filled';
  }
  function testFill(f, force, batch) {
    var el = f.el, v;
    if (el.tagName === 'SELECT') {
      if (el.value) return 'kept';
      var o = Array.prototype.filter.call(el.options, function (x) { return !x.disabled && x.value; })[0];
      if (!o) return 'nofit';
      batch.push({ el: el, old: el.value, index: el.selectedIndex });
      el.selectedIndex = o.index;
      fire(el, ['input', 'change', 'blur']);
      return 'filled';
    }
    if (!force && !isEmpty(el)) return 'kept';
    v = sampleFor(el);
    if (!v) return 'nofit';
    batch.push({ el: el, old: current(el) });
    setValue(el, v);
    if (!current(el)) { batch.pop(); return 'nofit'; }
    return 'filled';
  }

  // -> 'filled' | 'kept' | 'novalue' | 'nofit' | 'unknown' | 'never'
  function fillOne(f, fields, force, batch) {
    var el = f.el;
    if (f.type === 'never' || f.type === '') return 'never';
    if (el.type === 'file') return testFile(el, force, batch);
    if (f.type === 'radio') return test.checked ? testRadio(f, batch) : 'never';
    if (f.type === null || f.type === 'subject') return test.checked ? testFill(f, force, batch) : 'unknown';
    var v = valueFor(f, contextOf(f, fields));
    if (v === '') return 'novalue';
    if (v === null) return 'nofit';

    if (el.type === 'radio') {
      var words = isFemale() ? F_WORDS : M_WORDS;
      var group = fields.filter(function (o) { return o.el.type === 'radio' && o.el.name === el.name && o.scope === f.scope; }).map(function (o) { return o.el; });
      var was = group.filter(function (o) { return o.checked; })[0];
      if (was && !force) return 'kept';
      var mine = words.indexOf(norm(labelText(el))) !== -1 || (!norm(labelText(el)) && words.indexOf(norm(el.value)) !== -1);
      if (!mine) return 'never'; // the other choice of the group
      if (was === el) return 'kept';
      batch.push({ el: el, radio: true, was: was || null });
      setChecked(el, true);
      return 'filled';
    }
    if (!force && !isEmpty(el)) return 'kept';
    var old = current(el);
    if (el.tagName === 'SELECT') {
      var o = matchOption(f, v);
      if (!o) return 'nofit';
      if (o.selected) return 'kept';
      var oldIndex = el.selectedIndex;
      batch.push({ el: el, old: old, index: oldIndex });
      el.selectedIndex = o.index;
      fire(el, ['input', 'change', 'blur']);
      return 'filled';
    }
    if (old === v) return 'kept';
    batch.push({ el: el, old: old });
    setValue(el, v);
    if (!current(el)) { batch.pop(); return 'nofit'; }
    return 'filled';
  }

  var undoStack = [], secondPass = null;
  function run(filter, force, again) {
    clearTimeout(secondPass);
    var res = scan(), fields = describe(res.els), batch = [], n = { filled: 0, kept: 0, nofit: 0, unknown: 0 }, marks = [];
    fields.forEach(function (f) {
      if (filter && !filter(f.el)) return;
      var r = fillOne(f, fields, force, batch);
      if (r in n) n[r]++;
      if (r === 'filled') marks.push([f.el, '']);
      else if ((r === 'unknown' || r === 'nofit') && isEmpty(f.el)) marks.push([f.el, 'unknown']);
    });
    if (batch.length) undoStack.push(batch);
    setMarks(marks);
    report(n, filter ? 0 : res.blocked);
    // Choosing a country or an option can load or reveal more fields: one more try, empty fields only.
    if (again && batch.some(function (b) { return b.el.tagName === 'SELECT' || b.radio || b.file; })) secondPass = setTimeout(function () {
      var fs = describe(scan().els), extra = [];
      fs.forEach(function (f) {
        if (filter && !filter(f.el)) return;
        if (f.el.ownerDocument.activeElement === f.el || batch.some(function (b) { return b.el === f.el; })) return;
        if (fillOne(f, fs, false, extra) === 'filled') {
          n.filled++; n.nofit = Math.max(0, n.nofit - 1);
          marks = marks.filter(function (m) { return m[0] !== f.el; }).concat([[f.el, '']]);
        }
      });
      if (!extra.length) return;
      extra.forEach(function (b) { batch.push(b); });
      setMarks(marks); report(n, filter ? 0 : res.blocked);
    }, 800);
    return n;
  }
  function undo() {
    clearTimeout(secondPass);
    var batch = undoStack.pop();
    if (!batch) return;
    batch.reverse().forEach(function (b) {
      if (!b.el.isConnected) return;
      if (b.file) { attached.delete(b.el); if (b.old.length) b.el.files = b.old; else b.el.value = ''; fire(b.el, ['input', 'change']); }
      else if (b.radio) { if (b.was) setChecked(b.was, true); else setChecked(b.el, false); }
      else if (b.index !== undefined) { b.el.selectedIndex = b.index; fire(b.el, ['input', 'change', 'blur']); }
      else setValue(b.el, b.old);
    });
    setMarks([]);
    say('Undone.');
    undoBtn.disabled = !undoStack.length;
  }

  // ---------- UI ----------
  var host = document.createElement('div');
  host.setAttribute('data-whatfill', '');
  host.style.cssText = 'position:fixed!important;top:0!important;left:0!important;width:0!important;height:0!important;z-index:2147483647!important;overflow:visible!important';
  var root = host.attachShadow({ mode: 'closed' });
  try { // not blocked by a site's CSP, unlike a <style> tag
    var sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
  } catch (e) {
    var style = document.createElement('style'); style.textContent = CSS; root.appendChild(style);
  }

  var closeBtn = h('button', 'x', '×'); closeBtn.title = 'Close (Esc)';
  var head = h('div', 'head', null, h('div', 'title', 'WhatFill'), closeBtn);
  var seg = h('div', 'seg'), segBtns = {};
  var fillBtn = h('button', 'main', 'Fill all');
  var pickBtn = h('button', 'btn', 'Pick field / form');
  var undoBtn = h('button', 'btn', 'Undo'); undoBtn.disabled = true;
  var over = h('input'); over.type = 'checkbox';
  var test = h('input'); test.type = 'checkbox';
  var testOpt = h('label', 'opt', null, test, h('span', '', 'Test content (text, radios, image)'));
  testOpt.title = 'Also fills fields that are not about you with sample content';
  var msg = h('div', 'msg');
  var rows = h('div');
  var panel = h('div', 'wf', null, head, h('div', 'body', null, seg, fillBtn, h('div', 'two', null, pickBtn, undoBtn),
    h('label', 'opt', null, over, h('span', '', 'Overwrite existing values')), testOpt, msg,
    h('div', 'sec', null, h('div', 'sh', 'My details · click to copy'), rows)));
  var boxes = h('div', 'boxes'), toast = h('div', 'toast');
  [boxes, panel, toast].forEach(function (n) { root.appendChild(n); });
  var parent = document.body || document.documentElement;
  try { // a modal <dialog> blocks clicks on everything outside it
    var modals = document.querySelectorAll('dialog:modal');
    if (modals.length) parent = modals[modals.length - 1];
  } catch (e) {}
  parent.appendChild(host);

  // Only real clicks count, so a page cannot trigger a fill.
  function onClick(node, fn) { node.addEventListener('click', function (e) { if (e.isTrusted) fn(e); }); }
  // Keep panel clicks from closing the page's own menus and pop-ups.
  ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup'].forEach(function (t) {
    host.addEventListener(t, function (e) { e.stopPropagation(); });
  });

  var toastTimer;
  function showToast(t) {
    toast.textContent = t; toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 1500);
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
    showToast('Copied');
  }
  function say(t) { msg.textContent = t; msg.style.display = t ? 'block' : 'none'; }
  function report(n, blocked) {
    var p = ['Filled ' + n.filled];
    if (n.kept) p.push(n.kept + ' already filled');
    if (n.unknown) p.push(n.unknown + ' not recognised');
    if (n.nofit) p.push(n.nofit + ' did not fit');
    if (blocked) p.push(blocked + (blocked === 1 ? ' frame' : ' frames') + ' from another site not reachable');
    say(p.join(' · '));
    undoBtn.disabled = !undoStack.length;
  }
  function renderRows() {
    rows.textContent = '';
    var b = birth(), items = [
      ['Name', [my('firstName'), my('lastName')].filter(Boolean).join(' ')], ['Email', my('email')], ['Phone', my('phone')],
      ['Birth date', b ? b.d + '/' + b.m + '/' + b.y : ''], ['Address', my('address1')], ['Address 2', my('address2')], ['City', my('city')],
      ['Postcode', my('postcode')], ['Region', my('region')], ['Company', my('company')], ['Job', my('job')], ['Website', my('website')], ['LinkedIn', my('linkedin')]
    ].concat(CUSTOM.map(function (c) { return [c.label, c.value]; })).filter(function (i) { return i[1]; });
    if (!items.length) rows.appendChild(h('div', 'empty', 'No details yet. Add them on the setup page and drag the bookmark again.'));
    items.forEach(function (i) {
      var row = h('div', 'row', null, h('div', 'k', i[0]), h('div', 'v', i[1]));
      row.title = i[1];
      onClick(row, function () { copy(i[1]); });
      rows.appendChild(row);
    });
  }
  function setProfile(p) {
    profile = p;
    Object.keys(segBtns).forEach(function (k) { segBtns[k].classList.toggle('on', k === p); });
    renderRows();
  }
  Object.keys(PLACES).forEach(function (k) {
    segBtns[k] = h('button', '', PLACES[k].label);
    onClick(segBtns[k], function () { setProfile(k); });
    seg.appendChild(segBtns[k]);
  });

  // ---------- outlines ----------
  var marks = [], hoverEl = null;
  function rectOf(el) {
    var node = el.type === 'radio' ? el.labels && el.labels[0] || el : el.type === 'file' ? fileBox(el) || el : el;
    var r = node.getBoundingClientRect(), x = r.left, y = r.top;
    for (var w = el.ownerDocument.defaultView; w && w !== window && w.frameElement; w = w.parent) {
      var fr = w.frameElement, b = fr.getBoundingClientRect();
      x += b.left + fr.clientLeft; y += b.top + fr.clientTop;
    }
    return { x: x, y: y, w: r.width, h: r.height };
  }
  function draw() {
    boxes.textContent = '';
    marks.concat(hoverEl ? [[hoverEl, 'hover']] : []).forEach(function (m) {
      if (!m[0].isConnected) return;
      var r = rectOf(m[0]), b = h('div', 'box ' + m[1]);
      if (!r.w) return;
      b.style.left = r.x + 'px'; b.style.top = r.y + 'px'; b.style.width = r.w + 'px'; b.style.height = r.h + 'px';
      boxes.appendChild(b);
    });
  }
  function setMarks(m) { marks = m; draw(); }

  // ---------- pick one field or form ----------
  var picking = false, pickDocs = [];
  function pathOf(e) { return e.composedPath ? e.composedPath() : [e.target]; }
  function ours(e) { return pathOf(e).indexOf(host) !== -1; }
  function targetOf(e) {
    var path = pathOf(e), i, n;
    for (i = 0; i < path.length; i++) {
      n = path[i];
      if (n.nodeType !== 1) continue;
      if (isField(n) && shown(n)) return n;
      if (n.tagName === 'LABEL' && n.control && isField(n.control) && shown(n.control)) return n.control;
      if (n.tagName === 'FORM') return n;
    }
    return null;
  }
  function onMove(e) { var t = ours(e) ? null : targetOf(e); if (t !== hoverEl) { hoverEl = t; draw(); } }
  function swallow(e) { if (!ours(e)) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } }
  function onPick(e) {
    if (ours(e)) return;
    swallow(e);
    if (!e.isTrusted) return;
    var t = targetOf(e);
    if (!t) { showToast('No field or form here'); return; }
    stopPick();
    if (t.tagName === 'FORM') { run(function (el) { return (el.form || el.closest('form')) === t; }, over.checked, true); return; }
    // You pointed at this exact field, so replace what is in it.
    var n = run(function (el) { return el === t || (t.type === 'radio' && el.type === 'radio' && el.name === t.name && el.form === t.form); }, true, false);
    if (!n.filled) showToast(n.unknown ? 'Field not recognised: copy from the list' : 'Nothing to fill here');
  }
  var PICK_EVENTS = [['mousemove', onMove], ['click', onPick], ['mousedown', swallow], ['mouseup', swallow], ['pointerdown', swallow], ['pointerup', swallow]];
  function startPick() {
    picking = true; pickBtn.classList.add('on'); say('Click a field, or an empty spot inside a form. Esc to stop.');
    setMarks([]);
    pickDocs = scan().docs;
    pickDocs.forEach(function (d) {
      PICK_EVENTS.forEach(function (p) { d.addEventListener(p[0], p[1], true); });
      if (d !== document) d.addEventListener('keydown', onKey, true);
    });
  }
  function stopPick() {
    if (!picking) return;
    picking = false; hoverEl = null; pickBtn.classList.remove('on'); say(''); draw();
    pickDocs.forEach(function (d) {
      PICK_EVENTS.forEach(function (p) { d.removeEventListener(p[0], p[1], true); });
      if (d !== document) d.removeEventListener('keydown', onKey, true);
    });
    pickDocs = [];
  }

  // ---------- events ----------
  onClick(fillBtn, function () { stopPick(); run(null, over.checked, true); });
  onClick(pickBtn, function () { if (picking) stopPick(); else startPick(); });
  onClick(undoBtn, undo);
  onClick(closeBtn, destroy);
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
  function onKey(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    if (picking) stopPick(); else destroy();
  }
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('scroll', draw, true);
  window.addEventListener('resize', draw);
  setProfile(profile);

  function destroy() {
    clearTimeout(secondPass); clearTimeout(toastTimer);
    stopPick();
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('scroll', draw, true);
    window.removeEventListener('resize', draw);
    host.remove();
    delete window.__whatfill;
  }
  window.__whatfill = { destroy: destroy };
})();
