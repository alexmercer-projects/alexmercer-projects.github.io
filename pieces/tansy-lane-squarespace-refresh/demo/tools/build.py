"""Build the kit and run the checks.

- kit/footer-injection.html from kit/hours.js
- downloads/tansy-lane-site-care-kit.zip
- checks on the before and after pages, the kit and the hours script
- data/report.js (read by index.html) and checks.txt

Run from anywhere: python3 tools/build.py
"""
import csv
import json
import re
import subprocess
import zipfile
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KIT = ROOT / "kit"
YEAR = 2026


# ---------- helpers ----------
def hex_rgb(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def lum(h):
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in hex_rgb(h)]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return round((la + 0.05) / (lb + 0.05), 2)


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.desc = None
        self.h1 = 0
        self.imgs = []
        self.links = []
        self.ids = set()
        self.inputs = []
        self.labels = set()
        self.text = []
        self._in = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "meta" and a.get("name") == "description":
            self.desc = a.get("content", "")
        if tag == "h1":
            self.h1 += 1
        if tag == "img":
            self.imgs.append(a)
        if tag == "a" and "href" in a:
            self.links.append(a["href"])
        if tag == "input" and a.get("type") not in ("hidden", "submit"):
            self.inputs.append(a)
        if tag == "label" and "for" in a:
            self.labels.add(a["for"])
        self._in.append(tag)

    def handle_endtag(self, tag):
        if self._in and self._in[-1] == tag:
            self._in.pop()

    def handle_data(self, data):
        if self._in and self._in[-1] == "title":
            self.title += data
        elif not (self._in and self._in[-1] in ("script", "style")):
            self.text.append(data)


def parse(path):
    p = Page()
    p.feed(path.read_text())
    p.body = " ".join(" ".join(p.text).split())
    return p


def css_fonts(css):
    return sorted(set(re.findall(r'@font-face\{font-family:"([^"]+)"', css)))


# ---------- page checks ----------
def page_checks(folder):
    page = parse(ROOT / folder / "index.html")
    css = (ROOT / folder / "style.css").read_text()
    out = []

    def add(name, ok, detail):
        out.append({"name": name, "ok": bool(ok), "detail": detail})

    t = page.title.strip()
    add("Page title says what and where", 30 <= len(t) <= 60 and not t.lower().startswith("home"), f'"{t}" ({len(t)} characters)')
    d = page.desc or ""
    add("Search description, 70 to 160 characters", 70 <= len(d) <= 160, f"{len(d)} characters" if d else "missing")
    add("One main heading (h1)", page.h1 == 1, f"{page.h1} found")
    alts = sum(1 for i in page.imgs if i.get("alt", "").strip())
    add("Every photo has alt text", alts == len(page.imgs), f"{alts} of {len(page.imgs)}")
    sized = sum(1 for i in page.imgs if i.get("srcset"))
    add("Photos come in phone and desktop sizes", sized == len(page.imgs), f"{sized} of {len(page.imgs)} have srcset")
    tel = [l for l in page.links if l.startswith("tel:")]
    add("Phone number is a tap-to-call link", len(tel) > 0, f"{len(tel)} tel: links" if tel else "number is only inside an image")
    dead = []
    for l in page.links:
        if l.startswith("#") and len(l) > 1 and l[1:] not in page.ids:
            dead.append(l)
        elif not re.match(r"^(#|https?:|mailto:|tel:|\.\./)", l):
            target = ROOT / folder / l.split("#")[0]
            if not target.exists() or "Page Not Found" in target.read_text():
                dead.append(l)
    add("Every link goes somewhere real", not dead, ", ".join(sorted(set(dead))) if dead else f"{len(page.links)} links checked")
    unl = [i for i in page.inputs if i.get("id") not in page.labels]
    add("Form fields have labels", not unl, f"{len(unl)} without a label" if unl else f"{len(page.inputs)} labelled")
    fonts = [f for f in css_fonts(css)]
    add("Two font families at most", len(fonts) <= 2, ", ".join(fonts))
    years = sorted(set(int(y) for y in re.findall(r"\b(20[12]\d)\b", page.body) if int(y) < YEAR))
    add("No out-of-date years on the page", not years, ", ".join(map(str, years)) if years else "none")
    return out


# ---------- color checks ----------
BODY_PAIRS = {
    "before": [("Body text", "#A0A0A0", "#FFFFFF"), ("Nav links", "#888888", "#FFFFFF"), ("Footer text", "#999999", "#333333")],
    "after": [
        ("Body text", "#2B2220", "#FBF7F1"), ("Secondary text", "#5A4D48", "#FBF7F1"), ("Links and labels", "#9E3B4E", "#FBF7F1"),
        ("Button text", "#FFFFFF", "#9E3B4E"), ("Visit section text", "#5A4D48", "#F3E3DC"), ("Text on dark sections", "#D9CCC5", "#2E2426"),
        ("Labels on dark sections", "#F0B9C3", "#2E2426"), ("Footer small print", "#B9AAA3", "#2E2426"),
    ],
}


def color_checks(which):
    return [{"name": n, "fg": f, "bg": b, "ratio": contrast(f, b), "ok": contrast(f, b) >= 4.5} for n, f, b in BODY_PAIRS[which]]


# ---------- kit ----------
def build_injection():
    js = (KIT / "hours.js").read_text()
    (KIT / "footer-injection.html").write_text("<!-- Tansy Lane Flowers: paste into Code Injection > Footer -->\n<script>\n" + js + "</script>\n")


