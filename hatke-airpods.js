/* The Hatke — AirPods case finder (v2, 14 Dec 2026).
   Lives on Shopify Files; mounted by a page with <div id="hatke-airpods-root"></div>.
   Data: the store's own model collections (/collections/<handle>/products.json). Those
   collections are sorted best-selling, so their order is the popularity order.
   Only products with "Case" in the title are shown (the collections also hold chargers).
   "Other earbuds" lists the earbud pouches by handle.
   Order of the model tiles: window.HK_AIRPODS_ORDER = ["4","pro-3",...] overrides the default.
   Add to cart posts to /cart/add.js and opens the store's own cart drawer (HKCart). */
(function () {
  var MODELS = [
    { k: "pro-3", n: "AirPods Pro 3", c: "apple-airpods-pro-3", bg: "#e9e6f5" },
    { k: "5", n: "AirPods 5", c: "apple-airpods-5", bg: "#f3e3e8" },
    { k: "4", n: "AirPods 4", c: "apple-airpods-4", bg: "#e3eaee" },
    { k: "pro-2", n: "AirPods Pro 2", c: "apple-airpods-pro-2", bg: "#e8ecdd" },
    { k: "pro", n: "AirPods Pro", note: "1st generation", c: "apple-airpods-pro", bg: "#f6e3de" },
    { k: "3", n: "AirPods 3", c: "apple-airpods-3", bg: "#dee8f5" },
    { k: "1-2", n: "AirPods 1 / 2", c: "apple-airpods-1-2", bg: "#f1ead9" },
    { k: "other", n: "Other earbuds", note: "Leather pouch", p: ["pouch-brown-leather-for-bluetooh-buds", "black-premium-bluetooth-earbuds-cover-pouch"], bg: "#ececea" }
  ];
  (function () {
    var o = window.HK_AIRPODS_ORDER;
    if (!o || !o.length) return;
    MODELS.sort(function (a, b) {
      var x = o.indexOf(a.k), y = o.indexOf(b.k);
      return (x < 0 ? 99 : x) - (y < 0 ? 99 : y);
    });
  })();
  var BYK = {}; MODELS.forEach(function (m) { BYK[m.k] = m; });
  var STYLES = { "eggshell-buffer": "Eggshell Buffer", leather: "Leather", "carbon-fiber": "Carbon Fiber", transparent: "Transparent", silicone: "Silicone", pouch: "Pouch", other: "Other" };

  var DATA = {}, LOADED = false, host, state = blank();
  function blank() { return { m: null, style: null, sort: null }; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function money(n) { return "₹" + Math.round(Number(n)); }
  function iu(src, w) { return src + (src.indexOf("?") > -1 ? "&" : "?") + "width=" + w; }
  function track(name, p) { try { if (typeof window.gtag === "function") window.gtag("event", name, p || {}); } catch (e) {} }
  function unit(k, n) { return n + " " + (k === "other" ? (n === 1 ? "pouch" : "pouches") : (n === 1 ? "case" : "cases")); }

  // ---------- data ----------
  function styleOf(t) {
    t = t.toLowerCase();
    if (t.indexOf("pouch") > -1) return "pouch";
    if (t.indexOf("eggshell") > -1) return "eggshell-buffer";
    if (t.indexOf("leather") > -1) return "leather";
    if (t.indexOf("carbon") > -1 || t.indexOf("skull") > -1) return "carbon-fiber";
    if (t.indexOf("transparent") > -1) return "transparent";
    if (t.indexOf("silicone") > -1) return "silicone";
    return "other";
  }
  function shortT(t) { return String(t).replace(/\s+for\s+apple\s+airpods.*$/i, "").replace(/\bdesign\s+/i, "").replace(/\s+/g, " ").trim(); }
  function src(x) { var s = x && (x.src || x); s = typeof s === "string" ? s : ""; return s.indexOf("//") === 0 ? "https:" + s : s; }
  // cents: true for /products/<handle>.js (prices in paise), false for products.json (rupee strings)
  function norm(p, i, k, cents) {
    var img = p.images && p.images.length ? src(p.images[0]) : src(p.featured_image);
    var v = (p.variants || []).map(function (x) {
      var pr = Number(x.price) || 0, cp = Number(x.compare_at_price) || 0;
      return { id: x.id, price: cents ? pr / 100 : pr, cmp: cents ? cp / 100 : cp, ok: x.available !== false };
    });
    return { h: p.handle, k: k, idx: i, full: p.title, t: shortT(p.title), style: styleOf(p.title), img: img, v: v };
  }
  function getJSON(u) { return fetch(u, { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); }); }
  function loadModel(m) {
    if (m.p) {
      return Promise.all(m.p.map(function (h) { return getJSON("/products/" + h + ".js").catch(function () { return null; }); }))
        .then(function (a) { return a.filter(Boolean).map(function (p, i) { return norm(p, i, m.k, true); }); });
    }
    return getJSON("/collections/" + m.c + "/products.json?limit=250").then(function (j) {
      return (j.products || []).filter(function (p) { return /\bcase\b/i.test(p.title) && !/charger|cable|adapter/i.test(p.title); })
        .map(function (p, i) { return norm(p, i, m.k, false); });
    }).catch(function () { return []; });
  }
  function load() {
    return Promise.all(MODELS.map(loadModel)).then(function (a) {
      var d = {}, n = 0;
      MODELS.forEach(function (m, i) { d[m.k] = a[i]; n += a[i].length; });
      if (!n) throw new Error("no cases");
      return d;
    });
  }
  var CK = "hk_airpods1";
  function cached() {
    try { var c = JSON.parse(sessionStorage.getItem(CK) || "null"); if (c && Date.now() - c.t < 3e5 && c.d) return c.d; } catch (e) {}
    return null;
  }
  function vOf(p) { for (var i = 0; i < p.v.length; i++) if (p.v[i].ok) return p.v[i]; return null; }
  function listFor(k) { return (DATA[k] || []).filter(function (p) { return !!vOf(p); }); }
  function stylesOf(l) {
    var seen = {}, out = [];
    l.forEach(function (p) { if (seen[p.style] == null) { seen[p.style] = out.length; out.push({ s: p.style, n: 0 }); } out[seen[p.style]].n++; });
    return out;
  }
  function fromPrice(l) { var m = 0; l.forEach(function (p) { var v = vOf(p); if (v && (!m || v.price < m)) m = v.price; }); return m; }

  // ---------- state: each step is a hash so the phone back button walks back ----------
  function clean(o) {
    if (!o || !BYK[o.m]) return blank();
    if (o.sort !== "low" && o.sort !== "high") o.sort = null;
    o.style = STYLES[o.style] ? o.style : null;
    return o;
  }
  function toHash(s) {
    if (!s.m) return "";
    var p = ["m=" + encodeURIComponent(s.m)];
    if (s.style) p.push("style=" + encodeURIComponent(s.style));
    if (s.sort) p.push("sort=" + s.sort);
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
    else { var t = $("haTop"); if (t) { var y = yOf(t); if (window.scrollY > y) window.scrollTo(0, Math.max(0, y)); } }
  }
  function saved() { try { var k = localStorage.getItem("hk_airpods"); return BYK[k] && k !== "other" ? k : null; } catch (e) { return null; } }
  function remember() { try { if (state.m && state.m !== "other") localStorage.setItem("hk_airpods", state.m); } catch (e) {} }

  // ---------- screens ----------
  var ICO_BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ICO_TICK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var PERKS = '<ul class="perks"><li>Free delivery</li><li>Cash on delivery</li><li>10% off on prepaid</li></ul>';
  var HEAD = '<h1>AirPods cases</h1><p class="sub">Pick your AirPods and see only the cases that fit them.</p>';
  var HELP = '<details class="help"><summary>Not sure which AirPods you have?</summary><p>Open the lid of your AirPods case near your iPhone, then open <b>Settings</b>. Tap the name of your AirPods at the top (or go to <b>Bluetooth</b> and tap the <b>i</b> button next to them). The model name is shown there.</p></details>';

  function card(p, i, o) {
    var v = vOf(p); if (!v) return "";
    var href = "/products/" + p.h;
    var off = v.cmp > v.price ? Math.round((1 - v.price / v.cmp) * 100) : 0;
    var img = p.img ? '<img src="' + esc(iu(p.img, 360)) + '" srcset="' + esc(iu(p.img, 360)) + " 360w, " + esc(iu(p.img, 600)) + ' 600w" sizes="(min-width:960px) 260px, (min-width:620px) 31vw, 46vw" alt="" width="360" height="360" loading="' + (i < 4 ? "eager" : "lazy") + '" decoding="async">' : "";
    return '<div class="p"><a class="im" href="' + esc(href) + '" tabindex="-1" aria-hidden="true">' + img + (o.best ? '<span class="bdg">Bestseller</span>' : "") + "</a>" +
      '<div class="b"><a class="t" href="' + esc(href) + '">' + esc(p.t) + "</a>" + (o.forTxt ? '<span class="for">' + esc(o.forTxt) + "</span>" : "") +
      '<div class="pr">' + money(v.price) + (off ? "<s>" + money(v.cmp) + "</s><em>" + off + "% off</em>" : "") + "</div>" +
      '<button class="add" data-add="' + v.id + '" data-price="' + v.price + '" data-k="' + esc(p.k) + '" aria-label="Add ' + esc(p.t) + (o.forTxt ? " " + esc(o.forTxt) : "") + ' to cart">Add to cart</button></div></div>';
  }

  function root() {
    var h = HEAD, s = saved();
    if (s) {
      var sn = listFor(s).length;
      if (sn) h += '<button class="saved" data-m="' + s + '"><span><small>Your AirPods</small><b>' + esc(BYK[s].n) + '</b></span><span class="go">See ' + unit(s, sn) + "</span></button>";
    }
    var tiles = "", shown = 0, usedT = {};
    // The tile shows the model's best seller, skipping a design already shown on an earlier tile.
    function pick(l) { for (var i = 0; i < l.length; i++) if (l[i].img && !usedT[l[i].t]) { usedT[l[i].t] = 1; return l[i]; } return l[0]; }
    MODELS.forEach(function (m) {
      var l = listFor(m.k); if (!l.length) return;
      var ph = pick(l);
      var big = shown < 2 && m.k !== "other"; shown++;
      var sub = (m.note ? m.note + " · " : "") + "From " + money(fromPrice(l));
      tiles += '<button class="tile' + (big ? " big" : "") + '" data-m="' + m.k + '" style="--bg:' + m.bg + '"><span class="ph">' +
        (ph.img ? '<img src="' + esc(iu(ph.img, 600)) + '" alt="" width="600" height="600" loading="eager" decoding="async">' : "") +
        '</span><span class="tx"><span class="tl">' + esc(m.n) + '</span><span class="ts">' + esc(sub) + '</span><span class="tn">' + unit(m.k, l.length) + "</span></span></button>";
    });
    h += "<h2>Pick your AirPods</h2><div class=\"tiles\">" + tiles + "</div>" + HELP;
    // Bestsellers: the top seller of each model, then the runner-up of the first three.
    // A design is shown once, for the model where it ranks highest.
    var top = [], seenT = {}, seenH = {};
    function take(m) {
      if (m.k === "other" || top.length >= 8) return;
      var l = listFor(m.k);
      for (var i = 0; i < l.length; i++) if (!seenT[l[i].t] && !seenH[l[i].h]) { seenT[l[i].t] = 1; seenH[l[i].h] = 1; top.push(l[i]); return; }
    }
    MODELS.forEach(take); MODELS.slice(0, 3).forEach(take);
    if (top.length > 3) h += '<h2>Bestsellers</h2><div class="rail">' + top.map(function (p, i) { return card(p, i, { forTxt: "For " + BYK[p.k].n }); }).join("") + "</div>";
    return h + PERKS;
  }
  function results() {
    var s = state, m = BYK[s.m], all = listFor(s.m), st = stylesOf(all);
    var back = '<button class="back" data-root="1">' + ICO_BACK + "All AirPods</button>";
    if (!all.length) return back + '<div class="note">We have nothing in stock for ' + esc(m.n) + " right now.</div>";
    if (s.style && !st.some(function (x) { return x.s === s.style; })) s.style = null;
    var l = s.style ? all.filter(function (p) { return p.style === s.style; }) : all.slice();
    if (s.sort) l.sort(function (a, b) { var d = vOf(a).price - vOf(b).price; return (s.sort === "low" ? d : -d) || (a.idx - b.idx); });
    var best = {};
    all.slice(0, all.length >= 12 ? 3 : all.length >= 6 ? 2 : 1).forEach(function (p) { best[p.h] = 1; });
    var fits = s.m === "other" ? unit("other", all.length) : (all.length === 1 ? "1 case fits" : all.length + " cases fit");
    var h = '<div class="who"><span class="tick">' + ICO_TICK + '</span><span class="wn"><b>' + esc(m.n) + "</b><small>" + fits + '</small></span><button class="chg" data-root="1" aria-label="Change AirPods model">Change</button></div><div id="haTop"></div>';
    if (st.length > 1) {
      h += '<div class="bar"><div class="chips" role="group" aria-label="Case style"><button class="chip' + (s.style ? "" : " on") + '" data-style="" aria-pressed="' + !s.style + '">All<span>' + all.length + "</span></button>" + st.map(function (x) {
        return '<button class="chip' + (s.style === x.s ? " on" : "") + '" data-style="' + esc(x.s) + '" aria-pressed="' + (s.style === x.s) + '">' + esc(STYLES[x.s] || x.s) + "<span>" + x.n + "</span></button>";
      }).join("") + "</div></div>";
    }
    if (l.length > 1) {
      h += '<div class="tools"><label for="haSort">Sort by</label><select id="haSort"><option value="">Most popular</option><option value="low"' + (s.sort === "low" ? " selected" : "") + '>Price: low to high</option><option value="high"' + (s.sort === "high" ? " selected" : "") + ">Price: high to low</option></select></div>";
    }
    return h + '<div class="grid' + (l.length < 4 ? " few" : "") + '" id="haGrid" style="--n:' + l.length + '">' + l.map(function (p, i) { return card(p, i, { best: best[p.h] && !s.sort && s.m !== "other" }); }).join("") + "</div>" + PERKS;
  }
  function render() {
    $("haBody").innerHTML = state.m ? results() : root();
    host.style.setProperty("--top", offset() + "px");
    if (state.m && listFor(state.m).length) remember();
  }

  // ---------- add to cart ----------
  var toastT;
  function toast(msg) {
    var t = $("haToast");
    if (!t) { t = document.createElement("div"); t.id = "haToast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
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
        track("airpods_quick_add", { item_id: String(id), value: Number(b.getAttribute("data-price")) || 0, currency: "INR", airpods_model: b.getAttribute("data-k") || "" });
        setTimeout(function () { b.disabled = false; b.className = "add"; b.textContent = "Add to cart"; }, 2600);
        try {
          if (window.HKCart && typeof window.HKCart.open === "function") window.HKCart.open();
          else if (typeof window.srShowMiniCartDrawer === "function") window.srShowMiniCartDrawer();
          else location.href = "/cart";
        } catch (e) { location.href = "/cart"; }
      })
      .catch(function (e) {
        b.disabled = false; b.textContent = "Add to cart";
        toast(/sold out|not available|all \d+/i.test(e.message) ? e.message : "Couldn’t add this to your cart. Check your connection and try again.");
      });
  }

  var CSS = "#ha{--ink:#111;--mut:#666;--line:#e4e4e4;--mist:#f4f4f2;--red:#d93025;--ok:#0b7d59;--top:0px;font-family:Montserrat,system-ui,sans-serif;color:var(--ink);-webkit-text-size-adjust:100%;text-align:left}" +
    "#ha *{box-sizing:border-box;margin:0;padding:0}#ha [hidden]{display:none!important}#ha em,#ha i{font-style:normal!important}" +
    "#ha button,#ha select{font:inherit;color:inherit;background:none;border:0;border-radius:0;-webkit-appearance:none;appearance:none;text-transform:none;letter-spacing:0;min-height:0;width:auto;box-shadow:none;line-height:inherit}" +
    "#ha button{cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent}#ha a{color:inherit;text-decoration:none}" +
    "#ha :focus-visible{outline:2px solid var(--ink);outline-offset:2px}" +
    "#ha .wrap{max-width:1100px;margin:0 auto;padding:6px 14px 30px}" +
    "#ha h1{font:600 clamp(28px,8vw,40px)/1.08 Poppins,system-ui,sans-serif;letter-spacing:-.02em;margin:8px 0 6px}" +
    "#ha .sub{font-size:14px;line-height:1.45;color:var(--mut);font-weight:500;max-width:34em;margin-bottom:6px}" +
    "#ha h2{font:600 17px/1.25 Poppins,system-ui,sans-serif;margin:22px 0 10px}" +
    "#ha .saved{display:flex;align-items:center;gap:10px;width:100%;margin-top:10px;padding:12px 14px;border-radius:12px;background:var(--ink);color:#fff;min-height:60px}" +
    "#ha .saved b{display:block;font:600 15px/1.25 Poppins,system-ui,sans-serif}#ha .saved small{display:block;font-size:12px;font-weight:500;opacity:.8}#ha .saved .go{margin-left:auto;font-size:13px;font-weight:700;white-space:nowrap;text-decoration:underline;text-underline-offset:3px}" +
    "#ha .tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}" +
    "#ha .tile{display:flex;flex-direction:column;width:100%;border-radius:16px;background:var(--bg,#f4f4f2);overflow:hidden;padding:0}" +
    "#ha .tile .ph{display:block;width:100%;aspect-ratio:4/3;overflow:hidden}#ha .tile.big .ph{aspect-ratio:1/1}" +
    "#ha .tile img{width:100%!important;height:100%!important;object-fit:cover;display:block;max-width:none}" +
    "#ha .tile .tx{display:block;min-width:0;padding:8px 12px 12px}#ha .tile .tl{display:block;font:600 15px/1.2 Poppins,system-ui,sans-serif}#ha .tile.big .tl{font-size:18px}#ha .tile .ts{display:block;font-size:11.5px;color:#3d3d3d;font-weight:500;line-height:1.35;margin-top:3px}" +
    "#ha .tile .tn{display:inline-block;margin-top:8px;background:var(--ink);color:#fff;border-radius:999px;font-size:11.5px;font-weight:700;line-height:1;padding:6px 10px}" +
    "#ha .tile:active{filter:brightness(.96)}@media(hover:hover){#ha .tile:hover{box-shadow:inset 0 0 0 2px var(--ink)}#ha .chip:hover{border-color:var(--ink)}}" +
    "@media(max-width:759px){#ha .tiles>.tile:last-child:nth-child(odd){grid-column:1/-1;flex-direction:row;align-items:center}#ha .tiles>.tile:last-child:nth-child(odd) .ph{flex:0 0 38%;width:38%;aspect-ratio:1/1}}" +
    "@media(min-width:760px){#ha .tiles{grid-template-columns:repeat(12,minmax(0,1fr))}#ha .tile{grid-column:span 4}#ha .tile.big{grid-column:span 6;flex-direction:row;align-items:center}#ha .tile.big .ph{flex:0 0 40%;width:40%}#ha .tile.big .tl{font-size:24px}#ha .tile.big .ts{font-size:13px}" +
    "#ha .tile:not(.big){flex-direction:row;align-items:center}#ha .tile:not(.big) .ph{flex:0 0 40%;width:40%;aspect-ratio:1/1}#ha .tile:not(.big) .tl{font-size:18px}}" +
    "#ha .help{margin-top:12px;border:1px solid var(--line);border-radius:12px;background:#fff}#ha .help summary{list-style:none;cursor:pointer;min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 14px;font-size:14px;font-weight:700}#ha .help summary::-webkit-details-marker{display:none}" +
    "#ha .help summary:after{content:\"+\";font:500 22px/1 Poppins,system-ui,sans-serif}#ha .help[open] summary:after{content:\"–\"}#ha .help p{padding:0 14px 14px;font-size:13.5px;line-height:1.55;color:#3d3d3d;font-weight:500;max-width:46em}#ha .help b{font-weight:700;color:var(--ink)}" +
    "#ha .back{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 12px 0 0;font-size:13px;font-weight:700}" +
    "#ha .who{display:flex;align-items:center;gap:10px;padding:6px 0 4px}#ha .who .tick{flex:0 0 28px;width:28px;height:28px;border-radius:50%;background:var(--ok);color:#fff;display:flex;align-items:center;justify-content:center}" +
    "#ha .who .wn{flex:1;min-width:0}#ha .who b{display:block;font:600 19px/1.2 Poppins,system-ui,sans-serif}#ha .who small{display:block;font-size:12.5px;color:var(--ok);font-weight:700;margin-top:1px}" +
    "#ha .who .chg{flex:0 0 auto;border:1.5px solid var(--ink);border-radius:999px;padding:0 14px;min-height:44px;font-size:13px;font-weight:700}" +
    "#ha .bar{position:sticky;top:var(--top);z-index:20;background:#fff;margin:0 -14px;border-bottom:1px solid var(--line)}" +
    "#ha .chips{display:flex;gap:6px;overflow-x:auto;padding:8px 14px;scrollbar-width:none;-webkit-overflow-scrolling:touch}#ha .chips::-webkit-scrollbar{display:none}" +
    "#ha .chip{flex:0 0 auto;border:1px solid var(--line);border-radius:999px;background:#fff;padding:0 14px;min-height:40px;font-size:13px;font-weight:600;white-space:nowrap}#ha .chip span{color:var(--mut);font-weight:500;margin-left:5px}" +
    "#ha .chip.on{background:var(--ink);border-color:var(--ink);color:#fff}#ha .chip.on span{color:#cfcfcf}" +
    "#ha .tools{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin:10px 0}#ha .tools label{font-size:13px;font-weight:600;color:var(--mut)}" +
    "#ha .tools select{border:1px solid var(--line);border-radius:999px;height:40px;padding:0 32px 0 14px;font-size:16px;font-weight:600;background:#fff url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23111' stroke-width='1.6'/%3E%3C/svg%3E\") no-repeat right 13px center;cursor:pointer}" +
    "#ha .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}#ha .tools+.grid{margin-top:0}" +
    "@media(min-width:620px){#ha .grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(min-width:960px){#ha .grid{grid-template-columns:repeat(4,minmax(0,1fr))}#ha .grid.few{grid-template-columns:repeat(var(--n),260px);justify-content:center}}" +
    "#ha .p{position:relative;display:flex;flex-direction:column;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff}" +
    "#ha .p .im{position:relative;display:block;width:100%;padding-top:100%;background:var(--mist);overflow:hidden}#ha .p .im img{position:absolute;top:0;left:0;width:100%!important;height:100%!important;object-fit:cover;display:block;max-width:none}" +
    "#ha .bdg{position:absolute;left:8px;top:8px;background:var(--ink);color:#fff;font-size:11px;font-weight:700;line-height:1;padding:6px 9px;border-radius:999px}" +
    "#ha .p .b{display:flex;flex-direction:column;gap:6px;padding:10px;flex:1}" +
    "#ha .p .t{font:500 13.5px/1.3 Poppins,system-ui,sans-serif;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.6em}" +
    "#ha .p .for{font-size:11.5px;font-weight:700;color:var(--ok)}" +
    "#ha .p .pr{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 6px;font-size:15px;font-weight:800}#ha .p .pr s{font-size:12px;color:var(--mut);font-weight:500}#ha .p .pr em{font-size:12px;font-weight:700;color:var(--red)}" +
    "#ha .add{margin-top:auto;width:100%;min-height:44px;border-radius:10px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:700;text-align:center;padding:0 6px}#ha .add:disabled{opacity:.75;cursor:default}#ha .add.done{background:var(--ok);opacity:1}" +
    "#ha .rail{display:flex;gap:10px;overflow-x:auto;margin:0 -14px;padding:0 14px 4px;scroll-snap-type:x proximity;scroll-padding-left:14px;scrollbar-width:none;-webkit-overflow-scrolling:touch}#ha .rail::-webkit-scrollbar{display:none}" +
    "#ha .rail .p{flex:0 0 46%;max-width:220px;scroll-snap-align:start}" +
    "@media(min-width:960px){#ha .rail{flex-wrap:wrap;overflow:visible;margin:0;padding:0}#ha .rail .p{flex:0 0 calc(25% - 7.5px);max-width:none}}" +
    "#ha .perks{list-style:none;display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:24px;padding-top:14px;border-top:1px solid var(--line);font-size:12.5px;font-weight:600}#ha .perks li{display:flex;align-items:center;gap:7px;list-style:none}#ha .perks li:before{content:\"\";width:6px;height:6px;border-radius:50%;background:var(--ok)}" +
    "#ha .note{border:1px dashed #cfcfcf;border-radius:12px;padding:22px 16px;text-align:center;color:var(--mut);font-size:14px;font-weight:500;line-height:1.6}" +
    "#ha .skg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}#ha .sk{border-radius:16px;background:var(--mist);padding-top:120%}" +
    "#haToast{position:fixed;left:12px;right:84px;bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:997;max-width:420px;background:#111;color:#fff;font:600 13px/1.4 Montserrat,system-ui,sans-serif;padding:12px 14px;border-radius:12px;opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .2s,transform .2s}#haToast.on{opacity:1;transform:none}" +
    "@media(prefers-reduced-motion:reduce){#haToast{transition:none}}";

  function ready(d) {
    DATA = d; LOADED = true;
    state = fromHash();
    render();
    try {
      var n = performance.getEntriesByType("navigation")[0];
      if (n && n.type === "back_forward") {
        var y = JSON.parse(sessionStorage.getItem("hk_airpods_y") || "null");
        if (y && y.h === location.hash) setTimeout(function () { window.scrollTo(0, y.y); }, 0);
      }
    } catch (e) {}
  }
  function start() {
    host = document.getElementById("hatke-airpods-root");
    if (!host) return;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    host.id = "ha";
    try { document.querySelectorAll(".section-header h1, h1.section-header__title").forEach(function (h) { if (!h.closest("#ha")) h.style.display = "none"; }); } catch (e) {}
    host.innerHTML = '<div class="wrap"><div id="haBody">' + HEAD + '<div class="skg" aria-hidden="true"><div class="sk"></div><div class="sk"></div></div></div></div>';

    host.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-add],[data-style],[data-root],[data-m]") : null;
      if (!b || !host.contains(b)) return;
      if (b.hasAttribute("data-add")) { ev.preventDefault(); add(b); return; }
      if (b.hasAttribute("data-style")) { go({ style: b.getAttribute("data-style") || null }, true); track("airpods_filter", { case_style: state.style || "all", airpods_model: state.m }); return; }
      if (b.hasAttribute("data-root")) { go(blank()); return; }
      go({ m: b.getAttribute("data-m"), style: null, sort: null });
      track("airpods_pick", { airpods_model: state.m });
    });
    host.addEventListener("change", function (ev) { if (ev.target && ev.target.id === "haSort") go({ sort: ev.target.value || null }, true); });
    window.addEventListener("popstate", function () { if (LOADED) { state = fromHash(); render(); } });
    window.addEventListener("resize", function () { host.style.setProperty("--top", offset() + "px"); });
    window.addEventListener("pagehide", function () { try { sessionStorage.setItem("hk_airpods_y", JSON.stringify({ h: location.hash, y: window.scrollY })); } catch (e) {} });

    var c = cached();
    if (c) { ready(c); return; }
    load().then(function (d) {
      try { sessionStorage.setItem(CK, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
      ready(d);
    }).catch(function (e) {
      $("haBody").innerHTML = HEAD + '<div class="note">Couldn’t load the cases. Check your connection and refresh the page.</div>';
      if (window.console) console.warn("[airpods]", e && e.message);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
