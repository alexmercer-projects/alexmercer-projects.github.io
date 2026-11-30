(function () {
  "use strict";
  var L = window.LARCH, K = window.KIT, C = window.CHECKS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NS = "http://www.w3.org/2000/svg";
  if (/[?&]static\b/.test(location.search)) document.documentElement.classList.add("static");

  function kb(n) { return n < 1024 ? n + " B" : (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB"; }

  // Sizes on the download buttons, facts
  if (K) {
    $$("[data-size]").forEach(function (el) { el.textContent = kb(K.zip_bytes); });
    $("#fact-files").textContent = K.count;
  }
  if (C) $("#fact-checks").textContent = C.passed + "/" + C.total;

  // Before / after slider
  var cmp = $("#compare"), rng = $(".compare-range", cmp);
  function setPos(v) { cmp.style.setProperty("--pos", v + "%"); }
  rng.addEventListener("input", function () { setPos(rng.value); });
  setPos(rng.value);

  // Construction drawing
  (function () {
    var svg = $("#construct"), m = L.mark;
    function el(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      (parent || svg).appendChild(e); return e;
    }
    function rr(x, y, w, h, r) { return { x: x, y: y, width: w, height: h, rx: r, ry: r }; }
    var space = el("g", { "class": "layer off", "data-layer": "space" });
    el("rect", { x: -6, y: -6, width: 60, height: 60, fill: "none", stroke: "#E39B3A", "stroke-width": .35, "stroke-dasharray": "1.2 .9" }, space);
    el("rect", { x: -6, y: -6, width: 60, height: 60, fill: "rgba(227,155,58,.08)" }, space);
    [[-6, 18, 6, 6], [48, 18, 6, 6], [21, -6, 6, 6], [21, 48, 6, 6]].forEach(function (b) {
      el("rect", rr(b[0], b[1], b[2], b[3], 3), space).setAttribute("fill", "rgba(227,155,58,.55)");
    });
    var st = el("text", { x: 24, y: -8, "text-anchor": "middle", "font-size": 2.6, fill: "#9A5A0C" }, space); st.textContent = "clear space = 1 plank (6 units)";

    el("rect", Object.assign(rr(0, 0, 48, 48, m.radius), { fill: "#1F4D3A" }));
    m.planks.forEach(function (p, i) { el("rect", Object.assign(rr(p[0], p[1], p[2], p[3], p[3] / 2), { fill: i === 0 ? "#E39B3A" : "#F4ECD8" })); });
    var t = m.trunk; el("rect", Object.assign(rr(t[0], t[1], t[2], t[3], 1.5), { fill: "#F4ECD8" }));

    var grid = el("g", { "class": "layer", "data-layer": "grid" });
    for (var i = 0; i <= 48; i++) {
      var major = i % 6 === 0, sw = major ? .16 : .06, col = major ? "rgba(227,155,58,.75)" : "rgba(244,236,216,.32)";
      el("line", { x1: i, y1: 0, x2: i, y2: 48, stroke: col, "stroke-width": sw }, grid);
      el("line", { x1: 0, y1: i, x2: 48, y2: i, stroke: col, "stroke-width": sw }, grid);
    }
    el("line", { x1: 24, y1: -3, x2: 24, y2: 51, stroke: "#E39B3A", "stroke-width": .2, "stroke-dasharray": "1 .8" }, grid);
    [0, 12, 24, 36, 48].forEach(function (v) {
      var a = el("text", { x: v, y: -2, "text-anchor": "middle", "font-size": 2.2, fill: "#6B756F" }, grid); a.textContent = v;
      var b = el("text", { x: -2.2, y: v + .8, "text-anchor": "end", "font-size": 2.2, fill: "#6B756F" }, grid); b.textContent = v;
    });

    var dims = el("g", { "class": "layer off", "data-layer": "dims" });
    function dimH(x1, x2, y, label, up) {
      el("line", { x1: x1, y1: y, x2: x2, y2: y, stroke: "#fff", "stroke-width": .25 }, dims);
      el("line", { x1: x1, y1: y - 1, x2: x1, y2: y + 1, stroke: "#fff", "stroke-width": .25 }, dims);
      el("line", { x1: x2, y1: y - 1, x2: x2, y2: y + 1, stroke: "#fff", "stroke-width": .25 }, dims);
      var bg = el("rect", { x: (x1 + x2) / 2 - 2.6, y: y - 1.4, width: 5.2, height: 2.8, rx: .6, fill: "#16211B" }, dims);
      var tx = el("text", { x: (x1 + x2) / 2, y: y + .85, "text-anchor": "middle", "font-size": 2.2, fill: "#fff" }, dims); tx.textContent = label;
    }
    function dimV(y1, y2, x, label) {
      el("line", { x1: x, y1: y1, x2: x, y2: y2, stroke: "#fff", "stroke-width": .25 }, dims);
      el("line", { x1: x - 1, y1: y1, x2: x + 1, y2: y1, stroke: "#fff", "stroke-width": .25 }, dims);
      el("line", { x1: x - 1, y1: y2, x2: x + 1, y2: y2, stroke: "#fff", "stroke-width": .25 }, dims);
      el("rect", { x: x - 2.2, y: (y1 + y2) / 2 - 1.4, width: 4.4, height: 2.8, rx: .6, fill: "#16211B" }, dims);
      var tx = el("text", { x: x, y: (y1 + y2) / 2 + .85, "text-anchor": "middle", "font-size": 2.2, fill: "#fff" }, dims); tx.textContent = label;
    }
    var p = m.planks;
    dimH(p[0][0], p[0][0] + p[0][2], 5.5, p[0][2]);
    dimH(p[2][0], p[2][0] + p[2][2], 45.5, p[2][2]);
    dimV(p[1][1], p[1][1] + p[1][3], 4.5, p[1][3]);
    dimV(p[0][1] + p[0][3], p[1][1], 40, 3);
    dimV(p[1][1] + p[1][3], p[2][1], 40, 3);
    var r = el("text", { x: 50.5, y: 3.5, "font-size": 2.2, fill: "#6B756F" }, dims); r.textContent = "r 11";
    el("path", { d: "M37 0 A11 11 0 0 1 48 11", fill: "none", stroke: "#E39B3A", "stroke-width": .4 }, dims);

    $$(".build-toggles button").forEach(function (b) {
      b.addEventListener("click", function () {
        var on = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", on);
        $$('#construct [data-layer="' + b.dataset.layer + '"]').forEach(function (g) { g.classList.toggle("off", !on); });
      });
    });
  })();

  // Size playground
  (function () {
    var size = $("#play-size"), out = $("#play-out"), img = $("#play-img"), stage = $("#play-stage"), file = $("#play-file");
    var bg = "paper";
    function pick() {
      var s = +size.value, dark = /^(ink|green|gh)$/.test(bg);
      var name = s < 24 ? "larchyard-mark-16px.svg" : (dark && bg === "green" ? "larchyard-mark-reversed.svg" : "larchyard-mark-color.svg");
      img.src = "logo/" + name; img.width = s; img.height = s;
      out.textContent = s + " px"; file.textContent = name;
    }
    size.addEventListener("input", pick);
    $$(".swatches button").forEach(function (b) {
      b.addEventListener("click", function () {
        $$(".swatches button").forEach(function (o) { o.setAttribute("aria-checked", o === b); });
        bg = b.dataset.bg; stage.dataset.bg = bg; pick();
      });
    });
    pick();
  })();

  // Color swatches and contrast table
  (function () {
    function lum(h) {
      var c = [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
      return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
    }
    function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
    function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(" "); }
    var use = { "Larch green": "The square, buttons, links", "Sawdust": "Planks, page backgrounds", "Resin": "Top plank only. Never text on light", "Ink": "Text and the dark UI" };
    var row = $("#swatch-row");
    Object.keys(L.palette).forEach(function (name) {
      var hex = L.palette[name], light = lum(hex) > .4;
      var d = document.createElement("div"); d.className = "sw";
      d.innerHTML = '<div class="sw-chip" style="background:' + hex + ";color:" + (light ? "#16211B" : "#F4ECD8") + '">' + name + '</div>' +
        '<div class="sw-body"><b>' + use[name] + '</b><span>HEX</span><button type="button" data-copy="' + hex + '" title="Copy">' + hex + '</button><span>RGB</span><span>' + rgb(hex) + "</span></div>";
      row.appendChild(d);
    });
    $$("[data-copy]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.dataset.copy;
        if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = v; }, 1100); });
      });
    });
    var P = L.palette, rows = [
      ["Ink on Sawdust", P.Ink, P.Sawdust, "Body text on cream pages"],
      ["Sawdust on Larch green", P.Sawdust, P["Larch green"], "Text on green, the reversed logo"],
      ["Ink on white", P.Ink, "#FFFFFF", "Body text on white"],
      ["Larch green on white", P["Larch green"], "#FFFFFF", "Links and the mark"],
      ["Resin on Larch green", P.Resin, P["Larch green"], "Top plank, large labels only"],
      ["Resin on Ink", P.Resin, P.Ink, "Accents in the dark UI"],
      ["Resin on Sawdust", P.Resin, P.Sawdust, "Not allowed for text or icons"]
    ];
    var tb = $("#contrast tbody");
    rows.forEach(function (r) {
      var v = ratio(r[1], r[2]);
      var tag = function (ok) { return '<span class="' + (ok ? "pass" : "fail") + '">' + (ok ? "Pass" : "Fail") + "</span>"; };
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + r[0] + '</td><td><span class="sample" style="color:' + r[1] + ";background:" + r[2] + '"><i style="background:' + r[1] + '"></i>Aa 12</span></td><td class="ratio">' + v.toFixed(2) + ":1</td><td>" + tag(v >= 4.5) + "</td><td>" + tag(v >= 3) + "</td><td>" + r[3] + "</td>";
      tb.appendChild(tr);
    });
  })();

  // Kern pairs
  (function () {
    var ul = $("#kern");
    Object.keys(L.kern).sort(function (a, b) { return L.kern[a] - L.kern[b]; }).forEach(function (k) {
      var li = document.createElement("li"); li.innerHTML = "<b>" + k + "</b>" + L.kern[k]; ul.appendChild(li);
    });
  })();

  // File table
  (function () {
    var tb = $("#filetable tbody");
    var what = {
      "favicon.svg": "Tab icon, flips in dark mode", "favicon.ico": "Tab icon for older browsers",
      "larchyard-mark-16px.svg": "Hand-drawn 16 px icon", "larchyard-mark-open.svg": "Planks without the square",
      "larchyard-app-icon-1024.svg": "Full-bleed app icon", "larchyard-app-icon-1024.png": "App store size",
      "larchyard-social-preview.svg": "Link preview, editable", "larchyard-social-preview.png": "Link preview, 1280 × 640",
      "larchyard-wordmark-ink.svg": "Name only, dark", "larchyard-wordmark-white.svg": "Name only, white",
      "larchyard-app-icon-180.png": "apple-touch-icon (phones round it)", "larchyard-mark-192.png": "Android and web app manifest",
      "larchyard-mark-512.png": "Web app manifest, splash"
    };
    function guess(n) {
      if (what[n]) return what[n];
      var m = n.match(/larchyard-(mark|horizontal|stacked)-(color|reversed|mono-black|mono-white)\.(svg|png)/);
      if (m) return ({ mark: "Mark", horizontal: "Horizontal lockup", stacked: "Stacked lockup" })[m[1]] + ", " + ({ color: "color", reversed: "on dark", "mono-black": "one color black", "mono-white": "one color white" })[m[2]];
      m = n.match(/larchyard-mark-(\d+)\.png/);
      if (m) return "Mark at " + m[1] + " px";
      return "";
    }
    var groups = { logo: "SVG (logo/)", png: "PNG and ICO (png/)" }, last = "";
    K.files.forEach(function (f) {
      var dir = f.path.split("/")[0], name = f.path.split("/")[1];
      if (dir !== last) { var g = document.createElement("tr"); g.className = "group"; g.innerHTML = '<td colspan="3">' + groups[dir] + "</td>"; tb.appendChild(g); last = dir; }
      var tr = document.createElement("tr");
      tr.innerHTML = '<td><a href="' + f.path + '">' + name + "</a></td><td>" + guess(name) + "</td><td>" + kb(f.bytes) + "</td>";
      tb.appendChild(tr);
    });
  })();

  // Checks output
  if (C) {
    $("#checks-out").innerHTML = C.lines.map(function (l) {
      var esc = l.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      return /^PASS/.test(l) ? '<span class="ok">' + esc + "</span>" : /^FAIL/.test(l) ? '<span class="bad">' + esc + "</span>" : "<b>" + esc + "</b>";
    }).join("\n");
  }

  // Fade-ins
  if (!document.documentElement.classList.contains("static") && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    $$(".sec-head, .problem, .brief, .dirs, .build, .px, .play, .locks, .swatch-row, .table-wrap, .type, .use, .donts, .files").forEach(function (n) { n.classList.add("reveal"); io.observe(n); });
  }
})();
