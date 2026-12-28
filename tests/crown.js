/* v0.2b screens: summon picker (fight and battle), laws, Church, throne, buildings, holding wealth, blades, standing orders, the reveal, King.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/crown.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-crown";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8772);
(async () => {
  const browser = await chromium.launch(); const errors = [];
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort());
    page.on("pageerror", e => errors.push(`${vp.width}: ${e.message}`));
    page.on("dialog", d => d.accept());
    const tag = vp.width;
    const shot = async n => { await page.waitForTimeout(200); const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errors.push(`${tag} ${n}: ${w}px too wide`); await page.screenshot({ path: `${OUT}/${tag}-${n}.png` }); };
    const P = require("./phone.js")(page), tap = P.tap;
    const ev = f => page.evaluate(f);
    const resolve = async () => { for (let g = 0; g < 60; g++) { const p = await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.type); if (!p) return; await ev(() => { const s = window.__BL_UI.S, p = s.pending, BL = window.BL;
        if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, (p.id === "hollow_call" ? p.choices.filter(c => c.ok).slice(-1)[0] : p.choices.find(c => c.ok)).i); }   // v1.8.32: never send the hero down into the deep Hollow mid-test
        else if (p.type === "battle") { if (p.phase === "setup") BL.battleSetup(s, "begin"); else if (p.phase === "done") BL.battleContinue(s); else BL.battleRound(s, BL.roundChoices(s).find(c => c.ok && c.id !== "summon").id); }
        else if (p.type === "raise") BL.raise(s, "skeleton"); else if (p.type === "trophy") BL.trophy(s, "sell"); else if (p.type === "house") BL.houseDone(s, "Ashborne", "We hold.", s.company.banner); else if (p.type === "fall") BL.fallChoose(s, BL.fallChoices(s)[0].id);
        else if (p.type === "fight") { if (p.over) BL.fightContinue(s); else BL.fight(s, "strike"); } else if (p.type === "mask") BL.maskDone(s, "the Grey Rider");
        else if (p.type === "dungeon") BL.dungeon(s, "leave");
        window.__BL_UI.render(); }); } };
    await page.goto("http://localhost:8772/"); await page.waitForSelector("text=New life");
    const ver = await page.locator("text=v9.0.0").count(); if (!ver) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    // a sellsword with a big host of the dead, in a fight
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 60; s.gold = 3000; BL.found(s, "the Grey Lances", null); s.title = 2;
      BL.recruit(s, "infantry", 80, null, 1); s.hollow.skeleton = 120; s.hollow.ghoul = 30; s.hollow.deathknight = 4; window.BL.syncDK(s); s.hollow.creatures = [{ key: "direwolves", name: "the Greywood Pack" }, { key: "troll", name: "the Troll of Wolfgap" }, { key: "bonearchers", name: "Bone archers I" }]; s.hero.manaMax = s.hero.mana = 90; window.__BL_UI.render(); });
    await tap('[data-a="act"][data-id="hunt"]'); if (await page.locator('[data-a="go"][data-p="0"]').count()) await tap('[data-a="go"][data-p="0"]');
    for (let g = 0; g < 5; g++) { const t = await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.type); if (t !== "event") break; await ev(() => { const s = window.__BL_UI.S, p = s.pending; if (p.result != null) window.BL.eventContinue(s); else window.BL.choose(s, p.choices.find(c => c.ok).i); window.__BL_UI.render(); }); }
    const inFight = await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.type === "fight");
    if (inFight && await page.locator('[data-a="move"][data-m="summon"]:not([disabled])').count()) {
      await tap('[data-a="move"][data-m="summon"]'); await shot("01-summon-fight");
      await tap('[data-a="sumpreset"][data-k="cheap"]'); await shot("02-summon-cheap");
      await tap('[data-a="sumstep"]'); await tap('[data-a="cmdpick"][data-k^="grp:"]'); await tap('.pickbox [data-a="sumcre"]'); await shot("03-summon-picked"); await tap('.pickbox [data-a="cmdpick"][data-k=""]');   // v2.8.12: who comes opens a picker
      // v1.8.42 (Renzio): a fight with no army: up to 3 big dead, no skeletons or ghouls, no companies; they guard you
      { const Q = await ev(() => { const s = window.__BL_UI.S, V = window.__BL_UI.V, sel = window.BL.clampSummon(s, V.sum, "fight"); return { sk: sel.skeleton + sel.ghoul, places: window.BL.fightPlaces(s, sel), archers: !!document.querySelector('#sheet [data-a="sumcre"][data-i="2"]'), slider: !!document.querySelector("#sumshare") }; });
        if (Q.sk || Q.places > 3 || Q.archers || Q.slider) errors.push(`${tag}: a one-on-one summon isn't big dead only (${JSON.stringify(Q)})`); }
      await tap('[data-a="sumgo"]'); await shot("04-summoned");
      if (!(await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.stance === "front"))) errors.push(`${tag}: summoned dead aren't in front`);
      if (await page.locator('[data-a="move"][data-m="side"]').count()) { await tap('[data-a="move"][data-m="side"]'); if (!(await ev(() => window.__BL_UI.S.pending.stance === "side"))) errors.push(`${tag}: stance didn't change`); }
      else errors.push(`${tag}: no stance move with the dead out`);
    } else errors.push(`${tag}: no fight with a summon move to test`);
    await resolve();
    if (await page.locator('[data-a="endturn"]').count()) { await tap('[data-a="endturn"]'); await resolve(); }
    // a battle with the summon picker
    await ev(() => { const s = window.__BL_UI.S; s.hero.mana = s.hero.manaMax; s.hollow.skeleton = 120; window.__BL_UI.render(); });
    if (await page.locator('[data-a="act"][data-id="contracts"]:not([disabled])').count()) {
      await tap('[data-a="act"][data-id="contracts"]'); await tap('[data-a="go"][data-id="contracts"]');
      if (await page.locator('[data-a="bbegin"]').count()) { await tap('[data-a="bbegin"]');
        if (await page.locator('[data-a="bround"][data-id="summon"]:not([disabled])').count()) { await tap('[data-a="bround"][data-id="summon"]'); await shot("05-summon-battle"); await tap('[data-a="sumpreset"][data-k="all"]'); await tap('[data-a="sumgo"]'); await shot("06-battle-after-summon"); } }
      await resolve();
    }
    // a lord: laws, Church, throne, buildings, blades, orders
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 160; s.gold = 9000; s.food = 900; s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.queue = []; s.hero.blade = null;
      const b = Object.keys(s.crown.blades).find(k => k !== "nameless"); s.crown.blades[b].at = "you"; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]'); await shot("07-home-lord");
    await tap('[data-a="tab"][data-t="court"]'); await shot("08-court");
    await tap('details[data-k="laws"] summary'); await page.evaluate(() => document.querySelector('details[data-k="laws"]').scrollIntoView()); await shot("09-laws");
    await tap('[data-a="law"][data-k="tax"][data-v="high"]'); await shot("10-law-set");
    await tap('[data-a="tithe"][data-n="250"]');
    await page.evaluate(() => window.scrollTo(0, 99999)); await shot("11-church");
    await tap('[data-a="tab"][data-t="army"]'); await page.evaluate(() => window.scrollTo(0, 99999)); await shot("12-army-holdings");
    if (await P.has('[data-a="buildopen"]')) { await tap('[data-a="buildopen"]'); await shot("13-build"); await tap('[data-a="build"][data-k="granary"]:not([disabled])'); await shot("14-built"); await tap('[data-a="close"]'); }
    else errors.push(`${tag}: no build button`);
    await tap('[data-a="tab"][data-t="hero"]'); await shot("15-hero-blades");
    { const b = await page.evaluate(() => { const s = window.__BL_UI.S; return window.BL.bladesAt(s, "you").find(x => s.hero.blade !== x); });   // 16 Dec: carry it from the blade's own page
      if (b) { await tap('[data-a="sec"][data-v="arts"]'); await page.locator(`[data-a="blade"][data-b="${b}"]:visible`).first().click(); await page.waitForTimeout(120); await tap('#sheet [data-a="wield"]'); await shot("16-blade-wielded");
        if ((await page.evaluate(() => window.__BL_UI.S.hero.blade)) !== b) errors.push(`${tag}: Carry it didn't`); } }
    await tap('[data-a="tab"][data-t="realm"]'); await page.evaluate(() => window.scrollTo(0, 600)); await tap('details[data-k^="ho-"] summary'); await shot("17-holding-wealth");
    await tap('[data-a="tab"][data-t="home"]'); await tap('[data-a="sheet"][data-s="orders"]'); await shot("18-orders"); await tap('[data-a="close"]');
    // High Lord on a dying king's watch: the throne
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.title = 5; s.crown.king.dies = s.turn; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="court"]'); await shot("19-throne");
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; if (BL.startSuccession) BL.startSuccession(s); window.__BL_UI.render(); }); await resolve();
    await tap('[data-a="tab"][data-t="court"]'); await shot("20-succession");
    if (await page.locator('[data-a="back"][data-c="you"]').count()) { await tap('[data-a="back"][data-c="you"]'); await shot("21-claim"); }
    // the reveal (v9.0.0: on the page of who knows, asked twice, and then a day you choose)
    await ev(() => { const s = window.__BL_UI.S; s.suspicion = 40; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="hero"]');
    if (await P.has('[data-s="knows"]')) { await page.locator('[data-s="knows"]').first().scrollIntoViewIfNeeded(); await shot("22-reveal-card"); await tap('[data-s="knows"]'); const all = '[data-a="tellone"][data-id="all"]'; if (!await page.locator(all).count()) errors.push(`${tag}: no reveal button`); else { await tap(all); await tap(all); await resolve(); if (!await ev(() => window.__BL_UI.S.crown.revealed)) errors.push(`${tag}: everybody was to see, and nobody has`); } await shot("23-revealed"); }
    else errors.push(`${tag}: no reveal button`);
    // King
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; BL.becomeKing(s, "usurp"); window.__BL_UI.render(); }); await resolve();
    await tap('[data-a="tab"][data-t="home"]'); await shot("24-king-home");
    await tap('[data-a="tab"][data-t="court"]'); await shot("25-king-court");
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "crown UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();
