/* UI smoke test at phone sizes. Serves the folder, plays through the main screens, screenshots them, and fails on page errors.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/ui.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-shots";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
}).listen(8765);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    page.on("pageerror", e => errors.push(`${vp.width}: ${e.message}`));
    page.on("console", m => { if (m.type() === "error" && !/fonts|ERR_FAILED|net::/.test(m.text())) errors.push(`${vp.width} console: ${m.text()}`); });
    const tag = `${vp.width}x${vp.height}`;
    const shot = async n => { const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errors.push(`${tag} ${n}: ${w}px too wide`); return page.screenshot({ path: `${OUT}/${tag}-${n}.png`, fullPage: false }); };
    const P = require("./phone.js")(page), tap = P.tap;
    await page.goto("http://localhost:8765/");
    await page.waitForSelector("text=New life");
    await shot("01-title");
    await tap('[data-a="new"]');
    await tap('[data-a="pickbg"][data-id="acolyte"]');
    await page.fill("#cname", "Edda"); await tap('[data-a="sex"][data-v="f"]');
    await shot("02-create");
    await tap('[data-a="begin"]');
    await shot("03-origin");
    await tap('[data-a="choose"]');
    await shot("04-origin-result");
    await tap('[data-a="evcont"]');
    await shot("05-home");
    // play a few seasons
    for (let i = 0; i < 6; i++) {
      const pending = await page.evaluate(() => !!window.__BL_UI.S.pending);
      if (pending) { await resolve(page); continue; }
      await tap(`[data-a="act"][data-id="${i % 2 ? "train_sword" : "pit"}"]`);
      await resolve(page, i === 0 ? shot : null);
      if (i === 0) await shot("05c-season-busy");
      await tap('[data-a="endturn"]'); await resolve(page);
    }
    await shot("06-home-later");
    // jump to a sellsword with men to test battles
    await page.evaluate(() => {
      const s = window.__BL_UI.S; s.renown = 40; s.gold = 900; s.hero.sword = 700;
      if (!s.company) window.BL.found(s, "the Grey Lances", null);
      window.BL.recruit(s, "infantry", 60, null, 1); window.BL.recruit(s, "archers", 20, null, 1);
      s.title = 2; s.tactics.shieldwall = { uses: 0, m: 0 }; s.companies.forEach(c => c.drills.shieldwall = 1);
      s.hollow.skeleton = 20; window.__BL_UI.render();
    });
    await tap('[data-a="tab"][data-t="army"]'); await shot("07-army");
    await tap('[data-a="tab"][data-t="hero"]'); await shot("08-hero");
    await tap('[data-a="tab"][data-t="realm"]'); await shot("09-realm");
    await tap('[data-a="tab"][data-t="home"]');
    await tap('[data-a="sheet"][data-s="recruit"]'); await shot("10-recruit"); await tap('[data-a="close"]');
    await tap('[data-a="sheet"][data-s="market"]'); await shot("11-market"); await tap('[data-a="close"]');
    // v1.8.37 (Renzio): drilling takes only the companies that learn the formation, and drilled men can still take a short job
    await page.evaluate(() => { const s = window.__BL_UI.S; s.tactics.longbow = { uses: 0, m: 0 }; s.companies.forEach(c => { c.drills.longbow = 0; }); window.__BL_UI.render(); });
    if (await P.has('[data-a="act"][data-id="drill"]:not([disabled])')) {   // v2.7.0: company jobs are in their own list now
      await tap('[data-a="act"][data-id="drill"]');
      if (!(await page.locator('#sheet', { hasText: "short job" }).count())) errors.push(`${tag}: the drill page doesn't say drilled men can take a short job`);
      await tap('[data-a="go"][data-id="drill"][data-o="longbow"]'); await resolve(page);
      const D = await page.evaluate(() => { const s = window.__BL_UI.S, U = window.BL.used(s), BL = window.BL;
        const arch = s.companies.filter(c => c.men > 0 && BL.drillable(c, "longbow")), rest = s.companies.filter(c => c.men > 0 && !BL.drillable(c, "longbow"));
        return { drilled: arch.every(c => U.cos[c.id] === "drill"), restFree: rest.every(c => !U.cos[c.id]), short: BL.freeCos(s, true).length, all: s.companies.filter(c => c.men > 0).length, c: !!(BL.actions(s).find(a => a.id === "contracts") || {}).ok }; });
      if (!D.drilled) errors.push(`${tag}: the archers weren't drilled`);
      if (!D.restFree) errors.push(`${tag}: drilling the longbow took the infantry's season`);
      if (D.short !== D.all) errors.push(`${tag}: drilled companies aren't free for a short job`);
      if (!D.c) errors.push(`${tag}: no contract after drilling`);
      await shot("11b-drilled");
    } else errors.push(`${tag}: no drill tile`);
    // v1.8.44 (Renzio): a shield with any one-handed weapon, your choice; two-handed blades leave no hand for it
    { await page.evaluate(() => { const s = window.__BL_UI.S; s.gold += 100; window.BL.buyShield(s); window.__BL_UI.V.tab = "hero"; window.__BL_UI.render(); });
      if (!(await page.locator('[data-arms="shield"]').count())) errors.push(`${tag}: the Arms card doesn't show the shield carried`);
      await tap('[data-a="shield"][data-v="0"]');
      if (!(await page.locator('[data-arms="free"]').count())) errors.push(`${tag}: leaving the shield didn't take`);
      await shot("11c-arms");
      const T = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, C = BL._.C; s.hero.useShield = true; const one = BL.shieldOn(s);
        C.BLADES.__t2 = Object.assign({ name: "T2", at: "you", kind: "sword2" }, C.FORGE_KINDS.sword2); const b0 = s.hero.blade; s.hero.blade = "__t2"; const two = BL.shieldOn(s), tw = BL.twoHanded(s); s.hero.blade = b0; delete C.BLADES.__t2; return { one, two, tw }; });
      if (!T.one || T.two || !T.tw) errors.push(`${tag}: shield and hands wrong (${JSON.stringify(T)})`);
      await page.evaluate(() => { window.__BL_UI.V.tab = "home"; window.__BL_UI.render(); }); }
    // a contract battle
    await page.evaluate(() => { window.__BL_UI.S.contracts = window.__BL_UI.S.contracts.length ? window.__BL_UI.S.contracts : []; window.__BL_UI.render(); });
    const hasC = await page.locator('[data-a="act"][data-id="contracts"]:not([disabled])').count();
    if (hasC) {
      await tap('[data-a="act"][data-id="contracts"]'); await shot("12-board");
      // v0.6.8: the slider changes the men sent and the odds
      const before = await page.locator('#sndtot').textContent();
      await page.evaluate(() => document.querySelectorAll("details.bdfold").forEach(d => { d.open = true; })); await page.locator('[data-send]').first().fill("0"); await page.waitForTimeout(100); await shot("12b-board-slider");
      const after = await page.locator('#sndtot').textContent();
      if (before === after) errors.push("the men sent didn't change with the slider");
      await page.evaluate(() => { const U = window.__BL_UI; U.V.send = null; U.render(); });
      await tap('[data-a="go"][data-id="contracts"]');
      if (await page.locator('[data-a="bbegin"]').count()) {
        await shot("13-battle-setup");
        await tap('[data-a="bscout"]');
        await tap('[data-a="bbegin"]'); await shot("14-battle-round");
      }
      await resolve(page, null, "15");
    }
    await shot("15b-after-contract"); await tap('[data-a="endturn"]'); await resolve(page);
    await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; for (const c of s.companies) if (!c.captain && BL.ownCo(c)) BL.raiseCaptain(s, c.id, 0); window.__BL_UI.render(); });   // v1.7.5: raise captains from the ranks (they no longer come with the men)
    // a captain takes a contract while you train
    await tap('[data-a="act"][data-id="train_sword"]'); await resolve(page);
    if (await page.locator('[data-a="act"][data-id="contracts"]:not([disabled])').count()) { await tap('[data-a="act"][data-id="contracts"]'); await page.evaluate(() => document.querySelectorAll("details.bdfold").forEach(d => { d.open = true; })); if (await page.locator('[data-a="blead"][data-v^="co:"]').count()) await tap('[data-a="blead"][data-v^="co:"]'); await shot("15c-board-captain"); await tap('[data-a="go"][data-id="contracts"][data-cap]'); await resolve(page); await shot("15d-captain-report"); }
    await tap('[data-a="endturn"]'); await resolve(page);
    // a dungeon
    await page.evaluate(() => { const s = window.__BL_UI.S; if (s.pending) return; });
    if (await page.locator('[data-a="act"][data-id="delve"]:not([disabled])').count()) {
      await tap('[data-a="act"][data-id="delve"]'); await tap('[data-a="go"][data-id="delve"]'); await shot("16-dungeon");
      await resolve(page, null, "17");
    }
    // the house form
    await page.evaluate(() => { const s = window.__BL_UI.S; s.flags.landWon = "service"; window.BL.H.house(s); window.__BL_UI.render(); });
    await shot("18-house");
    await tap('[data-a="housedone"]');
    await resolve(page);
    await tap('[data-a="sheet"][data-s="settings"]'); await shot("19-menu");
    await tap('[data-a="sheet"][data-s="saves"]'); await shot("20-saves"); await tap('[data-a="close"]');
    await tap('[data-a="tab"][data-t="chron"]'); await shot("21-chronicle");
    // overflow check
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (wide) errors.push(`${tag}: page scrolls sideways`);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();

async function resolve(page, shot, tagPrefix) {
  for (let g = 0; g < 80; g++) {
    const p = await page.evaluate(() => { const s = window.__BL_UI.S; const p = s.pending; return p ? { type: p.type, over: p.over, result: p.result, phase: p.phase } : null; });
    if (!p) return;
    const click = async sel => { const l = page.locator(sel + ":not([disabled])"); if (await l.count()) { await l.first().click(); await page.waitForTimeout(80); return true; } return false; };
    if (shot && g === 1) await shot("05b-" + p.type);
    if (tagPrefix && g === 2) await page.screenshot({ path: `${OUT}/${(await page.viewportSize()).width}-${tagPrefix}-${p.type}.png` });
    if (p.type === "event") { if (p.result != null) await click('[data-a="evcont"]'); else await click('[data-a="choose"]'); }
    else if (p.type === "fight") { if (p.over) await click('[data-a="fightcont"]'); else await click('[data-a="move"][data-m="strike"]'); }
    else if (p.type === "dungeon") { if (!(await click('[data-a="dg"][data-id="fight"]'))) { if (!(await click('[data-a="dg"][data-id="leave"]'))) await click('[data-a="dg"]'); } }
    else if (p.type === "battle") { if (p.phase === "setup") await click('[data-a="bbegin"]'); else if (p.phase === "done") await click('[data-a="bcont"]'); else await click('[data-a="bround"]'); }
    else if (p.type === "raise") await click('[data-a="raise"]');
    else if (p.type === "trophy") await click('[data-a="trophy"]');
    else if (p.type === "house") await click('[data-a="housedone"]');
    else if (p.type === "mask") { await click('[data-a="maskpick"]'); await click('[data-a="maskdone"]'); }
    else if (p.type === "fall") await click('[data-a="fall"]');
    else if (p.type === "battle" && (await click('[data-a="sumgo"]'))) {}
  }
}