def kit_checks():
    out = []

    def add(name, ok, detail):
        out.append({"name": name, "ok": bool(ok), "detail": detail})

    css = (KIT / "custom.css").read_text()
    body = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    add("Custom CSS braces balance", body.count("{") == body.count("}"), f"{body.count('{')} open, {body.count('}')} close")
    lines = [l for l in css.splitlines() if l.strip()]
    rules = len(re.findall(r"\{", body)) - len(re.findall(r"@media", body))
    add("Custom CSS stays small", len(lines) <= 60, f"{len(lines)} lines, {rules} rules")
    sections = len(re.findall(r"/\* \d+\.", css))
    add("Every CSS block has a comment saying why", sections >= 7, f"{sections} numbered comments")
    add("No !important in the CSS", "!important" not in body, "none" if "!important" not in body else "found")
    maps = (KIT / "url-mappings.txt").read_text().strip().splitlines()
    good = all(re.fullmatch(r"/\S* -> /\S* 30[12]", m) for m in maps)
    add("URL mappings use the /old -> /new 301 format, nothing else", good, f"{len(maps)} redirects")
    rows = list(csv.DictReader(open(KIT / "seo.csv")))
    t_ok = all(30 <= len(r["new_title"]) <= 60 for r in rows)
    d_ok = all(70 <= len(r["new_description"]) <= 160 for r in rows)
    add("New page titles 30 to 60 characters", t_ok, ", ".join(str(len(r["new_title"])) for r in rows))
    add("New descriptions 70 to 160 characters", d_ok, ", ".join(str(len(r["new_description"])) for r in rows))
    titles = [r["new_title"] for r in rows]
    add("No two pages share a title", len(set(titles)) == len(titles), f"{len(titles)} unique")
    r = subprocess.run(["node", str(ROOT / "tools" / "test_hours.cjs")], capture_output=True, text=True)
    last = r.stdout.strip().splitlines()[-1]
    add("Open-today script gives the right line at 12 test times", r.returncode == 0, last)
    log = list(csv.DictReader(open(KIT / "update-log.csv")))
    months = {}
    for row in log:
        months[row["month"]] = months.get(row["month"], 0) + int(row["minutes"])
    add("Example months stay inside the 6 hour budget", all(m <= 360 for m in months.values()), ", ".join(f"{k} {v} min" for k, v in months.items()))
    return out, rows, log, months


def make_zip():
    files = ["README.md", "custom.css", "footer-injection.html", "hours.js", "hours-block.html", "url-mappings.txt", "site-styles.md", "seo.csv", "monthly-checklist.md", "update-log.csv", "request-template.txt", "month-note-example.md"]
    dest = ROOT / "downloads" / "tansy-lane-site-care-kit.zip"
    dest.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as z:
        for f in files:
            zi = zipfile.ZipInfo("tansy-lane-site-care-kit/" + f, date_time=(2026, 12, 6, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(zi, (KIT / f).read_bytes())
    return [{"name": f, "bytes": (KIT / f).stat().st_size} for f in files], dest.stat().st_size


def main():
    build_injection()
    before, after = page_checks("before"), page_checks("after")
    cb, ca = color_checks("before"), color_checks("after")
    kit, seo, log, months = kit_checks()
    files, zip_bytes = make_zip()
    code = {f: (KIT / f).read_text() for f in ["custom.css", "footer-injection.html", "url-mappings.txt", "hours-block.html"]}
    checklist = []
    for line in (KIT / "monthly-checklist.md").read_text().splitlines():
        if line.startswith("## "):
            checklist.append({"group": line[3:], "items": []})
        elif line.startswith("- [ ] "):
            checklist[-1]["items"].append(line[6:])
    note = (KIT / "month-note-example.md").read_text()
    report = {"code": code, "checklist": checklist, "note": note, "before": before, "after": after, "colorsBefore": cb, "colorsAfter": ca, "kit": kit,
              "seo": seo, "log": log, "months": months, "files": files, "zipBytes": zip_bytes}
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data" / "report.js").write_text("window.REPORT = " + json.dumps(report, indent=1, ensure_ascii=False) + ";\n")

    lines = ["Tansy Lane Flowers: checks", ""]
    for label, rows in (("Old homepage", before), ("New homepage", after)):
        n = sum(r["ok"] for r in rows)
        lines.append(f"{label}: {n}/{len(rows)}")
        lines += [f"  {'pass' if r['ok'] else 'FAIL'}  {r['name']}: {r['detail']}" for r in rows]
        lines.append("")
    for label, rows in (("Old text colors", cb), ("New text colors", ca)):
        n = sum(r["ok"] for r in rows)
        lines.append(f"{label}: {n}/{len(rows)} pass 4.5 to 1")
        lines += [f"  {'pass' if r['ok'] else 'FAIL'}  {r['name']} {r['fg']} on {r['bg']}: {r['ratio']} to 1" for r in rows]
        lines.append("")
    n = sum(r["ok"] for r in kit)
    lines.append(f"Kit: {n}/{len(kit)}")
    lines += [f"  {'pass' if r['ok'] else 'FAIL'}  {r['name']}: {r['detail']}" for r in kit]
    (ROOT / "checks.txt").write_text("\n".join(lines) + "\n")
    print("\n".join(lines))
    new_fail = [r for r in after + ca + kit if not r["ok"]]
    if new_fail:
        raise SystemExit(f"{len(new_fail)} checks on the new site or kit failed")


if __name__ == "__main__":
    main()
