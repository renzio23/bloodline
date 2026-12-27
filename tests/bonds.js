/* v1.8.6: sparring on the train sheet, Pillars from your lords' families, legendary knights (ask, challenge),
   honour at a feast, First Pillar at any title.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/bonds.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-bonds";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8793);
(async () => {
  const browser = await chromium.launch(); const errors = [];
  for (const vp of [{ width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort());
    page.on("pageerror", e => errors.push(`${vp.width}: ${e.message}`)); page.on("dialog", d => d.accept());
    const tag = vp.width, shot = async n => { await page.waitForTimeout(150); const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errors.push(`${tag} ${n}: ${w}px too wide`); await page.screenshot({ path: `${OUT}/${tag}-${n}.png`, fullPage: false }); };
    const P = require("./phone.js")(page), tap = P.tap, has = P.has;
    const ev = (f, a) => page.evaluate(f, a);
    const back = async () => { await P.goOn(); for (let i = 0; i < 4 && (await page.locator("#sheet:not([hidden])").count()); i++) { const c = page.locator('#sheet [data-a="close"]'); if (!(await c.count())) break; await c.first().click(); await page.waitForTimeout(80); } };
    await page.goto("http://localhost:8793/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v8.3.0"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 300; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 4; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 900; BL.recruit(s, "infantry", 600, null, 1); s.hero.sword = 1600; s.queue = []; s.pending = null;
      for (const c of s.companies) if (!c.captain && BL.ownCo(c)) BL.raiseCaptain(s, c.id, 0);
      for (const h in window.BLC.HOUSES) if (s.realm.houses[h]) s.realm.houses[h].op = 70; for (const id of BL.sworn(s)) s.realm.hold[id].lord.op = 70; BL.refreshCourt(s); s.title = Math.max(s.title, 5); s.renown = Math.max(s.renown, 200); s.gold = Math.max(s.gold, 3000); window.__BL_UI.render(); });   // v3.0.5: three seats (High Lord) and the renown and gold a ceremony needs
    // sparring on the train sheet
    { const g = page.locator('[data-a="grp"]'), n = await g.count(); for (let i = 0; i < n; i++) { if (await page.locator('#sheet:not([hidden])').count()) await back(); await g.nth(i).click(); await page.waitForTimeout(80); if (await page.locator('#sheet [data-a="tile"][data-id="train_sword"]').count()) break; }
      await page.locator('#sheet [data-a="tile"][data-id="train_sword"]').first().click(); await page.waitForTimeout(150); }
    const sp = page.locator('#sheet [data-a="spar"][data-r^="cap"]').first();
    if (!(await sp.count())) errors.push(`${tag}: no sparring partners on the train sheet`); else { await sp.click(); await page.waitForTimeout(120); }
    await shot("01-spar");
    await page.locator('[data-a="act"][data-id="train_sword"][data-ok="1"]').first().click(); await page.waitForTimeout(200);
    const rep = await ev(() => window.__BL_UI.S.report.join(" ")); if (!/You sparred with/.test(rep)) errors.push(`${tag}: sparring didn't happen`);
    await back();
    // the Pillars: a lord's child, then a legend from their house
    await tap('[data-a="tab"][data-t="court"]'); await tap('[data-a="wallopen"]'); await page.waitForTimeout(150);
    // v1.8.34: the four sections are pages (tabs) now
    const wtab = async v => { if (await page.locator(`#sheet [data-a="ptab"][data-k="wall"][data-v="${v}"]`).count()) { await page.locator(`#sheet [data-a="ptab"][data-k="wall"][data-v="${v}"]`).click(); await page.waitForTimeout(150); } };
    { const hs = await page.locator('#sheet [data-a="ptab"][data-k="wall"]').allTextContents(); if (hs.length < 3 || !/^Yours\b/.test(hs[0]) || !/^Wanderers/.test(hs[hs.length - 1])) errors.push(`${tag}: Pillar pages out of order: ${hs.join(" | ")}`); }
    await wtab("kin");
    const ls = page.locator('#sheet [data-a="lordsword"]:not([disabled])').first();
    if (await ls.count()) { await ls.click(); await page.waitForTimeout(150); if (!(await ev(() => window.__BL_UI.S.court.wallC.some(w => w.fromLord)))) errors.push(`${tag}: no lord's child among the candidates`); }
    await wtab("own"); await shot("02a-sections"); await wtab("wand"); await shot("02b-wandering");
    await wtab("leg"); if (!(await page.locator('#sheet [data-page="wall:leg"]').count())) errors.push(`${tag}: no legendary knights page`);
    await shot("02-legends");
    // 16 Dec (Renzio): a legendary knight's own page before you choose (v3.2.9: the realm's pool; ask and duel live on their page)
    const lid = await ev(() => { const s = window.__BL_UI.S, L = window.BL.legendKnights(s), l = L.find(x => x.key === "lance") || L[0]; return l ? String(l.id) : null; });
    const legOpen = async () => { const b = page.locator(`#sheet [data-a="legend"][data-id="${lid}"]`); if (!(await b.count())) return false; await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(150); return true; };
    if (lid && await legOpen()) { await shot("02a-legend-page");
      for (const x of ["Known for", "Build", "Weapon", "Temper", "Service", "Age"]) if (!(await page.locator('#sheet', { hasText: x }).count())) errors.push(`${tag}: the legend's page has no ${x}`);
      if (!(await has('#sheet [data-a="legask"]'))) errors.push(`${tag}: no Ask on the legend's page`);
      await tap('#sheet [data-a="close"]'); if (!(await has('#sheet [data-page="wall:leg"]'))) errors.push(`${tag}: Back didn't return to the Pillars`); }
    else errors.push(`${tag}: no legendary knight to open`);
    await ev(() => { const s = window.__BL_UI.S; s.renown = 3000; s.infamy = 0; s.gold = Math.max(s.gold, 3000); for (const h in s.realm.houses) s.realm.houses[h].op = 100; for (const id in s.realm.hold) if (s.realm.hold[id].lord) s.realm.hold[id].lord.op = 100; });
    for (let i = 0; i < 8 && lid && !(await ev(id => window.__BL_UI.S.court.wall.some(w => String(w.poolId) === id), lid)); i++) {
      await ev(id => { const l = window.__BL_UI.S.legends.find(x => String(x.id) === id); if (l) l.askT = -99; window.__BL_UI.render(); }, lid);
      if (!(await has('#sheet [data-a="legask"]'))) { await wtab("leg"); await legOpen(); }
      const ask = page.locator(`#sheet [data-a="legask"][data-id="${lid}"][data-m="0"]`); if (await ask.count()) { await ask.click(); await page.waitForTimeout(150); await back(); }
      if (!(await has('#sheet [data-page="wall:leg"]'))) { await tap('[data-a="wallopen"]'); await wtab("leg"); } }
    if (lid && !(await ev(id => window.__BL_UI.S.court.wall.some(w => String(w.poolId) === id), lid))) errors.push(`${tag}: asking for a legend never worked`);
    await back(); await shot("03-pillars");
    // First Pillar at Lord: needs two Pillars
    await ev(() => { const s = window.__BL_UI.S, w = s.court.wallC[0]; if (w) { const r = window.BL.swear(s, w.id); if (!s.court.wall.includes(w)) { window.BL.swear(s, (s.court.wallC.find(x => !window.BL.wallWilling(s, x)) || w).id); } } window.__BL_UI.render(); });
    // v1.8.15: a Details button opens the Pillar's page: weapon, before the Pillars, in your Pillars, and the actions
    if (!(await has('[data-a="pillar"]'))) errors.push(`${tag}: no Details on a Pillar`);
    else { await page.locator('[data-a="pillar"]').last().scrollIntoViewIfNeeded(); await shot("03a-pillar-rows"); await page.locator('[data-a="pillar"]').last().click(); await page.waitForTimeout(150);
      if (await has('#sheet [data-a="info"][data-k="i-post"]')) { await tap('#sheet [data-a="info"][data-k="i-post"]'); if (!(await page.locator('#sheet .itxt', { hasText: "In the yard they drill" }).count())) errors.push(`${tag}: the post's (i) doesn't open`); } else errors.push(`${tag}: no (i) by Post`);
      for (const x of ["Weapon", "Build", " cm", "Before the Pillars", "In your Pillars"]) { if (x === "Before the Pillars" && (await page.locator('#sheet [data-a="ptab"][data-v="story"]').count())) { await page.locator('#sheet [data-a="ptab"][data-v="story"]').click(); await page.waitForTimeout(80); }   // v2.0.2: their story is its own page
        if (!(await page.locator('#sheet', { hasText: x }).count())) errors.push(`${tag}: the Pillar's page has no ${x}`); }
      await shot("03b-pillar-page");
      // 16 Dec (Renzio): Send on a mission from the page; Release at the very bottom, with an in-game check
      if (!(await has('#sheet [data-a="wallmis"]'))) errors.push(`${tag}: no Send on a mission on the Pillar page`);
      const order = await ev(() => [...document.querySelectorAll("#sheet button")].map(b => b.dataset.a).slice(-2).join(","));
      if (order !== "relask,close") errors.push(`${tag}: Release isn't at the bottom (${order})`);
      await tap('#sheet [data-a="relask"]'); if (!(await has('#sheet [data-a="relno"]'))) errors.push(`${tag}: Release doesn't ask first`); else { await shot("03c-release-ask"); await tap('#sheet [data-a="relno"]'); }
      if (!(await ev(() => window.__BL_UI.S.court.wall.length))) errors.push(`${tag}: Keep them didn't keep them`);
      if (await has('#sheet [data-a="wallmis"]:not([disabled])')) { await tap('#sheet [data-a="wallmis"]'); if (!(await page.locator('#sheet h2', { hasText: "Send " }).count())) errors.push(`${tag}: the mission page didn't open`); else await shot("03d-pillar-mission"); await tap('#sheet [data-a="close"]'); }
    }
    { const lance = await ev(() => { const w = window.__BL_UI.S.court.wall.find(x => x.legend === "lance"); return w ? window.BL.armsText(window.BL.armsOf(w)) : null; }); if (lance && !/Riverwind/.test(lance)) errors.push(`${tag}: the River Lance has no Riverwind (${lance})`); }
    if (await has('#sheet [data-a="keeper"]')) { await tap('#sheet [data-a="keeper"]'); await page.waitForTimeout(200);
      // v8.1.0: naming one has a page of its own; then back to theirs
      if (await ev(() => window.__BL_UI.V.sheet) !== "tidings" || !(await page.locator('#sheet', { hasText: "First Pillar" }).count())) errors.push(`${tag}: naming the First Pillar isn't told`); else { await shot("03c-first-pillar"); await page.locator('#sheet .btn').last().click(); await page.waitForTimeout(120); }
      await page.locator('[data-a="pillar"]').last().click(); await page.waitForTimeout(150); } else errors.push(`${tag}: no First Pillar button at Lord`);
    // v1.8.16: guard posts: set one yourself, hand it back, the guard line on the card
    if (await has('#sheet [data-a="post"][data-p="yard"]')) { await tap('#sheet [data-a="post"][data-p="yard"]'); await page.waitForTimeout(120); await shot("03d-post-yard");
      if (!(await ev(() => window.__BL_UI.S.court.wall.some(w => w.post === "yard" && w.postSet)))) errors.push(`${tag}: setting a post didn't stick`);
      if (await has('#sheet [data-a="post"][data-p="auto"]')) await tap('#sheet [data-a="post"][data-p="auto"]'); else errors.push(`${tag}: no way to hand a post back`); }
    else errors.push(`${tag}: no posts on the Pillar's page`);
    await back();
    if (!(await page.locator('text=/The guard:/').count())) errors.push(`${tag}: no guard line on the Pillars card`);
    // a knife in the dark: a Pillar at your side; and one for your heir
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; window.BL._.openEvent(s, "assassin:garrow"); window.__BL_UI.render(); });
    if (!(await page.locator('[data-a="choose"]', { hasText: "is already there" }).count())) errors.push(`${tag}: no Pillar steps in against the assassin`); else { await shot("03e-assassin"); await page.locator('[data-a="choose"]', { hasText: "is already there" }).click(); await tap('[data-a="evcont"]'); }
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; const k = window.BL.addChild(s, {}); k.born = s.turn - 60; window.BL.arrangePosts(s); window.BL._.openEvent(s, "assassin_kin:garrow:heir"); window.__BL_UI.render(); });
    if (!(await has('text=A knife for your family'))) errors.push(`${tag}: no knife for your family`); else { await shot("03f-assassin-kin"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    // v1.8.21: builds. The hero's, a child that takes after a parent, and the effects stay small
    { const r = await ev(() => { const s = window.__BL_UI.S, B = window.BL, C = B._.C, keep = s.hero.build, out = {};
        for (const b of Object.keys(C.BUILDS)) { s.hero.build = b; out[b] = [B.maxHp(s), B.swordPow(s), B.buildTaken(s)]; } s.hero.build = keep;
        const k = B.addChild(s, {}); out.kid = k.build; out.giant = B.inheritBuild(s, { name: "X", born: 0, id: 1, traits: ["giant"] }); return out; });
      if (!(r.huge[0] > r.average[0] && r.slight[0] < r.average[0])) errors.push(`${tag}: build doesn't change health`);
      if (!(r.huge[1] > r.average[1] && r.slight[2] < 1 && r.huge[2] > 1)) errors.push(`${tag}: build doesn't change blows or how easy you are to hit`);
      if (r.huge[0] / r.average[0] > 1.15) errors.push(`${tag}: Huge is worth too much health`);
      if (!r.kid || r.giant !== "huge") errors.push(`${tag}: children don't take after a parent`); }
    await tap('[data-a="tab"][data-t="hero"]'); if (!(await page.locator('text=/(Slight|Lean|Average|Broad|Huge), \\d+ cm/').count())) errors.push(`${tag}: no build on the hero page`); else await shot("03g-hero-build");
    await tap('[data-a="tab"][data-t="court"]');
    // v1.8.18: a Pillar can lead a contract for a company with no captain; and the reason, company by company, when no one can
    { const r = await ev(() => { const s = window.__BL_UI.S, keep = s.companies.map(c => c.captain), U0 = s.used; s.used = { hero: 0, hero2: 0, h: 2, co: 0, cos: {}, cur: null, ids: ["train_sword", "train_sword"], pts: { train: 2, venture: 0 } };
        for (const c of s.companies) c.captain = null; const A = window.BL.actions(s).find(a => a.id === "contracts"), why = window.BL.leadWhy(s);
        s.companies.forEach((c, i) => { c.captain = keep[i]; }); s.used = U0; return [A && A.ok, why]; });
      if (!r[0]) errors.push(`${tag}: a Pillar can't lead a captainless company`); if (!/Free: .*no captain/.test(r[1])) errors.push(`${tag}: the lead reason doesn't name the companies: ${r[1]}`); }
    await tap('[data-a="sheet"][data-s="book"]');
    if (!(await page.locator('#sheet', { hasText: /asked of House|Raised from|asked to serve|Given by|beaten in single combat/ }).count())) errors.push(`${tag}: the Book doesn't say why they were sworn`); else await shot("03c-book");
    await back();
    // v1.8.9: spar from a Pillar's own card (a fresh season, so the sword training is free)
    await ev(() => { const s = window.__BL_UI.S; s.used = { hero: 0, hero2: 0, h: 0, co: 0, cos: {}, cur: null }; s.report = []; window.__BL_UI.render(); });
    await tap('[data-a="pillar"]');
    if (!(await has('[data-a="sparnow"][data-r^="wall"]'))) errors.push(`${tag}: no spar button on a Pillar`);
    else { await tap('[data-a="sparnow"][data-r^="wall"]'); await page.waitForTimeout(200); await shot("04a-spar-pillar");
      if (!/You sparred with/.test(await ev(() => window.__BL_UI.S.report.join(" ")))) errors.push(`${tag}: sparring from the Pillar card didn't happen`);
      for (let i = 0; i < 3 && (await page.locator('#sheet:not([hidden])').count()); i++) { const c = page.locator('#sheet [data-a="close"], #sheet [data-a="cresok"], #sheet [data-a="evcont"]'); if (!(await c.count())) break; await c.first().click(); await page.waitForTimeout(100); } }
    // a duel with a legend starts a fight
    await tap('[data-a="wallopen"]'); await ev(() => { const U = window.__BL_UI; U.V.ptab = U.V.ptab || {}; U.V.ptab.wall = "leg"; U.render(); });
    const royal = await ev(() => BL.crownLegends(__BL_UI.S)[0]?.id);
    if (royal != null) {
      await tap(`#sheet [data-a="legend"][data-id="${royal}"]`);
      if (await has('#sheet [data-a="legduel"], #sheet [data-a="legask"]') || !/Crownguard/.test(await page.locator("#sheet").innerText())) errors.push(tag + ": royal oath missing or breakable");
      await tap('#sheet [data-a="close"]');
    }
    const opponent = await ev(() => BL.legendKnights(__BL_UI.S).find(l => !__BL_UI.S.court.wallC.some(w => w.poolId === l.id))?.id);
    const lg = page.locator(`#sheet [data-a="legend"][data-id="${opponent}"]`); if (await lg.count()) { await lg.scrollIntoViewIfNeeded(); await lg.click(); await page.waitForTimeout(200); } const dl = page.locator('#sheet [data-a="legduel"]:not([disabled])').first(); if (await dl.count()) { await dl.scrollIntoViewIfNeeded(); await dl.click(); await page.waitForTimeout(250); }   // v3.2.9: legends are the realm's pool now (numeric ids)
    await shot("04-duel");
    if (!(await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.type === "fight"))) errors.push(`${tag}: challenging a legend didn't start a fight`);
    // honour at a feast
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = ["bd_honour"]; s.flow = "events"; window.BL.settle(s); if (!s.pending && window.BL.callers(s).some(c => c.q === "bd_honour")) window.BL.seeCaller(s, "bd_honour"); window.__BL_UI.render(); });   /* v6.0.0: whoever only wants a word waits at home */
    await page.waitForTimeout(200); await shot("05-honour");
    if (!(await page.locator("text=A toast before your court").count())) errors.push(`${tag}: no feast toast`);
    else { await page.locator('[data-a="choose"]').first().click(); await page.waitForTimeout(150); }
    // v1.8.8: a beast by its land's story, named by you, renamed on the Hero tab
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; delete s.wolf; s.start = "kess"; s.flags.tameGate = 0; window.BL._.openEvent(s, "tame_snare"); window.__BL_UI.render(); });
    await page.waitForTimeout(150);
    if (!(await page.locator("text=A wolf in a snare").count())) errors.push(`${tag}: no snare story`);
    else { await page.locator('[data-a="choose"]').first().click(); await page.waitForTimeout(150);
      if (!(await page.locator("#beastname").count())) errors.push(`${tag}: no name box for the pup`); else { await page.fill("#beastname", "Nymeria"); await shot("06-name"); }
      await tap('[data-a="evcont"]');
      if ((await ev(() => window.__BL_UI.S.wolf && window.__BL_UI.S.wolf.name)) !== "Nymeria") errors.push(`${tag}: the pup wasn't named`); }
    await back(); await tap('[data-a="tab"][data-t="hero"]'); await page.waitForTimeout(150);
    { const rn = page.locator('[data-a="beastren"]'); if (!(await rn.count())) errors.push(`${tag}: no rename on the Hero tab`); else { await rn.first().click(); await page.waitForTimeout(120); await page.fill("#beastrename", "Ghost"); await tap('[data-a="beastname"]'); if ((await ev(() => window.__BL_UI.S.wolf.name)) !== "Ghost") errors.push(`${tag}: rename didn't work`); await page.locator("text=Ghost").first().scrollIntoViewIfNeeded(); await shot("07-renamed"); } }
    if (await page.locator("text=/^Squire, age/").count()) errors.push(`${tag}: background still under the name`);
    // v3.2.0: the proving ground: two of yours in the yard, the summary, a tourney, the ladder
    await ev(() => { const U = window.__BL_UI; U.V.sheet = "yard"; U.V.yShow = 0; U.V.yA = null; U.V.yB = null; U.render(); }); await page.waitForTimeout(150);
    if (await page.locator('#sheet [data-a="ypick"][data-k="a"]').count()) {
      await tap('[data-a="ypick"][data-k="a"]'); await tap('.pickbox [data-a="yset"]:not([disabled])');
      await tap('[data-a="ypick"][data-k="b"]'); { const o = page.locator('.pickbox [data-a="yset"]:not([disabled])'); if (await o.count() > 1) { await o.nth(1).click(); await page.waitForTimeout(150); } }
      await shot("07-yard");
      const can = await page.locator('#sheet [data-a="yfight"]:not([disabled])').count();
      if (can) { await tap('[data-a="yfight"]'); await shot("08-bout"); if (!(await page.locator("text=What it showed").count()) && !(await page.locator("#sheet >> text=wins").count())) errors.push(`${tag}: no bout summary`); await tap('[data-a="yagain"]'); }
      await tap('[data-a="ptab"][data-v="tour"]'); { const g = page.locator('[data-a="ytgrp"]'); if (await g.count()) { await g.last().click(); await page.waitForTimeout(120); const go = page.locator('#sheet [data-a="ytgo"]:not([disabled])'); if (await go.count()) { await go.click(); await page.waitForTimeout(200); await shot("09-tourney"); if (!(await page.locator("text=/Champion of your yard/").count())) errors.push(`${tag}: no tourney champion`); } } }
      await tap('[data-a="ptab"][data-v="ladder"]'); await shot("10-ladder");
      await ev(() => { window.__BL_UI.V.sheet = null; window.__BL_UI.render(); });
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log(errors.join("\n")); process.exit(1); }
  console.log("bonds UI test passed, no page errors.");
})();
