/* hatke-profession-v1.js - landing page for the profession MB cases (/pages/profession-cases).
   Theme chat, 28 Dec 2026. Reads the config <script id="hkProfCfg"> in the page body.
   Listings are found through the smart collections /collections/profession-<k> (tag prof-<k>);
   the phone comes from the model_<Phone> tag. Only listings with stock are shown. */
(function () {
  var root = document.getElementById('hkprof'), cfgEl = document.getElementById('hkProfCfg');
  if (!root || !cfgEl) return;
  var CFG; try { CFG = JSON.parse(cfgEl.textContent); } catch (e) { return; }
  var PROFS = (CFG.profs || []).filter(function (p) { return p.on; });
  if (!PROFS.length) return;
  var BYK = {}; PROFS.forEach(function (p) { BYK[p.k] = p; });
  var REQ_URL = 'https://model-requests-production.up.railway.app/request';
  var ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
  var BRANDS = [[/ipad|galaxy tab|\btab\b|\bpad\b/i, 'Tablets'], [/iqoo/i, 'iQOO'], [/iphone|apple/i, 'Apple'], [/samsung|galaxy/i, 'Samsung'], [/oneplus/i, 'OnePlus'], [/pixel|google/i, 'Google'], [/motorola|moto /i, 'Motorola'], [/nothing|cmf/i, 'Nothing'], [/oppo/i, 'Oppo'], [/vivo/i, 'Vivo'], [/redmi|xiaomi|poco|\bmi\b/i, 'Xiaomi'], [/realme/i, 'Realme'], [/infinix/i, 'Infinix'], [/tecno/i, 'Tecno'], [/honor/i, 'Honor'], [/lava/i, 'Lava']];

  var url = new URL(location.href);
  var DATA = {}, LOADING = {};
  var st = { k: null, phone: null, brand: null };
  try { st.phone = sessionStorage.getItem('hk_prof_phone') || null; } catch (e) {}
  if (!st.phone) { try { var hp = JSON.parse(localStorage.getItem('hk_phone') || 'null'); if (hp && hp.n) st.phone = loose(hp.n); } catch (e) {} }
  var pk = (url.searchParams.get('p') || '').toLowerCase();
  st.k = BYK[pk] ? pk : null;
  /* keep the ad link parameters for the whole visit, so the add to cart can carry them */
  var ATTRS = {};
  try { ATTRS = JSON.parse(sessionStorage.getItem('hk_prof_attrs') || '{}') || {}; } catch (e) {}
  ATTR_KEYS.forEach(function (k) { var v = url.searchParams.get(k); if (v) ATTRS[k] = v.slice(0, 200); });
  try { sessionStorage.setItem('hk_prof_attrs', JSON.stringify(ATTRS)); } catch (e) {}

  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(n) { return '\u20B9' + Math.round(Number(n)); }
  function brandOf(m) { for (var i = 0; i < BRANDS.length; i++) if (BRANDS[i][0].test(m)) return BRANDS[i][1]; return 'Other'; }
  function img(src, w) { if (!src) return ''; return src + (src.indexOf('?') > -1 ? '&' : '?') + 'width=' + w; }
  function track(name, p) { try { if (typeof window.gtag === 'function') window.gtag('event', name, p || {}); } catch (e) {} }

  /* phone name: shown from the title ("... for Apple iPhone 13"), matched on a loose key so that
     "Samsung Galaxy S24 FE 5G", "samsung s24 fe" and the model_ tag all meet */
  function loose(s) { return norm(String(s || '').replace(/\b(galaxy|5g|4g|lte)\b/gi, ' ')); }
  function modelOf(p) {
    var tags = p.tags || [], i, t, tag = '';
    for (i = 0; i < tags.length; i++) { t = String(tags[i]); if (/^model_/i.test(t)) { tag = t.replace(/^model_/i, '').trim(); break; } }
    var m = String(p.title || '').split(/\sfor\s/i), shown = m.length > 1 ? m[m.length - 1].trim() : '';
    return shown || tag ? { shown: shown || tag, key: loose(tag || shown) } : null;
  }
  function load(k) {
    if (DATA[k]) return Promise.resolve(DATA[k]);
    if (LOADING[k]) return LOADING[k];
    var out = {};
    function page(n) {
      var src = (window.HK_PROF_SRC && window.HK_PROF_SRC[k]) || ('profession-' + k); /* HK_PROF_SRC: test only */
      return fetch('/collections/' + src + '/products.json?limit=250&page=' + n, { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : { products: [] }; })
        .then(function (j) {
          var list = j.products || [];
          list.forEach(function (p) {
            var v = (p.variants || []).filter(function (x) { return x.available; })[0];
            if (!v) return;
            var mo = modelOf(p); if (!mo || !mo.key) return;
            var key = mo.key, model = mo.shown; if (out[key]) return;
            out[key] = { key: key, model: model, brand: brandOf(model), pid: p.id, handle: p.handle, title: p.title,
              vid: v.id, price: Number(v.price), cmp: Number(v.compare_at_price) || 0,
              imgs: (p.images || []).map(function (x) { return x.src; }).slice(0, 6) };
          });
          if (list.length === 250 && n < 6) return page(n + 1);
        });
    }
    LOADING[k] = page(1).catch(function () {}).then(function () { DATA[k] = out; return out; });
    return LOADING[k];
  }
  function minPrice(d) { var m = 0; for (var key in d) if (!m || d[key].price < m) m = d[key].price; return m; }

  /* ---------- page skeleton ---------- */
  var lines = (CFG.lines || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('');
  root.innerHTML =
    '<div class="hp-intro" id="hpIntro"' + (st.k ? ' hidden' : '') + '><h1>' + esc(CFG.title || 'Cases for your profession') + '</h1><p>' + esc(CFG.intro || '') + '</p></div>' +
    '<section class="hp-main" id="hpMain"' + (st.k ? '' : ' hidden') + '>' +
      '<div class="hp-hero"><div class="hp-gal" id="hpGal"></div><div class="hp-dots" id="hpDots"></div></div>' +
      '<div class="hp-info"><h1 id="hpName"></h1><p class="hp-tag" id="hpTag"></p><p class="hp-price" id="hpPrice"></p></div>' +
      '<div class="hp-pick"><p class="hp-lbl">Choose your phone</p>' +
        '<div class="hp-sel"><select id="hpBrand" aria-label="Phone brand"><option value="">Brand</option></select>' +
        '<select id="hpModel" aria-label="Phone model" disabled><option value="">Model</option></select></div>' +
        '<p class="hp-note" id="hpNote" hidden></p>' +
        '<div class="hp-req"><button type="button" id="hpAsk">Phone not listed? Tell us \u203A</button>' +
          '<form id="hpForm" hidden><input id="hpM" type="text" maxlength="60" required autocomplete="off" placeholder="Your phone model, e.g. Poco X8 Pro" aria-label="Your phone model"><button type="submit">Request</button></form>' +
          '<p class="hp-done" id="hpDone" hidden></p></div>' +
      '</div>' +
      (lines ? '<ul class="hp-lines">' + lines + '</ul>' : '') +
    '</section>' +
    '<section class="hp-more"><h2 id="hpMoreH">' + (st.k ? 'Other professions' : 'Pick your profession') + '</h2><div class="hp-cards" id="hpCards"></div></section>' +
    '<div class="hp-bar" id="hpBar"' + (st.k ? '' : ' hidden') + '><button type="button" id="hpAdd" class="is-off">Choose your phone</button></div>';

  var $ = function (id) { return document.getElementById(id); };
  var gal = $('hpGal'), dots = $('hpDots'), selB = $('hpBrand'), selM = $('hpModel'), note = $('hpNote'), add = $('hpAdd');
  var current = null, viewed = {};
  function off(t) { add.disabled = false; add.classList.add('is-off'); add.textContent = t; }

  function cards() {
    $('hpCards').innerHTML = PROFS.filter(function (p) { return p.k !== st.k; }).map(function (p) {
      return '<a class="hp-card" href="?p=' + p.k + '" data-k="' + p.k + '"><img src="' + esc(p.sm || p.img) + '" alt="' + esc(p.name) + ' printed phone case" loading="lazy" width="240" height="490"><span>' + esc(p.name) + '</span></a>';
    }).join('');
    $('hpMoreH').textContent = st.k ? 'Other professions' : 'Pick your profession';
  }
  function hero(imgs, alt) {
    gal.innerHTML = imgs.map(function (s, i) {
      return '<img src="' + esc(s) + '" alt="' + esc(alt) + '"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' width="560" height="1140">';
    }).join('');
    dots.innerHTML = imgs.length > 1 ? imgs.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') : '';
    gal.scrollLeft = 0;
  }
  gal.addEventListener('scroll', function () {
    var i = Math.round(gal.scrollLeft / Math.max(1, gal.clientWidth));
    [].forEach.call(dots.children, function (d, j) { d.className = j === i ? 'on' : ''; });
  }, { passive: true });

  function setUrl() {
    var u = new URL(location.href);
    if (st.k) u.searchParams.set('p', st.k); else u.searchParams.delete('p');
    try { history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
  }

  function show(k) {
    st.k = k; var p = BYK[k];
    $('hpIntro').hidden = true; $('hpMain').hidden = false; $('hpBar').hidden = false;
    $('hpName').textContent = p.name + ' phone case';
    $('hpTag').textContent = p.line || '';
    hero([p.img], p.name + ' printed phone case');
    $('hpPrice').textContent = '';
    current = null; off('Choose your phone');
    cards(); setUrl();
    load(k).then(function (d) {
      if (st.k !== k) return;
      var m = minPrice(d);
      $('hpPrice').innerHTML = m ? 'From <b>' + money(m) + '</b> \u00B7 printed design' : '';
      fillBrands(d);
    });
  }

  function fillBrands(d) {
    var keys = Object.keys(d), brands = {};
    keys.forEach(function (key) { brands[d[key].brand] = 1; });
    var bl = Object.keys(brands).sort();
    selB.innerHTML = '<option value="">Brand</option>' + bl.map(function (b) { return '<option>' + esc(b) + '</option>'; }).join('');
    selM.innerHTML = '<option value="">Model</option>'; selM.disabled = true;
    note.hidden = true;
    if (!keys.length) { selB.disabled = true; note.hidden = false; note.textContent = 'This design is being made for more phones. Tell us your phone below and we will add it.'; return; }
    selB.disabled = false;
    if (st.phone && d[st.phone]) { selB.value = d[st.phone].brand; fillModels(d, d[st.phone].brand); selM.value = st.phone; pick(d[st.phone]); return; }
    if (st.phone) {
      /* the phone they chose before has no stock in this design */
      var was = null; for (var k in DATA) if (DATA[k][st.phone]) { was = DATA[k][st.phone]; break; }
      if (was) { note.hidden = false; note.textContent = 'This design is not in stock for ' + was.model + ' yet. Pick another phone, or another profession below.'; }
    }
  }
  function fillModels(d, b) {
    var list = Object.keys(d).map(function (k) { return d[k]; }).filter(function (x) { return x.brand === b; })
      .sort(function (a, z) { return a.model.localeCompare(z.model, 'en', { numeric: true }); });
    selM.innerHTML = '<option value="">Model</option>' + list.map(function (x) { return '<option value="' + esc(x.key) + '">' + esc(x.model) + '</option>'; }).join('');
    selM.disabled = !list.length;
  }
  selB.addEventListener('change', function () { var d = DATA[st.k] || {}; fillModels(d, selB.value); current = null; off(selB.value ? 'Choose your model' : 'Choose your phone'); if (selB.value) selM.focus(); });
  selM.addEventListener('change', function () { var d = DATA[st.k] || {}; if (d[selM.value]) pick(d[selM.value]); });

  function pick(x) {
    current = x; st.phone = x.key; note.hidden = true;
    try { sessionStorage.setItem('hk_prof_phone', x.key); } catch (e) {}
    var p = BYK[st.k];
    hero(x.imgs.length ? x.imgs.map(function (s) { return img(s, 720); }) : [p.img], x.title);
    $('hpPrice').innerHTML = '<b>' + money(x.price) + '</b>' + (x.cmp > x.price ? ' <s>' + money(x.cmp) + '</s>' : '') + ' \u00B7 for ' + esc(x.model);
    add.disabled = false; add.classList.remove('is-off'); add.textContent = 'Add to cart \u00B7 ' + money(x.price);
    if (!viewed[x.vid]) {
      viewed[x.vid] = 1;
      try { if (typeof window.fbq === 'function') window.fbq('track', 'ViewContent', { content_ids: [String(x.vid)], content_type: 'product', content_name: x.title, value: x.price, currency: 'INR' }); } catch (e) {}
      track('view_item', { currency: 'INR', value: x.price, items: [{ item_id: 'shopify_IN_' + x.pid + '_' + x.vid, item_name: x.title, price: x.price, item_category: 'Profession case', item_variant: x.model }] });
    }
  }

  add.addEventListener('click', function () {
    if (add.disabled) return;
    if (!current) { $('hpMain').querySelector('.hp-pick').scrollIntoView({ behavior: 'smooth', block: 'center' }); (selB.value && !selM.disabled ? selM : selB).focus(); return; }
    var x = current; add.disabled = true; add.textContent = 'Adding\u2026';
    var attrs = { hk_landing: 'profession-cases', hk_prof: st.k };
    for (var a in ATTRS) attrs[a] = ATTRS[a];
    fetch('/cart/add.js', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items: [{ id: x.vid, quantity: 1 }] }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.description || j.message || 'http ' + r.status); return j; }); })
      .then(function () {
        fetch('/cart/update.js', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ attributes: attrs }) }).catch(function () {});
        track('prof_add_to_cart', { item_id: String(x.vid), value: x.price, currency: 'INR', profession: st.k, phone: x.model });
        add.textContent = 'Added \u2713';
        setTimeout(function () { add.disabled = false; add.textContent = 'Add to cart \u00B7 ' + money(x.price); }, 2200);
        try { if (window.HKCart && typeof window.HKCart.open === 'function') window.HKCart.open(); else if (typeof window.srShowMiniCartDrawer === 'function') window.srShowMiniCartDrawer(); else location.href = '/cart'; } catch (e) { location.href = '/cart'; }
      })
      .catch(function (e) { add.disabled = false; add.textContent = 'Try again'; note.hidden = false; note.textContent = 'Could not add to cart: ' + (e && e.message || 'please try again') + '.'; });
  });

  $('hpCards').addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.hp-card'); if (!a) return;
    e.preventDefault(); show(a.getAttribute('data-k'));
    track('prof_switch', { profession: a.getAttribute('data-k') });
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('hpAsk').addEventListener('click', function () { var f = $('hpForm'); f.hidden = !f.hidden; if (!f.hidden) $('hpM').focus(); });
  $('hpForm').addEventListener('submit', function (e) {
    e.preventDefault(); var m = $('hpM').value.trim(); if (m.length < 2) return;
    $('hpForm').hidden = true; $('hpAsk').hidden = true; $('hpDone').hidden = false;
    try { fetch(REQ_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m, page: location.pathname + '?p=' + (st.k || '') }), keepalive: true }).catch(function () {}); } catch (err) {}
    $('hpDone').textContent = 'Thanks! We have noted ' + m + '. We add new phones every week.';
  });

  /* sit just above the site's bottom menu (#HkBottomNav) when it shows */
  function placeBar() {
    var nav = document.getElementById('HkBottomNav'), h = 0;
    if (nav && getComputedStyle(nav).display !== 'none' && getComputedStyle(nav).visibility !== 'hidden') {
      var r = nav.getBoundingClientRect(); if (r.height && r.top < innerHeight) h = Math.max(0, innerHeight - r.top);
    }
    $('hpBar').style.bottom = h + 'px';
    root.style.paddingBottom = (90 + h) + 'px';
  }
  var pbTick = false;
  placeBar(); window.addEventListener('resize', placeBar); setTimeout(placeBar, 1200); setTimeout(placeBar, 4000);
  window.addEventListener('scroll', function () { if (pbTick) return; pbTick = true; requestAnimationFrame(function () { pbTick = false; placeBar(); }); }, { passive: true });

  cards();
  if (st.k) show(st.k);
  /* warm up the other lists when idle, so switching is instant */
  (window.requestIdleCallback || function (f) { return setTimeout(f, 1500); })(function () { PROFS.forEach(function (p) { if (p.k !== st.k) load(p.k); }); });
})();
