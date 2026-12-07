// Screenshots of the old and new homepages for the write-up, plus where each problem sits on the old page.
// Needs a local server at the repo root: python3 -m http.server 8731
// Usage: node tools/page_shots.mjs [base-url]
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:8731";
const out = "assets/img/shots"; mkdirSync(out, { recursive: true });
const port = 9800 + Math.floor(Math.random() * 100);
const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, "--user-data-dir=/tmp/tansy-ps-" + port, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60; i++) { try { const t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = t.find((x) => x.type === "page"); if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJS = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result.result.value;
await send("Page.enable"); await send("Runtime.enable");
async function load(url, w, h, dpr, mobile) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
  await send("Page.navigate", { url }); await sleep(1500);
  await evalJS(`document.fonts.ready.then(()=>1)`);
  await evalJS(`(async()=>{document.documentElement.style.scrollBehavior="auto";const H=document.documentElement.scrollHeight;for(let y=0;y<H;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0);await new Promise(r=>setTimeout(r,900));return 1})()`);
}
async function shot(name, w, h, full = false) {
  const H = full ? await evalJS("document.documentElement.scrollHeight") : h;
  const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full, clip: { x: 0, y: 0, width: w, height: H, scale: 1 } });
  writeFileSync(`${out}/${name}.png`, Buffer.from(r.result.data, "base64"));
  return H;
}
// Desktop tops for the slider (1440 x 900, no demo bar)
for (const v of ["before", "after"]) { await load(`${base}/${v}/index.html?shot`, 1440, 900, 1, false); await shot(`${v}-desktop`, 1440, 900); }
// Phone tops (390 x 844 at 2x)
for (const v of ["before", "after"]) { await load(`${base}/${v}/index.html?shot`, 390, 844, 2, true); await shot(`${v}-phone`, 390, 844); }
// Full old page and the problem spots on it
await load(`${base}/before/index.html?shot`, 1440, 900, 1, false);
const H = await shot("before-full", 1440, 900, true);
const sel = { announce: ".announce a", order: ".hero .btn-old", phone: ".call img", hero: ".hero h1", fonts: ".logo", grey: ".about p", hours: ".hours .small", photos: ".grid3 div:nth-child(2) img", blog: ".post a", form: ".nl input", footer: ".ftr p" };
const boxes = await evalJS(`(() => { const s = ${JSON.stringify(sel)}; const o = {}; for (const k in s) { const e = document.querySelector(s[k]); const r = e.getBoundingClientRect(); o[k] = { x: +(Math.max(3, (r.left - 22) / 1440 * 100)).toFixed(2), y: +((r.top + scrollY + r.height / 2) / ${H} * 100).toFixed(2) }; } return o; })()`);
writeFileSync("data/pins.json", JSON.stringify({ height: H, pins: boxes }, null, 1));
console.log(H, JSON.stringify(boxes));
// WebP copies for the page; the PNGs stay out of the repo
const conv = spawn("python3", ["-c", `
from PIL import Image
import glob, os
for f in glob.glob("${out}/*.png"):
    im = Image.open(f).convert("RGB")
    if "full" in f: im = im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS)
    elif "phone" in f: im = im.resize((585, round(im.height * 585 / im.width)), Image.LANCZOS)
    im.save(f[:-4] + ".webp", "WEBP", quality=80, method=6)
    os.remove(f)
`], { stdio: "inherit" });
await new Promise((r) => conv.on("close", r));
ws.close(); chrome.kill();
