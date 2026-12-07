window.REPORT = {
 "code": {
  "custom.css": "/* Tansy Lane Flowers: Custom CSS for Squarespace 7.1\n   Paste into Website > Website Tools > Custom CSS. Works on every plan.\n   Fonts, colors and buttons are set in Site Styles (see site-styles.md). This file only\n   covers the few things the panels can't do. Check each selector in your browser's\n   inspector before pasting, since Squarespace changes its markup now and then. */\n\n/* 1. Announcement bar: normal case, smaller, no shouting */\n.sqs-announcement-bar-dropzone p {\n  font-size: 0.875rem;\n  letter-spacing: 0.01em;\n  text-transform: none;\n  margin: 0;\n}\n\n/* 2. Header button reads as the one main action */\n.header-actions-action--cta a {\n  border-radius: 999px;\n  padding: 0.8em 1.5em;\n}\n\n/* 3. Phone: keep the logo from making the header tall */\n@media screen and (max-width: 767px) {\n  .header-title-logo img {\n    max-height: 38px;\n    width: auto;\n  }\n}\n\n/* 4. Phone numbers and emails in text never break across lines */\n.sqs-block-html a[href^=\"tel:\"],\n.sqs-block-html a[href^=\"mailto:\"] {\n  white-space: nowrap;\n  text-underline-offset: 0.2em;\n}\n\n/* 5. Hours table from hours-block.html, with today's row picked out by the footer script */\n.tl-hours { width: 100%; max-width: 440px; border-collapse: collapse; }\n.tl-hours th, .tl-hours td { padding: 0.6em 0.75em; border-bottom: 1px solid #E0C9BF; text-align: left; font-weight: 400; }\n.tl-hours td { text-align: right; font-variant-numeric: tabular-nums; }\n.tl-hours tr[data-today] { background: #FBF7F1; }\n.tl-hours tr[data-today] th, .tl-hours tr[data-today] td { font-weight: 600; }\n\n/* 6. Footer links stay readable on the dark footer theme */\nfooter#footer-sections a { text-underline-offset: 0.2em; }\n\n/* 7. A focus ring people can see when they move through the site with a keyboard */\na:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid #9E3B4E; outline-offset: 3px; }\n",
  "footer-injection.html": "<!-- Tansy Lane Flowers: paste into Code Injection > Footer -->\n<script>\n/* Tansy Lane Flowers: \"open today\" line.\n   Goes in the Footer box of the Code Injection panel (Settings > Developer Tools >\n   Code Injection; older menus say Settings > Advanced). Needs the Core plan or higher.\n   footer-injection.html is this file already wrapped in <script> tags.\n   Where the line shows up:\n   - any element with data-tl-hours, for example <span data-tl-hours></span> in a Code block\n   - the announcement bar, if its text contains [today] (type it in the bar's text field)\n   Edit HOURS and SPECIAL below when the hours change. Times are 24 hour, shop time. */\n(function () {\n  var TZ = \"America/New_York\";\n  // 0 = Sunday. null = closed. cutoff = last time for same-day pickup orders.\n  var HOURS = {\n    0: { open: \"10:00\", close: \"14:00\", cutoff: \"12:00\" },\n    1: null,\n    2: { open: \"09:00\", close: \"18:00\", cutoff: \"14:00\" },\n    3: { open: \"09:00\", close: \"18:00\", cutoff: \"14:00\" },\n    4: { open: \"09:00\", close: \"18:00\", cutoff: \"14:00\" },\n    5: { open: \"09:00\", close: \"18:00\", cutoff: \"14:00\" },\n    6: { open: \"09:00\", close: \"16:00\", cutoff: \"12:00\" }\n  };\n  // Holidays and one-off changes, by shop date. null = closed all day.\n  var SPECIAL = {\n    \"2026-12-24\": { open: \"09:00\", close: \"13:00\", cutoff: \"11:00\" },\n    \"2026-12-25\": null,\n    \"2026-12-26\": null,\n    \"2027-01-01\": null,\n    \"2027-02-14\": { open: \"08:00\", close: \"17:00\", cutoff: \"15:00\" }\n  };\n  var DAYS = [\"Sunday\", \"Monday\", \"Tuesday\", \"Wednesday\", \"Thursday\", \"Friday\", \"Saturday\"];\n\n  function shopNow(date) {\n    var p = {};\n    new Intl.DateTimeFormat(\"en-US\", {\n      timeZone: TZ, year: \"numeric\", month: \"2-digit\", day: \"2-digit\",\n      hour: \"2-digit\", minute: \"2-digit\", hourCycle: \"h23\", weekday: \"short\"\n    }).formatToParts(date).forEach(function (x) { p[x.type] = x.value; });\n    var wd = [\"Sun\", \"Mon\", \"Tue\", \"Wed\", \"Thu\", \"Fri\", \"Sat\"].indexOf(p.weekday);\n    return { ymd: p.year + \"-\" + p.month + \"-\" + p.day, day: wd, mins: (+p.hour) * 60 + (+p.minute) };\n  }\n  function toMins(t) { var a = t.split(\":\"); return (+a[0]) * 60 + (+a[1]); }\n  function label(t) {\n    var m = toMins(t), h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? \"PM\" : \"AM\";\n    h = h % 12 || 12;\n    return h + (mm ? \":\" + (mm < 10 ? \"0\" : \"\") + mm : \"\") + \" \" + ap;\n  }\n  function addDays(ymd, n) {\n    var d = new Date(ymd + \"T12:00:00Z\");\n    d.setUTCDate(d.getUTCDate() + n);\n    return d.toISOString().slice(0, 10);\n  }\n  function hoursFor(ymd, day) {\n    return Object.prototype.hasOwnProperty.call(SPECIAL, ymd) ? SPECIAL[ymd] : HOURS[day];\n  }\n  function nextOpen(now) {\n    for (var i = 1; i <= 14; i++) {\n      var ymd = addDays(now.ymd, i), day = (now.day + i) % 7, h = hoursFor(ymd, day);\n      if (h) return { when: i === 1 ? \"tomorrow\" : DAYS[day], h: h };\n    }\n    return null;\n  }\n  function message(date) {\n    var now = shopNow(date || new Date()), h = hoursFor(now.ymd, now.day);\n    if (h && now.mins < toMins(h.open)) return \"Opens today at \" + label(h.open) + \".\";\n    if (h && now.mins < toMins(h.close)) {\n      var s = \"Open now until \" + label(h.close) + \".\";\n      if (now.mins < toMins(h.cutoff)) return s + \" Order by \" + label(h.cutoff) + \" for same-day pickup.\";\n      var n = nextOpen(now);\n      return s + (n ? \" Orders placed now are ready \" + n.when + \".\" : \"\");\n    }\n    var nx = nextOpen(now);\n    return \"Closed now.\" + (nx ? \" Opens \" + nx.when + \" at \" + label(nx.h.open) + \".\" : \"\");\n  }\n  function run() {\n    var text = message();\n    var els = document.querySelectorAll(\"[data-tl-hours]\");\n    for (var i = 0; i < els.length; i++) els[i].textContent = text;\n    // Announcement bar: swap the [today] token. Check the class in your inspector if it stops working.\n    var bar = document.querySelector(\".sqs-announcement-bar-dropzone\");\n    if (bar && bar.textContent.indexOf(\"[today]\") > -1) {\n      var walk = document.createTreeWalker(bar, NodeFilter.SHOW_TEXT), n;\n      while ((n = walk.nextNode())) n.nodeValue = n.nodeValue.split(\"[today]\").join(text);\n    }\n    var today = shopNow(new Date()).day, rows = document.querySelectorAll(\"[data-tl-day]\");\n    for (var j = 0; j < rows.length; j++) {\n      if (+rows[j].getAttribute(\"data-tl-day\") === today) rows[j].setAttribute(\"data-today\", \"\");\n    }\n  }\n  if (typeof window !== \"undefined\") {\n    window.tansyHours = { message: message };\n    if (document.readyState === \"loading\") document.addEventListener(\"DOMContentLoaded\", run); else run();\n  } else if (typeof module !== \"undefined\") {\n    module.exports = { message: message };\n  }\n})();\n</script>\n",
  "url-mappings.txt": "/shop-1 -> /shop 301\n/valentines-2025 -> /shop 301\n/copy-of-home -> / 301\n/blog/spring-is-here -> /weekly-stems 301\n",
  "hours-block.html": "<!-- Paste into a Code block on the Visit page. The footer script fills in the line and marks today's row. -->\n<p class=\"tl-today\"><span data-tl-hours>Open Tuesday to Sunday.</span></p>\n<table class=\"tl-hours\">\n  <caption style=\"position:absolute;left:-9999px\">Opening hours</caption>\n  <tbody>\n    <tr data-tl-day=\"2\"><th scope=\"row\">Tuesday</th><td>9 AM to 6 PM</td></tr>\n    <tr data-tl-day=\"3\"><th scope=\"row\">Wednesday</th><td>9 AM to 6 PM</td></tr>\n    <tr data-tl-day=\"4\"><th scope=\"row\">Thursday</th><td>9 AM to 6 PM</td></tr>\n    <tr data-tl-day=\"5\"><th scope=\"row\">Friday</th><td>9 AM to 6 PM</td></tr>\n    <tr data-tl-day=\"6\"><th scope=\"row\">Saturday</th><td>9 AM to 4 PM</td></tr>\n    <tr data-tl-day=\"0\"><th scope=\"row\">Sunday</th><td>10 AM to 2 PM</td></tr>\n    <tr data-tl-day=\"1\"><th scope=\"row\">Monday</th><td>Closed</td></tr>\n  </tbody>\n</table>\n"
 },
 "checklist": [
  {
   "group": "Things that change",
   "items": [
    "Hours in the footer script match the shop, including any holiday in the next 6 weeks",
    "The announcement bar says something true today",
    "Prices on the homepage, product pages and FAQ match each other",
    "Seasonal pages and products for last month are hidden, with a redirect if the link was shared"
   ]
  },
  {
   "group": "Things that break",
   "items": [
    "Every button and menu link opens the right page (no \"Page Not Found\")",
    "Send a test through each form and confirm the email arrives",
    "Tap the phone number on a phone and it starts a call",
    "Order button goes to checkout (place nothing, just reach it)"
   ]
  },
  {
   "group": "Things that slip",
   "items": [
    "New pages and posts have an SEO title and description",
    "New images have alt text and a plain file name",
    "Footer year is current",
    "Nothing new overflows sideways on a phone"
   ]
  },
  {
   "group": "Write it down",
   "items": [
    "Add each change to the update log with the time it took",
    "Send the month note"
   ]
  }
 ],
 "note": "Subject: Tansy Lane site, February\n\nHi,\n\nHere's what changed on the site in February.\n\nThe Valentine's dozen went up on the 2nd with the Feb 12 cutoff, and came down on the 15th. The old preorder link now goes to the shop page, so the one you posted on Instagram still works. Valentine's Day hours showed on the bar and the Visit page on the 14th.\n\nI added four of the eight new photos to the gallery and kept the other four for spring.\n\nThe monthly check turned up nothing broken. Forms are coming through and the phone link works.\n\nTime this month: 4 hours of the 6. The unused 2 hours don't roll over.\n\nNext month: the $32 weekly price change on the 3rd, and Easter hours. Send anything else whenever.\n\nAlex\n",
 "before": [
  {
   "name": "Page title says what and where",
   "ok": false,
   "detail": "\"Home — Tansy Lane Flowers\" (25 characters)"
  },
  {
   "name": "Search description, 70 to 160 characters",
   "ok": false,
   "detail": "missing"
  },
  {
   "name": "One main heading (h1)",
   "ok": true,
   "detail": "1 found"
  },
  {
   "name": "Every photo has alt text",
   "ok": false,
   "detail": "0 of 4"
  },
  {
   "name": "Photos come in phone and desktop sizes",
   "ok": false,
   "detail": "0 of 4 have srcset"
  },
  {
   "name": "Phone number is a tap-to-call link",
   "ok": false,
   "detail": "number is only inside an image"
  },
  {
   "name": "Every link goes somewhere real",
   "ok": false,
   "detail": "#instagram, shop-1.html"
  },
  {
   "name": "Form fields have labels",
   "ok": false,
   "detail": "1 without a label"
  },
  {
   "name": "Two font families at most",
   "ok": false,
   "detail": "Dancing Script, Playfair Display, Raleway"
  },
  {
   "name": "No out-of-date years on the page",
   "ok": false,
   "detail": "2021, 2022, 2024, 2025"
  }
 ],
 "after": [
  {
   "name": "Page title says what and where",
   "ok": true,
   "detail": "\"Tansy Lane Flowers | Flower shop in Halden Falls\" (48 characters)"
  },
  {
   "name": "Search description, 70 to 160 characters",
   "ok": true,
   "detail": "151 characters"
  },
  {
   "name": "One main heading (h1)",
   "ok": true,
   "detail": "1 found"
  },
  {
   "name": "Every photo has alt text",
   "ok": true,
   "detail": "6 of 6"
  },
  {
   "name": "Photos come in phone and desktop sizes",
   "ok": true,
   "detail": "6 of 6 have srcset"
  },
  {
   "name": "Phone number is a tap-to-call link",
   "ok": true,
   "detail": "4 tel: links"
  },
  {
   "name": "Every link goes somewhere real",
   "ok": true,
   "detail": "21 links checked"
  },
  {
   "name": "Form fields have labels",
   "ok": true,
   "detail": "1 labelled"
  },
  {
   "name": "Two font families at most",
   "ok": true,
   "detail": "Cormorant Garamond, Instrument Sans"
  },
  {
   "name": "No out-of-date years on the page",
   "ok": true,
   "detail": "none"
  }
 ],
 "colorsBefore": [
  {
   "name": "Body text",
   "fg": "#A0A0A0",
   "bg": "#FFFFFF",
   "ratio": 2.61,
   "ok": false
  },
  {
   "name": "Nav links",
   "fg": "#888888",
   "bg": "#FFFFFF",
   "ratio": 3.54,
   "ok": false
  },
  {
   "name": "Footer text",
   "fg": "#999999",
   "bg": "#333333",
   "ratio": 4.43,
   "ok": false
  }
 ],
 "colorsAfter": [
  {
   "name": "Body text",
   "fg": "#2B2220",
   "bg": "#FBF7F1",
   "ratio": 14.55,
   "ok": true
  },
  {
   "name": "Secondary text",
   "fg": "#5A4D48",
   "bg": "#FBF7F1",
   "ratio": 7.6,
   "ok": true
  },
  {
   "name": "Links and labels",
   "fg": "#9E3B4E",
   "bg": "#FBF7F1",
   "ratio": 6.17,
   "ok": true
  },
  {
   "name": "Button text",
   "fg": "#FFFFFF",
   "bg": "#9E3B4E",
   "ratio": 6.58,
   "ok": true
  },
  {
   "name": "Visit section text",
   "fg": "#5A4D48",
   "bg": "#F3E3DC",
   "ratio": 6.5,
   "ok": true
  },
  {
   "name": "Text on dark sections",
   "fg": "#D9CCC5",
   "bg": "#2E2426",
   "ratio": 9.59,
   "ok": true
  },
  {
   "name": "Labels on dark sections",
   "fg": "#F0B9C3",
   "bg": "#2E2426",
   "ratio": 8.9,
   "ok": true
  },
  {
   "name": "Footer small print",
   "fg": "#B9AAA3",
   "bg": "#2E2426",
   "ratio": 6.69,
   "ok": true
  }
 ],
 "kit": [
  {
   "name": "Custom CSS braces balance",
   "ok": true,
   "detail": "12 open, 12 close"
  },
  {
   "name": "Custom CSS stays small",
   "ok": true,
   "detail": "40 lines, 11 rules"
  },
  {
   "name": "Every CSS block has a comment saying why",
   "ok": true,
   "detail": "7 numbered comments"
  },
  {
   "name": "No !important in the CSS",
   "ok": true,
   "detail": "none"
  },
  {
   "name": "URL mappings use the /old -> /new 301 format, nothing else",
   "ok": true,
   "detail": "4 redirects"
  },
  {
   "name": "New page titles 30 to 60 characters",
   "ok": true,
   "detail": "48, 49, 55, 46, 57, 46"
  },
  {
   "name": "New descriptions 70 to 160 characters",
   "ok": true,
   "detail": "151, 137, 130, 127, 130, 119"
  },
  {
   "name": "No two pages share a title",
   "ok": true,
   "detail": "6 unique"
  },
  {
   "name": "Open-today script gives the right line at 12 test times",
   "ok": true,
   "detail": "12/12 hours cases pass"
  },
  {
   "name": "Example months stay inside the 6 hour budget",
   "ok": true,
   "detail": "February 240 min, March 225 min, April 225 min"
  }
 ],
 "seo": [
  {
   "page": "Home",
   "old_title": "Home — Tansy Lane Flowers",
   "new_title": "Tansy Lane Flowers | Flower shop in Halden Falls",
   "new_description": "Seasonal bouquets, weekly flower subscriptions and wedding flowers from a small shop on Mill Street in Halden Falls. Order by 2 PM for same-day pickup."
  },
  {
   "page": "Shop",
   "old_title": "Shop — Tansy Lane Flowers",
   "new_title": "Order flowers for pickup or delivery | Tansy Lane",
   "new_description": "Market bunches, wrapped bouquets and jug arrangements, ready the same day if you order by 2 PM. Delivery anywhere in Halden Falls for $8."
  },
  {
   "page": "Weekly stems",
   "old_title": "Copy of Shop — Tansy Lane Flowers",
   "new_title": "Weekly flower subscription in Halden Falls | Tansy Lane",
   "new_description": "A fresh bunch every Thursday, weekly or every other week. Pick up at the shop or add delivery in town, and skip or pause any week."
  },
  {
   "page": "Weddings",
   "old_title": "Weddings — Tansy Lane Flowers",
   "new_title": "Wedding and event flowers | Tansy Lane Flowers",
   "new_description": "Bouquets, tables and ceremony flowers for weddings of up to 150 guests. Send your date and venue and hear back within two days."
  },
  {
   "page": "Sympathy",
   "old_title": "Sympathy — Tansy Lane Flowers",
   "new_title": "Sympathy and funeral flowers in Halden Falls | Tansy Lane",
   "new_description": "Funeral and sympathy flowers, delivered to Halden Falls funeral homes and homes. Call the shop and we'll take care of the details."
  },
  {
   "page": "Visit",
   "old_title": "Contact — Tansy Lane Flowers",
   "new_title": "Hours, parking and pickup | Tansy Lane Flowers",
   "new_description": "Open Tuesday to Sunday at 14 Mill Street, Halden Falls. Hours, holiday changes, parking and the same-day pickup cutoff."
  }
 ],
 "log": [
  {
   "month": "February",
   "date": "Feb 2",
   "request": "Valentine's preorders",
   "what_changed": "Added a Valentine's dozen product with a Feb 12 order cutoff, and a [today] bar line pointing to it",
   "minutes": "75",
   "checked_on_phone": "yes"
  },
  {
   "month": "February",
   "date": "Feb 2",
   "request": "New hero photo",
   "what_changed": "Swapped the homepage photo for a red and pink bouquet, cropped for phone and desktop",
   "minutes": "20",
   "checked_on_phone": "yes"
  },
  {
   "month": "February",
   "date": "Feb 9",
   "request": "Valentine's Day hours",
   "what_changed": "Added 8 AM to 5 PM for Feb 14 to the hours script, so the bar and Visit page say it on the day",
   "minutes": "15",
   "checked_on_phone": "yes"
  },
  {
   "month": "February",
   "date": "Feb 15",
   "request": "Take down Valentine's",
   "what_changed": "Hid the product, put the normal bar text back, added a redirect for the old preorder link",
   "minutes": "20",
   "checked_on_phone": "yes"
  },
  {
   "month": "February",
   "date": "Feb 20",
   "request": "Monthly check",
   "what_changed": "Clicked every button and link, sent a test form, checked hours, phone view and page titles",
   "minutes": "45",
   "checked_on_phone": "yes"
  },
  {
   "month": "February",
   "date": "Feb 24",
   "request": "Eight new photos",
   "what_changed": "Resized, renamed and wrote alt text for photos sent from the shop, added four to the gallery",
   "minutes": "50",
   "checked_on_phone": "yes"
  },
  {
   "month": "February",
   "date": "Feb 27",
   "request": "Month note",
   "what_changed": "Wrote and sent the end-of-month note",
   "minutes": "15",
   "checked_on_phone": "n/a"
  },
  {
   "month": "March",
   "date": "Mar 3",
   "request": "Weekly stems price",
   "what_changed": "Changed $30 to $32 in the three places it appears (homepage, Weekly stems page, FAQ)",
   "minutes": "20",
   "checked_on_phone": "yes"
  },
  {
   "month": "March",
   "date": "Mar 6",
   "request": "Wedding form",
   "what_changed": "Added wedding date and venue fields to the inquiry form, set the email notification subject",
   "minutes": "40",
   "checked_on_phone": "yes"
  },
  {
   "month": "March",
   "date": "Mar 14",
   "request": "Easter",
   "what_changed": "Added Easter Sunday hours and a spring bunch product",
   "minutes": "45",
   "checked_on_phone": "yes"
  },
  {
   "month": "March",
   "date": "Mar 20",
   "request": "Monthly check",
   "what_changed": "Full click-through and test form; found the delivery FAQ still said $6, fixed it",
   "minutes": "45",
   "checked_on_phone": "yes"
  },
  {
   "month": "March",
   "date": "Mar 28",
   "request": "Mother's Day page",
   "what_changed": "Built the Mother's Day preorder page and left it disabled until Apr 15",
   "minutes": "60",
   "checked_on_phone": "yes"
  },
  {
   "month": "March",
   "date": "Mar 31",
   "request": "Month note",
   "what_changed": "Wrote and sent the end-of-month note",
   "minutes": "15",
   "checked_on_phone": "n/a"
  },
  {
   "month": "April",
   "date": "Apr 2",
   "request": "Spring photos",
   "what_changed": "Swapped the card photos on the homepage for spring stems",
   "minutes": "30",
   "checked_on_phone": "yes"
  },
  {
   "month": "April",
   "date": "Apr 15",
   "request": "Mother's Day live",
   "what_changed": "Enabled the page, added it to the menu and the bar, set the order cutoff",
   "minutes": "30",
   "checked_on_phone": "yes"
  },
  {
   "month": "April",
   "date": "Apr 18",
   "request": "Monthly check",
   "what_changed": "Full click-through; the delivery area link in the footer pointed to a deleted page, fixed with a redirect",
   "minutes": "50",
   "checked_on_phone": "yes"
  },
  {
   "month": "April",
   "date": "Apr 22",
   "request": "Tulip care post",
   "what_changed": "Formatted the shop's notes into a blog post with headings, photos, alt text and an SEO title",
   "minutes": "55",
   "checked_on_phone": "yes"
  },
  {
   "month": "April",
   "date": "Apr 25",
   "request": "Delivery area",
   "what_changed": "Added a short delivery area section listing the streets and towns covered",
   "minutes": "45",
   "checked_on_phone": "yes"
  },
  {
   "month": "April",
   "date": "Apr 29",
   "request": "Month note",
   "what_changed": "Wrote and sent the end-of-month note",
   "minutes": "15",
   "checked_on_phone": "n/a"
  }
 ],
 "months": {
  "February": 240,
  "March": 225,
  "April": 225
 },
 "files": [
  {
   "name": "README.md",
   "bytes": 1390
  },
  {
   "name": "custom.css",
   "bytes": 1880
  },
  {
   "name": "footer-injection.html",
   "bytes": 4634
  },
  {
   "name": "hours.js",
   "bytes": 4551
  },
  {
   "name": "hours-block.html",
   "bytes": 864
  },
  {
   "name": "url-mappings.txt",
   "bytes": 116
  },
  {
   "name": "site-styles.md",
   "bytes": 1444
  },
  {
   "name": "seo.csv",
   "bytes": 1396
  },
  {
   "name": "monthly-checklist.md",
   "bytes": 1043
  },
  {
   "name": "update-log.csv",
   "bytes": 2220
  },
  {
   "name": "request-template.txt",
   "bytes": 282
  },
  {
   "name": "month-note-example.md",
   "bytes": 711
  }
 ],
 "zipBytes": 11484
};
