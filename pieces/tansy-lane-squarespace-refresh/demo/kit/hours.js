/* Tansy Lane Flowers: "open today" line.
   Goes in the Footer box of the Code Injection panel (Settings > Developer Tools >
   Code Injection; older menus say Settings > Advanced). Needs the Core plan or higher.
   footer-injection.html is this file already wrapped in <script> tags.
   Where the line shows up:
   - any element with data-tl-hours, for example <span data-tl-hours></span> in a Code block
   - the announcement bar, if its text contains [today] (type it in the bar's text field)
   Edit HOURS and SPECIAL below when the hours change. Times are 24 hour, shop time. */
(function () {
  var TZ = "America/New_York";
  // 0 = Sunday. null = closed. cutoff = last time for same-day pickup orders.
  var HOURS = {
    0: { open: "10:00", close: "14:00", cutoff: "12:00" },
    1: null,
    2: { open: "09:00", close: "18:00", cutoff: "14:00" },
    3: { open: "09:00", close: "18:00", cutoff: "14:00" },
    4: { open: "09:00", close: "18:00", cutoff: "14:00" },
    5: { open: "09:00", close: "18:00", cutoff: "14:00" },
    6: { open: "09:00", close: "16:00", cutoff: "12:00" }
  };
  // Holidays and one-off changes, by shop date. null = closed all day.
  var SPECIAL = {
    "2026-12-24": { open: "09:00", close: "13:00", cutoff: "11:00" },
    "2026-12-25": null,
    "2026-12-26": null,
    "2027-01-01": null,
    "2027-02-14": { open: "08:00", close: "17:00", cutoff: "15:00" }
  };
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function shopNow(date) {
    var p = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short"
    }).formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
    var wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
    return { ymd: p.year + "-" + p.month + "-" + p.day, day: wd, mins: (+p.hour) * 60 + (+p.minute) };
  }
  function toMins(t) { var a = t.split(":"); return (+a[0]) * 60 + (+a[1]); }
  function label(t) {
    var m = toMins(t), h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return h + (mm ? ":" + (mm < 10 ? "0" : "") + mm : "") + " " + ap;
  }
  function addDays(ymd, n) {
    var d = new Date(ymd + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function hoursFor(ymd, day) {
    return Object.prototype.hasOwnProperty.call(SPECIAL, ymd) ? SPECIAL[ymd] : HOURS[day];
  }
  function nextOpen(now) {
    for (var i = 1; i <= 14; i++) {
      var ymd = addDays(now.ymd, i), day = (now.day + i) % 7, h = hoursFor(ymd, day);
      if (h) return { when: i === 1 ? "tomorrow" : DAYS[day], h: h };
    }
    return null;
  }
  function message(date) {
    var now = shopNow(date || new Date()), h = hoursFor(now.ymd, now.day);
    if (h && now.mins < toMins(h.open)) return "Opens today at " + label(h.open) + ".";
    if (h && now.mins < toMins(h.close)) {
      var s = "Open now until " + label(h.close) + ".";
      if (now.mins < toMins(h.cutoff)) return s + " Order by " + label(h.cutoff) + " for same-day pickup.";
      var n = nextOpen(now);
      return s + (n ? " Orders placed now are ready " + n.when + "." : "");
    }
    var nx = nextOpen(now);
    return "Closed now." + (nx ? " Opens " + nx.when + " at " + label(nx.h.open) + "." : "");
  }
  function run() {
    var text = message();
    var els = document.querySelectorAll("[data-tl-hours]");
    for (var i = 0; i < els.length; i++) els[i].textContent = text;
    // Announcement bar: swap the [today] token. Check the class in your inspector if it stops working.
    var bar = document.querySelector(".sqs-announcement-bar-dropzone");
    if (bar && bar.textContent.indexOf("[today]") > -1) {
      var walk = document.createTreeWalker(bar, NodeFilter.SHOW_TEXT), n;
      while ((n = walk.nextNode())) n.nodeValue = n.nodeValue.split("[today]").join(text);
    }
    var today = shopNow(new Date()).day, rows = document.querySelectorAll("[data-tl-day]");
    for (var j = 0; j < rows.length; j++) {
      if (+rows[j].getAttribute("data-tl-day") === today) rows[j].setAttribute("data-today", "");
    }
  }
  if (typeof window !== "undefined") {
    window.tansyHours = { message: message };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  } else if (typeof module !== "undefined") {
    module.exports = { message: message };
  }
})();
