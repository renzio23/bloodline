/* v1.1: animated battle replays: after a fight (plays once, Skip), and Replay from the Chronicle.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/replay.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-replay";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8779);
(async () => {
  const browser = await chromium.launch(); const errors = [];
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort());
    page.on("pageerror", e => errors.push(`${vp.width}: ${e.message}`));
    const tag = vp.width, shot = async n => { await page.waitForTimeout(150); const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errors.push(`${tag} ${n}: ${w}px too wide`); await page.screenshot({ path: `${OUT}/${tag}-${n}.png` }); };
    const P = require("./phone.js")(page), tap = P.tap;
    await page.goto("http://localhost:8779/"); await page.waitForSelector("text=New life");
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 140; s.gold = 6000; s.food = 900; BL.found(s, "the Grey Lances", null);
      s.pool.infantry = 900; s.pool.archers = 300; s.pool.cavalry = 200; BL.recruit(s, "infantry", 500, null, 1); BL.recruit(s, "archers", 200, null, 1); BL.recruit(s, "cavalry", 80, null, 1); s.queue = [];
      BL.startBattle(s, { name: "The fight at the mill", place: s.contracts[0] ? s.contracts[0].place : "h:ashford", att: "you", enemy: { kind: "Raiders", units: [{ type: "infantry", men: 600 }, { type: "archers", men: 150 }, { type: "cavalry", men: 60 }], gen: 2, tactics: ["line"] } });
      window.__BL_UI.render(); });
    await tap('[data-a="bbegin"]');
    for (let i = 0; i < 6; i++) { const ph = await page.evaluate(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.phase); if (ph !== "fight" && ph !== "round" && ph !== "battle") { if (ph === "done") break; }
      if (ph === "done") break; await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; BL.battleRound(s, BL.roundChoices(s).find(c => c.ok && c.id !== "summon" && c.id !== "withdraw").id); window.__BL_UI.render(); }); }
    const ph = await page.evaluate(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.phase);
    if (ph !== "done") errors.push(`${tag}: battle not done (${ph})`);
    if (!(await page.locator("#sheet .replay").count())) errors.push(`${tag}: no replay after the battle`);
    await page.evaluate(() => document.querySelector("#sheet .replay").scrollIntoView({ block: "center" }));
    // v1.3: opens zoomed out on the commanders, then zooms in; each side has a medallion and a square per unit
    const z0 = await page.evaluate(() => { const f = document.querySelector("#sheet .rp-field"); return f ? f.getAttribute("transform") || "" : "none"; });
    if (!/scale\(0\.5/.test(z0)) errors.push(`${tag}: replay doesn't open zoomed out (${z0})`);
    if ((await page.locator("#sheet .rp-medal").count()) !== 2) errors.push(`${tag}: no commander medallions`);
    if (!(await page.locator('#sheet .rp-sq-big[data-s="you"] rect').count())) errors.push(`${tag}: no unit squares under your commander`);
    await shot("rp-commanders"); await page.waitForTimeout(2800);
    const z1 = await page.evaluate(() => document.querySelector("#sheet .rp-field").getAttribute("transform"));
    if (!/scale\(1(\.0+)?\)/.test(z1)) errors.push(`${tag}: replay didn't zoom in (${z1})`);
    const caps = [];
    for (let k = 0; k < 3; k++) { await shot(`rp-${k}`); caps.push(await page.locator("#sheet .rp-cap").textContent()); await page.waitForTimeout(k ? 2600 : 2000); }
    if (new Set(caps).size < 2) errors.push(`${tag}: replay captions didn't move: ${caps.join(" | ")}`);
    await tap('[data-a="rpskip"]'); await page.waitForTimeout(200); await shot("rp-skipped");
    if (!/Victory|Defeat|fall back|ends/.test(await page.locator("#sheet .rp-cap").textContent())) errors.push(`${tag}: skip didn't jump to the end`);
    await tap('[data-a="bcont"]');
    for (let g = 0; g < 20; g++) { const p = await page.evaluate(() => { const s = window.__BL_UI.S, p = s.pending, BL = window.BL; if (!p) return null; if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, (p.id === "hollow_call" ? p.choices.filter(c => c.ok).slice(-1)[0] : p.choices.find(c => c.ok)).i); } /* v1.8.32: never send the hero down into the deep Hollow mid-test */ else if (p.type === "raise") BL.raise(s, "skeleton"); else if (p.type === "trophy") BL.trophy(s, "sell"); else if (p.type === "battle") BL.battleContinue(s); window.__BL_UI.render(); return p.type; }); if (!p) break; }
    await tap('[data-a="tab"][data-t="chron"]'); await tap('[data-a="sec"][data-v="battles"]');
    await page.locator("details.fold summary").last().click(); await page.waitForTimeout(200);
    if (!(await page.locator('.replay').count())) errors.push(`${tag}: no replay box in the Chronicle`);
    await tap('[data-a="replay"]'); await page.waitForTimeout(2400);
    await page.evaluate(() => document.querySelector(".replay").scrollIntoView({ block: "center" })); await shot("rp-chronicle");
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log(errors.join("\n")); process.exit(1); }
  console.log("replay UI test passed, no page errors.");
})();
