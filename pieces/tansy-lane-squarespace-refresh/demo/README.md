# Tansy Lane Flowers: a Squarespace refresh and monthly care plan (concept demo)

A fix-up of a tired Squarespace 7.1 site for **Tansy Lane Flowers**, a made-up flower shop in a made-up town, plus a 6 hour a month care plan to keep it current. The shop, its prices, the old site and the update log are all made up. This isn't client work.

Live page: https://alexmercerprojects.com/tansy-lane-squarespace-refresh/

## What's here

- `index.html` the write-up: a before and after slider (computer and phone), the twelve problems pinned on the old homepage, Site Styles before and after with contrast numbers, page titles and descriptions, the code with a live open-today line, the care plan with an example update log, the monthly check and an example month note, and the file list with the checks.
- `before/` the old homepage, rebuilt in HTML as it was, problems included. The Order Now button goes to `before/shop-1.html`, a Page Not Found.
- `after/` the new homepage, rebuilt in HTML to match a Squarespace 7.1 layout.
- `kit/` the files for Squarespace: `custom.css`, `footer-injection.html` (the open-today script), `hours-block.html`, `url-mappings.txt`, `site-styles.md`, `seo.csv`, and the care plan files (`monthly-checklist.md`, `request-template.txt`, `update-log.csv`, `month-note-example.md`).
- `downloads/tansy-lane-site-care-kit.zip` the kit in one zip.
- `checks.txt` output of the checks.

## Key features

- Twelve problems found on the old homepage, each pinned on a full-page screenshot with the fix and the Squarespace panel it lives in
- Most fixes done in Site Styles and page settings; 40 lines of commented Custom CSS for the rest, no `!important`
- An open-today script for Code Injection that writes "Open now until 6 PM. Order by 2 PM for same-day pickup." or "Closed now. Opens Tuesday at 9 AM." from one hours list with holidays, in the shop's time zone, tested at 12 fixed times
- URL mappings for the dead links, in the exact format the panel accepts
- New page titles and descriptions for six pages, all length-checked
- A care plan: how changes come in, a monthly check, an example three-month log against a 6 hour budget, and an example month note
- 28 checks on the new page, its colors and the kit, also run on the old page for comparison (1 of 10 page checks pass there)

## Build

Needs Python 3 with Pillow and fontTools, Node 18 or newer, and Google Chrome for the screenshots.

```
python3 tools/prep_assets.py      # fonts and photos (needs the raw photos in tools/_photos_raw)
python3 tools/build.py            # footer-injection.html, the zip, data/report.js and checks.txt
python3 -m http.server 8731       # then, in another shell:
node tools/page_shots.mjs         # the before and after screenshots used on the page
node tools/shot.mjs http://127.0.0.1:8731/ out   # full-page screenshots and an overflow check
```

## Licenses

Code is MIT. Fonts are under the SIL Open Font License 1.1, see `assets/fonts/LICENSE.txt`. Photos are CC0 from Wikimedia Commons, see `CREDITS.md`.
