# Site Styles settings (Squarespace 7.1)

Open any page, click the paintbrush, and set these. Most of the new look comes from here, not from CSS.

## Fonts

| Use | Before | After |
|---|---|---|
| Headings | Playfair Display, italic | Cormorant Garamond, 600 |
| Paragraphs | Raleway, 300 (light) | Instrument Sans, 400 |
| Buttons | Raleway, 600, spaced capitals | Instrument Sans, 600, normal case |
| Logo | Dancing Script image | Site title in Cormorant Garamond, 600 |

Search for each font in the font picker first. If one isn't listed, upload the .woff2 file under Fonts (both are under the SIL Open Font License, which allows this).

## Colors (palette)

| Slot | Hex | Used for |
|---|---|---|
| Lightest | #FBF7F1 | Page background |
| Light | #F3E3DC | Visit section |
| Accent | #9E3B4E | Buttons, links, small labels |
| Dark | #2E2426 | Announcement bar, weddings section, footer |
| Darkest | #2B2220 | Body text |

Section themes: most sections on Lightest 1, the Visit section on Light 1, the weddings section and footer on Dark 1. In each theme, set paragraph text to the darkest color, not a grey.

## Buttons

One style for all three button types: pill shape, solid accent for primary, outline accent for secondary, cream for buttons on dark sections. Padding medium, no all caps.

## Contrast (worked out by tools/check.py)

All text pairs above pass WCAG AA (4.5 to 1). The old grey text (#A0A0A0 on white) was 2.6 to 1.
