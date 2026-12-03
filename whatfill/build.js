// Build: writes bookmarklet.html (setup page) and test.html from src/whatfill.js.
// Usage: node build.js   (no dependencies)
// Your details are never read or written here: the setup page adds them in the browser.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
// Dropping indentation and comment-only lines makes the bookmark noticeably shorter.
const core = fs.readFileSync(path.join(ROOT, 'src', 'whatfill.js'), 'utf8')
  .replace(/^\/\*[\s\S]*?\*\/\s*/, '')
  .split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('//')).join('\n');
const PLACEHOLDER = '__WHATFILL_DATA__';
if (core.split(PLACEHOLDER).length !== 2) throw new Error('src/whatfill.js must contain ' + PLACEHOLDER + ' exactly once');

const inScript = v => JSON.stringify(v).replace(/</g, '\\u003c');
const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const baseCss = `
  body{font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:720px;margin:60px auto;padding:0 16px;color:#1d1d1f;background:#fff}
  h1{font-size:28px;margin:0 0 8px} h2{font-size:18px;margin:32px 0 8px}
  a.bm{display:inline-block;margin:20px 0;padding:12px 22px;background:#16a34a;color:#fff;border-radius:10px;text-decoration:none;font-weight:600;font-size:18px;cursor:grab}
  ol li{margin:6px 0} code{background:#f2f2f5;padding:1px 6px;border-radius:4px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}
  label{font-size:13px;color:#515154} input,select,textarea{font:15px system-ui,"Segoe UI",sans-serif}
  .grid label>input,.grid label>select,.grid label>textarea{display:block;width:100%;box-sizing:border-box;padding:7px 9px;border:1px solid #d2d2d7;border-radius:7px;background:#fff;color:#1d1d1f}
  button{font:14px system-ui,"Segoe UI",sans-serif;border:0;border-radius:7px;background:#eef0f3;padding:8px 12px;cursor:pointer}
  .warn{background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:10px 14px;font-size:14px}
  .custom{display:flex;gap:8px;margin-bottom:6px}.custom input{flex:1;min-width:0;padding:7px 9px;border:1px solid #d2d2d7;border-radius:7px}
  #state{font-size:14px;color:#86868b}`;

// Made-up values: the phone is from the range France reserves for fiction.
const SAMPLE_FR = { phone: '06 39 98 00 12', address1: "12 rue de l'Exemple", address2: 'Appartement 3', city: 'Paris', postcode: '75001', region: 'Île-de-France' };

// ---------- setup page ----------
const setupScript = `
(function () {
  var CORE = ${inScript(core)}, KEY = 'whatfill.setup';
  var form = document.getElementById('setup'), bm = document.getElementById('bm'), rows = document.getElementById('rows'), state = document.getElementById('state');
  function addRow(keys, value) {
    var d = document.createElement('div'); d.className = 'custom';
    var k = document.createElement('input'); k.placeholder = 'keywords, e.g. CIN, carte nationale'; k.value = keys || '';
    var v = document.createElement('input'); v.placeholder = 'value'; v.value = value || '';
    var x = document.createElement('button'); x.type = 'button'; x.textContent = 'Remove';
    x.onclick = function () { d.remove(); update(); };
    d.append(k, v, x); rows.appendChild(d);
  }
  function fields() { return form.querySelectorAll('[data-f]'); }
  function read() {
    var data = { shared: {}, fr: {}, ma: {}, custom: [] };
    fields().forEach(function (el) { var p = el.dataset.f.split('.'); if (el.value.trim()) data[p[0]][p[1]] = el.value.trim(); });
    rows.querySelectorAll('.custom').forEach(function (d) {
      var i = d.querySelectorAll('input');
      if (i[0].value.trim() || i[1].value.trim()) data.custom.push({ keys: i[0].value.trim(), value: i[1].value.trim() });
    });
    return data;
  }
  function write(data) {
    data = data && typeof data === 'object' ? data : {};
    fields().forEach(function (el) { var p = el.dataset.f.split('.'), g = data[p[0]] || {}; el.value = typeof g[p[1]] === 'string' ? g[p[1]] : ''; });
    rows.textContent = '';
    (Array.isArray(data.custom) ? data.custom : []).forEach(function (c) { if (c) addRow(String(c.keys || ''), String(c.value || '')); });
  }
  function update() {
    var data = read(), json = JSON.stringify(data);
    // function replacer: "$&" and friends in a value must stay literal
    bm.href = 'javascript:' + encodeURIComponent(CORE.replace('${PLACEHOLDER}', function () { return json; }));
    var saved = true;
    try { localStorage.setItem(KEY, json); } catch (e) { saved = false; }
    state.textContent = (saved ? 'Saved in this browser. ' : 'Could not save in this browser: use Backup. ') + 'Changed something? Delete the old bookmark and drag the button again.';
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', update);
  document.getElementById('add').onclick = function () { addRow(); };
  document.getElementById('backup').onclick = function () {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(read(), null, 2)], { type: 'application/json' }));
    a.download = 'whatfill-backup.json'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };
  var file = document.getElementById('file');
  document.getElementById('restore').onclick = function () { file.click(); };
  file.onchange = function () {
    var f = file.files[0]; file.value = '';
    if (f) f.text().then(function (t) { write(JSON.parse(t)); update(); }).catch(function () { state.textContent = 'That file is not a WhatFill backup.'; });
  };
  var clear = document.getElementById('clear'), armed;
  clear.onclick = function () {
    if (!armed) { clear.textContent = 'Click again to erase'; armed = setTimeout(function () { armed = 0; clear.textContent = 'Clear'; }, 3000); return; }
    clearTimeout(armed); armed = 0; clear.textContent = 'Clear';
    write({}); update();
    try { localStorage.removeItem(KEY); } catch (e) {}
    state.textContent = 'Cleared. Also delete the bookmark: it keeps its own copy.';
  };
  try { write(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  // Sample France values, put into empty fields once (so fields you clear stay empty).
  var SAMPLE = ${inScript(SAMPLE_FR)}, done = false;
  try { done = !!localStorage.getItem(KEY + '.frSample'); } catch (e) {}
  if (!done) {
    Object.keys(SAMPLE).forEach(function (k) { var el = form.querySelector('[data-f="fr.' + k + '"]'); if (!el.value) el.value = SAMPLE[k]; });
    try { localStorage.setItem(KEY + '.frSample', '1'); } catch (e) {}
  }
  update();
})();`;

