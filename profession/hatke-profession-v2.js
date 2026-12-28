/* hatke-profession-v2.js - landing page for the profession MB cases (/pages/profession-cases).
   Theme chat, 28 Dec 2026. The page body holds the skeleton, the config (#hkProfCfg) and a small inline
   boot script that shows the hero and starts the first data request before this file arrives (window.HKP).
   Listings: smart collections /collections/profession-<k> (tag prof-<k>); phone = model_<Phone> tag.
   Only listings with stock are shown. v2: phone chips + search, close-up photo, gift wording (?a=gift),
   details from the listing, share, funnel events. */
(function () {
  var root = document.getElementById('hkprof'), cfgEl = document.getElementById('hkProfCfg');
  if (!root || !cfgEl || root.getAttribute('data-on')) return;
  root.setAttribute('data-on', '1');
  var HKP = window.HKP || {}, CFG = HKP.cfg;
  if (!CFG) { try { CFG = JSON.parse(cfgEl.textContent); } catch (e) { return; } }
  var PRE = HKP.pre || {};
  var PROFS = (CFG.profs || []).filter(function (p) { return p.on; });
  if (!PROFS.length) return;
  var BYK = {}; PROFS.forEach(function (p) { BYK[p.k] = p; });
  var REQ_URL = 'https://model-requests-production.up.railway.app/request';
  var ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
  var BRANDS = [[/ipad|galaxy tab|\btab\b|\bpad\b/i, 'Tablets'], [/iqoo/i, 'iQOO'], [/iphone|apple/i, 'Apple'], [/samsung|galaxy/i, 'Samsung'], [/oneplus/i, 'OnePlus'], [/pixel|google/i, 'Google'], [/motorola|moto /i, 'Motorola'], [/nothing|cmf/i, 'Nothing'], [/oppo|reno/i, 'Oppo'], [/vivo/i, 'Vivo'], [/redmi|xiaomi|poco|\bmi\b/i, 'Xiaomi'], [/realme/i, 'Realme'], [/infinix/i, 'Infinix'], [/tecno/i, 'Tecno'], [/honor/i, 'Honor'], [/lava/i, 'Lava']];
  var ORDER = ['Apple', 'Samsung', 'OnePlus', 'Vivo', 'Oppo', 'Xiaomi', 'Realme', 'Motorola', 'Google', 'Nothing', 'iQOO', 'Infinix', 'Tecno', 'Honor', 'Lava', 'Tablets', 'Other'];

  var url = new URL(location.href);
  var GIFT = (url.searchParams.get('a') || '').toLowerCase() === 'gift';
  var DATA = {}, LOADING = {};
  var st = { k: null, phone: null, brand: null, q: '' };
  try { st.phone = sessionStorage.getItem('hk_prof_phone') || null; } catch (e) {}
  if (!st.phone) { try { var hp = JSON.parse(localStorage.getItem('hk_phone') || 'null'); if (hp && hp.n) st.phone = loose(hp.n); } catch (e) {} }
  var pk = (url.searchParams.get('p') || '').toLowerCase();
  st.k = BYK[pk] ? pk : null;
  var ATTRS = {};
  try { ATTRS = JSON.parse(sessionStorage.getItem('hk_prof_attrs') || '{}') || {}; } catch (e) {}
  ATTR_KEYS.forEach(function (k) { var v = url.searchParams.get(k); if (v) ATTRS[k] = v.slice(0, 200); });
  try { sessionStorage.setItem('hk_prof_attrs', JSON.stringify(ATTRS)); } catch (e) {}

  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); }
  function loose(s) { return norm(String(s || '').replace(/\b(galaxy|5g|4g|lte)\b/gi, ' ')); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(n) { return '\u20B9' + Math.round(Number(n)); }
  function brandOf(m) { for (var i = 0; i < BRANDS.length; i++) if (BRANDS[i][0].test(m)) return BRANDS[i][1]; return 'Other'; }
  function sized(src, w) { if (!src) return ''; return src + (src.indexOf('?') > -1 ? '&' : '?') + 'width=' + w; }
  function track(name, p) { try { if (typeof window.gtag === 'function') window.gtag('event', name, p || {}); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  /* short name on a chip: "Samsung Galaxy S24 FE" -> "Galaxy S24 FE" under the Samsung brand */
  function shortName(model, brand) {
    var s = model.replace(new RegExp('^\\s*' + brand.replace(/[^a-z]/gi, '') + '\\s+', 'i'), '').replace(/^apple\s+/i, '');
    s = s.replace(/^iphone/i, 'iPhone');
    return s.charAt(0).toUpperCase() + s.slice(1) || model;
  }

  function modelOf(p) {
    var tags = p.tags || [], i, t, tag = '';
    for (i = 0; i < tags.length; i++) { t = String(tags[i]); if (/^model_/i.test(t)) { tag = t.replace(/^model_/i, '').trim(); break; } }
    var m = String(p.title || '').split(/\sfor\s/i), shown = m.length > 1 ? m[m.length - 1].trim() : '';
    return shown || tag ? { shown: shown || tag, key: loose(tag || shown) } : null;
  }
  function srcOf(k) { return (window.HK_PROF_SRC && window.HK_PROF_SRC[k]) || ('profession-' + k); } /* HK_PROF_SRC: test only */
  function load(k) {
    if (DATA[k]) return Promise.resolve(DATA[k]);
    if (LOADING[k]) return LOADING[k];
    var out = {};
    function get(n) {
      if (n === 1 && PRE[k]) { var p = PRE[k]; PRE[k] = null; return p.then(function (j) { return j || fetchPage(1); }); }
      return fetchPage(n);
    }
    function fetchPage(n) {
      return fetch('/collections/' + srcOf(k) + '/products.json?limit=250&page=' + n, { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : { products: [] }; });
    }
    function page(n) {
      return get(n).then(function (j) {
        var list = (j && j.products) || [];
        list.forEach(function (p) {
          var v = (p.variants || []).filter(function (x) { return x.available; })[0];
          if (!v) return;
          var mo = modelOf(p); if (!mo || !mo.key || out[mo.key]) return;
          var b = brandOf(mo.shown);
          out[mo.key] = { key: mo.key, model: mo.shown, brand: b, short: shortName(mo.shown, b), pid: p.id, handle: p.handle, title: p.title,
            vid: v.id, price: Number(v.price), cmp: Number(v.compare_at_price) || 0, html: p.body_html || '',
            imgs: (p.images || []).map(function (x) { return x.src; }).slice(0, 6) };
        });
        if (list.length === 250 && n < 6) return page(n + 1);
      });
    }
    LOADING[k] = page(1).catch(function () {}).then(function () { DATA[k] = out; return out; });
    return LOADING[k];
  }
  /* the price most phones have (a single cheaper phone must not set the headline price) */
  function usual(d) { var c = {}, best = null, n = 0, k, key; for (key in d) { k = d[key].price + '|' + d[key].cmp; c[k] = (c[k] || 0) + 1; if (c[k] > n) { n = c[k]; best = d[key]; } } return best; }
  function minPrice(d) { var m = 0; for (var key in d) if (!m || d[key].price < m) m = d[key].price; return m; }

  var gal = $('hpGal'), dots = $('hpDots'), brandsEl = $('hpBrands'), modelsEl = $('hpModels'), qEl = $('hpQ'),
    note = $('hpNote'), add = $('hpAdd'), barTxt = $('hpBarTxt'), barImg = $('hpBarImg'), hint = $('hpHint');
  var current = null, viewed = {}, heroKey = '';

  /* ---------- hero ---------- */
  function hero(list, alt, key) {
    if (gal.parentNode.hidden) return; /* Mihir 29 Dec: no design picture above the phone picker */
    if (key === heroKey) return; heroKey = key;
    var first = new Image();
    var paint = function () {
      if (heroKey !== key) return;
      gal.style.opacity = '0';
      setTimeout(function () {
        if (heroKey !== key) { gal.style.opacity = '1'; return; }
        gal.innerHTML = list.map(function (s, i) {
          return '<img src="' + esc(s) + '" alt="' + esc(alt) + '"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
        }).join('');
        dots.innerHTML = list.length > 1 ? list.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') : '';
        gal.scrollLeft = 0; gal.style.opacity = '1';
      }, 120);
    };
    first.onload = first.onerror = paint; first.src = list[0];
  }
  var swiped = false;
  gal.addEventListener('scroll', function () {
    var i = Math.round(gal.scrollLeft / Math.max(1, gal.clientWidth));
    [].forEach.call(dots.children, function (d, j) { d.className = j === i ? 'on' : ''; });
    if (i > 0 && !swiped) { swiped = true; if (hint) hint.hidden = true; track('prof_swipe', { profession: st.k }); }
  }, { passive: true });
  /* tap the right or left third of the photo to move */
  gal.addEventListener('click', function (e) {
    var r = gal.getBoundingClientRect(), x = e.clientX - r.left, n = gal.children.length; if (n < 2) return;
    var i = Math.round(gal.scrollLeft / Math.max(1, gal.clientWidth));
    i = x > r.width * 0.6 ? Math.min(n - 1, i + 1) : x < r.width * 0.4 ? Math.max(0, i - 1) : i;
    gal.scrollTo({ left: i * gal.clientWidth, behavior: 'smooth' });
  });

  function setUrl() {
    var u = new URL(location.href);
    if (st.k) u.searchParams.set('p', st.k); else u.searchParams.delete('p');
    try { history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
  }

  /* ---------- other professions ---------- */
  function cards() {
    $('hpCards').innerHTML = PROFS.filter(function (p) { return p.k !== st.k; }).map(function (p) {
      var d = DATA[p.k], m = d ? minPrice(d) : 0, has = !st.phone || !d || !!d[st.phone], mine = st.phone && d && d[st.phone];
      return '<a class="hp-card" href="?p=' + p.k + '" data-k="' + p.k + '"><img src="' + esc(sized(p.img, 240)) + '" alt="' + esc(p.name) + ' printed phone case" loading="lazy" width="240" height="490">' +
        '<span>' + esc(p.name) + '</span>' + (m ? '<em>' + (mine ? money(mine.price) : has ? money((usual(d) || {}).price || m) : 'Other phones') + '</em>' : '') + '</a>';
    }).join('');
    $('hpMoreH').textContent = st.k ? 'More professions' : 'Pick your profession';
  }

  /* ---------- show a profession ---------- */
  function show(k, quiet) {
    st.k = k; var p = BYK[k];
    $('hpIntro').hidden = true; $('hpMain').hidden = false; $('hpBar').hidden = false;
    $('hpName').textContent = p.name + ' phone case';
    $('hpTag').textContent = (GIFT && p.gift) || p.line || '';
    if (!quiet || !gal.children.length) hero([sized(p.img, 560)].concat(p.zoom ? [sized(p.zoom, 720)] : []), p.name + ' printed phone case', 'p:' + k);
    else { heroKey = 'p:' + k;
      if (p.zoom && gal.children.length === 1 && !gal.parentNode.hidden) { gal.insertAdjacentHTML('beforeend', '<img src="' + esc(sized(p.zoom, 720)) + '" alt="' + esc(p.name) + ' printed phone case close-up" loading="lazy" decoding="async">'); dots.innerHTML = '<i class="on"></i><i></i>'; } }
    if (hint) hint.hidden = swiped || !p.zoom || gal.parentNode.hidden;
    $('hpPrice').innerHTML = '<span class="hp-sk" style="width:120px"></span>';
    current = null; off('Choose your phone'); barImg.src = sized(p.img, 96); barTxt.innerHTML = '<b>' + esc(p.name) + ' case</b><span>Choose your phone</span>';
    $('hpDet').hidden = true;
    cards(); setUrl();
    track('prof_view', { profession: k, angle: GIFT ? 'gift' : 'self' });
    load(k).then(function (d) {
      if (st.k !== k) return;
      var m = minPrice(d);
      var u = usual(d);
      $('hpPrice').innerHTML = u ? '<b>' + money(u.price) + '</b>' + (u.cmp > u.price ? ' <s>' + money(u.cmp) + '</s> <i>' + Math.round((1 - u.price / u.cmp) * 100) + '% off</i>' : '') : '';
      picker(d); cards();
    });
  }

  /* ---------- phone picker: brand pills + model chips + search ---------- */
  function picker(d) {
    var keys = Object.keys(d); note.hidden = true;
    if (!keys.length) {
      brandsEl.innerHTML = ''; modelsEl.innerHTML = ''; qEl.hidden = true;
      note.hidden = false; note.textContent = 'This design is being made for more phones. Tell us your phone below and we will add it.'; return;
    }
    qEl.hidden = keys.length <= 10;
    var have = {}; keys.forEach(function (key) { have[d[key].brand] = 1; });
    var bl = ORDER.filter(function (b) { return have[b]; });
    if (st.phone && d[st.phone]) st.brand = d[st.phone].brand;
    else if (!st.brand || !have[st.brand]) st.brand = bl.length === 1 ? bl[0] : null;
    brandsEl.innerHTML = bl.map(function (b) { return '<button type="button" data-b="' + esc(b) + '"' + (b === st.brand ? ' class="on"' : '') + '>' + esc(b) + '</button>'; }).join('');
    models(d);
    if (st.phone && d[st.phone]) pick(d[st.phone], true);
    else if (st.phone) {
      var was = null; for (var k in DATA) if (DATA[k][st.phone]) { was = DATA[k][st.phone]; break; }
      if (was) { note.hidden = false; note.textContent = 'This design is not in stock for ' + was.model + ' yet. Pick another phone, or another profession below.'; }
    }
  }
  function models(d) {
    var q = norm(st.q), list = Object.keys(d).map(function (k) { return d[k]; });
    if (q) list = list.filter(function (x) { return norm(x.model).indexOf(q) > -1; });
    else if (st.brand) list = list.filter(function (x) { return x.brand === st.brand; });
    else list = [];
    list.sort(function (a, z) { return z.model.localeCompare(a.model, 'en', { numeric: true }); });
    brandsEl.style.display = q ? 'none' : '';
    modelsEl.innerHTML = list.length ? list.map(function (x) {
      return '<button type="button" data-m="' + esc(x.key) + '"' + (x.key === st.phone ? ' class="on"' : '') + '>' + esc(q ? x.model : x.short) + '</button>';
    }).join('') : (q ? '<p class="hp-none">No phone matches \u201C' + esc(st.q) + '\u201D. Tell us your phone below.</p>' : (st.brand ? '' : '<p class="hp-none">Tap your phone brand.</p>'));
  }
  brandsEl.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-b]'); if (!b) return;
    st.brand = b.getAttribute('data-b');
    [].forEach.call(brandsEl.children, function (x) { x.className = x === b ? 'on' : ''; });
    models(DATA[st.k] || {});
    track('prof_brand', { profession: st.k, brand: st.brand });
  });
  modelsEl.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-m]'); if (!b) return;
    var d = DATA[st.k] || {}, x = d[b.getAttribute('data-m')]; if (!x) return;
    [].forEach.call(modelsEl.children, function (y) { y.className = y === b ? 'on' : ''; });
    pick(x, false);
  });
  var qt;
  qEl.addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(function () { st.q = qEl.value.trim(); models(DATA[st.k] || {}); if (!st.q) syncBrand(); }, 90); });

  function syncBrand() {
    [].forEach.call(brandsEl.children, function (b) {
      var on = b.getAttribute('data-b') === st.brand; b.className = on ? 'on' : '';
      if (on) brandsEl.scrollLeft = Math.max(0, b.offsetLeft - brandsEl.offsetLeft - 60);
    });
    var sel = modelsEl.querySelector('button.on');
    if (sel) modelsEl.scrollTop = Math.max(0, sel.offsetTop - modelsEl.offsetTop - 52);
  }
  function off(t) { add.disabled = false; add.classList.add('is-off'); add.classList.remove('is-done'); add.textContent = t; $('hpBar').classList.add('pre'); $('hpLbl').textContent = 'Choose your phone'; }

  var ALLOW = { P: 1, UL: 1, OL: 1, LI: 1, B: 1, STRONG: 1, EM: 1, BR: 1, H3: 1, H4: 1 };
  function clean(html) {
    var t = document.createElement('template'); t.innerHTML = html;
    (function walk(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 1) {
          if (/^(SCRIPT|STYLE|IFRAME|IMG|VIDEO|TABLE|FORM|LINK)$/.test(c.tagName)) { c.remove(); return; }
          walk(c);
          if (!ALLOW[c.tagName]) { while (c.firstChild) n.insertBefore(c.firstChild, c); c.remove(); }
          else [].slice.call(c.attributes).forEach(function (a) { c.removeAttribute(a.name); });
        } else if (c.nodeType !== 3) c.remove();
      });
    })(t.content);
    return t.innerHTML.trim();
  }

  function pick(x, auto) {
    var wk = 'hk_prof_went_' + st.k + '_' + x.key, went = false;
    try { went = !!sessionStorage.getItem(wk); } catch (e) {}
    var leave = !auto || !went;
    var nb = st.brand !== x.brand; current = x; st.phone = x.key; st.brand = x.brand; note.hidden = true;
    if (nb && !st.q) models(DATA[st.k] || {});
    syncBrand();
    try { sessionStorage.setItem('hk_prof_phone', x.key); } catch (e) {}
    var p = BYK[st.k];
    var list = x.imgs.length ? x.imgs.map(function (s) { return sized(s, 720); }) : [sized(p.img, 560)];
    if (p.zoom) list.splice(Math.min(1, list.length), 0, sized(p.zoom, 720));
    hero(list, x.title, 'v:' + x.vid);
    var offp = x.cmp > x.price ? Math.round((1 - x.price / x.cmp) * 100) : 0;
    $('hpPrice').innerHTML = '<b>' + money(x.price) + '</b>' + (offp ? ' <s>' + money(x.cmp) + '</s> <i>' + offp + '% off</i>' : '');
    $('hpLbl').innerHTML = 'Your phone: <b>' + esc(x.model) + '</b> \u2713';
    add.disabled = false; add.classList.remove('is-off', 'is-done'); add.textContent = 'View this case'; $('hpBar').classList.remove('pre');
    barImg.src = sized(x.imgs[0] || p.img, 96);
    barTxt.innerHTML = '<b>' + money(x.price) + (offp ? ' <s>' + money(x.cmp) + '</s>' : '') + '</b><span>' + esc(p.name) + ' \u00B7 ' + esc(x.model) + '</span>';
    var det = clean(x.html); $('hpDet').hidden = !det; $('hpDetB').innerHTML = det;
    if (!auto) { add.classList.remove('pop'); void add.offsetWidth; add.classList.add('pop'); }
    cards();
    if (!viewed[x.vid]) {
      viewed[x.vid] = 1;
      if (!leave) try { if (typeof window.fbq === 'function') window.fbq('track', 'ViewContent', { content_ids: [String(x.vid)], content_type: 'product', content_name: x.title, value: x.price, currency: 'INR' }); } catch (e) {}
      track('view_item', { currency: 'INR', value: x.price, items: [{ item_id: 'shopify_IN_' + x.pid + '_' + x.vid, item_name: x.title, price: x.price, item_category: 'Profession case', item_variant: x.model }] });
      track('prof_phone', { profession: st.k, phone: x.model, auto: auto ? 1 : 0 });
    }
    if (leave) go(x);
  }

  /* Mihir 29 Dec: once the design and the phone are known, open the real listing (product page).
     Link parameters go along in the URL and are saved on the cart first, so the order keeps them. */
  var going = false;
  function go(x) {
    if (going) return; going = true;
    try { sessionStorage.setItem('hk_prof_went_' + st.k + '_' + x.key, '1'); } catch (e) {}
    add.disabled = true; add.textContent = 'Opening\u2026';
    var attrs = { hk_landing: 'profession-cases', hk_prof: st.k + (GIFT ? '-gift' : '') }, qs = [];
    for (var a in ATTRS) { attrs[a] = ATTRS[a]; qs.push(encodeURIComponent(a) + '=' + encodeURIComponent(ATTRS[a])); }
    track('prof_open_listing', { profession: st.k, phone: x.model, item_id: String(x.vid) });
    var dest = '/products/' + x.handle + (qs.length ? '?' + qs.join('&') : ''), done = false;
    function nav() { if (done) return; done = true; location.href = dest; }
    try {
      fetch('/cart/update.js', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ attributes: attrs }) }).then(nav, nav);
    } catch (e) {}
    setTimeout(nav, 700);
  }
  /* back from the listing: the page is usable again */
  window.addEventListener('pageshow', function () { going = false; if (current) { add.disabled = false; add.textContent = 'View this case'; } });

  add.addEventListener('click', function () {
    if (add.disabled) return;
    if (!current) {
      $('hpPick').scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('hpPick').classList.remove('nudge'); void $('hpPick').offsetWidth; $('hpPick').classList.add('nudge'); return;
    }
    go(current);
  });
  function openCart() { try { if (window.HKCart && typeof window.HKCart.open === 'function') window.HKCart.open(); else if (typeof window.srShowMiniCartDrawer === 'function') window.srShowMiniCartDrawer(); else location.href = '/cart'; } catch (e) { location.href = '/cart'; } }

  $('hpCards').addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.hp-card'); if (!a) return;
    e.preventDefault(); show(a.getAttribute('data-k'));
    track('prof_switch', { profession: a.getAttribute('data-k') });
    var top = root.getBoundingClientRect().top + window.pageYOffset - 56;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  });

  $('hpAsk').addEventListener('click', function () { var f = $('hpForm'); f.hidden = !f.hidden; if (!f.hidden) $('hpM').focus(); });
  $('hpForm').addEventListener('submit', function (e) {
    e.preventDefault(); var m = $('hpM').value.trim(); if (m.length < 2) return;
    $('hpForm').hidden = true; $('hpAsk').hidden = true; $('hpDone').hidden = false;
    try { fetch(REQ_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m, page: location.pathname + '?p=' + (st.k || '') }), keepalive: true }).catch(function () {}); } catch (err) {}
    $('hpDone').textContent = 'Thanks! We have noted ' + m + '. We add new phones every week.';
    track('prof_request', { profession: st.k, phone: m });
  });

  var share = $('hpShare');
  if (share) share.addEventListener('click', function (e) {
    e.preventDefault();
    var p = BYK[st.k] || {}, link = location.origin + location.pathname + (st.k ? '?p=' + st.k + '&utm_source=share' : '?utm_source=share');
    var text = (p.name ? p.name + ' phone case' : 'Cases for your profession') + ' from The Hatke';
    track('prof_share', { profession: st.k });
    if (navigator.share) navigator.share({ title: text, text: text, url: link }).catch(function () {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + link), '_blank');
  });

  /* sit just above the site's bottom menu (#HkBottomNav) when it shows */
  var pbTick = false;
  function placeBar() {
    var nav = document.getElementById('HkBottomNav'), h = 0;
    if (nav && getComputedStyle(nav).display !== 'none' && getComputedStyle(nav).visibility !== 'hidden') {
      var r = nav.getBoundingClientRect(); if (r.height && r.top < innerHeight) h = Math.max(0, innerHeight - r.top);
    }
    $('hpBar').style.bottom = h + 'px'; root.style.paddingBottom = (96 + h) + 'px';
  }
  placeBar(); window.addEventListener('resize', placeBar); setTimeout(placeBar, 1200); setTimeout(placeBar, 4000);
  window.addEventListener('scroll', function () { if (pbTick) return; pbTick = true; requestAnimationFrame(function () { pbTick = false; placeBar(); }); }, { passive: true });

  if (st.k) show(st.k, true); else { $('hpIntro').hidden = false; cards(); track('prof_view', { profession: 'all' }); }
  /* warm up the other lists when idle: switching is instant and the cards get prices */
  (window.requestIdleCallback || function (f) { return setTimeout(f, 1500); })(function () {
    Promise.all(PROFS.map(function (p) { return load(p.k); })).then(cards);
  });
})();
