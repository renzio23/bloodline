/* v0.2a screens: lord, realm map, war, battle diagram, siege, fall, night rider, captains, garrisons, send a lord.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/realm.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-realm";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8771);
(async () => {
  const browser = await chromium.launch(); const errors = [];
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort());
    page.on("pageerror", e => errors.push(`${vp.width}: ${e.message}`));
    page.on("dialog", d => d.accept());
    const tag = vp.width, shot = async n => { await page.waitForTimeout(250); const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errors.push(`${tag} ${n}: ${w}px too wide`); await page.screenshot({ path: `${OUT}/${tag}-${n}.png` }); };
    const P = require("./phone.js")(page), tap = P.tap, has = P.has, ev = (f, a) => page.evaluate(f, a);
    const pend = () => page.evaluate(() => { const p = window.__BL_UI.S.pending; return p ? p.type + (p.phase ? ":" + p.phase : "") : null; });
    const resolve = async () => { for (let g = 0; g < 60; g++) { const p = await pend(); if (!p) return; await page.evaluate(() => { const s = window.__BL_UI.S, p = s.pending, BL = window.BL;
        if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, (p.id === "hollow_call" ? p.choices.filter(c => c.ok).slice(-1)[0] : p.choices.find(c => c.ok)).i); }   // v1.8.32: never send the hero down into the deep Hollow mid-test
        else if (p.type === "battle") { if (p.phase === "setup") BL.battleSetup(s, "begin"); else if (p.phase === "done") BL.battleContinue(s); else BL.battleRound(s, BL.roundChoices(s).find(c => c.ok && c.id !== "summon").id); }
        else if (p.type === "raise") BL.raise(s, "skeleton"); else if (p.type === "trophy") BL.trophy(s, "sell"); else if (p.type === "house") BL.houseDone(s, "Ashborne", "We hold.", s.company.banner); else if (p.type === "fall") BL.fallChoose(s, BL.fallChoices(s)[0].id);
        else if (p.type === "fight") { if (p.over) BL.fightContinue(s); else BL.fight(s, "strike"); } else if (p.type === "mask") BL.maskDone(s, "the Grey Rider");
        window.__BL_UI.render(); }); } };
    await page.goto("http://localhost:8771/"); await page.waitForSelector("text=New life");
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await page.fill("#cname", "Aldric"); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    // make a lord with an army and some dead
    await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 140; s.gold = 6000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 900; s.pool.archers = 300; s.pool.cavalry = 200;
      BL.recruit(s, "infantry", 900, null, 1); BL.recruit(s, "archers", 250, null, 1); BL.recruit(s, "cavalry", 150, null, 1); s.hollow.skeleton = 60; s.hero.mana = 40; s.hero.sword = Math.max(s.hero.sword, 2500); s.queue = []; window.__BL_UI.render(); });   // v1.4: a sword good enough that one unlucky fight in the seeded run does not end the test
    await shot("01-home-lord");
    await tap('[data-a="tab"][data-t="realm"]'); await shot("02-realm-map");
    if (await P.has('[data-a="lore"]')) { await tap('[data-a="lore"]'); await tap('#sheet [data-a="ptab"][data-v="people"]'); await shot("02b-lore");   // v2.0.2: the house page in pages
      if (!(await page.locator("text=The family").count())) errors.push(`${tag}: lore sheet empty`); await tap('[data-a="close"]'); } else errors.push(`${tag}: no house lore button`);
    // v0.7.6: the legends, the royal court, a house's people
    await page.evaluate(() => { const s = window.__BL_UI.S; if (!s.crown) window.BL.initCrown(s); window.BL.initLegends(s); s.gold += 2000; window.__BL_UI.render(); });
    if (await P.has('[data-a="legtab"]')) { await shot("02c-legends"); } else errors.push(`${tag}: no legends card`);
    if (await P.has('details[data-k="house-caddoc"] summary')) await tap('details[data-k="house-caddoc"] summary');
    if (await P.has('[data-a="lore"][data-h="caddoc"]')) { await tap('[data-a="lore"][data-h="caddoc"]'); await tap('#sheet [data-a="ptab"][data-v="people"]'); await shot("02d-royal-lore");
      if (!(await page.locator("text=The Crownguard").count())) errors.push(`${tag}: no Crownguard on the royal page`);
      if (!(await page.locator('[data-a="turnsteward"]').count())) errors.push(`${tag}: no steward button`); await tap('[data-a="close"]'); } else errors.push(`${tag}: no royal lore button`);
    await tap('[data-a="sec"][data-t="realm"][data-v="map"]');
    await page.locator('.realm-map [data-a="prov"][data-id="kess"]').first().click(); await page.waitForTimeout(200);
    await page.evaluate(() => window.scrollTo(0, 520)); await shot("03-realm-province");
    await tap('details[data-k="ho-greywood"] summary'); await shot("04-holding-open");
    await tap('[data-a="waropen"][data-id="greywood"]'); await shot("05-war-sheet");
    await tap('[data-a="wargo"]'); await page.waitForTimeout(200);
    if ((await pend()) === "battle:setup") await shot("06-battle-setup");
    await resolve(); await shot("07-after-war"); await tap('[data-a="tab"][data-t="home"]'); await tap('[data-a="endturn"]'); await resolve();
    // siege
    const siege = await page.evaluate(() => !!window.__BL_UI.S.siege);
    if (siege) { await tap('[data-a="tab"][data-t="home"]'); await shot("08-siege-home"); await page.evaluate(() => { window.__BL_UI.S.siege.food = 1; window.__BL_UI.render(); }); await tap('[data-a="act"][data-id="siege_starve"]'); await page.waitForTimeout(200); await shot("09-fall"); }
    await resolve();
    // night rider
    await page.evaluate(() => { const s = window.__BL_UI.S; s.queue = ["night_call"]; s.flow = "events"; window.BL._.nextQueued(s); window.__BL_UI.render(); });
    // v9.1.0: the mask is a scene of its own, and he's got one name; the night is a map with lights on it
    await tap('[data-a="choose"]'); await resolve(); if (!(await page.evaluate(() => window.BL.nightOpen(window.__BL_UI.S)))) await page.evaluate(() => { const s = window.__BL_UI.S; s.queue = []; s.pending = null; s.flow = "act"; window.BL.maskMake(s); window.__BL_UI.render(); }); await shot("10-mask"); if (await page.evaluate(() => (window.__BL_UI.S.pending || {}).id === "wd_mask")) await tap('[data-a="choose"]'); await resolve();
    if (!(await page.evaluate(() => { const s = window.__BL_UI.S; return window.BL.nightOpen(s) && s.night.name === "the Warden of the Night"; }))) errors.push(`${tag}: the mask didn't go on`);
    await page.evaluate(() => { const s = window.__BL_UI.S; s.hero.mana = Math.max(s.hero.mana, 40); window.__BL_UI.render(); }); await tap('[data-a="tab"][data-t="home"]'); await shot("11-home-night");
    await tap('[data-a="nightopen"]'); await shot("12-night-sheet"); await tap('.nlight'); await shot("12-night-light"); if (!(await page.locator('#sheet [data-a="nightride"], #sheet [data-a="nightas"]').count())) errors.push(`${tag}: a light with no way to ride to it`);
    await page.evaluate(() => { const U = window.__BL_UI; U.V.sheet = null; U.V.lightId = null; U.render(); });
    await tap('[data-a="act"][data-id="train_sword"]'); await resolve(); await tap('[data-a="endturn"]'); await resolve(); await shot("13-after-night");
    // army: captains, garrisons
    await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; for (const c of s.companies) if (!c.captain && BL.ownCo(c)) BL.raiseCaptain(s, c.id, 0); window.__BL_UI.render(); });   // v1.7.5: raise captains from the ranks (they no longer come with the men)
    await tap('[data-a="tab"][data-t="army"]'); await tap('details[data-k^="kind-"] summary'); await tap('[data-a="capone"]'); await shot("14-army-captain");
    // 16 Dec (Renzio): orders from a captain's own page
    if (!(await page.locator('#sheet [data-a="caporder"][data-o="contracts"]').count())) errors.push(`${tag}: no orders on the captain's page`);
    else if (await page.locator('#sheet [data-a="caporder"][data-o="contracts"]:not([disabled])').count()) {
      await page.locator('#sheet [data-a="caporder"][data-o="contracts"]').scrollIntoViewIfNeeded(); await shot("14b-captain-orders"); await page.locator('#sheet [data-a="caporder"][data-o="contracts"]').click(); await page.waitForTimeout(150);
      const r = await page.evaluate(() => ({ pick: window.__BL_UI.V.pick, lead: window.__BL_UI.V.lead, ok: !!document.querySelector('#sheet [data-a="go"][data-id="contracts"]') }));
      if (r.pick !== "contracts" || !/^co:/.test(r.lead || "") || !r.ok) errors.push(`${tag}: the contract order didn't open the board with this captain leading (${JSON.stringify(r)})`); else await shot("14c-captain-contract");
      await tap('#sheet [data-a="close"]'); await tap('[data-a="capone"]'); }
    await tap('[data-a="capopen"]'); await shot("15-captain-sheet"); await tap('[data-a="close"]');
    await page.evaluate(() => window.scrollTo(0, 3000)); await shot("16-garrisons");
    // court and send
    await tap('[data-a="tab"][data-t="court"]'); await shot("17-court");
    const hasSworn = await page.evaluate(() => window.BL.sworn(window.__BL_UI.S).length);
    // v1.8.10: an empty captain's post (v1.8.5) broke Send a lord
    await page.evaluate(() => { const s = window.__BL_UI.S, c = s.companies.find(x => x.captain && window.BL.ownCo(x)); if (c) { c.captain = null; c.vacant = 1; } window.__BL_UI.render(); });
    if (hasSworn) { await tap('[data-a="tab"][data-t="home"]'); await tap('[data-a="sendopen"]'); if (!(await page.locator('#sheet h2', { hasText: "Send a lord" }).count())) errors.push(`${tag}: Send a lord didn't open`); await shot("18-send");
      // v1.8.20: a target's Details open the keep's page, and Back returns to Send a lord
      if (await page.locator('#sheet [data-a="keep"]').count()) { await page.locator('#sheet [data-a="keep"]').first().click(); await page.waitForTimeout(150); await shot("18a-keep-from-send");
        if (!(await page.locator('#sheet', { hasText: "If you besieged it" }).count())) errors.push(`${tag}: the keep page has no siege picture`);
        await tap('#sheet [data-a="keepback"]'); if (!(await page.locator('#sheet h2', { hasText: "Send a lord" }).count())) errors.push(`${tag}: Back didn't return to Send a lord`); }
      else errors.push(`${tag}: no Details on Send a lord's targets`);
      await tap('[data-a="close"]'); }
    // 16 Dec (Renzio): trouble a lord is already riding against says so and stops asking for action
    if (hasSworn) { const r = await page.evaluate(() => { const s = window.__BL_UI.S, B = window.BL, R = s.realm, ids = B.sworn(s), a = ids[0], b = ids[1] || ids[0];
        const keepT = JSON.stringify(R.campaigns); B.startTrouble(s, a, "bandits"); R.campaigns.push({ lord: b, target: { kind: "trouble", id: a }, orders: "careful", wall: null, with: [], co: null, cos: [], left: 1, stage: "march" });
        window.__BL_UI.V.tab = "home"; window.__BL_UI.render(); const card = [...document.querySelectorAll(".card")].find(c => /Your lands/.test(c.innerText));
        const out = { on: !!card && /is on it/.test(card.textContent), red: !!card && card.classList.contains("alert"), send: !!card && !!card.querySelector('[data-a="sendopen"]'), troubles: B.troubles(s).length };
        R.hold[a].trouble = null; R.campaigns = JSON.parse(keepT); window.__BL_UI.render(); return out; });
      if (!r.on) errors.push(`${tag}: Home doesn't say a lord is on it`);
      if (r.troubles === 1 && (r.red || r.send)) errors.push(`${tag}: trouble being dealt with still asks for action`); }
    // v1.8.20: tap a keep on the map
    await tap('[data-a="tab"][data-t="realm"]');
    { const k = page.locator('.realm-map [data-a="keep"]'); if (!(await k.count())) errors.push(`${tag}: keeps on the map can't be tapped`); else { await k.nth(3).click({ force: true }); await page.waitForTimeout(150); await shot("18b-keep-from-map");
      if (!(await page.locator('#sheet', { hasText: /What you can do|Nothing you can do/ }).count())) errors.push(`${tag}: no keep page from the map`); await tap('#sheet [data-a="keepback"]'); } }
    // v1.8.30 (Renzio): every keep's source shows on its page, the map and Garrisons; each has its own building; Build from the keep page
    { const id = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, R = s.realm; const id = BL.direct(s)[0]; s.gold = Math.max(s.gold, 5000);
        const V = window.__BL_UI.V; V.sheet = null; V.keepId = id; V.sheet = "keep"; window.__BL_UI.render(); return id; });
      if (!id) errors.push(`${tag}: no keep of your own to test sources on`); else {
        await page.waitForTimeout(150); await shot("18c-keep-source");
        const src = await page.evaluate(id => window.BL.srcOf(id), id);
        if (!(await page.locator(`#sheet [data-srcpill="${src}"]`).count()) || !(await page.locator(`#sheet [data-src="${src}"]`).count())) errors.push(`${tag}: the keep page doesn't show its source`);
        // v1.8.38 (Renzio): prosperity on the keep page; low taxes raise it, and rents follow it
        { const P = await page.evaluate(id => { const s = window.__BL_UI.S, BL = window.BL, r = s.realm.hold[id]; const t0 = s.realm.laws.tax; r.pros = 50; s.realm.laws.tax = "low"; const T = BL.prosTarget(s, id), g = BL.holdingGold(s, id); r.pros = 90; const g2 = BL.holdingGold(s, id); r.pros = 50; s.realm.laws.tax = "crushing"; const T2 = BL.prosTarget(s, id); s.realm.laws.tax = t0; window.__BL_UI.render(); return { T, T2, g, g2 }; }, id);
          if (!(await page.locator('#sheet [data-pros]').count())) errors.push(`${tag}: the keep page doesn't show prosperity`);
          if (!(P.T > P.T2 + 30)) errors.push(`${tag}: low taxes don't raise prosperity's target over crushing (${P.T} vs ${P.T2})`);
          if (!(P.g2 > P.g)) errors.push(`${tag}: rents don't grow with prosperity (${P.g} → ${P.g2})`); }
        const bb = page.locator('#sheet [data-a="buildopen"][data-from="keep"]');
        if (!(await bb.count())) errors.push(`${tag}: no Build button on your keep's page`); else { await bb.click(); await page.waitForTimeout(150); await shot("18d-build-from-keep");
          const want = await page.evaluate(id => window.BL.srcBuilding(id), id), got = await page.evaluate(() => [...document.querySelectorAll('#sheet [data-a="build"]')].map(b => b.dataset.k));
          if (want && !got.includes(want)) errors.push(`${tag}: the build list misses its own building ${want} (${got})`);
          const others = await page.evaluate(([id, got]) => got.filter(k => { const B = window.BLC.BUILDINGS[k]; return B.needs && !B.needs.includes(window.BL.srcOf(id)); }), [id, got]);
          if (others.length) errors.push(`${tag}: the build list shows other sources' buildings (${others})`);
          // v1.8.33 (Renzio): a result pop-up opens at its top, not where the last pop-up was scrolled to
          { const ok = page.locator('#sheet [data-a="build"]:not([disabled])').last(); if (await ok.count()) {
              if (!await ok.isVisible()) await ok.locator("xpath=ancestor::details[1]/summary").click();
              await ev(() => { document.querySelector("#sheet").scrollTop = 5000; }); await ok.click(); await page.waitForTimeout(250);
              const st = await ev(() => ({ top: document.querySelector("#sheet").scrollTop, sheet: window.__BL_UI.V.sheet })); if (st.sheet === "cresult" && st.top > 5) errors.push(`${tag}: the result pop-up opened scrolled down (${st.top}px)`);
              await shot("18e-build-result"); const c = page.locator('#sheet [data-a="close"]'); if (await c.count()) { await c.last().click(); await page.waitForTimeout(150); } } }
          if ((await ev(() => window.__BL_UI.V.sheet)) !== "build") await ev(id => { const V = window.__BL_UI.V; V.buildId = id; V.buildBack = 1; V.sheet = "build"; window.__BL_UI.render(); }, id);
          await page.locator('#sheet [data-a="keep"]').last().click(); await page.waitForTimeout(150);
          if ((await page.evaluate(() => window.__BL_UI.V.sheet)) !== "keep") errors.push(`${tag}: Back from Build didn't return to the keep page`);
          await tap('#sheet [data-a="keepback"]'); } }
      // Garrisons and the map
      await page.evaluate(() => { window.__BL_UI.V.sheet = null; window.__BL_UI.render(); });
      await tap('[data-a="tab"][data-t="army"]'); if (!(await has('[data-srcpill]'))) errors.push(`${tag}: Garrisons don't show each keep's source`);
      await tap('[data-a="tab"][data-t="realm"]');
      if (!(await page.locator('.realm-map [data-msrc]').count())) errors.push(`${tag}: the map doesn't name sources in the chosen province`);
      // the effects: a horse pasture makes riders cheaper and more plentiful; a gold mine more than doubles rents; a mill feeds more
      const fx = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, R = s.realm, out = {};
        const was = R.hold.dustford.liege, lord = R.hold.dustford.lord; const h0 = BL.hireMult(s, "cavalry"); R.hold.dustford.liege = "you"; R.hold.dustford.lord = null; R.hold.dustford.build = R.hold.dustford.build || {};
        out.hire = BL.hireMult(s, "cavalry") / h0; out.pool = BL.srcCavPool(s); R.hold.dustford.build.stud = 1; out.q = BL.srcUnitQ(s, { type: "cavalry" }); delete R.hold.dustford.build.stud;
        R.hold.dustford.liege = was; R.hold.dustford.lord = lord;
        out.gold = BL.goldMult(s, "hawkcliff") / BL.goldMult(s, "highgate") * window.BLC.RESOURCES.sheep.gold;
        const id = BL.direct(s)[0], f0 = BL.foodMult(s, id), b0 = R.hold[id].build.mill; R.hold[id].build.mill = 1; out.mill = BL.foodMult(s, id) / f0; if (b0 == null) delete R.hold[id].build.mill; else R.hold[id].build.mill = b0;
        return out; });
      if (Math.abs(fx.hire - 0.8) > 0.01 || fx.pool !== 1.5 || fx.q !== 1.06 || fx.gold < 2 || Math.abs(fx.mill - 1.25) > 0.01) errors.push(`${tag}: source effects off (${JSON.stringify(fx)})`); }
    // v1.8.39 (Renzio): a lord's board holds deeds, not contracts; no caravans, bounties at most; his companies don't hire out
    { for (let i = 0; i < 4; i++) { await resolve(); const n = await page.evaluate(() => { const s = window.__BL_UI.S; if (s.title < 4) s.title = 4; if (!s.pending && s.flow === "act") window.BL.endTurn(s); return s.contracts.length; }); await resolve(); if (n && i) break; }
      const D = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL;
        const V = window.__BL_UI.V; V.sheet = "pick"; V.pick = "contracts"; window.__BL_UI.render();
        return { n: s.contracts.length, deeds: s.contracts.every(c => c.deed), escort: s.contracts.some(c => c.kind === "escort"), pay: Math.max(0, ...s.contracts.filter(c => c.kind === "pass" || c.kind === "skirmish").map(c => c.pay)), name: (BL.actions(s).find(a => a.id === "contracts") || {}).name }; });
      if (D.n) { await page.waitForTimeout(150); await shot("19a-deeds");
        if (!D.deeds || D.escort || D.pay) errors.push(`${tag}: a lord's board isn't all deeds (${JSON.stringify(D)})`);
        if (!(await page.locator('#sheet h2', { hasText: "Deeds" }).count())) errors.push(`${tag}: the board isn't called Deeds for a lord`);
        if (D.name !== "Do a deed") errors.push(`${tag}: the tile says ${D.name}`); }
      await page.evaluate(() => { const V = window.__BL_UI.V; V.sheet = null; V.pick = null; window.__BL_UI.render(); }); }
    // v1.8.43 (Renzio: "no sense of direction"): the chapter on Home, ambitions in the Chronicle, a page-turn when a chapter closes
    await page.evaluate(() => { const V = window.__BL_UI.V; V.sheet = null; V.pick = null; V.tab = "home"; V.sec = V.sec || {}; V.sec.home = "house"; window.__BL_UI.render(); });   // v2.6.1: the chapter line is under Your house
    if (!(await page.locator('.chapline[data-chap]').count())) errors.push(`${tag}: no chapter line on Home`);
    await tap('.chapline [data-a="tab"][data-t="chron"]'); await page.waitForTimeout(120); await shot("20a-chapters");
    if (!(await page.locator('[data-amb]').count())) errors.push(`${tag}: no ambitions in the Chronicle`);
    { const pin = page.locator('[data-a="chpin"]'); if (await pin.count()) { const id = await pin.first().getAttribute("data-id"); await pin.first().click(); await page.waitForTimeout(120);
        if ((await page.evaluate(() => (window.BL.chapPinned(window.__BL_UI.S) || {}).id)) !== id) errors.push(`${tag}: pinning an ambition didn't take`); } }
    { const T = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, n0 = s.chap.n, t0 = s.title; s.title = t0 >= 6 ? 5 : t0 + 1; BL.chapCheck(s); const q = s.queue.find(x => /^chapter_end:/.test(x)); s.title = t0; return { n0, n1: s.chap.n, q: !!q }; });
      if (!(T.n1 === T.n0 + 1 && T.q)) errors.push(`${tag}: a new title didn't turn the chapter (${JSON.stringify(T)})`);
      await page.evaluate(() => { const s = window.__BL_UI.S; s.queue = s.queue.filter(x => !/^chapter_end:/.test(x)); }); }
    await page.evaluate(() => { const V = window.__BL_UI.V; V.tab = "home"; window.__BL_UI.render(); window.scrollTo(0, 0); }); await shot("20b-home-chapter");
    // v1.8.41: a board made before the update (or before you became a lord) turns into deeds on load
    { const M = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, keep = s.contracts;
        s.contracts = [Object.assign({}, keep[0] || {}, { id: "old-1", kind: "escort", name: "Guard a salt caravan", pay: 4000, deed: 0 }), Object.assign({}, keep[0] || {}, { id: "old-2", kind: "bandits", name: "Clear out Ulric Two-Knives's band", pay: 3816, deed: 0 })];
        BL.migrate(s); const r = s.contracts.map(c => [c.kind, c.deed, c.pay, c.name]); s.contracts = keep; return r; });
      if (M.length !== 1 || !M[0][1] || M[0][2] > 1500 || !/brotherhood/.test(M[0][3])) errors.push(`${tag}: an old contract board didn't turn into deeds (${JSON.stringify(M)})`); }
    // cover
    await page.evaluate(() => { const s = window.__BL_UI.S; s.suspicion = 50; s.gold = Math.max(s.gold, 2000); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]'); await tap('[data-a="act"][data-id="cover"]'); await shot("19-cover");
    await tap('[data-a="go"][data-id="cover"][data-o="bribe"]'); await resolve();
    await tap('[data-a="tab"][data-t="chron"]'); await page.evaluate(() => { const d = document.querySelector('details[data-k^="bt-"]'); if (d) d.open = true; }); await shot("20-chronicle");
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "realm UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();