const f = (key, label, extra) => `<label>${label}<input data-f="${key}" autocomplete="off" ${extra || ''}></label>`;
const place = (p, phone, city, zip) => `<div class="grid">
${f(p + '.phone', 'Phone', `placeholder="${phone}"`)}${f(p + '.address1', 'Address')}${f(p + '.address2', 'Address line 2')}${f(p + '.city', 'City', `placeholder="${city}"`)}${f(p + '.postcode', 'Postcode', `placeholder="${zip}"`)}${f(p + '.region', 'Region')}</div>`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>WhatFill bookmarklet</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${baseCss}</style></head><body>
<h1>WhatFill bookmarklet</h1>
<p>Type your details, then drag the green button to your bookmarks bar.</p>
<p class="warn"><b>Your details are stored inside the bookmark</b> as plain text. Anyone who can see your bookmarks can read them, and if Chrome Sync is on they are copied to that account. Don't add passwords, card or bank numbers, and only run it on sites you trust.</p>
<form id="setup" data-whatfill-ignore>
<h2>About me</h2>
<div class="grid">
<label>Civility<select data-f="shared.civility"><option value=""></option><option value="M">M.</option><option value="Mme">Mme</option></select></label>
${f('shared.birthDate', 'Birth date', 'type="date"')}${f('shared.firstName', 'First name')}${f('shared.lastName', 'Last name')}${f('shared.email', 'Email')}${f('shared.company', 'Company')}${f('shared.job', 'Job title')}${f('shared.website', 'Website')}${f('shared.linkedin', 'LinkedIn')}
</div>
<h2>France</h2>
${place('fr', '06 12 34 56 78', 'Paris', '75001')}
<h2>Morocco</h2>
${place('ma', '06 12 34 56 78', 'Tanger', '90000')}
<h2>Anything else</h2>
<p style="font-size:14px;margin:0 0 8px">If a field's label contains one of the keywords (separated by commas), it gets this value.</p>
<div id="rows"></div>
<p><button type="button" id="add">Add a row</button></p>
<p><button type="button" id="backup">Backup to file</button> <button type="button" id="restore">Restore</button> <button type="button" id="clear">Clear</button></p>
<input type="file" id="file" accept=".json,application/json" hidden>
</form>
<a class="bm" id="bm" href="#">WhatFill</a>
<p id="state"></p>
<ol>
  <li>Show the bookmarks bar with <code>Ctrl+Shift+B</code> if it is hidden.</li>
  <li>Drag the <b>WhatFill</b> button onto it.</li>
  <li>On any page with a form, click the bookmark, choose <b>France</b> or <b>Morocco</b>, and click <b>Fill all</b>. Check the result before you send the form.</li>
  <li><b>Pick field / form</b> fills only what you click. <b>Undo</b> puts the old values back. <code>Esc</code> closes.</li>
