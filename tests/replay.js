/* v1.1: animated battle replays: after a fight (plays once, Skip), and Replay from the Chronicle. v7.0.0: those are what Simple pictures shows; the painted stage has its own checks below.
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
    const page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort()); await page.addInitScript(() => { if (!localStorage.getItem("bl-settings")) localStorage.setItem("bl-settings", JSON.stringify({ paint: "simple" })); });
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
  await stage(browser, errors); await browser.close(); server.close();
  if (errors.length) { console.log(errors.join("\n")); process.exit(1); }
  console.log("replay UI test passed, no page errors.");
})();

/* v7.0.0: the stage: the field on the battle page, orders on it, the film, its buttons, and that watching or skipping never changes the game */
async function stage(browser, errors) {
  for (const o of [{ w: 390, h: 844 }, { w: 360, h: 640, calm: 1 }, { w: 390, h: 844, slow: 4 }]) {
    const tag = `stage ${o.w}${o.calm ? " still" : ""}${o.slow ? " slow" : ""}`, no = m => errors.push(`${tag}: ${m}`), ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort()); page.on("pageerror", e => no(e.message)); page.on("console", m => m.type() === "error" && /Stage|Painter/.test(m.text()) && no(m.text()));
    await page.addInitScript(c => localStorage.setItem("bl-settings", JSON.stringify({ paint: "auto", motion: !c })), o.calm || 0); const { tap } = require("./phone.js")(page), shot = async n => { if ((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) > 1) no(`${n} too wide`); await page.screenshot({ path: `${OUT}/${tag.replace(/ /g, "-")}-${n}.png` }); };
    await page.goto("http://localhost:8779/"); await page.waitForSelector("text=New life"); await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]'); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 140; s.gold = 6000; s.food = 900; BL.found(s, "the Grey Lances", null); Object.assign(s.pool, { infantry: 900, archers: 300, cavalry: 200 }); BL.recruit(s, "infantry", 500, null, 1); BL.recruit(s, "archers", 200, null, 1); BL.recruit(s, "cavalry", 80, null, 1); s.queue = []; BL.startBattle(s, { name: "The fight at the mill", place: "h:ashford", att: "you", enemy: { kind: "Raiders", units: [{ type: "infantry", men: 700 }, { type: "archers", men: 150 }, { type: "cavalry", men: 60 }], gen: 2, tactics: ["line"] } }); window.__BL_UI.render(); });
    const st = () => page.evaluate(() => { const s = window.__BL_UI.S, m = window.BLS.state(s.pending && s.pending.id); return m && { t: m.t, dur: m.pl.dur, play: m.play, lite: m.lite, ms: m.sl || 0, cap: (document.querySelector("#sheet .st-cap") || {}).textContent, phase: s.pending.phase, T: m.pl.T.length }; }), save = () => page.evaluate(() => window.BL.serialize(window.__BL_UI.S)), until = async (f, ms = 30000) => { const t0 = Date.now(); let q; while (Date.now() - t0 < ms) { q = await st(); if (q && f(q)) return q; await page.waitForTimeout(120); } no(`waited too long: ${f} ${JSON.stringify(q)}`); return q; }, ink = i => page.evaluate(i => { const c = document.querySelectorAll("#sheet .st-pic>canvas")[i]; if (!c) return 0; const x = document.createElement("canvas"); x.width = 24; x.height = 16; const y = x.getContext("2d"); y.drawImage(c, 0, 0, 24, 16); return new Set([...y.getImageData(0, 0, 24, 16).data].map(v => v >> 4)).size; }, i);
    await page.waitForFunction(() => window.BLS.state(window.__BL_UI.S.pending.id) && document.querySelector("#sheet .stage.on .st-g>canvas"), null, { timeout: 30000 }).catch(() => no("the ground was never painted")); await page.waitForTimeout(300); if (await ink(0) < 5) no("the field is blank before the battle"); if (!/about/.test(await page.locator("#sheet .st-side.them .st-n").textContent())) no("their numbers aren't a guess before you scout"); await shot("setup");
    if (o.slow) await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: o.slow }); await tap('[data-a="bbegin"]');
    const box = await page.evaluate(() => { const p = document.querySelector("#sheet .st-pic").getBoundingClientRect(), L = [...document.querySelectorAll("#sheet .orders .btn")].map(b => b.getBoundingClientRect()); return { on: L[0].top < p.bottom && L[0].top > p.top + p.height * 0.7, small: L.filter(r => r.height < 44 || r.width < 120).length, first: L[0].bottom, h: innerHeight }; }); if (!box.on) no("the orders aren't on the field"); if (box.small) no("an order too small to touch"); if (box.first > box.h) no("no order in sight"); await shot("orders");
    await tap('[data-a="bround"]:not([disabled])'); const a = await st(), g0 = await save(); if (a.T !== 1) no("the first order isn't in the film");
    if (!o.calm) {
      if (!a.play) no("the film didn't run"); if (!(await page.locator("#sheet .st-after.wait").count())) no("the outcome is told before the film shows it"); await until(q => q.t > a.t + 0.5); await tap('[data-a="stplay"]'); const p1 = await st(); await page.waitForTimeout(500); const p2 = await st(); if (p1.play || p2.t !== p1.t) no("pause doesn't hold it"); await tap('[data-a="stplay"]');
      const sp = async () => page.locator('#sheet [data-a="stspeed"]').textContent(), S1 = [await sp()]; for (let i = 0; i < 3; i++) { await tap('[data-a="stspeed"]'); S1.push(await sp()); } if (S1.join() !== "1×,2×,4×,1×") no(`speeds ${S1}`); await shot("round");
      if (o.slow) { await until(q => q.t > 5 || !q.play); const q = await st(); if (!(1000 / q.ms >= 24 || q.lite)) no(`${(1000 / q.ms).toFixed(0)} frames a second and it didn't step down`); console.log(`slowed ${o.slow} times: ${(1000 / q.ms).toFixed(0)} frames a second${q.lite ? ", fewer small things" : ""}`); }
      if (await page.evaluate(() => { const U = window.__BL_UI, m = () => window.BLS.state(U.S.pending.id), was = m().play; U.render(); return was && !m().play; })) no("a redrawn page stopped the film"); if (await save() !== g0) no("watching changed the game");
    } else { if (a.play || (await page.locator("#sheet .st-bar").count())) no("it moves with motion off"); if (await page.locator("#sheet .st-after.wait").count()) no("words held back with motion off"); if (await ink(0) < 5) no("the still is blank"); }
    if (!(await page.locator('#sheet [data-a="bround"]:not([disabled])').count())) no("no order can be given while the film runs"); for (let i = 0; i < 3; i++) { if ((await st()).phase === "done") break; await tap('[data-a="bround"]:not([disabled])'); } const d = await st(); if (d.phase !== "done") no("the battle isn't over"); if (d.T !== (await page.evaluate(() => window.__BL_UI.S.pending.rounds.length))) no("a round missing from the film");
    const cont = await page.evaluate(() => { const r = document.querySelector('#sheet [data-a="bcont"]').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight + 1; }); if (!cont) no("Continue is out of sight"); const g1 = await save();
    if (!o.calm) { await page.waitForTimeout(400); await tap('[data-a="stskip"]'); await page.waitForTimeout(600); } const e = await st(); if (e.play || e.t < e.dur - 0.02) no("skip didn't go to the end"); if (!/^(Victory|Defeat|You fall back)/.test(e.cap)) no(`the end says "${e.cap}"`); if (await page.locator("#sheet .st-after.wait").count()) no("the verdict stayed hidden"); { const g2 = await save(); if (g2 !== g1) { const A = JSON.parse(g1), Z = JSON.parse(g2); no(`skipping changed the game: ${Object.keys(Z).filter(k => JSON.stringify(A[k]) !== JSON.stringify(Z[k])).map(k => k + " " + JSON.stringify(A[k]).slice(0, 80) + " > " + JSON.stringify(Z[k]).slice(0, 80))}`); } } if (o.calm) { if ((await page.locator("#sheet .st-pic.three>canvas").count()) !== 3) no("no three stills"); for (const i of [0, 1, 2]) if (await ink(i) < 5) no(`still ${i + 1} is blank`); } await shot("end");
    if (!o.calm && !o.slow) { await tap('[data-a="stplay"]'); await page.waitForTimeout(700); const q = await st(); if (!q.play || q.t > 6) no("it won't play again"); await tap('[data-a="stskip"]'); }
    await tap('[data-a="bcont"]'); await page.evaluate(() => { const U = window.__BL_UI, s = U.S; s.pending = null; s.queue = []; s.stack = []; U.V.sheet = null; U.render(); }); await tap('[data-a="tab"][data-t="chron"]'); await tap('[data-a="sec"][data-v="battles"]'); if (await page.locator(".stage canvas").count()) no("the Chronicle paints battles nobody opened"); await page.locator("details.fold:has(.stage) summary").last().click(); await page.waitForTimeout(o.slow ? 6000 : 2500); const c = await page.evaluate(() => { const e = document.querySelector("details[open] .stage"); return { on: !!e && e.classList.contains("on"), cap: e && e.querySelector(".st-cap").textContent, n: document.querySelectorAll(".stage canvas").length }; }); if (!c.on || !/^(Victory|Defeat|You fall back)/.test(c.cap)) no(`the Chronicle: ${JSON.stringify(c)}`); await page.evaluate(() => document.querySelector("details[open] .stage").scrollIntoView({ block: "center" })); await shot("chronicle"); if (!o.calm) { await page.locator('details[open] [data-a="stplay"]').click(); await page.waitForTimeout(400); if (!(await page.evaluate(() => [...document.querySelectorAll("details[open] .stage")].some(e => window.BLS.state(e.dataset.st).play)))) no("Again does nothing in the Chronicle"); }
    await ctx.close();
  }
  // a battle left before its art has arrived: nothing breaks, and the next one still plays
  { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" }), page = await ctx.newPage(), no = m => errors.push(`left early: ${m}`); let go; const held = new Promise(k => go = k); await page.route(/fonts\./, r => r.abort()); await page.route(/art-field\.js/, async r => { await held; await r.continue(); }); page.on("pageerror", e => no(e.message)); await page.addInitScript(() => localStorage.setItem("bl-settings", JSON.stringify({ paint: "auto", motion: true })));
    await page.goto("http://localhost:8779/"); await page.waitForFunction(() => window.__BL_UI && window.BLS); const r = await page.evaluate(async () => { const B = window.BL, U = window.__BL_UI, s = B.newGame({ name: "Wat", sex: "m", background: "squire", seed: 5 }), fight = () => { s.queue = []; s.stack = []; s.pending = null; B.startBattle(s, { name: "The fight at the mill", place: "h:ashford", att: "you", enemy: { kind: "Raiders", units: [{ type: "infantry", men: 300 }], gen: 2, tactics: ["line"] } }); U.render(); }; s.pending = null; s.queue = []; U.start(s); fight(); const id = s.pending.id, open = !!window.BLS.state(id); s.pending = null; try { U.render(); } catch (e) { return e.message; } fight(); return open ? "" : "the stage never opened"; }); if (r) no(r); go(); await page.waitForFunction(() => document.querySelector("#sheet .stage.on .st-g>canvas"), null, { timeout: 30000 }).catch(() => no("the next battle has no ground")); await ctx.close(); }
}
