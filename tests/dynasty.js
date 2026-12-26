/* v0.4 screens: children, education, naming an heir, telling the secret, wards and fostering, the succession law,
   the Lich's door, death and succession, the family tree, the end of a line. node tests/dynasty.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-dynasty";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8775);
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
    const has = P.has;
    const need = async (sel, what) => { if (!(await has(sel))) { errors.push(`${tag}: missing ${what}`); return false; } return true; };
    const ev = f => page.evaluate(f);
    const resolve = async () => { for (let g = 0; g < 60; g++) { const p = await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.type); if (!p) return; await ev(() => { const s = window.__BL_UI.S, p = s.pending, BL = window.BL;
        if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, (p.id === "hollow_call" ? p.choices.filter(c => c.ok).slice(-1)[0] : p.choices.find(c => c.ok)).i); }   // v1.8.32: never send the hero down into the deep Hollow mid-test
        else if (p.type === "battle") { if (p.phase === "setup") BL.battleSetup(s, "begin"); else if (p.phase === "done") BL.battleContinue(s); else BL.battleRound(s, BL.roundChoices(s).find(c => c.ok && !["summon", "wraiths"].includes(c.id)).id); }
        else if (p.type === "raise") BL.raise(s, "leave"); else if (p.type === "trophy") BL.trophy(s, BL.trophyChoices(s).find(c => c.ok).id); else if (p.type === "fall") BL.fallChoose(s, BL.fallChoices(s)[0].id);
        else if (p.type === "fight") { if (p.over) BL.fightContinue(s); else BL.fight(s, "strike"); } else if (p.type === "mask") BL.maskDone(s, "the Grey Rider");
        else if (p.type === "dungeon") BL.dungeon(s, "leave"); else if (p.type === "house") BL.houseDone(s, "Ashborne", "We hold.", s.company.banner);
        window.__BL_UI.render(); }); } };
    await page.goto("http://localhost:8775/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v7.10.0"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    // a married lord with four children of different ages
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 200; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 600; BL.recruit(s, "infantry", 600, null, 1); s.hollow.skeleton = 120;
      if (!s.origin) window.BL._.H.setOrigin(s, "witch"); s.hero.necro = 3300; s.hero.lore = 5; s.hero.mana = BL.maxMana(s); s.hero.age = 44; s.queue = [];
      BL.refreshCourt(s); BL.refreshMatches(s); const m = s.intr.matches.find(x => !x.royal && x.house); s.realm.houses[m.house].op = 50; BL.marry(s, m.id);
      const t = s.turn; for (const [age, sex] of [[19, "m"], [14, "f"], [8, "m"], [2, "f"]]) BL.addChild(s, { born: t - age * 4, sex });
      BL.growKid(s, s.dyn.kids[0]); s.realm.hold.redford.liege = "you"; if (!s.realm.hold.redford.lord) s.realm.hold.redford.lord = { name: "Lord Test", sex: "m", traits: [], gen: 3, op: 30, opL: 0, house: "Test" };
      window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="court"]'); await P.has('text=Your family'); await page.locator('text=Your family').first().scrollIntoViewIfNeeded(); await shot("01-family");
    const kid = async i => page.evaluate(i2 => window.__BL_UI.S.dyn.kids[i2].id, i);
    const k1 = await kid(1), k2 = await kid(2), k0 = await kid(0);
    await page.evaluate(id => { const d = document.querySelector(`details[data-k="kid-${id}"]`); d.open = true; d.scrollIntoView(); }, k1); await shot("02-kid-open");
    // education
    await tap(`[data-a="eduopen"][data-id="${k1}"][data-v="arts"]`); await shot("03-edu-sheet"); await tap('[data-a="educate"]');
    await page.evaluate(id => { const d = document.querySelector(`details[data-k="kid-${id}"]`); d.open = true; d.scrollIntoView(); }, k2);
    await tap(`[data-a="eduopen"][data-id="${k2}"][data-v="arms"]`); await tap('[data-a="educate"]');
    // name the second child heir over the eldest, tell the secret
    await page.evaluate(id => { const d = document.querySelector(`details[data-k="kid-${id}"]`); d.open = true; d.scrollIntoView(); }, k1);
    await tap(`[data-a="nameheir"][data-id="${k1}"]`); await tap(`[data-a="tell"][data-id="${k1}"]`); await shot("04-heir-named");
    // wards: foster the youngest-but-one, take a lord's child
    await page.evaluate(id => { const d = document.querySelector(`details[data-k="kid-${id}"]`); d.open = true; d.scrollIntoView(); }, k2);
    if (await need(`[data-a="fosteropen"][data-id="${k2}"]`, "foster")) { await tap(`[data-a="fosteropen"][data-id="${k2}"]`); await shot("05-foster"); await tap('[data-a="foster"]'); }
    if (await need('[data-a="wardopen"]', "take a ward")) { await tap('[data-a="wardopen"]'); await shot("06-take-ward"); await tap('[data-a="takeward"]'); }
    await P.has('text=Wards in your hall'); await page.locator('text=Wards in your hall').first().scrollIntoViewIfNeeded(); await shot("07-wards");
    // the succession law
    await has('details[data-k="laws"]'); await page.evaluate(() => { const d = document.querySelector('details[data-k="laws"]'); if (d) { d.open = true; d.scrollIntoView(); } }); await shot("08-laws");
    if (await need('[data-a="law"][data-k="succession"][data-v="ablest"]', "succession law")) await tap('[data-a="law"][data-k="succession"][data-v="ablest"]');
    // seasons pass; school happens
    await tap('[data-a="tab"][data-t="home"]'); for (let i = 0; i < 3; i++) { await tap('[data-a="endturn"]'); await resolve(); }
    // the Lich's door
    await tap('[data-a="tab"][data-t="hero"]');
    if (await need('[data-a="lich"]', "the Lich's door")) { await P.has('[data-a="lich"]'); await page.locator('[data-a="lich"]').first().scrollIntoViewIfNeeded(); await shot("09-lich-door"); }
    await tap('[data-a="tab"][data-t="chron"]'); await shot("10-tree-before");
    // death: the heir takes over
    await ev(() => { const s = window.__BL_UI.S; window.BL.die(s, "Slain by a test"); window.__BL_UI.render(); });
    if (await need('[data-a="choose"]', "succession event")) { await shot("11-succession"); await tap('[data-a="choose"]'); await shot("12-succession-result"); await resolve(); }
    if (await ev(() => !!window.__BL_UI.S.dead)) errors.push(`${tag}: the game ended instead of passing to the heir`);
    await tap('[data-a="tab"][data-t="home"]'); await shot("13-home-heir");
    await tap('[data-a="tab"][data-t="hero"]'); await shot("14-hero-heir");
    await tap('[data-a="tab"][data-t="court"]'); await P.has('text=Your family'); await page.locator('text=Your family').first().scrollIntoViewIfNeeded(); await shot("15-family-after");
    await tap('[data-a="tab"][data-t="chron"]'); await shot("16-tree-after");
    // the Lich's door, opened
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.hero.necro = 3300; s.hero.lore = 5; BL.openLichDoor(s); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="hero"]'); if (!(await ev(() => { const h = [...document.querySelectorAll(".card h2")].find(x => /Lich/.test(x.textContent)); if (h) h.scrollIntoView(); return !!h; }))) errors.push(`${tag}: no Lich card`); await shot("17-lich");
    // v7.0.0: a death with no children and a brother or sister alive: they take the house, and Home says who would have
    if (await ev(() => { const s = window.__BL_UI.S; s.dyn.kids = []; s.dyn.heir = null; s.hero.lich = 0; return !!window.BL.nextInLine(s); })) {
      const who = await ev(() => { const s = window.__BL_UI.S, n = window.BL.nextInLine(s).name; s.hero.age = 60; s.hero.born = s.turn - 240; window.__BL_UI.V.tab = "home"; window.__BL_UI.render(); return n; }); if (!(await has(`text=No child of your own`)) || !(await page.evaluate(n => document.querySelector("#app").textContent.includes(n), who))) errors.push(`${tag}: Home doesn't say ${who} would follow`); await shot("18-who-follows");
      await ev(() => { const s = window.__BL_UI.S; window.BL.die(s, "Died of old age at 60"); window.__BL_UI.render(); }); if (!(await page.evaluate(n => !window.__BL_UI.S.dead && window.__BL_UI.S.hero.name === n, who))) errors.push(`${tag}: ${who} didn't take the house`); await shot("18-sibling"); await tap('[data-a="choose"]'); await resolve();
      await tap('[data-a="tab"][data-t="chron"]'); await shot("18-sibling-tree"); }
    else errors.push(`${tag}: no brother or sister to follow (the test needs one)`);
    // and with nobody at all, the line ends
    await ev(() => { const s = window.__BL_UI.S; s.dyn.kids = []; s.dyn.sibs = []; s.hero.lich = 0; window.BL.die(s, "Died of old age at 80"); window.__BL_UI.render(); });
    await page.waitForTimeout(300); if (!(await has("text=Here lies"))) errors.push(`${tag}: no end-of-line screen`); await shot("18-line-ends");
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "dynasty UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();
