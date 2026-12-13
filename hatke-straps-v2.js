/* The Hatke — "Find your watch strap" page (v2, Dec 2026).
   Lives on Shopify Files; mounted by /pages/straps with <div id="hatke-straps-root"></div>.
   Data: the store's own /collections/watch-straps/products.json (no Railway, no
   third-party host). Products are tagged:
     strap-fit:apple | 19mm | 20mm | 22mm | mi-band | fitbit-air | redmi-watch-move
     strap-style:<style>   (optional; derived from the title when missing)
   Apple straps carry Size variants "38/40/41mm" and "42/44/45/46/49mm".
   ?straps_preview=1 loads a snapshot file instead (for review before go-live). */
(function () {
  var COLL = "watch-straps";
  var PREVIEW_URL = window.HK_STRAPS_PREVIEW || "";
  var APPLE = [
    { key: "42/44/45/46/49mm", label: "Bigger watch", sub: "46mm, 45mm, 44mm, Ultra 49mm — and 42mm on Series 1–3",
      series: ["Ultra, Ultra 2, Ultra 3 (49mm)", "Series 10, 11 (46mm)", "Series 7, 8, 9 (45mm)", "SE, Series 4, 5, 6 (44mm)", "Series 1, 2, 3 (42mm)"] },
    { key: "38/40/41mm", label: "Smaller watch", sub: "42mm on Series 10/11, 41mm, 40mm, 38mm",
      series: ["Series 10, 11 (42mm)", "Series 7, 8, 9 (41mm)", "SE, Series 4, 5, 6 (40mm)", "Series 1, 2, 3 (38mm)"] }
  ];
  var MODELS = [
    { fit: "fitbit-air", label: "Google Fitbit Air", sub: "Nylon, metal lock, silicone" },
    { fit: "redmi-watch-move", label: "Redmi Watch Move", sub: "Silicone with buckle" },
    { fit: "mi-band", label: "Mi Band 5 / 6", sub: "Silicone" }
  ];
  var WIDTHS = ["19mm", "20mm", "22mm"];
  // Watch -> strap width. Only widths we have verified; anything else: measure.
  var LUGS = [
    { n: "Samsung Galaxy Watch 4 / 5 / 6 / 7 / FE", w: "20mm" },
    { n: "Samsung Galaxy Watch 5 Pro", w: "20mm" },
    { n: "Samsung Galaxy Watch 3 (41mm)", w: "20mm" },
    { n: "Samsung Galaxy Watch 3 (45mm)", w: "22mm" },
    { n: "Samsung Galaxy Watch Active / Active 2", w: "20mm" },
    { n: "Samsung Gear S3", w: "22mm" },
    { n: "Amazfit GTS / GTS 2 / 3 / 4 / Mini", w: "20mm" },
    { n: "Amazfit Bip U / Bip 3 / Active", w: "20mm" },
    { n: "Amazfit GTR 47mm / GTR 2 / 3 / 4", w: "22mm" },
    { n: "Amazfit Bip 5 / Balance", w: "22mm" }
  ];
  var FIT_LABEL = { apple: "Apple Watch", "19mm": "19mm straps", "20mm": "20mm straps", "22mm": "22mm straps", "mi-band": "Mi Band 5 / 6", "fitbit-air": "Google Fitbit Air", "redmi-watch-move": "Redmi Watch Move" };

  var DATA = [], state = { fit: null, size: null, style: null };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function money(n) { return "₹" + Math.round(Number(n)); }
  function tc(s) { return String(s).replace(/-/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }

  function styleOf(title, tags) {
    for (var i = 0; i < tags.length; i++) if (tags[i].indexOf("strap-style:") === 0) return tags[i].slice(12);
    var t = title.toLowerCase();
    var known = ["magnetic clasp", "braided solo loop", "ocean loop", "stainless steel chain", "hard metal lock", "lining silicone", "dotted silicone", "steel buckle", "nylon", "chain", "silicone"];
    for (var j = 0; j < known.length; j++) if (t.indexOf(known[j]) > -1) return known[j].replace(/ /g, "-");
    return "other";
  }
  function norm(p) {
    var tags = (typeof p.tags === "string" ? p.tags.split(/,\s*/) : p.tags || []);
    var fit = null;
    tags.forEach(function (t) { if (t.indexOf("strap-fit:") === 0) fit = t.slice(10); });
    if (!fit) return null;
    return {
      h: p.handle, t: p.title.replace(/ for (Apple Watch|Smart Watch \(\d+mm\)|Mi Band \d?|Google Fitbit Air|Redmi Watch Move)$/i, "").replace(/ For (Google Fitbit Air|Redmi Watch Move)$/i, ""),
      full: p.title, fit: fit, style: styleOf(p.title, tags),
      img: p.images && p.images[0] ? (p.images[0].src || p.images[0]) : "",
      v: (p.variants || []).map(function (v) { return { id: v.id, size: v.option1 || v.title, price: v.price, cmp: v.compare_at_price, ok: v.available !== false }; })
    };
  }
  function load() {
    if (PREVIEW_URL && /straps_preview=1/.test(location.search)) {
      return fetch(PREVIEW_URL, { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) { return j.products; });
    }
    var all = [];
    function page(n) {
      return fetch("/collections/" + COLL + "/products.json?limit=250&page=" + n).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status); return r.json();
      }).then(function (j) {
        all = all.concat(j.products || []);
        return (j.products || []).length === 250 && n < 4 ? page(n + 1) : all;
      });
    }
    return page(1);
  }

  function variantFor(p, size) { if (!size || p.fit !== "apple") return p.v[0]; for (var i = 0; i < p.v.length; i++) if (p.v[i].size === size) return p.v[i]; return null; }
  function list() {
    return DATA.filter(function (p) {
      if (p.fit !== state.fit) return false;
      var v = variantFor(p, state.size);
      return v && v.ok;
    });
  }
  function count(fit, size) { var s = state; var keep = { fit: s.fit, size: s.size }; s.fit = fit; s.size = size; var n = list().length; s.fit = keep.fit; s.size = keep.size; return n; }
  function stylesOf(l) { var seen = {}, out = []; l.forEach(function (p) { if (!seen[p.style]) { seen[p.style] = 1; out.push(p.style); } }); return out; }

  // ---- history: each step is a hash so the phone back button walks back ----
  function toHash(s) { if (!s.fit) return ""; var p = ["fit=" + encodeURIComponent(s.fit)]; if (s.size) p.push("size=" + encodeURIComponent(s.size)); if (s.style) p.push("style=" + encodeURIComponent(s.style)); return "#" + p.join("&"); }
  function fromHash() {
    var o = { fit: null, size: null, style: null }, h = (location.hash || "").replace(/^#/, "");
    h.split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) { var k = kv.slice(0, i); if (k in o) o[k] = decodeURIComponent(kv.slice(i + 1)); } });
    return o;
  }
  function nav(patch) { Object.keys(patch).forEach(function (k) { state[k] = patch[k]; }); try { history.pushState(null, "", toHash(state) || location.pathname + location.search); } catch (e) {} render(); window.scrollTo(0, Math.max(0, $("hs").offsetTop - 70)); }

  var CSS = "#hs{--ink:#111;--muted:#6b6b6b;--line:#e8e8e8;--acc:#d93025;--soft:#fff4f2;font-family:Montserrat,system-ui,sans-serif;color:var(--ink);-webkit-text-size-adjust:100%}" +
    "#hs *{box-sizing:border-box;margin:0;padding:0}#hs .wrap{max-width:1100px;margin:0 auto;padding:4px 12px 28px}" +
    "#hs h1{font:600 clamp(22px,6vw,30px)/1.2 Poppins,system-ui,sans-serif;text-align:center;margin:6px 0 4px}" +
    "#hs .intro{text-align:center;color:var(--muted);font-size:12.5px;font-weight:500;margin-bottom:14px}" +
    "#hs .crumb{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 12px}" +
    "#hs .crumb button{border:0;background:#f3f3f3;border-radius:999px;padding:7px 12px;font:700 12px Montserrat,sans-serif;color:var(--ink);cursor:pointer}" +
    "#hs .crumb .cur{background:var(--ink);color:#fff}" +
    "#hs h2{font:600 16px Poppins,sans-serif;text-align:center;margin:4px 0 12px}" +
    "#hs .pick{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;max-width:620px;margin:0 auto 18px}" +
    "#hs .opt{border:1.5px solid var(--line);border-radius:14px;background:#fff;padding:16px 12px;text-align:left;cursor:pointer;font-family:inherit;display:flex;flex-direction:column;gap:4px;color:var(--ink)}" +
    "#hs .opt .l{font:600 16px Poppins,sans-serif}#hs .opt .s{font-size:11.5px;color:var(--muted);font-weight:600;line-height:1.4}" +
    "#hs .opt .n{margin-top:4px;font-size:12px;font-weight:700;color:var(--acc)}" +
    "#hs .opt.big{border-color:var(--ink)}#hs .opt:active{transform:scale(.99)}@media(hover:hover){#hs .opt:hover{border-color:var(--ink)}}" +
    "#hs .srs{margin-top:6px;padding-top:8px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:3px}#hs .sr{font-size:11.5px;font-weight:600}" +
    "#hs .lab{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);text-align:center;margin:6px 0 8px}" +
    "#hs .pick.w3{grid-template-columns:repeat(3,1fr)}#hs .pick.w3 .opt{text-align:center;align-items:center}" +
    "#hs .lugs{max-width:620px;margin:0 auto 14px;border:1px solid var(--line);border-radius:12px;overflow:hidden}" +
    "#hs .lugs button{display:flex;justify-content:space-between;width:100%;background:#fff;border:0;border-bottom:1px solid var(--line);padding:11px 12px;font:600 13px Montserrat,sans-serif;cursor:pointer;color:var(--ink);text-align:left}" +
    "#hs .lugs button:last-child{border-bottom:0}#hs .lugs b{color:var(--acc)}" +
    "#hs .hint{text-align:center;color:var(--muted);font-size:11.5px;font-weight:500;line-height:1.5;margin:4px auto 14px;max-width:520px}" +
    "#hs .chips{display:flex;gap:6px;overflow-x:auto;padding:0 0 10px;margin-bottom:6px;scrollbar-width:none}#hs .chips::-webkit-scrollbar{display:none}" +
    "#hs .chip{flex:0 0 auto;border:1px solid var(--line);border-radius:999px;background:#fff;padding:7px 13px;font:700 12px Montserrat,sans-serif;cursor:pointer;color:var(--ink)}#hs .chip.on{background:var(--ink);color:#fff;border-color:var(--ink)}" +
    "#hs .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}@media(min-width:620px){#hs .grid{grid-template-columns:repeat(3,1fr)}}@media(min-width:960px){#hs .grid{grid-template-columns:repeat(4,1fr)}}" +
    "#hs .p{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff;color:var(--ink);text-decoration:none;display:flex;flex-direction:column}" +
    "#hs .p .im{position:relative;display:block;width:100%;padding-top:100%;background:#f6f6f6;overflow:hidden}#hs .p .im img{position:absolute;top:0;left:0;width:100%!important;height:100%!important;object-fit:cover;display:block;max-width:none}" +
    "#hs .p .b{padding:9px 10px 11px;display:flex;flex-direction:column;gap:4px}#hs .p .t{font:500 13px/1.3 Poppins,sans-serif}" +
    "#hs .p .pr{font-size:14px;font-weight:800}#hs .p .pr s{font-size:11.5px;color:var(--muted);font-weight:600;margin-left:5px}" +
    "#hs .p .fit{font-size:10.5px;font-weight:700;color:#0b7d59}" +
    "#hs .note{border:1px dashed #cfcfcf;border-radius:12px;padding:22px 16px;text-align:center;color:var(--muted);font-size:13px;font-weight:500;line-height:1.6}" +
    "#hs .spin{width:24px;height:24px;border:3px solid #e5e5e5;border-top-color:#111;border-radius:50%;margin:0 auto 8px;animation:hsspin .8s linear infinite}@keyframes hsspin{to{transform:rotate(360deg)}}" +
    "#hs .pv{background:#fff8d6;border:1px solid #e9cf55;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:700;text-align:center;margin-bottom:10px}";

  function crumb() {
    if (!state.fit) return "";
    var b = '<div class="crumb"><button data-go="root">← All watches</button>';
    var fitLabel = state.fit === "other" ? "Other watches" : FIT_LABEL[state.fit] || state.fit;
    if (state.fit === "apple" && state.size) {
      var m = APPLE.filter(function (a) { return a.key === state.size; })[0];
      b += '<button data-go="apple">Apple Watch</button><button class="cur">' + esc(m ? m.label : state.size) + "</button>";
    } else b += '<button class="cur">' + esc(fitLabel) + "</button>";
    return b + "</div>";
  }
  function root() {
    return '<h2>Which watch do you have?</h2><div class="pick">' +
      '<button class="opt big" data-fit="apple"><span class="l">Apple Watch</span><span class="s">Every series, SE and Ultra</span><span class="n">' + (count("apple", APPLE[0].key) + count("apple", APPLE[1].key) ? "Pick size ›" : "") + "</span></button>" +
      '<button class="opt big" data-fit="other"><span class="l">Other watch</span><span class="s">Fitbit Air, Samsung, Redmi, Mi Band…</span><span class="n">Find yours ›</span></button></div>';
  }
  function appleSize() {
    return '<h2>Which Apple Watch size?</h2><div class="pick">' + APPLE.map(function (a) {
      return '<button class="opt" data-size="' + esc(a.key) + '"><span class="l">' + esc(a.label) + '</span><span class="s">' + esc(a.sub) + '</span><span class="srs">' +
        a.series.map(function (x) { return '<span class="sr">' + esc(x) + "</span>"; }).join("") + '</span><span class="n">' + count("apple", a.key) + " straps ›</span></button>";
    }).join("") + '</div><p class="hint">Not sure? The size is printed on the back of your watch. Any strap in your group fits every series listed in it.</p>';
  }
  function other() {
    var models = MODELS.filter(function (m) { return count(m.fit, null); }).map(function (m) {
      return '<button class="opt" data-fit="' + m.fit + '"><span class="l">' + esc(m.label) + '</span><span class="s">' + esc(m.sub) + '</span><span class="n">' + count(m.fit, null) + " straps ›</span></button>";
    }).join("");
    var widths = WIDTHS.filter(function (w) { return count(w, null); }).map(function (w) {
      return '<button class="opt" data-fit="' + w + '"><span class="l">' + w + '</span><span class="n">' + count(w, null) + " straps ›</span></button>";
    }).join("");
    var lugs = LUGS.filter(function (l) { return count(l.w, null); }).map(function (l) {
      return '<button data-fit="' + l.w + '"><span>' + esc(l.n) + "</span><b>" + l.w + " ›</b></button>";
    }).join("");
    return '<h2>Pick your watch</h2><div class="pick">' + models + "</div>" +
      '<div class="lab">Or by strap width</div><div class="pick w3">' + widths + "</div>" +
      (lugs ? '<div class="lab">Popular watches and their width</div><div class="lugs">' + lugs + "</div>" : "") +
      '<p class="hint">Width = the gap where the strap meets the watch, in mm. It is often printed on the inside of your current strap.</p>';
  }
  function card(p) {
    var v = variantFor(p, state.size);
    var href = "/products/" + p.h + (p.fit === "apple" && v ? "?variant=" + v.id : "");
    var cmp = v.cmp && Number(v.cmp) > Number(v.price) ? "<s>" + money(v.cmp) + "</s>" : "";
    var fitTxt = p.fit === "apple" ? "Fits " + (state.size === APPLE[0].key ? "bigger" : "smaller") + " Apple Watch" : "Fits " + (FIT_LABEL[p.fit] || p.fit).replace(/ straps$/, "");
    var img = p.img ? '<img src="' + esc(p.img.replace(/(\.\w+)(\?|$)/, "_400x$1$2")) + '" alt="' + esc(p.full) + '" loading="lazy" width="400" height="400">' : "";
    return '<a class="p" href="' + esc(href) + '"><span class="im">' + img + '</span><span class="b"><span class="t">' + esc(p.t) + '</span><span class="pr">' + money(v.price) + cmp + '</span><span class="fit">✓ ' + esc(fitTxt) + "</span></span></a>";
  }
  function results() {
    var all = list(), l = state.style ? all.filter(function (p) { return p.style === state.style; }) : all;
    var st = stylesOf(all);
    var chips = st.length > 1 ? '<div class="chips"><button class="chip' + (state.style ? "" : " on") + '" data-style="">All ' + all.length + "</button>" + st.map(function (s) {
      return '<button class="chip' + (state.style === s ? " on" : "") + '" data-style="' + esc(s) + '">' + esc(tc(s)) + "</button>";
    }).join("") + "</div>" : "";
    var head = state.fit === "apple" ? "Apple Watch straps" : (FIT_LABEL[state.fit] || state.fit) + (/mm$/.test(state.fit) ? "" : " straps");
    return "<h2>" + esc(head) + "</h2>" + chips + (l.length ? '<div class="grid">' + l.map(card).join("") + "</div>" : '<div class="note">No straps here right now. Try another style.</div>');
  }
  function render() {
    var html = "";
    if (PREVIEW_URL && /straps_preview=1/.test(location.search)) html += '<div class="pv">Preview — includes straps that go live after approval.</div>';
    html += crumb();
    if (!state.fit) html += root();
    else if (state.fit === "apple" && !state.size) html += appleSize();
    else if (state.fit === "other") html += other();
    else html += results();
    $("hsBody").innerHTML = html;
    var host = $("hsBody");
    function on(sel, fn) { host.querySelectorAll(sel).forEach(function (b) { b.addEventListener("click", function () { fn(b); }); }); }
    on("[data-fit]", function (b) { nav({ fit: b.getAttribute("data-fit"), size: null, style: null }); });
    on("[data-size]", function (b) { nav({ size: b.getAttribute("data-size"), style: null }); });
    on("[data-style]", function (b) { nav({ style: b.getAttribute("data-style") || null }); });
    on("[data-go]", function (b) { var g = b.getAttribute("data-go"); if (g === "root") nav({ fit: null, size: null, style: null }); else nav({ fit: "apple", size: null, style: null }); });
  }
  function start() {
    var root = document.getElementById("hatke-straps-root");
    if (!root) return;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    root.id = "hs";
    try { document.querySelectorAll(".section-header h1, h1.section-header__title").forEach(function (h) { if (!h.closest("#hs")) h.style.display = "none"; }); } catch (e) {}
    root.innerHTML = '<div class="wrap"><h1>Watch straps</h1><p class="intro">Pick your watch — we’ll show only the straps that fit.</p><div id="hsBody"><div class="note"><div class="spin"></div>Loading straps…</div></div></div>';
    load().then(function (raw) {
      DATA = raw.map(norm).filter(Boolean);
      if (!DATA.length) throw new Error("no straps");
      state = fromHash();
      window.addEventListener("popstate", function () { state = fromHash(); render(); });
      render();
    }).catch(function (e) {
      $("hsBody").innerHTML = '<div class="note">Couldn’t load straps right now. Please refresh.</div>';
      if (window.console) console.warn("[straps]", e && e.message);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
