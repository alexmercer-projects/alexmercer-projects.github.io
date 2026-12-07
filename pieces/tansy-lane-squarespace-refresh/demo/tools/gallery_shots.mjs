// Cover and gallery images for the portfolio card and work page.
// Usage: node tools/gallery_shots.mjs <base-url> <out-dir>
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
const [base = "http://127.0.0.1:8731", out = "/tmp/tansy-gallery"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const port = 9900 + Math.floor(Math.random() * 90);
const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, "--user-data-dir=/tmp/tansy-gs-" + port, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60; i++) { try { const t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = t.find((x) => x.type === "page"); if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJS = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result.result.value;
await send("Page.enable"); await send("Runtime.enable");
async function load(url, w, h, dpr = 1, mobile = false) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
  await send("Page.navigate", { url }); await sleep(1500);
  await evalJS(`document.fonts.ready.then(()=>1)`);
  await evalJS(`(async()=>{document.documentElement.style.scrollBehavior="auto";const H=document.documentElement.scrollHeight;for(let y=0;y<H;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,100))}scrollTo(0,0);await new Promise(r=>setTimeout(r,800));return 1})()`);
}
async function clip(name, sel, pad = 28) {
  const r = await evalJS(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});const b=e.getBoundingClientRect();return {x:b.left,y:b.top+scrollY,w:b.width,h:b.height}})()`);
  const s = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.w + pad * 2, height: r.h + pad * 2, scale: 1 } });
  writeFileSync(`${out}/${name}.png`, Buffer.from(s.result.data, "base64"));
}
// cover: the hero at 1080 wide, below the demo bar, saved at 1200 x 900
await load(`${base}/index.html`, 1080, 1000, 1200 / 1080);
const top = await evalJS(`document.querySelector('.am-demo-bar').offsetHeight + document.querySelector('.top').offsetHeight + 14`);
let s = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: top, width: 1080, height: 810, scale: 1 } });
writeFileSync(`${out}/cover-src.png`, Buffer.from(s.result.data, "base64"));
await load(`${base}/index.html`, 1440, 1080);
await evalJS(`document.querySelector('.audit-item:nth-child(3)').click()`); await sleep(900);
await clip("detail-audit", "#audit .audit", 24);
await clip("detail-styles", "#styles .styles");
await clip("detail-seo", "#seo");
await clip("detail-code", "#code .code-grid");
await clip("detail-care", "#care .log-box");
await clip("detail-check", "#care .care-grid");
await clip("detail-files", "#files .files-grid");
await load(`${base}/after/index.html?shot`, 1440, 900);
s = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1440, height: 900, scale: 1 } });
writeFileSync(`${out}/detail-new-site.png`, Buffer.from(s.result.data, "base64"));
await load(`${base}/index.html`, 390, 844, 2, true);
s = await send("Page.captureScreenshot", { format: "png" });
writeFileSync(`${out}/mobile.png`, Buffer.from(s.result.data, "base64"));
ws.close(); chrome.kill();
