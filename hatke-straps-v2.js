/* The Hatke — watch strap finder (v3, 14 Dec 2026).
   Lives on Shopify Files; mounted by /pages/straps with <div id="hatke-straps-root"></div>.
   Data: the store's own /collections/watch-straps/products.json. Products are tagged
     strap-fit:apple | 19mm | 20mm | 22mm | mi-band | fitbit-air | redmi-watch-move | samsung-watch-ultra
     strap-style:<style>   (optional; derived from the title when missing)
   Apple straps carry Size variants "38/40/41mm" and "42/44/45/46/49mm".
   Order = popularity: the collection's own order when window.HK_STRAPS_RANKED is true,
   or the "sold" numbers in the preview snapshot (?straps_preview=1 + window.HK_STRAPS_PREVIEW).
   Add to cart posts to /cart/add.js and opens the store's own cart drawer (HKCart). */
(function () {
  var COLL = "watch-straps";
  var PREVIEW_URL = window.HK_STRAPS_PREVIEW || "";
  var PREVIEW = !!PREVIEW_URL && /[?&]straps_preview=1/.test(location.search);
  var BIG = "42/44/45/46/49mm", SMALL = "38/40/41mm";
  var SIZES = [38, 40, 41, 42, 44, 45, 46, 49];
  var GROUP = { 38: SMALL, 40: SMALL, 41: SMALL, 44: BIG, 45: BIG, 46: BIG, 49: BIG };
  // 42mm is two different watches: Series 1-3 take the bigger strap, Series 10/11 the smaller.
  var SERIES = [
    { n: "Ultra, Ultra 2, Ultra 3", s: [[49, BIG]] },
    { n: "Series 10, 11", s: [[42, SMALL], [46, BIG]] },
    { n: "Series 7, 8, 9", s: [[41, SMALL], [45, BIG]] },
    { n: "SE, Series 4, 5, 6", s: [[40, SMALL], [44, BIG]] },
    { n: "Series 1, 2, 3", s: [[38, SMALL], [42, BIG]] }
  ];
  var MODELS = { "fitbit-air": "Google Fitbit Air", "samsung-watch-ultra": "Samsung Galaxy Watch Ultra", "redmi-watch-move": "Redmi Watch Move", "mi-band": "Mi Band 5 / 6" };
  var MODEL_KEYS = { "fitbit-air": "google fitbit air", "samsung-watch-ultra": "samsung galaxy watch ultra 7 watch7 47mm 47", "redmi-watch-move": "xiaomi redmi watch move", "mi-band": "xiaomi mi band 5 6 miband" };
  var WIDTHS = ["19mm", "20mm", "22mm"];
  // Watch -> strap width. Only widths we have verified; anything else: measure.
  var LUGS = [
    { b: "Samsung", n: "Galaxy Watch 4 / 5 / 6 / 7 / FE", w: "20mm" },
    { b: "Samsung", n: "Galaxy Watch 5 Pro", w: "20mm" },
    { b: "Samsung", n: "Galaxy Watch 3 (41mm)", w: "20mm" },
    { b: "Samsung", n: "Galaxy Watch 3 (45mm)", w: "22mm" },
    { b: "Samsung", n: "Galaxy Watch Active / Active 2", w: "20mm" },
    { b: "Samsung", n: "Gear S3", w: "22mm" },
    { b: "Amazfit", n: "GTS / GTS 2 / 3 / 4 / Mini", w: "20mm" },
    { b: "Amazfit", n: "Bip U / Bip 3 / Active", w: "20mm" },
    { b: "Amazfit", n: "GTR 47mm / GTR 2 / 3 / 4", w: "22mm" },
    { b: "Amazfit", n: "Bip 5 / Balance", w: "22mm" }
  ];
  var STOP = { strap: 1, straps: 1, band: 1, bands: 1, belt: 1, "for": 1, the: 1, my: 1, watch: 1, smart: 1, smartwatch: 1 };

  // Watch banners on the first screen: tile colour + the product whose photo is shown.
  var BAN = {
    apple: { bg: "#f3e3e8", h: "dark-cherry-unity-braided-solo-loop-strap-for-apple-watch" },
    "fitbit-air": { bg: "#e9e6f5", h: "rainbow-strap-for-google-fitbit-air" },
    samsung: { bg: "#e3eaee", h: "green-silicone-strap-for-smart-watch-20mm" },
    // Galaxy Watch Ultra / "Watch 7 Ultra" 47mm has its own strap connector (Pankaj, 28 Dec 2026)
    "samsung-watch-ultra": { bg: "#efe7dc", h: "ocean-grey-sweat-prood-adjustable-strap-samsung-watch-7-ultra" },
    "redmi-watch-move": { bg: "#e8ecdd", h: "black-plain-silicone-strap-buckle-for-redmi-watch-move" },
    "mi-band": { bg: "#dee8f5", h: "dark-blue-silicone-strap-for-mi-band-5" },
    other: { bg: "#f6e3de", h: "red-silicone-steel-buckle-strap-for-smart-watch-22mm" }
  };
  var DATA = [], RANKED = false, HAS_SOLD = false, IDX = [], host, state = blank();
  function blank() { return { fit: null, size: null, mm: null, w: null, style: null, sort: null }; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function money(n) { return "₹" + Math.round(Number(n)); }
  function tc(s) { return String(s).replace(/-/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function iu(src, w) { return src + (src.indexOf("?") > -1 ? "&" : "?") + "width=" + w; }
  function track(name, p) { try { if (typeof window.gtag === "function") window.gtag("event", name, p || {}); } catch (e) {} }

  // ---------- data ----------
  function styleOf(title, tags) {
    for (var i = 0; i < tags.length; i++) if (tags[i].indexOf("strap-style:") === 0) return tags[i].slice(12).replace(/-+$/, "");
    var t = title.toLowerCase();
    var known = ["magnetic clasp", "braided solo loop", "ocean loop", "stainless steel chain", "hard metal lock", "lining silicone", "dotted silicone", "steel buckle", "nylon", "chain", "silicone"];
    for (var j = 0; j < known.length; j++) if (t.indexOf(known[j]) > -1) return known[j].replace(/ /g, "-");
    return "other";
  }
  function norm(p, i) {
    var tags = (typeof p.tags === "string" ? p.tags.split(/,\s*/) : p.tags || []);
    var fit = null;
    tags.forEach(function (t) { if (t.indexOf("strap-fit:") === 0) fit = t.slice(10); });
    if (!fit) return null;
    return {
      h: p.handle, idx: i, fit: fit, full: p.title, style: styleOf(p.title, tags), sold: Number(p.sold) || 0,
      t: p.title.replace(/ for (Apple Watch|Smart Watch \(\d+mm\)|Mi Band \d?|Google Fitbit Air|Redmi Watch Move)$/i, "").replace(/\s+-\s+Samsung (Galaxy )?Watch( 7)? Ultra$/i, ""),
      img: p.images && p.images[0] ? (p.images[0].src || p.images[0]) : "",
      v: (p.variants || []).map(function (v) {
        return { id: v.id, size: v.option1 || v.title, price: Number(v.price) || 0, cmp: Number(v.compare_at_price) || 0, ok: v.available !== false, sold: v.sold == null ? null : Number(v.sold) || 0 };
      })
    };
  }
  function load() {
    if (PREVIEW) {
      return fetch(PREVIEW_URL, { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) { return { products: j.products || [], ranked: !!j.ranked }; });
    }
    var all = [];
    function page(n) {
      return fetch("/collections/" + COLL + "/products.json?limit=250&page=" + n).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status); return r.json();
      }).then(function (j) {
        all = all.concat(j.products || []);
        return (j.products || []).length === 250 && n < 4 ? page(n + 1) : { products: all, ranked: window.HK_STRAPS_RANKED === true };
      });
    }
    return page(1);
  }
  var CK = "hk_straps3";
  function cached() {
    if (PREVIEW) return null;
    try { var c = JSON.parse(sessionStorage.getItem(CK) || "null"); if (c && Date.now() - c.t < 3e5 && c.d && c.d.length) return c; } catch (e) {}
    return null;
  }

  function vFor(p, size) {
    var i;
    if (p.fit === "apple" && size) { for (i = 0; i < p.v.length; i++) if (p.v[i].size === size) return p.v[i]; return null; }
    for (i = 0; i < p.v.length; i++) if (p.v[i].ok) return p.v[i];
    return p.v[0] || null;
  }
  function rk(p, size) { var v = vFor(p, size); return v && v.sold != null ? v.sold : p.sold; }
  function listFor(fit, size) {
    var l = DATA.filter(function (p) { if (p.fit !== fit) return false; var v = vFor(p, size); return !!(v && v.ok); });
    return l.sort(function (a, b) { return (rk(b, size) - rk(a, size)) || (a.idx - b.idx); });
  }
  function stylesOf(l) {
    var seen = {}, out = [];
    l.forEach(function (p) { if (seen[p.style] == null) { seen[p.style] = out.length; out.push({ s: p.style, n: 0 }); } out[seen[p.style]].n++; });
    return out;
  }
  function watchName(s) {
    if (s.fit === "apple") return "Apple Watch" + (s.mm ? " " + s.mm + "mm" : s.size === BIG ? " 44 to 49mm" : s.size === SMALL ? " 38 to 41mm" : "");
    if (MODELS[s.fit]) return MODELS[s.fit];
    if (s.w != null && LUGS[s.w]) return (LUGS[s.w].b === "Samsung" ? "" : LUGS[s.w].b + " ") + LUGS[s.w].n;
    return s.fit + " strap width";
  }
  function isResults(s) { return !!s.fit && s.fit !== "samsung" && s.fit !== "other" && (s.fit !== "apple" || !!s.size); }

  // ---------- state: each step is a hash so the phone back button walks back ----------
  function clean(o) {
    var fits = { apple: 1, samsung: 1, other: 1 };
    Object.keys(MODELS).forEach(function (k) { fits[k] = 1; });
    WIDTHS.forEach(function (k) { fits[k] = 1; });
    if (!o || !fits[o.fit]) return blank();
    if (o.fit !== "apple" || (o.size !== BIG && o.size !== SMALL)) { o.size = null; o.mm = null; }
    else o.mm = /^\d\d$/.test(String(o.mm || "")) ? String(o.mm) : null;
    o.w = o.w != null && o.w !== "" && LUGS[+o.w] && LUGS[+o.w].w === o.fit ? +o.w : null;
    if (o.sort !== "low" && o.sort !== "high") o.sort = null;
    o.style = o.style || null;
    return o;
  }
  function toHash(s) {
    if (!s.fit) return "";
    var p = [];
    ["fit", "size", "mm", "w", "style", "sort"].forEach(function (k) { if (s[k] != null && s[k] !== "") p.push(k + "=" + encodeURIComponent(s[k])); });
    return "#" + p.join("&");
  }
  function fromHash() {
    var o = blank(), h = (location.hash || "").replace(/^#/, "");
    h.split("&").forEach(function (kv) {
      var i = kv.indexOf("=");
      if (i > 0) { var k = kv.slice(0, i); if (k in o) { try { o[k] = decodeURIComponent(kv.slice(i + 1)); } catch (e) {} } }
    });
    return clean(o);
  }
  function offset() {
    var h = document.querySelector(".header-bar");
    if (h && getComputedStyle(h).position === "fixed") { var b = h.getBoundingClientRect().bottom; if (b > 0 && b < 200) return Math.round(b); }
    return 0;
  }
  function yOf(el) { return el.getBoundingClientRect().top + window.scrollY - offset(); }
  function go(patch, soft) {
    Object.keys(patch).forEach(function (k) { state[k] = patch[k]; });
    try { history[soft ? "replaceState" : "pushState"](null, "", toHash(state) || (location.pathname + location.search)); } catch (e) {}
    render();
    if (!soft) window.scrollTo(0, Math.max(0, yOf(host) - 4));
    else { var t = $("hsTop"); if (t) { var y = yOf(t); if (window.scrollY > y) window.scrollTo(0, Math.max(0, y)); } }
  }
  function saved() {
    try { var s = clean(JSON.parse(localStorage.getItem("hk_watch") || "null")); return isResults(s) ? s : null; } catch (e) { return null; }
  }
  function remember() {
    try { localStorage.setItem("hk_watch", JSON.stringify({ fit: state.fit, size: state.size, mm: state.mm, w: state.w })); } catch (e) {}
  }

  // ---------- watch search ----------
  function toks(s) { return String(s).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }
  function buildIndex() {
    IDX = [];
    function push(t, m, k, goTo) { var n = isResults(goTo) ? listFor(goTo.fit, goTo.size).length : 1; if (n) IDX.push({ t: t, m: m, kt: toks(k), go: goTo, n: isResults(goTo) ? n : 0 }); }
    if (listFor("apple", null).length) push("Apple Watch", "Pick your size", "apple iwatch", { fit: "apple" });
    SERIES.forEach(function (s) { s.s.forEach(function (x) { push("Apple Watch " + s.n, x[0] + "mm", "apple iwatch " + s.n + " " + x[0] + " " + x[0] + "mm", { fit: "apple", size: x[1], mm: String(x[0]) }); }); });
    // Mi Band is not offered on this page (Mihir, 14 Dec 2026): no banner and no search result.
    Object.keys(MODELS).forEach(function (k) { if (k !== "mi-band") push(MODELS[k], "", MODEL_KEYS[k], { fit: k }); });
    LUGS.forEach(function (l, i) { push(l.b + " " + l.n, l.w, l.b + " " + l.n + " " + l.w, { fit: l.w, w: i }); });
    WIDTHS.forEach(function (w) { push(w + " strap width", "", w + " " + parseInt(w, 10) + " width lug", { fit: w }); });
  }
  function search(q) {
    var qt = toks(q).filter(function (t) { return !STOP[t]; });
    if (!qt.length) return null;
    var out = [];
    IDX.forEach(function (e, pos) {
      var score = 0, numOk = true, alphaN = 0, alphaHit = 0;
      qt.forEach(function (t) {
        var isNum = /^\d+(mm)?$/.test(t), hit;
        if (isNum) { var n = t.replace(/mm$/, ""); hit = e.kt.indexOf(n) > -1 || e.kt.indexOf(n + "mm") > -1; if (!hit) numOk = false; }
        else { alphaN++; hit = e.kt.some(function (h) { return t.length < 3 ? h === t : h.indexOf(t) === 0; }); if (hit) alphaHit++; }
        if (hit) score++;
      });
      if (numOk && score > 0 && (alphaN === 0 || alphaHit > 0)) out.push({ e: e, s: score, pos: pos });
    });
    out.sort(function (a, b) { return (b.s - a.s) || (a.pos - b.pos); });
    if (out.length && out[0].s === qt.length) out = out.filter(function (x) { return x.s === qt.length; });
    return out.slice(0, 6).map(function (x) { return x.e; });
  }
  function attrs(g) {
    return ' data-fit="' + esc(g.fit) + '"' + (g.size ? ' data-size="' + esc(g.size) + '"' : "") + (g.mm ? ' data-mm="' + esc(g.mm) + '"' : "") + (g.w != null ? ' data-w="' + g.w + '"' : "");
  }
  function suggest(q) {
    var box = $("hsSug"); if (!box) return;
    var r = search(q);
    if (r === null) { box.innerHTML = ""; return; }
    if (!r.length) {
      box.innerHTML = '<div class="sug"><p>We don’t have “' + esc(q.trim().slice(0, 40)) + '” on our list yet. If you know its strap width, <button class="lnk" data-fit="other">pick by width</button>.</p></div>';
      return;
    }
    box.innerHTML = '<div class="sug">' + r.map(function (e) {
      return "<button" + attrs(e.go) + "><span>" + esc(e.t) + (e.m ? " <i>" + esc(e.m) + "</i>" : "") + "</span><small>" + (e.n ? plural(e.n, "strap", "straps") : "") + "</small></button>";
    }).join("") + "</div>";
  }

  // ---------- screens ----------
  var ICO_SEARCH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
  var ICO_BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ICO_TICK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var PERKS = '<ul class="perks"><li>Free delivery</li><li>Cash on delivery</li><li>10% off on prepaid</li></ul>';
  function back() { return '<button class="back" data-root="1">' + ICO_BACK + "All watches</button>"; }
  // Studio banner photos on Shopify Files (white background, made 14 Dec 2026 in Gemini from
  // the real product photos). If a file is ever removed, the product photo shows instead.
  var BAN_IMG = "https://cdn.shopify.com/s/files/1/0055/3074/6951/files/strap-banner-";
  var BAN_FILE = { apple: "apple-watch", "fitbit-air": "fitbit-air", samsung: "galaxy-watch", "redmi-watch-move": "redmi-watch-move", "mi-band": "mi-band", other: "other-watches" };
  function banner(fit, p) {
    if (!BAN_FILE[fit]) return thumb(p, 600);
    return '<img src="' + BAN_IMG + BAN_FILE[fit] + '.jpg?width=600" alt="" width="600" height="600" loading="eager" decoding="async"' +
      (BAN_ZOOM[fit] ? ' style="transform:scale(' + BAN_ZOOM[fit] + ')"' : "") +
      (p && p.img ? ' data-fb="' + esc(iu(p.img, 600)) + '" onerror="this.onerror=null;this.style.transform=\'none\';this.src=this.getAttribute(\'data-fb\')"' : "") + ">";
  }
  // How much each studio photo is enlarged so the products look the same size across banners.
  var BAN_ZOOM = { "fitbit-air": 1.28, samsung: 1.15, "redmi-watch-move": 1.12, "mi-band": 1.06, other: 1.12 };
  function thumb(p, w) { return p && p.img ? '<img src="' + esc(iu(p.img, w)) + '" alt="" width="' + w + '" height="' + w + '" loading="eager" decoding="async">' : ""; }

  function card(p, i, size, o) {
    var v = o.v || vFor(p, size); if (!v) return "";
    var href = "/products/" + p.h + "?variant=" + v.id;
    var off = v.cmp > v.price ? Math.round((1 - v.price / v.cmp) * 100) : 0;
    var img = p.img ? '<img src="' + esc(iu(p.img, 360)) + '" srcset="' + esc(iu(p.img, 360)) + " 360w, " + esc(iu(p.img, 600)) + ' 600w" sizes="(min-width:960px) 260px, (min-width:620px) 31vw, 46vw" alt="" width="360" height="360" loading="' + (i < 4 ? "eager" : "lazy") + '" decoding="async">' : "";
    return '<div class="p"><a class="im" href="' + esc(href) + '" tabindex="-1" aria-hidden="true">' + img + (o.best ? '<span class="bdg">Bestseller</span>' : "") + "</a>" +
      '<div class="b"><a class="t" href="' + esc(href) + '">' + esc(p.t) + "</a>" + (o.forTxt ? '<span class="for">' + esc(o.forTxt) + "</span>" : "") +
      '<div class="pr">' + money(v.price) + (off ? "<s>" + money(v.cmp) + "</s><em>" + off + "% off</em>" : "") + "</div>" +
      (o.add ? '<button class="add" data-add="' + v.id + '" data-price="' + v.price + '" aria-label="Add ' + esc(p.t) + ' to cart">Add to cart</button>' : "") + "</div></div>";
  }

  function root() {
    var h = '<h1>Watch straps</h1><p class="sub">Tell us your watch and we show only the straps that fit it.</p>' +
      '<label class="srch">' + ICO_SEARCH + '<input id="hsQ" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Search your watch, like Galaxy Watch 6" aria-label="Search your watch"></label><div id="hsSug" aria-live="polite"></div>';
    var s = saved();
    if (s) {
      var sn = listFor(s.fit, s.size).length;
      if (sn) h += '<button class="saved"' + attrs(s) + '><span><small>Your watch</small><b>' + esc(watchName(s)) + '</b></span><span class="go">See ' + plural(sn, "strap", "straps") + "</span></button>";
    }
    var apple = listFor("apple", null), fb = listFor("fitbit-air", null), w20 = listFor("20mm", null), w22 = listFor("22mm", null), w19 = listFor("19mm", null);
    var rm = listFor("redmi-watch-move", null), mi = listFor("mi-band", null), wu = listFor("samsung-watch-ultra", null);
    var tiles = "";
    function kinds(l) { return stylesOf(l).slice(0, 3).map(function (x) { return tc(x.s); }).join(", "); }
    // Banner tile: the chosen white-background photo blends into the tile colour; if that
    // product is gone, the best seller's photo is shown as it is.
    function tile(fit, label, sub, l, big, count) {
      if (!l.length) return;
      var b = BAN[fit], pick = null;
      l.forEach(function (p) { if (p.h === b.h) pick = p; });
      tiles += '<button class="tile' + (big ? " big" : "") + (pick || BAN_FILE[fit] ? " cut" : "") + '" data-fit="' + fit + '" style="--bg:' + b.bg + '"><span class="ph">' + banner(fit, pick || l[0]) + '</span><span class="tx"><span class="tl">' + label + '</span><span class="ts">' + sub + "</span>" + (count ? '<span class="tn">' + plural(l.length, "strap", "straps") + "</span>" : "") + "</span></button>";
    }
    tile("apple", "Apple Watch", "Series 1 to 11, SE and Ultra", apple, true, true);
    tile("fitbit-air", "Google Fitbit Air", kinds(fb), fb, true, true);
    tile("samsung", "Samsung Galaxy Watch", "Watch 4 to 7, FE, Active", w20.concat(w22), false, false);
    tile("samsung-watch-ultra", "Galaxy Watch Ultra", "Watch 7 Ultra, 47mm", wu, false, false);
    tile("redmi-watch-move", "Redmi Watch Move", plural(rm.length, "strap", "straps"), rm, false, false);
    tile("other", "Other watches", "Amazfit and more, by strap width", w22.concat(w20, w19), false, false);
    h += "<h2>Pick your watch</h2><div class=\"tiles\">" + tiles + "</div>";
    if (RANKED) {
      var top = DATA.filter(function (p) { return p.v.some(function (v) { return v.ok; }) && (!HAS_SOLD || p.sold > 0); })
        .sort(function (a, b) { return (b.sold - a.sold) || (a.idx - b.idx); }).slice(0, 8);
      if (top.length > 3) {
        h += '<h2>Bestsellers</h2><div class="rail">' + top.map(function (p, i) {
          var best = null;
          p.v.forEach(function (v) { if (v.ok && (!best || (v.sold || 0) > (best.sold || 0))) best = v; });
          var f = p.fit === "apple" ? "For Apple Watch" : MODELS[p.fit] ? "For " + MODELS[p.fit] : "For " + p.fit + " watches";
          return card(p, i, null, { v: best, forTxt: f });
        }).join("") + "</div>";
      }
    }
    return h + PERKS;
  }
  function apple() {
    var h = back() + '<h2 class="q">What size is your Apple Watch?</h2><p class="hint">Turn the watch over. The size is engraved on the back, like 45MM.</p><div class="mm">';
    SIZES.forEach(function (mm) {
      h += mm === 42 ? '<button data-ask="1" aria-controls="hsAsk" aria-expanded="false"><b>42</b><i>mm</i></button>'
        : '<button data-fit="apple" data-size="' + GROUP[mm] + '" data-mm="' + mm + '"><b>' + mm + "</b><i>" + (mm === 49 ? "mm Ultra" : "mm") + "</i></button>";
    });
    h += '</div><div class="ask" id="hsAsk" hidden><p>Which 42mm watch is it?</p><div><button data-fit="apple" data-size="' + SMALL + '" data-mm="42">Series 10 or 11</button><button data-fit="apple" data-size="' + BIG + '" data-mm="42">Series 1, 2 or 3</button></div></div>';
    h += '<h2>Or pick your model</h2><div class="rows">' + SERIES.map(function (s) {
      return '<div class="row"><span>' + esc(s.n) + "</span>" + s.s.map(function (x) {
        return '<button class="sz" data-fit="apple" data-size="' + x[1] + '" data-mm="' + x[0] + '" aria-label="' + esc(s.n) + " " + x[0] + 'mm">' + x[0] + "mm</button>";
      }).join("") + "</div>";
    }).join("") + "</div>";
    return h;
  }
  function lugRows(filter) {
    return LUGS.map(function (l, i) {
      if (filter && l.b !== filter) return "";
      if (!listFor(l.w, null).length) return "";
      return '<button class="row" data-fit="' + l.w + '" data-w="' + i + '"><span>' + esc((filter ? "" : l.b + " ") + l.n) + "</span><em>" + l.w + "</em></button>";
    }).join("");
  }
  function brand() {
    return back() + '<h2 class="q">Which Galaxy Watch do you have?</h2><div class="rows">' + (listFor("samsung-watch-ultra", null).length ? '<button class="row" data-fit="samsung-watch-ultra"><span>Galaxy Watch Ultra (Watch 7 Ultra)</span><em>47mm</em></button>' : "") + lugRows("Samsung") + "</div>" +
      '<p class="hint after">Not on this list? Measure the gap where the strap joins the watch, then <button class="lnk" data-fit="other">pick by strap width</button>.</p>';
  }
  function widths() {
    var h = back() + '<h2 class="q">Pick your strap width</h2><p class="hint">Width is the gap where the strap joins the watch, in mm. It is often printed on the inside of your current strap.</p><div class="mm w3">';
    WIDTHS.forEach(function (w) {
      var n = listFor(w, null).length;
      if (n) h += '<button data-fit="' + w + '"><b>' + parseInt(w, 10) + "</b><i>mm</i><small>" + plural(n, "strap", "straps") + "</small></button>";
    });
    var rows = lugRows(null);
    return h + "</div>" + (rows ? '<h2>Common watches</h2><div class="rows">' + rows + "</div>" : "");
  }
  function results() {
    var s = state, all = listFor(s.fit, s.size), st = stylesOf(all);
    if (!all.length) return back() + '<div class="note">We have no straps in stock for ' + esc(watchName(s)) + " right now.</div>";
    if (s.style && !st.some(function (x) { return x.s === s.style; })) s.style = null;
    var l = s.style ? all.filter(function (p) { return p.style === s.style; }) : all.slice();
    if (s.sort) l.sort(function (a, b) { var d = vFor(a, s.size).price - vFor(b, s.size).price; return (s.sort === "low" ? d : -d) || (a.idx - b.idx); });
    var best = {};
    if (RANKED) all.slice(0, all.length >= 12 ? 3 : all.length >= 6 ? 2 : 1).forEach(function (p) { if (!HAS_SOLD || rk(p, s.size) >= 5) best[p.h] = 1; });
    var wd = /mm$/.test(s.fit) && s.w != null ? " · " + s.fit + " width" : "";
    var h = '<div class="who"><span class="tick">' + ICO_TICK + '</span><span class="wn"><b>' + esc(watchName(s)) + "</b><small>" + (all.length === 1 ? "1 strap fits" : all.length + " straps fit") + wd + '</small></span><button class="chg" data-root="1" aria-label="Change watch">Change</button></div><div id="hsTop"></div>';
    if (st.length > 1) {
      h += '<div class="bar"><div class="chips" role="group" aria-label="Strap style"><button class="chip' + (s.style ? "" : " on") + '" data-style="" aria-pressed="' + !s.style + '">All<span>' + all.length + "</span></button>" + st.map(function (x) {
        return '<button class="chip' + (s.style === x.s ? " on" : "") + '" data-style="' + esc(x.s) + '" aria-pressed="' + (s.style === x.s) + '">' + esc(tc(x.s)) + "<span>" + x.n + "</span></button>";
      }).join("") + "</div></div>";
    }
    if (l.length > 1) {
      h += '<div class="tools"><label for="hsSort">Sort by</label><select id="hsSort"><option value="">Most popular</option><option value="low"' + (s.sort === "low" ? " selected" : "") + '>Price: low to high</option><option value="high"' + (s.sort === "high" ? " selected" : "") + ">Price: high to low</option></select></div>";
    }
    return h + '<div class="grid' + (l.length < 4 ? " few" : "") + '" id="hsGrid" style="--n:' + Math.min(l.length, 4) + '">' + l.map(function (p, i) { return card(p, i, s.size, { add: true, best: best[p.h] && !s.sort }); }).join("") + "</div>" + PERKS;
  }
  function render() {
    var s = state, html = PREVIEW ? '<div class="pv">Preview. Straps waiting for approval can’t be opened or added to cart yet.</div>' : "";
    if (!s.fit) html += root();
    else if (s.fit === "apple" && !s.size) html += '<div class="narrow">' + apple() + "</div>";
    else if (s.fit === "samsung") html += '<div class="narrow">' + brand() + "</div>";
    else if (s.fit === "other") html += '<div class="narrow">' + widths() + "</div>";
    else html += results();
    $("hsBody").innerHTML = html;
    host.style.setProperty("--top", offset() + "px");
    if (isResults(s) && listFor(s.fit, s.size).length) remember();
  }

  // ---------- add to cart ----------
  var toastT;
  function toast(msg) {
    var t = $("hsToast");
    if (!t) { t = document.createElement("div"); t.id = "hsToast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
    t.textContent = msg; t.className = "on";
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = ""; }, 4200);
  }
  function add(b) {
    if (b.disabled) return;
    var id = Number(b.getAttribute("data-add"));
    b.disabled = true; b.textContent = "Adding…";
    fetch("/cart/add.js", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ items: [{ id: id, quantity: 1 }] }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.description || j.message || "http " + r.status); return j; }); })
      .then(function () {
        b.className = "add done"; b.textContent = "Added to cart";
        track("straps_quick_add", { item_id: String(id), value: Number(b.getAttribute("data-price")) || 0, currency: "INR", strap_fit: state.fit });
        setTimeout(function () { b.disabled = false; b.className = "add"; b.textContent = "Add to cart"; }, 2600);
        try {
          if (window.HKCart && typeof window.HKCart.open === "function") window.HKCart.open();
          else if (typeof window.srShowMiniCartDrawer === "function") window.srShowMiniCartDrawer();
          else location.href = "/cart";
        } catch (e) { location.href = "/cart"; }
      })
      .catch(function (e) {
        b.disabled = false; b.textContent = "Add to cart";
        toast(PREVIEW ? "This strap goes on sale after approval, so it can’t be added yet." : (/sold out|not available|all \d+/i.test(e.message) ? e.message : "Couldn’t add this strap. Check your connection and try again."));
      });
  }

  var CSS = "#hs{--ink:#111;--mut:#666;--line:#e4e4e4;--mist:#f4f4f2;--red:#d93025;--ok:#0b7d59;--top:0px;font-family:Montserrat,system-ui,sans-serif;color:var(--ink);-webkit-text-size-adjust:100%;text-align:left}" +
    "#hs *{box-sizing:border-box;margin:0;padding:0}#hs [hidden]{display:none!important}#hs em,#hs i{font-style:normal!important}" +
    "#hs button,#hs select,#hs input{font:inherit;color:inherit;background:none;border:0;border-radius:0;-webkit-appearance:none;appearance:none;text-transform:none;letter-spacing:0;min-height:0;width:auto;box-shadow:none;line-height:inherit}" +
    "#hs button{cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent}#hs a{color:inherit;text-decoration:none}" +
    "#hs :focus-visible{outline:2px solid var(--ink);outline-offset:2px}" +
    "#hs .wrap{max-width:1100px;margin:0 auto;padding:6px 14px 30px}" +
    "#hs h1{font:600 clamp(28px,8vw,40px)/1.08 Poppins,system-ui,sans-serif;letter-spacing:-.02em;margin:8px 0 6px}" +
    "#hs .sub{font-size:14px;line-height:1.45;color:var(--mut);font-weight:500;max-width:34em;margin-bottom:14px}" +
    "#hs h2{font:600 17px/1.25 Poppins,system-ui,sans-serif;margin:24px 0 10px}#hs h2.q{font-size:21px;line-height:1.2;margin:6px 0 6px}" +
    "#hs .hint{font-size:13px;line-height:1.5;color:var(--mut);font-weight:500;max-width:36em;margin:0 0 14px}#hs .hint.after{margin-top:12px}" +
    "#hs .lnk{display:inline;font-weight:700;color:var(--ink);text-decoration:underline;text-underline-offset:2px;padding:6px 0}" +
    "#hs .pv{background:#fff8d6;border:1px solid #e9cf55;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:600;line-height:1.4;margin-bottom:8px}" +
    "#hs .srch{display:flex;align-items:center;gap:8px;border:1.5px solid var(--ink);border-radius:12px;padding:0 12px;height:50px;background:#fff;cursor:text}#hs .srch svg{flex:0 0 18px}" +
    "#hs .srch input{flex:1;min-width:0;width:100%;height:46px;font-size:16px;font-weight:500;outline:0;padding:0;margin:0}#hs .srch input::placeholder{color:#8a8a8a;opacity:1}" +
    "#hs .sug{border:1px solid var(--line);border-radius:12px;margin-top:6px;overflow:hidden;background:#fff}" +
    "#hs .sug>button{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:48px;padding:10px 12px;font-size:14px;font-weight:600;line-height:1.3;border-bottom:1px solid var(--line)}#hs .sug>button:last-child{border-bottom:0}" +
    "#hs .sug i{font-style:normal;color:var(--red);font-weight:700;white-space:nowrap}#hs .sug small{font-size:12px;color:var(--mut);font-weight:600;white-space:nowrap}#hs .sug p{padding:12px;font-size:13px;line-height:1.5;color:var(--mut);font-weight:500}" +
    "#hs .saved{display:flex;align-items:center;gap:10px;width:100%;margin-top:10px;padding:12px 14px;border-radius:12px;background:var(--ink);color:#fff;min-height:60px}" +
    "#hs .saved b{display:block;font:600 15px/1.25 Poppins,system-ui,sans-serif}#hs .saved small{display:block;font-size:12px;font-weight:500;opacity:.8}#hs .saved .go{margin-left:auto;font-size:13px;font-weight:700;white-space:nowrap;text-decoration:underline;text-underline-offset:3px}" +
    "#hs .tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}" +
    "#hs .tile{display:flex;flex-direction:column;width:100%;border-radius:16px;background:var(--bg,#f4f4f2);overflow:hidden;padding:0}" +
    "#hs .tile .ph{display:block;width:100%;aspect-ratio:4/3;overflow:hidden}#hs .tile.big .ph{aspect-ratio:1/1}#hs .tile img{width:100%!important;height:100%!important;object-fit:cover;display:block;max-width:none}" +
    "#hs .tile.cut img{object-fit:contain;mix-blend-mode:multiply;padding:4% 4% 0}" +
    "#hs .tile .tx{display:block;min-width:0;padding:8px 12px 12px}#hs .tile .tl{display:block;font:600 15px/1.2 Poppins,system-ui,sans-serif}#hs .tile.big .tl{font-size:18px}#hs .tile .ts{display:block;font-size:11.5px;color:#3d3d3d;font-weight:500;line-height:1.35;margin-top:3px}" +
    "#hs .tile .tn{display:inline-block;margin-top:8px;background:var(--ink);color:#fff;border-radius:999px;font-size:11.5px;font-weight:700;line-height:1;padding:6px 10px}" +
    "#hs .tile:active{filter:brightness(.96)}@media(hover:hover){#hs .tile:hover{box-shadow:inset 0 0 0 2px var(--ink)}#hs .mm button:hover,#hs .chip:hover{border-color:var(--ink)}}" +
    "@media(min-width:760px){#hs .tiles{grid-template-columns:repeat(12,minmax(0,1fr))}#hs .tile{grid-column:span 3}#hs .tile.big{grid-column:span 6;flex-direction:row;align-items:center}#hs .tile.big .ph{flex:0 0 44%;width:44%}#hs .tile.big .tl{font-size:24px}#hs .tile.big .ts{font-size:13px}}" +
    "#hs .tiles .tile:last-child:nth-child(odd){grid-column:1/-1;flex-direction:row;align-items:center}#hs .tiles .tile:last-child:nth-child(odd) .ph{flex:0 0 42%;width:42%}" +
    "@media(min-width:760px){#hs .tiles .tile:last-child:nth-child(odd){grid-column:span 3;flex-direction:column;align-items:stretch}#hs .tiles .tile:last-child:nth-child(odd) .ph{flex:none;width:100%}" +
    "#hs .tiles .tile:nth-child(3):nth-last-child(3),#hs .tiles .tile:nth-child(3):nth-last-child(3)~.tile{grid-column:span 4}#hs .tiles .tile:nth-child(3):nth-last-child(2),#hs .tiles .tile:nth-child(3):nth-last-child(2)~.tile{grid-column:span 6}}" +
    "#hs .narrow{max-width:620px;margin:0 auto}#hs .narrow .mm,#hs .narrow .ask,#hs .narrow .rows{max-width:none}" +
    "#hs .back{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 12px 0 0;font-size:13px;font-weight:700}" +
    "#hs .mm{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:520px}#hs .mm.w3{grid-template-columns:repeat(3,minmax(0,1fr))}" +
    "#hs .mm button{border:1.5px solid var(--line);border-radius:14px;background:#fff;padding:13px 4px 11px;text-align:center;min-height:70px}" +
    "#hs .mm b{display:block;font:600 26px/1 Poppins,system-ui,sans-serif;letter-spacing:-.02em}#hs .mm i{display:block;font-style:normal;font-size:11px;font-weight:600;color:var(--mut);margin-top:4px}#hs .mm small{display:block;font-size:11.5px;font-weight:700;color:var(--red);margin-top:4px}" +
    "#hs .mm button.on{border-color:var(--ink);background:var(--ink);color:#fff}#hs .mm button.on i{color:#d6d6d6}" +
    "#hs .ask{max-width:520px;margin-top:10px;border:1.5px solid var(--ink);border-radius:14px;padding:12px}#hs .ask p{font:600 15px/1.3 Poppins,system-ui,sans-serif;margin-bottom:10px}" +
    "#hs .ask div{display:grid;grid-template-columns:1fr 1fr;gap:8px}#hs .ask button{border-radius:10px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:700;padding:6px 8px;text-align:center;min-height:48px}" +
    "#hs .rows{max-width:620px;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff}" +
    "#hs .row{display:flex;align-items:center;gap:8px;width:100%;min-height:56px;padding:6px 12px;border-bottom:1px solid var(--line);font-size:14px;font-weight:600;line-height:1.3}#hs .row:last-child{border-bottom:0}#hs .row>span{flex:1;min-width:0}" +
    "#hs .row .sz{flex:0 0 auto;border:1.5px solid var(--ink);border-radius:999px;padding:0 14px;min-height:44px;font-size:13px;font-weight:700;text-align:center}#hs .row em{font-style:normal;font-size:13px;font-weight:700;color:var(--red);white-space:nowrap}" +
    "#hs .who{display:flex;align-items:center;gap:10px;padding:6px 0 4px}#hs .who .tick{flex:0 0 28px;width:28px;height:28px;border-radius:50%;background:var(--ok);color:#fff;display:flex;align-items:center;justify-content:center}" +
    "#hs .who .wn{flex:1;min-width:0}#hs .who b{display:block;font:600 17px/1.2 Poppins,system-ui,sans-serif}#hs .who small{display:block;font-size:12.5px;color:var(--ok);font-weight:700;margin-top:1px}" +
    "#hs .who .chg{flex:0 0 auto;border:1.5px solid var(--ink);border-radius:999px;padding:0 14px;min-height:44px;font-size:13px;font-weight:700}" +
    "#hs .bar{position:sticky;top:var(--top);z-index:20;background:#fff;margin:0 -14px;border-bottom:1px solid var(--line)}" +
    "#hs .chips{display:flex;gap:6px;overflow-x:auto;padding:8px 14px;scrollbar-width:none;-webkit-overflow-scrolling:touch}#hs .chips::-webkit-scrollbar{display:none}" +
    "#hs .chip{flex:0 0 auto;border:1px solid var(--line);border-radius:999px;background:#fff;padding:0 14px;min-height:40px;font-size:13px;font-weight:600;white-space:nowrap}#hs .chip span{color:var(--mut);font-weight:500;margin-left:5px}" +
    "#hs .chip.on{background:var(--ink);border-color:var(--ink);color:#fff}#hs .chip.on span{color:#cfcfcf}" +
    "#hs .tools{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin:10px 0}#hs .tools label{font-size:13px;font-weight:600;color:var(--mut)}" +
    "#hs .tools select{border:1px solid var(--line);border-radius:999px;height:40px;padding:0 32px 0 14px;font-size:16px;font-weight:600;background:#fff url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23111' stroke-width='1.6'/%3E%3C/svg%3E\") no-repeat right 13px center;cursor:pointer}" +
    "#hs .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}#hs .tools+.grid{margin-top:0}@media(min-width:620px){#hs .grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(min-width:960px){#hs .grid{grid-template-columns:repeat(4,minmax(0,260px));justify-content:center}#hs .grid.few{grid-template-columns:repeat(var(--n),260px)}}" +
    "#hs .p{position:relative;display:flex;flex-direction:column;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff}" +
    "#hs .p .im{position:relative;display:block;width:100%;padding-top:100%;background:var(--mist);overflow:hidden}#hs .p .im img{position:absolute;top:0;left:0;width:100%!important;height:100%!important;object-fit:cover;display:block;max-width:none}" +
    "#hs .bdg{position:absolute;left:8px;top:8px;background:var(--ink);color:#fff;font-size:11px;font-weight:700;line-height:1;padding:6px 9px;border-radius:999px}" +
    "#hs .p .b{display:flex;flex-direction:column;gap:6px;padding:10px;flex:1}" +
    "#hs .p .t{font:500 13.5px/1.3 Poppins,system-ui,sans-serif;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.6em}" +
    "#hs .p .for{font-size:11.5px;font-weight:600;color:var(--mut)}" +
    "#hs .p .pr{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 6px;font-size:15px;font-weight:800}#hs .p .pr s{font-size:12px;color:var(--mut);font-weight:500}#hs .p .pr em{font-style:normal;font-size:12px;font-weight:700;color:var(--red)}" +
    "#hs .add{margin-top:auto;width:100%;min-height:44px;border-radius:10px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:700;text-align:center;padding:0 6px}#hs .add:disabled{opacity:.75;cursor:default}#hs .add.done{background:var(--ok);opacity:1}" +
    "#hs .rail{display:flex;gap:10px;overflow-x:auto;margin:0 -14px;padding:0 14px 4px;scroll-snap-type:x proximity;scroll-padding-left:14px;scrollbar-width:none;-webkit-overflow-scrolling:touch}#hs .rail::-webkit-scrollbar{display:none}" +
    "#hs .rail .p{flex:0 0 44%;max-width:210px;scroll-snap-align:start}" +
    "#hs .perks{list-style:none;display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:24px;padding-top:14px;border-top:1px solid var(--line);font-size:12.5px;font-weight:600}#hs .perks li{display:flex;align-items:center;gap:7px;list-style:none}#hs .perks li:before{content:\"\";width:6px;height:6px;border-radius:50%;background:var(--ok)}" +
    "#hs .note{border:1px dashed #cfcfcf;border-radius:12px;padding:22px 16px;text-align:center;color:var(--mut);font-size:14px;font-weight:500;line-height:1.6}" +
    "#hs .skg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}#hs .sk{border-radius:14px;background:var(--mist);padding-top:120%}" +
    "#hsToast{position:fixed;left:12px;right:84px;bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:997;max-width:420px;background:#111;color:#fff;font:600 13px/1.4 Montserrat,system-ui,sans-serif;padding:12px 14px;border-radius:12px;opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .2s,transform .2s}#hsToast.on{opacity:1;transform:none}" +
    "@media(prefers-reduced-motion:reduce){#hsToast{transition:none}}";

  function ready(d, ranked) {
    DATA = d; RANKED = !!ranked;
    HAS_SOLD = DATA.some(function (p) { return p.sold > 0; });
    buildIndex();
    state = fromHash();
    render();
    try {
      var n = performance.getEntriesByType("navigation")[0];
      if (n && n.type === "back_forward") {
        var y = JSON.parse(sessionStorage.getItem("hk_straps_y") || "null");
        if (y && y.h === location.hash) setTimeout(function () { window.scrollTo(0, y.y); }, 0);
      }
    } catch (e) {}
  }
  function start() {
    host = document.getElementById("hatke-straps-root");
    if (!host) return;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    host.id = "hs";
    try { document.querySelectorAll(".section-header h1, h1.section-header__title").forEach(function (h) { if (!h.closest("#hs")) h.style.display = "none"; }); } catch (e) {}
    host.innerHTML = '<div class="wrap"><div id="hsBody"><h1>Watch straps</h1><p class="sub">Tell us your watch and we show only the straps that fit it.</p><div class="skg" aria-hidden="true"><div class="sk"></div><div class="sk"></div></div></div></div>';

    host.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-add],[data-ask],[data-style],[data-root],[data-fit]") : null;
      if (!b || !host.contains(b)) return;
      if (b.hasAttribute("data-add")) { ev.preventDefault(); add(b); return; }
      if (b.hasAttribute("data-ask")) { var a = $("hsAsk"); if (a) { a.hidden = false; b.className = "on"; b.setAttribute("aria-expanded", "true"); var f = a.querySelector("button"); if (f) f.focus({ preventScroll: true }); } return; }
      if (b.hasAttribute("data-style")) { go({ style: b.getAttribute("data-style") || null }, true); track("straps_filter", { strap_style: state.style || "all" }); return; }
      if (b.hasAttribute("data-root")) { go(blank()); return; }
      var w = b.getAttribute("data-w");
      go({ fit: b.getAttribute("data-fit"), size: b.getAttribute("data-size") || null, mm: b.getAttribute("data-mm") || null, w: w == null || w === "" ? null : +w, style: null, sort: null });
      if (isResults(state)) track("straps_pick", { strap_fit: state.fit, strap_size: state.mm || "" });
    });
    host.addEventListener("input", function (ev) { if (ev.target && ev.target.id === "hsQ") suggest(ev.target.value); });
    host.addEventListener("change", function (ev) { if (ev.target && ev.target.id === "hsSort") go({ sort: ev.target.value || null }, true); });
    window.addEventListener("popstate", function () { if (DATA.length) { state = fromHash(); render(); } });
    window.addEventListener("resize", function () { host.style.setProperty("--top", offset() + "px"); });
    window.addEventListener("pagehide", function () { try { sessionStorage.setItem("hk_straps_y", JSON.stringify({ h: location.hash, y: window.scrollY })); } catch (e) {} });

    var c = cached();
    if (c) { ready(c.d, c.r); return; }
    load().then(function (res) {
      var d = res.products.map(norm).filter(Boolean);
      if (!d.length) throw new Error("no straps");
      if (!PREVIEW) { try { sessionStorage.setItem(CK, JSON.stringify({ t: Date.now(), d: d, r: res.ranked })); } catch (e) {} }
      ready(d, res.ranked);
    }).catch(function (e) {
      $("hsBody").innerHTML = '<div class="note">Couldn’t load the straps. Check your connection and refresh the page.</div>';
      if (window.console) console.warn("[straps]", e && e.message);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