</ol>
<h2>Try it here</h2>
<form class="grid" onsubmit="return false">
<label>Prénom<input name="prenom"></label><label>Nom<input name="nom"></label>
<label>Adresse e-mail<input type="email" name="mail"></label><label>Téléphone<input type="tel" name="tel"></label>
<label>Adresse<input name="adresse"></label><label>Code postal<input name="cp"></label>
<label>Ville<input name="ville"></label><label>Pays<select name="pays"><option value="">Choisir…</option><option value="FR">France</option><option value="MA">Maroc</option></select></label>
</form>
<script>${setupScript}</script>
</body></html>
`;
fs.writeFileSync(path.join(ROOT, 'bookmarklet.html'), html);

// ---------- test page (dummy data) ----------
const dummy = {
  shared: { civility: 'Mme', firstName: 'Zoé', lastName: "O'Brien-Dûpont", email: 'zoe@example.com', birthDate: '1990-03-07', company: 'Acme "R&D" $& 100%', job: 'Développeuse', website: 'https://example.com', linkedin: 'https://linkedin.com/in/example' },
  fr: { phone: '06 12 34 56 78', address1: '1 rue de la Paix', address2: 'Bât. B', city: 'Paris', postcode: '75002', region: 'Île-de-France' },
  ma: { phone: '+212 6 61 23 45 67', address1: '5 avenue Mohammed V', address2: '', city: 'Tanger', postcode: '90000', region: 'Tanger-Tétouan-Al Hoceïma' },
  custom: [{ keys: 'CIN, carte nationale', value: 'TEST</script>123' }]
};
const dummyHref = 'javascript:' + encodeURIComponent(core.replace(PLACEHOLDER, () => JSON.stringify(dummy)));
const test = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>WhatFill test page</title>
<style>${baseCss} fieldset{border:1px solid #d2d2d7;border-radius:8px;margin:10px 0}</style></head><body>
<h1>WhatFill test page</h1>
<p>Dummy data. Click to run it, or drag it to the bar:</p>
<a class="bm" href="${attr(dummyHref)}">WhatFill (dummy)</a>
<h2>Should be filled</h2>
<form id="f1" onsubmit="window.submitted=true;return false">
<fieldset><legend>Civilité</legend><label><input type="radio" name="civ" value="1" id="rM"> M.</label> <label><input type="radio" name="civ" value="2" id="rF"> Mme</label></fieldset>
<div class="grid">
<label>Prénom *<input id="prenom"></label><label>Nom *<input id="nom"></label>
<label>Adresse e-mail<input id="mail"></label><label>Téléphone<input type="tel" id="tel" maxlength="10"></label>
<label>Nom de l'entreprise<input id="ent"></label><label>Intitulé du poste<input id="job"></label>
<label>Adresse<input id="adr"></label><label>Complément d'adresse<input id="adr2"></label>
<label>Code postal<input id="cp" type="number"></label><label>Ville<input id="ville"></label>
<label>Pays<select id="pays"><option value="1">Afghanistan</option><option value="2">France métropolitaine</option><option value="3">Maroc</option></select></label>
<label>Région<select id="region" disabled><option value="">—</option></select></label>
<label>N° CIN<input id="cin"></label><label>LinkedIn<input type="url" id="li"></label>
</div>
<fieldset><legend>Date de naissance</legend>
<select name="jour" id="bd"><option value="">Jour</option><option>6</option><option>7</option></select>
<select name="mois" id="bm"><option value="">Mois</option><option value="2">Mars</option><option value="3">Avril</option></select>
<input name="annee" id="by" placeholder="AAAA"></fieldset>
</form>
<form id="f2" class="grid" onsubmit="return false">
<label>Your name<input id="en_name"></label><label>Phone<input id="en_tel" placeholder="+1 555 000 0000"></label>
<label>Date of birth<input id="en_dob" placeholder="YYYY-MM-DD"></label><label>Birthday<input id="en_bday" type="date"></label>
<label>Country code<select id="en_code"><option value="">-</option><option>+1 USA</option><option>+33 France</option><option>+212 Morocco</option></select></label>
<label>Postal address<textarea id="en_addr"></textarea></label>
</form>
<form id="f2b" class="grid" onsubmit="return false">
<label>الاسم الشخصي<input id="ar_first"></label><label>البريد الإلكتروني<input id="ar_mail"></label>
<label>Controlled email<input id="react" type="email"></label>
</form>
<div id="shadow"></div>
<iframe id="frame" style="width:100%;height:70px;border:1px solid #d2d2d7" srcdoc="&lt;label&gt;Ville &lt;input id='in_city'&gt;&lt;/label&gt;"></iframe>
<h2>Test content (only with the option ticked)</h2>
<form id="f4" onsubmit="window.submitted=true;return false">
<div><p>Type de bannière</p><label><input type="radio" name="btype" value="a" id="t_ra" checked> Image/Texte/Lien</label> <label><input type="radio" name="btype" value="b" id="t_rb"> Texte</label></div>
<div><p>Position</p><label><input type="radio" name="pos" value="h" id="t_ph"> Haut</label> <label><input type="radio" name="pos" value="b" id="t_pb"> Bas</label></div>
<div><p>Newsletter</p><label><input type="radio" name="nl" value="y" id="t_ny"> Oui</label> <label><input type="radio" name="nl" value="n" id="t_nn"> Non</label></div>
<div class="grid">
<div><p>Image</p><label style="display:block;border:1px solid #d2d2d7;padding:8px">Télécharger une image<input type="file" id="t_img" accept=".jpg,.jpeg" style="display:none"></label></div>
<div><p>Contrat</p><input type="file" id="t_pdf" accept=".pdf"></div>
<div><p>Contenu Balise ALT</p><div><input id="t_alt" placeholder="Décrivez l'image"></div></div>
<div><p>Surtitre</p><div><input id="t_sur" placeholder="Ex. : À vos côtés"></div></div>
<div><p>Titre</p><div><input id="t_titre" maxlength="10" placeholder="Ex. : Découvrir nos offres"></div></div>
<div><p>Texte</p><textarea id="t_texte" placeholder="Saisissez le texte de l'encart"></textarea></div>
<div><p>Titre du lien</p><input id="t_tl" placeholder="Ex. : Voir toutes nos offres"></div>
<label>Lien<input id="t_lien"></label>
<label>Sujet<input id="t_sujet"></label>
<label>Catégorie<select id="t_cat"><option value="">Choisir</option><option value="1">Offres</option></select></label>
<label>Ordre<input type="number" id="t_num" min="3"></label>
<label>Ouvrir dans un nouvel onglet<input type="checkbox" id="t_chk"></label>
</div></form>
<h2>Must stay as they are</h2>
<form id="f3" class="grid" onsubmit="return false">
<label>Email (already filled)<input id="x_kept" value="keep@me.com"></label><label>Mot de passe<input type="password" id="x_pw"></label>
<label>Nom d'utilisateur<input id="x_user"></label><label>Nom sur la carte<input id="x_cc"></label>
<label>Code de vérification<input id="x_otp" type="tel"></label><label>IBAN<input id="x_iban"></label>
<label>Nom du projet<input id="x_proj"></label><label>Lieu de naissance<input id="x_place"></label>
<label>Téléphone du conjoint<input id="x_spouse"></label><label>Email readonly<input id="x_ro" readonly></label>
<label>Email trop court<input id="x_short" maxlength="5"></label><label>Rechercher une ville<input id="x_search"></label>
<label><input type="checkbox" id="x_news"> Recevoir des e-mails</label>
</form>
<div style="position:absolute;left:-9999px"><input name="email" id="h_off"></div>
<div style="opacity:0"><input name="email" id="h_op"></div>
<div style="height:0;overflow:hidden"><input name="email" id="h_clip"></div>
<div style="display:none"><input name="email" id="h_none"></div>
<script>
var sr = document.getElementById('shadow').attachShadow({ mode: 'open' }), l = document.createElement('label'), si = document.createElement('input');
l.textContent = 'Ville (shadow DOM) '; si.id = 'sh_city'; l.appendChild(si); sr.appendChild(l);
// Region list that only loads after the country is chosen
document.getElementById('pays').addEventListener('change', function () {
  setTimeout(function () { var r = document.getElementById('region'); r.disabled = false; r.add(new Option('Bretagne', 'b')); r.add(new Option('Île-de-France', 'i')); }, 300);
});
// React-style input: ignores changes made through its own value property
(function () {
  var el = document.getElementById('react'), d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'), tracked = '';
  Object.defineProperty(el, 'value', { get: function () { return d.get.call(el); }, set: function (v) { tracked = v; d.set.call(el, v); } });
  el.addEventListener('input', function () { if (d.get.call(el) !== tracked) { tracked = d.get.call(el); window.reactState = tracked; } });
})();
</script>
</body></html>
`;
fs.writeFileSync(path.join(ROOT, 'test.html'), test);

console.log('Built: bookmarklet.html, test.html (bookmark ' + dummyHref.length + ' chars with dummy data)');
