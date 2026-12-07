(function () {
  var R = window.REPORT;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var kb = function (b) { return b < 1024 ? b + " B" : (b / 1024).toFixed(b < 10240 ? 1 : 0) + " KB"; };

  // ---------- numbers from the build ----------
  document.querySelectorAll("[data-zip]").forEach(function (e) { e.textContent = kb(R.zipBytes); });
  var all = R.after.concat(R.colorsAfter, R.kit);
  $("[data-checks]").textContent = all.filter(function (x) { return x.ok; }).length + "/" + all.length;
  var cssLines = R.code["custom.css"].split("\n").filter(function (l) { return l.trim(); }).length;
  $("[data-css-lines]").textContent = cssLines;

  // ---------- compare slider ----------
  var cmp = $(".compare"), range = $(".compare-range");
  range.addEventListener("input", function () { cmp.style.setProperty("--pos", range.value + "%"); });
  document.querySelectorAll(".view-toggle button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".view-toggle button").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      cmp.dataset.view = b.dataset.view;
    });
  });
  if (window.matchMedia("(max-width: 600px)").matches) document.querySelector('.view-toggle [data-view="phone"]').click();

  // ---------- audit ----------
  var AUDIT = [
    { pin: "announce", t: "The bar was still selling last year's Valentine's", p: "\u201cVALENTINES DAY 2025 PRE-ORDERS ARE OPEN!!!\u201d ran across the top of every page and linked to a page that no longer exists.", f: "The bar now says today's hours and the pickup cutoff, written by the footer script. Seasonal lines go in and come out as part of the monthly care.", w: "Announcement bar + Code Injection" },
    { pin: "order", t: "Order Now went to Page Not Found", p: "The shop had moved to /shop, but the main button and the Shop menu link still pointed at /shop-1.", f: "Buttons and the menu point at the real pages, and URL mappings send old saved or shared links to the right place.", w: "Links + URL Mappings" },
    { pin: "phone", t: "The phone number was a picture", p: "You couldn't tap it on a phone, copy it, or find it in search. Screen readers skipped it, since the image had no alt text.", f: "The number is text and a tap-to-call link in the hero, the sympathy section, Visit and the footer.", w: "Text blocks" },
    { pin: "hero", t: "White headline over a busy photo", p: "The welcome line sat on yellow and pink wrapping paper and was hard to read, worst of all on a phone.", f: "Text and photo sit side by side, and the headline says what the shop does. The photo is a calmer shot, cropped separately for phone.", w: "Section layout" },
    { pin: "fonts", t: "Three fonts and two button styles", p: "A script logo, an italic display serif and a thin sans, with square buttons in one place and round ones in another.", f: "Two fonts and one button style, set once in Site Styles.", w: "Site Styles" },
    { pin: "grey", t: "Light grey text, 2.6 to 1", p: "Body text was #A0A0A0 on white, well under the 4.5 to 1 that WCAG asks for. The nav and footer failed too.", f: "Near-black text on cream at 14.6 to 1. All eight text colors on the new site pass.", w: "Site Styles colors" },
    { pin: "hours", t: "Holiday hours from 2024", p: "And nothing on the page said whether the shop was open right now, which is most of why people look.", f: "An hours table on the Visit page with today's row marked, and one line that says \u201cOpen now until 6 PM\u201d or \u201cClosed now. Opens Tuesday at 9 AM.\u201d. Holidays live in one list.", w: "Code block + Code Injection" },
    { pin: "photos", t: "IMG_4519.jpg, no alt text, flowers cut in half", p: "The three service photos were cropped by the square grid, and none of the photos on the page had a description.", f: "Re-cropped, renamed after what they show, and described. Six photos, six alt texts.", w: "Image blocks" },
    { pin: "blog", t: "A 2022 post was the newest thing on the homepage", p: "\u201cSpring is here!! Come see our tulips\u201d from April 2022 made the shop look closed.", f: "The blog section is off the homepage. The old post redirects to Weekly stems, which does the same job and stays current.", w: "Page sections + URL Mappings" },
    { pin: "form", t: "A newsletter box with no label", p: "Only placeholder text, which disappears when you start typing and isn't read out by every screen reader. No word on what you'd get.", f: "A labelled field and one line saying what it is: one short email a week with what came in.", w: "Newsletter block" },
    { pin: "footer", t: "\u00a9 2021 and an Instagram icon that went nowhere", p: "The footer had the wrong year, no phone number and a social icon linked to nothing.", f: "Current year, address, phone, hours and the menu. The icon is gone until the shop confirms the handle.", w: "Footer" },
    { pin: null, t: "Every page title was just its menu name", p: "\u201cHome \u2014 Tansy Lane Flowers\u201d, \u201cShop \u2014 Tansy Lane Flowers\u201d, and no descriptions, so search results showed whatever text came first, starting with the 2025 bar.", f: "Each page has its own title and description, all checked for length. See the table below.", w: "Page settings > SEO", hidden: true }
  ];
  var pinsAt = { announce: [31, 0.55], order: [41.9, 17.47], phone: [11.7, 63.58], hero: [16.2, 13.42], fonts: [33.8, 3.14], grey: [18.6, 31.9], hours: [37, 74.58], photos: [36.4, 46.85], blog: [36.3, 84.02], form: [30.4, 92.43], footer: [37, 97.16] };
  var list = $("#audit-list"), pins = $("#pins"), shot = $(".audit-shot");
  AUDIT.forEach(function (a, i) {
    var li = document.createElement("li");
    li.className = "audit-item"; li.tabIndex = 0; li.dataset.i = i;
    li.innerHTML = '<span class="num">' + (i + 1) + "</span><h3>" + esc(a.t) + "</h3><p>" + esc(a.p) + '</p><p class="fix"><b>Fix:</b> ' + esc(a.f) + '</p><span class="where' + (a.hidden ? " hidden-tag" : "") + '">' + esc(a.hidden ? "Not visible on the page · " + a.w : a.w) + "</span>";
    list.appendChild(li);
    if (a.pin) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pin"; b.textContent = i + 1; b.dataset.i = i;
      b.setAttribute("aria-label", "Problem " + (i + 1) + ": " + a.t);
      b.style.left = pinsAt[a.pin][0] + "%"; b.style.top = Math.max(1.2, pinsAt[a.pin][1]) + "%";
      pins.appendChild(b);
    }
  });
  function pick(i, from) {
    list.querySelectorAll(".audit-item").forEach(function (x) { x.classList.toggle("on", +x.dataset.i === i); });
    pins.querySelectorAll(".pin").forEach(function (x) { x.classList.toggle("on", +x.dataset.i === i); });
    var p = pins.querySelector('.pin[data-i="' + i + '"]');
    if (p && from !== "pin") shot.scrollTo({ top: Math.max(0, p.offsetTop - shot.clientHeight / 2), behavior: "smooth" });
    if (from === "pin") { var li = list.querySelector('[data-i="' + i + '"]'); if (li) li.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  }
  list.addEventListener("click", function (e) { var li = e.target.closest(".audit-item"); if (li) pick(+li.dataset.i, "list"); });
  list.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("audit-item")) { e.preventDefault(); pick(+e.target.dataset.i, "list"); } });
  pins.addEventListener("click", function (e) { var p = e.target.closest(".pin"); if (p) pick(+p.dataset.i, "pin"); });

  // ---------- colors ----------
  var SW = [["Lightest", "#FBF7F1", "#2B2220"], ["Light", "#F3E3DC", "#2B2220"], ["Accent", "#9E3B4E", "#FFFFFF"], ["Dark", "#2E2426", "#F4E9E2"], ["Darkest", "#2B2220", "#F4E9E2"]];
  $("#swatches").innerHTML = SW.map(function (s) { return '<div class="sw" style="background:' + s[1] + ";color:" + s[2] + '"><b>' + s[0] + "</b>" + s[1] + "</div>"; }).join("");
  var rows = R.colorsBefore.map(function (c) { return [c, true]; }).concat(R.colorsAfter.slice(0, 6).map(function (c) { return [c, false]; }));
  $("#contrast tbody").innerHTML = rows.map(function (r) {
    var c = r[0];
    return '<tr class="' + (r[1] ? "old" : "") + '"><td>' + (r[1] ? "Old: " : "") + esc(c.name) + '</td><td><span class="pair" style="color:' + c.fg + ";background:" + c.bg + '">Aa</span></td><td class="num">' + c.ratio.toFixed(1) + '</td><td><span class="' + (c.ok ? "ok" : "bad") + '">' + (c.ok ? "pass" : "fail") + "</span></td></tr>";
  }).join("");

  // ---------- seo ----------
  $("#seo-table tbody").innerHTML = R.seo.map(function (r) {
    return "<tr><td><b>" + esc(r.page) + '</b></td><td class="old">' + esc(r.old_title) + "</td><td>" + esc(r.new_title) + '<span class="cc">' + r.new_title.length + "</span></td><td>" + esc(r.new_description) + '<span class="cc">' + r.new_description.length + "</span></td></tr>";
  }).join("");

  // ---------- code ----------
  var FILES = [
    ["custom.css", "Website > Website Tools > Custom CSS · every plan"],
    ["footer-injection.html", "Code Injection > Footer · Core plan or higher"],
    ["hours-block.html", "A Code block on the Visit page"],
    ["url-mappings.txt", "Settings > Developer Tools > URL Mappings"]
  ];
  function hl(name, src) {
    var lines = esc(src).replace(/\n$/, "").split("\n");
    var inCom = false;
    return lines.map(function (l) {
      var out = l;
      if (/\.css$/.test(name)) {
        if (inCom || /^\s*\/\*/.test(l)) { inCom = !/\*\//.test(l); out = '<span class="c-com">' + l + "</span>"; }
        else out = l.replace(/(\/\*.*?\*\/)/g, '<span class="c-com">$1</span>').replace(/^([^{}:]+?)(\s*\{)/, '<span class="c-sel">$1</span>$2').replace(/([\w-]+)(\s*:\s*)(?![^<]*>)/g, '<span class="c-prop">$1</span>$2');
      } else if (/\.html$/.test(name)) {
        if (inCom || /^\s*(\/\*|\*|\/\/)/.test(l)) { inCom = /\/\*/.test(l) && !/\*\//.test(l) ? true : inCom && !/\*\//.test(l); out = '<span class="c-com">' + l + "</span>"; }
        else out = l.replace(/(&lt;!--.*?--&gt;)/g, '<span class="c-com">$1</span>').replace(/(\/\/.*)$/, '<span class="c-com">$1</span>').replace(/(&quot;[^&]*?&quot;)/g, '<span class="c-str">$1</span>').replace(/\b(var|function|return|if|else|for|while|typeof|new)\b/g, '<span class="c-kw">$1</span>');
      } else out = l.replace(/(-&gt;)/g, '<span class="c-kw">$1</span>').replace(/(30[12])$/, '<span class="c-str">$1</span>');
      return '<span class="ln">' + (out || " ") + "</span>";
    }).join("");
  }
  var tabs = $("#code-tabs"), view = $("#code-view code"), where = $("#code-where"), cur = FILES[0][0];
  FILES.forEach(function (f, i) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.textContent = f[0]; b.setAttribute("aria-selected", i === 0);
    b.addEventListener("click", function () { show(f); });
    tabs.appendChild(b);
  });
  function show(f) {
    cur = f[0];
    tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-selected", b.textContent === f[0]); });
    view.innerHTML = hl(f[0], R.code[f[0]]); where.textContent = f[1]; $("#code-view").scrollTop = 0;
  }
  show(FILES[0]);
  $("#copy").addEventListener("click", function () {
    var b = this, done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1400); };
    if (navigator.clipboard) navigator.clipboard.writeText(R.code[cur]).then(done, function () { b.textContent = "Select and copy"; }); else b.textContent = "Select and copy";
  });

  // ---------- try the hours line ----------
  var day = $("#try-day"), time = $("#try-time"), out = $("#try-out"), tl = $("#try-time-label");
  function nyOffset(ymd) { return /^2027-0[4-9]|^2026-(0[4-9]|10)/.test(ymd) ? 4 : 5; } // the sample dates are all in winter time
  function lab(m) { var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM"; return (h % 12 || 12) + ":" + (mm < 10 ? "0" : "") + mm + " " + ap; }
  function upd() {
    var m = +time.value, ymd = day.value;
    var d = new Date(ymd + "T00:00:00Z"); d.setUTCMinutes(m + nyOffset(ymd) * 60);
    tl.textContent = lab(m);
    out.textContent = window.tansyHours.message(d);
  }
  day.addEventListener("change", upd); time.addEventListener("input", upd); upd();

  // ---------- log ----------
  var months = Object.keys(R.months), lt = $("#log-tabs");
  months.forEach(function (m, i) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.textContent = m; b.setAttribute("aria-selected", i === 0);
    b.addEventListener("click", function () { logShow(m); }); lt.appendChild(b);
  });
  function logShow(m) {
    lt.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-selected", b.textContent === m); });
    var rows = R.log.filter(function (r) { return r.month === m; });
    $("#log tbody").innerHTML = rows.map(function (r) { return "<tr><td>" + esc(r.date) + "</td><td>" + esc(r.request) + "</td><td>" + esc(r.what_changed) + '</td><td class="num">' + r.minutes + "</td></tr>"; }).join("");
    var used = R.months[m];
    $("#budget-fill").style.width = Math.min(100, used / 360 * 100) + "%";
    var h = Math.floor(used / 60), mm = used % 60;
    $("#budget-text").textContent = h + " h " + (mm ? mm + " min" : "") + " of 6 h · " + rows.length + " changes";
  }
  logShow(months[0]);

  // ---------- checklist ----------
  var KEY = "tansy-check-v1", saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  var cl = $("#checklist"), total = 0;
  R.checklist.forEach(function (g, gi) {
    var div = document.createElement("div"); div.className = "cl-group";
    div.innerHTML = "<h3>" + esc(g.group) + "</h3>" + g.items.map(function (it, ii) {
      total++; var id = "c" + gi + "-" + ii;
      return '<label class="cl-item"><input type="checkbox" data-k="' + id + '"' + (saved[id] ? " checked" : "") + "><span>" + esc(it) + "</span></label>";
    }).join("");
    cl.appendChild(div);
  });
  var prog = document.createElement("p"); prog.className = "cl-progress"; cl.appendChild(prog);
  function count() { var n = cl.querySelectorAll("input:checked").length; prog.textContent = n + " of " + total + " done"; }
  cl.addEventListener("change", function (e) { saved[e.target.dataset.k] = e.target.checked; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (x) {} count(); });
  $("#check-reset").addEventListener("click", function () { saved = {}; try { localStorage.removeItem(KEY); } catch (x) {} cl.querySelectorAll("input").forEach(function (i) { i.checked = false; }); count(); });
  count();

  // ---------- month note ----------
  var lines = R.note.trim().split("\n"), subj = lines.shift().replace(/^Subject:\s*/, "");
  var paras = lines.join("\n").trim().split(/\n\s*\n/);
  $("#mail").innerHTML = '<div class="mail-head"><b>' + esc(subj) + "</b><br>From Alex to the shop · example</div><div class=\"mail-body\">" + paras.map(function (p) { return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>"; }).join("") + "</div>";

  // ---------- files and checks ----------
  $("#files-table tbody").innerHTML = R.files.map(function (f) { return "<tr><td>" + esc(f.name) + '</td><td class="num">' + kb(f.bytes) + "</td></tr>"; }).join("");
  var nb = R.before.filter(function (x) { return x.ok; }).length, na = R.after.filter(function (x) { return x.ok; }).length;
  $("#score-before").textContent = nb + "/" + R.before.length; $("#score-after").textContent = na + "/" + R.after.length;
  $("#check-list").innerHTML = R.after.map(function (a, i) {
    var b = R.before[i];
    return "<li><span>" + esc(a.name) + '</span><span class="' + (b.ok ? "ok" : "bad") + '">old ' + (b.ok ? "pass" : "fail") + '</span><span class="' + (a.ok ? "ok" : "bad") + '">new ' + (a.ok ? "pass" : "fail") + '</span><span class="detail">' + esc(b.detail) + " → " + esc(a.detail) + "</span></li>";
  }).join("");

  var nk = R.kit.filter(function (x) { return x.ok; }).length;
  $("#kit-score").textContent = "· " + nk + "/" + R.kit.length + " pass";
  $("#kit-list").innerHTML = R.kit.map(function (k) { return "<li><span>" + esc(k.name) + '</span><span></span><span class="' + (k.ok ? "ok" : "bad") + '">' + (k.ok ? "pass" : "fail") + '</span><span class="detail">' + esc(k.detail) + "</span></li>"; }).join("");

  // ---------- nav highlight ----------
  var links = document.querySelectorAll(".top-nav a");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (l) { l.classList.toggle("on", l.getAttribute("href") === "#" + e.target.id); }); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { io.observe(s); });
  }
})();
