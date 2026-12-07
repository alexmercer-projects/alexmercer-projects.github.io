#!/usr/bin/env node
// Builds the static site into ./dist from pieces.json, site.json, ./pieces and ./src.
// No dependencies: needs Node 18 or newer. Run: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { markdown } from './src/lib/markdown.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
const PIECES_DIR = path.join(ROOT, 'pieces');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const pieces = JSON.parse(fs.readFileSync(path.join(ROOT, 'pieces.json'), 'utf8'));

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mailto = `mailto:${site.email}?subject=${encodeURIComponent(site.mailSubject)}`;
const groupOf = (cat) => (site.filterGroups && site.filterGroups[cat]) || cat;
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const copyDir = (from, to) => fs.cpSync(from, to, { recursive: true });
const ensure = (d) => fs.mkdirSync(d, { recursive: true });
const sizeOf = (f) => {
  const b = fs.statSync(f).size;
  return b >= 1024 * 1024 ? (b / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
};
const fail = (msg) => { console.error('\n  Build stopped: ' + msg + '\n'); process.exit(1); };

const icon = {
  dl: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 1v8M3 5.5L7 9.5l4-4M1.5 12.5h11"/></svg>',
  copy: '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4.5" y="4.5" width="9" height="9"/><path d="M10.5 4.5V1.5h-9v9h3"/></svg>',
};

// ---------- validate ----------
const REQUIRED = ['id', 'title', 'short', 'category', 'folder', 'summary', 'cover'];
const ids = new Set();
pieces.forEach((p, i) => {
  for (const k of REQUIRED) if (!p[k]) fail(`piece #${i + 1} (${p.id || 'no id'}) is missing "${k}" in pieces.json`);
  if (ids.has(p.id)) fail(`two pieces share the id "${p.id}"`);
  ids.add(p.id);
  if (!/^[a-z0-9-]+$/.test(p.id)) fail(`id "${p.id}" should only use lowercase letters, numbers and dashes`);
  const need = [p.cover, p.coverWide, p.coverPhone, p.demo, p.reading, ...(p.downloads || []).map((d) => (typeof d === 'string' ? d : d.file)),
    ...(p.gallery || []).map((g) => g.src), ...(p.snippets || []).map((s) => s.file)].filter(Boolean);
  for (const f of need) if (!fs.existsSync(path.join(PIECES_DIR, f))) fail(`"${p.id}" points at pieces/${f}, which does not exist`);
});
const featured = pieces.find((p) => p.featured) || null;

// ---------- paths inside dist ----------
// Each piece lives at /work/<id>/ with demo/, files/ and img/ beside its index.html.
const assetUrl = (p, rel) => {
  // rel is relative to pieces/. Files inside the piece's demo folder are served from that demo copy.
  if (/^https?:\/\//.test(rel)) return rel; // outside links (e.g. a source repo) pass through
  const inFolder = rel.startsWith(p.folder + '/') ? rel.slice(p.folder.length + 1) : rel;
  if (inFolder.startsWith('demo/')) return inFolder;
  if (rel === p.cover) return 'img/cover.webp';
  if (rel === p.coverWide) return 'img/cover-wide.webp';
  if (rel === p.coverPhone) return 'img/cover-phone.webp';
  return 'img/' + path.basename(rel);
};
const dlName = (d) => (typeof d === 'string' ? d : d.file);

// ---------- shared chrome ----------
// The live address is optional. While site.json "url" is empty, canonical links and the
// sitemap are left out and the share image uses a relative path. Set it before publishing.
const SITE_URL = (site.url || '').replace(/\/$/, '');
function head({ title, description, root, canonical, image, noindex, baseScript }) {
  const url = SITE_URL;
  const robots = noindex || site.noindex ? '\n<meta name="robots" content="noindex">' : '';
  const abs = url ? `
<link rel="canonical" href="${url}${canonical}">
<meta property="og:url" content="${url}${canonical}">` : '';
  const img = url ? url + image : root + image.replace(/^\//, '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">${baseScript || ''}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">${robots}${abs}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#fbf8f2">
<link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${root}assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${root}assets/apple-touch-icon.png">
<link rel="preload" href="${root}assets/fonts/SchibstedGrotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/css/site.css">
<script src="${root}assets/js/site.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header" id="top">
  <div class="wrap">
    <a class="brand" href="${root ? root + 'index.html' : '#top'}">${esc(site.name)}</a>
    <nav class="site-nav" aria-label="Main">
      <a class="navlink" href="${root}index.html#work">Work</a>
      <a class="btn btn--accent" href="${mailto}">Email Alex</a>
    </nav>
  </div>
</header>
`;
}

function contact(heading, line) {
  return `<section class="contact" aria-labelledby="contact-title">
  <div class="wrap contact__inner">
    <div>
      <h2 id="contact-title">${heading}</h2>
      <p>${line}</p>
    </div>
    <div>
      <a href="${mailto}" class="contact__mail">${esc(site.email)}</a>
      <div class="contact__actions">
        <a class="btn btn--accent" href="${mailto}">Email Alex</a>
        <button class="btn js-only" type="button" data-copy="${esc(site.email)}" data-status="copy-status">${icon.copy} <span class="copy-label">Copy email</span></button>
      </div>
      <p id="copy-status" role="status"></p>
    </div>
  </div>
</section>`;
}

const footer = () => `<footer class="site-footer">
  <div class="wrap"><span>${esc(site.name)}</span><a href="#top">Back to top</a></div>
</footer>
</body>
</html>
`;

// ---------- homepage ----------
function card(p, index) {
  const name = p.title.split(': ')[0];
  return `<li data-group="${esc(groupOf(p.category))}"${p === featured ? ' data-featured' : ''}>
    <a class="card" href="work/${p.id}/index.html">
      <span class="card__image"><img src="work/${p.id}/img/cover.webp" alt="${esc(p.coverAlt || p.title)}" width="1200" height="900" ${index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></span>
      <span class="card__title">${esc(name)}</span>
      <span class="card__detail">${esc(p.short)}${p.label ? ' · ' + esc(p.label) : ''}</span>
    </a>
  </li>`;
}

function spotlight(p) {
  const page = `work/${p.id}/`;
  const downloads = p.downloads || [];
  const file = downloads.find(d => /\.xlsx$/i.test(dlName(d))) || downloads[0];
  return `<figure class="wrap spotlight">
    <a href="${page}index.html">
      <picture>${p.coverPhone ? `<source media="(max-width: 699px)" srcset="${page}img/cover-phone.webp">` : ''}
      <img src="${page}img/${p.coverWide ? 'cover-wide' : 'cover'}.webp" alt="${esc(p.coverAlt || p.title)}"></picture>
      ${esc(p.featuredTitle || p.title)}
    </a>
    <figcaption>
      <p>${esc(p.featuredLine || p.summary)}</p>
      ${p.demo ? `<a class="btn" href="${page}${esc(assetUrl(p, p.demo))}">${esc(p.demoLabel || 'Open the demo')}</a>` : ''}
      ${file ? `<a class="btn" href="${page}files/${esc(path.basename(dlName(file)))}" download>${esc(downloadLabel(file, downloads))}</a>` : ''}
    </figcaption>
  </figure>`;
}

// Old bookmarks still open the group that contains those projects.
const filterAliases = {
  Automations: ['automation'],
  Other: ['spreadsheets', 'ads', 'writing', '3d-modeling'],
};

function homepage() {
  const groups = new Set(pieces.map(p => groupOf(p.category)));
  const order = [...new Set([...(site.filterOrder || []), ...groups])].filter(g => groups.has(g));
  const filters = ['all', ...order].map(g => {
    const all = g === 'all';
    return `<button class="chip" type="button" data-filter="${esc(g)}" data-slug="${all ? 'work' : slugify(g)}" data-aliases="${(filterAliases[g] || []).join(' ')}" aria-controls="work-grid" aria-pressed="${all}">${all ? 'All' : esc(g)}</button>`;
  }).join('\n      ');
  const anchors = order.flatMap(g => [slugify(g), ...(filterAliases[g] || [])]);
  const intro = "I'm Alex. I can help you get a shop online, finish a half-built app or stop copying orders by hand.";

  return head({
    title: `${site.name} | Websites, small apps and automations`,
    description: "I'm Alex. I build websites, small apps and automations. Have a look at my work or email me about your project.",
    root: '', canonical: '/', image: '/assets/og.png',
  }) + `
<main id="main">
  <section class="wrap hero" aria-labelledby="hero-title">
    <h1 id="hero-title">I build websites,<br>small apps and <em>automations.</em></h1>
    <p class="hero__intro">${intro}</p>
  </section>
  ${featured ? spotlight(featured) : ''}
  <section class="wrap work" id="work" aria-labelledby="work-title">
    ${anchors.map(s => `<span class="anchor" id="${s}" aria-hidden="true"></span>`).join('')}
    <div class="work__head">
      <div>
        <h2 id="work-title">My work</h2>
        <p class="work__note">Some of these are client projects. Others I made as examples.</p>
      </div>
      <div class="filters" role="group" aria-label="Filter projects">${filters}</div>
    </div>
    <ul class="grid" id="work-grid" data-initial="${site.initialGridCount || 9}">
      ${pieces.map(card).join('\n      ')}
    </ul>
    <p id="grid-status" class="visually-hidden" role="status"></p>
    <div class="more" id="more" hidden>
      <button class="btn" type="button" aria-controls="work-grid" aria-expanded="false" data-less="Show fewer projects">Show all ${pieces.length} projects</button>
    </div>
  </section>
  <section class="wrap about" id="services" aria-labelledby="about">
    <h2 id="about">Working with me</h2>
    <p id="something-else">Tell me what you need and when you need it. I usually reply the same day. I'll give you a price before I start.</p>
  </section>
</main>
` + contact('Have a project in mind?', 'You can send me a link, a few notes or a file to look at.') + footer();
}

// ---------- project page ----------
function downloadLabel(d, all) {
  if (typeof d !== 'string' && d.label) return d.label;
  const f = dlName(d);
  const ext = path.extname(f).slice(1).toLowerCase();
  const kind = { pdf: 'PDF', xlsx: '.xlsx workbook', py: '.py script', php: '.php script', zip: '.zip of all files', md: '.md file' }[ext] || '.' + ext;
  const sameKind = all.filter((x) => path.extname(dlName(x)).toLowerCase() === '.' + ext).length > 1;
  if (!sameKind) return 'Download ' + kind;
  const nice = path.basename(f, path.extname(f)).replace(/[-_]+/g, ' ').replace(/\b(SAMPLE|DEMO|SPEC|EXAMPLE)\b/g, '').replace(/\s+/g, ' ').trim();
  return `Download ${kind}: ${nice}`;
}

function projectPage(p, i) {
  const prev = pieces[(i - 1 + pieces.length) % pieces.length];
  const next = pieces[(i + 1) % pieces.length];
  const dls = p.downloads || [];
  const actions = [];
  if (p.demo) actions.push(`<a class="btn btn--accent" href="${esc(assetUrl(p, p.demo))}">${esc(p.demoLabel || 'Open the demo')}</a>`);
  (p.extraLinks || []).forEach((l) => actions.push(`<a class="btn btn--panel" href="${esc(assetUrl(p, l.href))}">${esc(l.label)}</a>`));
  dls.forEach((d) => {
    const f = dlName(d);
    actions.push(`<a class="btn btn--panel dl" href="files/${esc(path.basename(f))}" download><span>${icon.dl} ${esc(downloadLabel(d, dls))}</span><small>${sizeOf(path.join(PIECES_DIR, f))}</small></a>`);
  });
  if (p.reading) actions.push(`<a class="btn" href="#read">Read it on this page</a>`);

  const coverSrc = p.coverWide ? 'img/cover-wide.webp' : 'img/cover.webp';
  const gallery = (p.gallery || []).length ? `
  <section class="p-section" aria-labelledby="g-title">
    <h2 id="g-title">A closer look</h2>
    <div class="gallery ${p.galleryStyle ? 'gallery--' + p.galleryStyle : p.gallery.length >= 3 ? 'gallery--3' : ''}">
      ${p.gallery.map((g) => `<figure><a href="${esc(assetUrl(p, g.src))}"><img src="${esc(assetUrl(p, g.src))}" alt="${esc(g.alt)}" loading="lazy" decoding="async"></a><figcaption>${esc(g.alt)}</figcaption></figure>`).join('\n      ')}
    </div>
  </section>` : '';

  let features = p.features;
  if (!features) {
    const readme = path.join(PIECES_DIR, p.folder, 'README.md');
    if (fs.existsSync(readme)) {
      const m = fs.readFileSync(readme, 'utf8').match(/## Key features\s*\n([\s\S]*?)(\n## |\s*$)/);
      if (m) features = m[1].split('\n').filter((l) => /^- /.test(l)).map((l) => l.slice(2).trim());
    }
  }
  const inlineMd = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const feats = features && features.length ? `
  <section class="p-section" aria-labelledby="f-title">
    <h2 id="f-title">What's in it</h2>
    <ul class="features">${features.map((f) => `<li><span>${inlineMd(f)}</span></li>`).join('')}</ul>
  </section>` : '';

  const snippets = (p.snippets || []).map((s) => {
    let text = fs.readFileSync(path.join(PIECES_DIR, s.file), 'utf8').replace(/\t/g, '  ');
    if (s.lines) text = text.split('\n').slice(s.lines[0] - 1, s.lines[1]).join('\n');
    return `<figure class="snippet" style="margin:0 0 20px"><figcaption class="reading__bar label"><span>${esc(path.basename(s.file))}</span><span>${esc(s.caption || '')}</span></figcaption><pre tabindex="0"><code>${esc(text.trimEnd())}</code></pre></figure>`;
  }).join('\n');
  const snip = snippets ? `
  <section class="p-section" aria-labelledby="s-title">
    <h2 id="s-title">${p.category === 'Automation' ? 'The output' : 'The code'}</h2>
    ${snippets}
  </section>` : '';

  const reading = p.reading ? `
  <section class="p-section" id="read" aria-labelledby="r-title">
    <h2 id="r-title">${esc(p.readingTitle || 'Read the sample')}</h2>
    <article class="reading">
      <div class="reading__bar label"><span>${esc(p.short)}</span>${p.label ? `<span>${esc(p.label)}</span>` : ''}</div>
      <div class="prose">
${markdown(fs.readFileSync(path.join(PIECES_DIR, p.reading), 'utf8'), { headingOffset: 1 })}
      </div>
    </article>
  </section>` : '';

  return head({
    title: `${p.title} | ${site.name}`,
    description: p.summary,
    root: '../../', canonical: `/work/${p.id}/`, image: `/work/${p.id}/img/cover.webp`,
  }) + `
<main id="main">
<div class="wrap">
  <nav class="crumbs label" aria-label="Breadcrumb"><a href="../../index.html#work">All the work</a><span aria-hidden="true">/</span><span>${esc(p.short)}</span></nav>
  <div class="p-head">
    <div>
      <p class="p-meta"><span class="tag">${esc(p.category)}</span>${p.label ? `<span class="tag tag--label">${esc(p.label)}</span>` : ''}</p>
      <h1>${esc(p.title)}</h1>
      <p class="p-summary">${esc(p.summary)}</p>
    </div>
    <aside class="p-side" aria-label="Open or download">
      <div class="p-actions">
        ${actions.join('\n        ')}
      </div>
      ${p.label ? `<p class="honesty"><b>${esc(p.label)}</b>${esc(p.labelNote || (site.labelNotes || {})[p.label] || '')}</p>` : ''}
    </aside>
  </div>
  <figure class="p-cover">
    <img src="${coverSrc}" alt="${esc(p.coverAlt || p.title)}" fetchpriority="high" decoding="async">
    <figcaption class="figcap"><span>${esc(p.short)}</span>${p.label ? `<span>${esc(p.label)}</span>` : ''}</figcaption>
  </figure>
${gallery}${feats}${snip}${reading}
  <nav class="pager" aria-label="More work">
    <a class="prev" href="../${prev.id}/index.html"><span class="label">Previous project</span><span class="t">${esc(prev.title)}</span></a>
    <a class="next" href="../${next.id}/index.html"><span class="label">Next project</span><span class="t">${esc(next.title)}</span></a>
  </nav>
</div>
</main>
` + contact('Need something similar?', "Tell me what you'd like it to do.") + footer();
}

// ---------- write ----------
fs.rmSync(DIST, { recursive: true, force: true });
ensure(DIST);
copyDir(path.join(ROOT, 'src/assets'), path.join(DIST, 'assets'));

pieces.forEach((p, i) => {
  const out = path.join(DIST, 'work', p.id);
  ensure(path.join(out, 'img'));
  const src = path.join(PIECES_DIR, p.folder);
  if (fs.existsSync(path.join(src, 'demo'))) copyDir(path.join(src, 'demo'), path.join(out, 'demo'));
  const imgs = [p.cover, p.coverWide, p.coverPhone, ...(p.gallery || []).map((g) => g.src)].filter(Boolean);
  for (const rel of imgs) {
    const url = assetUrl(p, rel);
    if (url.startsWith('img/')) fs.copyFileSync(path.join(PIECES_DIR, rel), path.join(out, url));
  }
  if ((p.downloads || []).length) {
    ensure(path.join(out, 'files'));
    for (const d of p.downloads) fs.copyFileSync(path.join(PIECES_DIR, dlName(d)), path.join(out, 'files', path.basename(dlName(d))));
  }
  fs.writeFileSync(path.join(out, 'index.html'), projectPage(p, i));
});

fs.writeFileSync(path.join(DIST, 'index.html'), homepage());
// GitHub Pages serves 404.html for any missing address, at that address. A <base> tag points its
// relative links back at the site root: the live address when site.json has one, otherwise the
// the part of the address before /work/ or /assets/, or else the first folder of a github.io
// project address (https://<name>.github.io/<repo>/).
const base404 = SITE_URL
  ? `\n<base href="${SITE_URL}/">`
  : `\n<script>(function(){var l=location.pathname,i=l.indexOf('/work/'),a=l.indexOf('/assets/'),p=l.split('/'),b='/';if(i>=0)b=l.slice(0,i+1);else if(a>=0)b=l.slice(0,a+1);else if(/\\.github\\.io$/.test(location.hostname)&&p.length>2)b='/'+p[1]+'/';document.write('<base href="'+b+'">');})()</script>`;
fs.writeFileSync(path.join(DIST, '404.html'), head({ title: `Page not found | ${site.name}`, description: 'Page not found.', root: '', canonical: '/404', image: '/assets/og.png', noindex: true, baseScript: base404 }) +
  `<main id="main" class="wrap missing"><h1>That page isn't here.</h1><a href="index.html#work">Browse my work</a></main>` + footer());
// GitHub Pages: .nojekyll serves every file as it is, without a Jekyll pass.
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
// A CNAME file keeps the custom domain attached when Actions publishes dist/.
if (SITE_URL) {
  fs.writeFileSync(path.join(DIST, 'CNAME'), `${new URL(SITE_URL).hostname}\n`);
}
fs.writeFileSync(path.join(DIST, 'robots.txt'), site.noindex ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n${SITE_URL ? `\nSitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);
if (SITE_URL) {
  const urls = ['/', ...pieces.map((p) => `/work/${p.id}/`)];
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
}

console.log(`Built ${pieces.length} pieces into dist/${featured ? ` (featured: ${featured.id})` : ' (no featured piece)'}.`);
