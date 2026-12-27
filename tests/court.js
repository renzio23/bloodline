/* v0.3a screens: council, approval list, audits, the secret adviser, the Last Wall, cells, grants, wardens,
   holding court, Night March, Wraith Host. PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/court.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-court";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8773);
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
        if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, (p.id === "hollow_call" ? p.choices.filter(c => c.ok).pop() : p.choices.find(c => c.ok)).i); }   // v1.6.9: a 16-year-old lord walking into the deep Hollow can die there
        else if (p.type === "battle") { if (p.phase === "setup") BL.battleSetup(s, "begin"); else if (p.phase === "done") BL.battleContinue(s); else BL.battleRound(s, BL.roundChoices(s).find(c => c.ok && !["summon", "wraiths"].includes(c.id)).id); }
        else if (p.type === "raise") BL.raise(s, "leave"); else if (p.type === "trophy") BL.trophy(s, BL.trophyChoices(s).find(c => c.ok).id); else if (p.type === "fall") BL.fallChoose(s, BL.fallChoices(s)[0].id);
        else if (p.type === "fight") { if (p.over) BL.fightContinue(s); else BL.fight(s, "strike"); } else if (p.type === "mask") BL.maskDone(s, "the Grey Rider");
        else if (p.type === "dungeon") BL.dungeon(s, "leave"); else if (p.type === "house") BL.houseDone(s, "Ashborne", "We hold.", s.company.banner);
        window.__BL_UI.render(); }); } };
    await page.goto("http://localhost:8773/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v7.12.0"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    // a lord with an army, strong in the art
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 160; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 900; s.pool.archers = 300; s.pool.cavalry = 200;
      BL.recruit(s, "infantry", 900, null, 1); BL.recruit(s, "archers", 250, null, 1); BL.recruit(s, "cavalry", 150, null, 1); s.hollow.skeleton = 200;
      s.hero.necro = 3300; s.hero.lore = 5; s.hero.mana = BL.maxMana(s); s.queue = []; for (const c of s.companies) if (!c.captain && BL.ownCo(c)) BL.raiseCaptain(s, c.id, 0); s.companies[0].captain.sword = 3; BL.refreshCourt(s); window.__BL_UI.render(); });
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; for (const c of s.companies) if (!c.captain && BL.ownCo(c)) BL.raiseCaptain(s, c.id, 0); window.__BL_UI.render(); });   // v1.7.5: raise captains from the ranks (they no longer come with the men)
    // v0.7.6: two actions for you, one job per company (split them)
    await tap('[data-a="act"][data-id="train_sword"]'); await resolve();
    if ((await ev(() => window.BL.used(window.__BL_UI.S).h)) !== 1) errors.push(`${tag}: first action didn't take one slot`);
    await shot("00a-one-left");
    await tap('[data-a="act"][data-id="seek"]'); await resolve();
    if (await ev(() => window.BL.slotsLeft(window.__BL_UI.S) !== window.BL.heroSlots(window.__BL_UI.S) - 2)) errors.push(`${tag}: second action not taken`);
    const nCos = await ev(() => window.BL.freeCos(window.__BL_UI.S).length);
    if (nCos >= 2 && (await ev(() => window.__BL_UI.S.contracts.length))) {
      await tap('[data-a="act"][data-id="contracts"]'); await shot("00b-who-goes");
      await page.evaluate(() => document.querySelectorAll("details.bdfold").forEach(d => { d.open = true; })); await page.locator('#sheet [data-send]').last().fill("0"); await page.locator('#sheet [data-a="blead"][data-v^="co:"]').first().click(); await page.waitForTimeout(100);
      await page.locator('#sheet [data-a="go"][data-cap]').first().click(); await page.waitForTimeout(150); await resolve();
      if ((await ev(() => window.BL.freeCos(window.__BL_UI.S).length)) < 1) errors.push(`${tag}: split left no company free`);
      await ev(() => { const h = [...document.querySelectorAll("h2")].find(x => /This season/.test(x.textContent)); if (h) h.scrollIntoView(); }); await shot("00c-split");
    } else errors.push(`${tag}: expected 2+ companies and a contract (got ${nCos})`);
    await tap('[data-a="endturn"]'); await resolve(); await shot("00d-after");
    await tap('[data-a="tab"][data-t="court"]'); await shot("01-court");
    // the council
    await tap('[data-a="councilopen"][data-k="treasurer"]'); await shot("02-council-sheet");
    if (await need('[data-a="cand"]', "candidate file")) { await tap('[data-a="cand"]'); await shot("02b-candidate"); if (!(await page.locator("text=Known for").count())) errors.push(`${tag}: candidate file empty`); await tap('[data-a="candback"]'); }
    await tap('[data-a="cand"][data-seat="treasurer"]'); await tap('[data-a="appoint"][data-k="treasurer"]'); 
    await tap('[data-a="councilopen"][data-k="spymaster"]'); if (await need('[data-a="appoint"][data-id="companion"]', "companion option")) await tap('[data-a="appoint"][data-id="companion"]');
    await tap('[data-a="councilopen"][data-k="marshal"]'); await tap('[data-a="cand"][data-seat="marshal"]'); await tap('[data-a="appoint"][data-k="marshal"]');
    await shot("03a-council-table"); await tap('[data-a="seatopen"][data-k="treasurer"]'); await shot("03-councillor");
    await tap('#sheet details[data-k="seatabout-treasurer"] summary'); await tap('[data-a="auth"][data-k="treasurer"][data-v="limits"]'); await tap('[data-a="audit"][data-k="treasurer"]'); await shot("04-audit");
    if (await page.locator('[data-a="close"]').count()) await tap('[data-a="close"]');
    if (await page.locator('[data-a="sheet"][data-s="watch"]').count()) { await tap('[data-a="sheet"][data-s="watch"]'); await shot("04b-watch"); await tap('[data-a="watchmen"][data-d="-1"]'); await tap('[data-a="close"]'); }
    // v0.6.8: your men, and a trial by combat
    await tap('[data-a="tab"][data-t="army"]'); await tap('[data-a="sheet"][data-s="menrules"]'); await tap('#sheet [data-a="habit"][data-k="table"][data-v="eat"]'); await shot("04c-men"); await tap('[data-a="close"]');
    // v0.6.8: take a company into your house's service
    await page.evaluate(() => { const s = window.__BL_UI.S; s.gold += 20000; s.flags.lordAt = s.turn; window.__BL_UI.render(); });
    if (await has('[data-a="cosworn"]:not([disabled])')) { await tap('[data-a="cosworn"]:not([disabled])'); await shot("04c2-household"); if (!(await page.evaluate(() => window.__BL_UI.S.companies.some(c => c.house)))) errors.push(`${tag}: company not taken into service`); }
    else errors.push(`${tag}: no take-into-service button`);
    if (!(await page.evaluate(() => window.__BL_UI.S.pop && window.__BL_UI.S.pop.table === "eat"))) errors.push(`${tag}: habit not set`);
    await page.evaluate(() => { const s = window.__BL_UI.S; s.gold += 5000; window.BL.callTrial(s, { kind: "magic", stakes: "yield" }); window.__BL_UI.render(); });
    await shot("04d-trial"); if (await need('[data-a="choose"][data-i="3"]', "a champion")) { await tap('[data-a="choose"][data-i="3"]'); await shot("04e-trial-result"); await tap('[data-a="evcont"]'); }
    // v0.6.9: forge a starfall blade
    await page.evaluate(() => { const s = window.__BL_UI.S, F = window.BL.sf(s); F.iron = 2; F.lore = 100; window.BL.smiths(s).master = { name: "Tam Anvil", sex: "m", since: s.turn }; s.gold += 5000; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="hero"]');
    if (await has('[data-a="forge"]:not([data-from])')) { await tap('[data-a="forge"]:not([data-from])'); await page.fill('#bladename', 'Duskfang'); await shot("04f-forge"); await tap('[data-a="forge"][data-ok="1"]'); await shot("04g-forged");   // v1.8.2: name in the confirm pop-up
      if (!(await page.evaluate(() => (() => { const s = window.__BL_UI.S, F = window.BL.sf(s); return Object.keys(F.forged).some(k => F.forged[k].name === "Duskfang" && s.crown.blades[k] && s.crown.blades[k].at === "you"); })()))) errors.push(`${tag}: blade not forged`); }
    else errors.push(`${tag}: no forge button`);
    await tap('[data-a="tab"][data-t="court"]');
    // v0.7.6: a squire: offered, taken, and put with you
    await page.evaluate(() => { const s = window.__BL_UI.S; s.sqOffer = { id: 99, sex: "m", born: s.year - 11, rank: 0, habits: [], knight: null, deed: 0, name: "Pip Harrow", from: "common" }; window.BL._.openEvent(s, "squire_offer"); window.__BL_UI.render(); });
    if (await need('[data-a="choose"]', "squire offer")) { await shot("04h-squire-offer"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await tap('[data-a="tab"][data-t="army"]');
    // v1.7.9: squire actions moved to their own pop-up; choosing a teacher needs a confirm
    await page.evaluate(() => { const V = window.__BL_UI.V; V.sheet = "squires"; window.__BL_UI.render(); });
    if (await need('[data-a="sqmovepick"][data-k="you"]', "squire assign")) { await tap('[data-a="sqmovepick"][data-k="you"]'); await tap('[data-a="sqmove"]'); await shot("04i-squires");
      if (!(await page.evaluate(() => (window.__BL_UI.S.squires || []).some(q => q.knight === "you")))) errors.push(`${tag}: squire not assigned`); }
    await tap('[data-a="tab"][data-t="court"]');
    // the Last Wall
    const openWall = async () => { await resolve(); if (await page.locator("#sheet:not([hidden])").count() && await page.locator('#sheet [data-a="close"]').count()) { await page.locator('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(80); } const pill = page.locator('[data-a="sec"][data-t="court"][data-v="wall"]'); if (await pill.count()) { await pill.first().click(); await page.waitForTimeout(80); } await page.locator('[data-a="wallopen"]').first().click(); await page.waitForTimeout(120); };
    await openWall(); await shot("05-wall-sheet");
    // v1.3.8: vetting opens a proper pop-up; Back returns to the candidates
    await tap('#sheet [data-a="ptab"][data-k="wall"][data-v="wand"]'); await tap('#sheet [data-a="cand"][data-kind="wall"]');   // v7.6.0: a row each; looking into them is on their own page
    await tap('#sheet [data-a="vet"][data-h="spy"]'); await shot("06-wall-vetted"); await tap('[data-a="vetback"]'); await tap('#sheet [data-a="candback"]'); await page.locator('#sheet [data-a="cand"][data-kind="wall"]').nth(1).click(); await page.waitForTimeout(80); await tap('#sheet [data-a="vet"][data-h="ask"]'); await tap('[data-a="vetback"]');
    await tap('[data-a="swear"]'); await page.evaluate(() => { const s = window.__BL_UI.S; s.court.wallSeatsTest = 1; window.BL._wallSeats0 = window.BL._wallSeats0 || window.BL.wallSeats; window.BL.wallSeats = st => Math.max(3, window.BL._wallSeats0(st)); for (const w of s.court.wallC) w.bond = Math.max(w.bond || 0, 50); window.__BL_UI.render(); });   // v3.0.5: a Lord keeps one Pillar now; this test checks two oaths
    await openWall(); await tap('#sheet [data-a="cand"][data-kind="wall"]'); await tap('#sheet [data-a="swear"]');
    await resolve(); if (await page.locator('#sheet [data-a="close"]').count() && await page.locator("#sheet:not([hidden])").count()) await page.locator('#sheet [data-a="close"]').first().click(); { const pill = page.locator('[data-a="sec"][data-t="court"][data-v="wall"]'); if (await pill.count()) await pill.first().click(); await page.waitForTimeout(80); } if (await page.locator('[data-a="wallopen"]').count()) await page.locator('[data-a="wallopen"]').first().scrollIntoViewIfNeeded(); await shot("07-wall-card");
    // prisoners and the approval list
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; BL.addPrisoner(s, { name: "Lord Corwin Vane", kind: "lord", house: "talbrook", val: 700 }); BL.addPrisoner(s, { name: "Lady Isolde Talbrook", sex: "f", kind: "head", house: "talbrook", val: 3000 });
      const K = s.court; K.asks.push({ id: 999, seat: "marshal", who: K.seats.marshal.name, until: s.turn + 2, kind: "levy", key: "x", title: "A special levy", text: "Your steward proposes a special levy: about 300 gold now.", gold: 300, cost: 0, opts: [["yes", "Raise it"], ["no", "Not now"]], def: "no" }); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="court"]'); await P.has('[data-a="judge"]'); await page.locator('[data-a="judge"]').first().scrollIntoViewIfNeeded(); await shot("08-cells");
    await tap('[data-a="judge"][data-h="ransom"]');
    await tap('[data-a="tab"][data-t="home"]'); await shot("09-home-asks"); await tap('[data-a="askans"][data-k="yes"]');
    // holding court
    if (await need('[data-a="act"][data-id="hold_court"]:not([disabled])', "hold court")) { await tap('[data-a="act"][data-id="hold_court"]'); await shot("10-court-case"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); await shot("11-court-case-2"); await resolve(); }
    await tap('[data-a="endturn"]'); await resolve();
    // grants and wardens
    await ev(() => { const s = window.__BL_UI.S, R = s.realm; for (const id of ["highgate", "harrowgate"]) { R.hold[id].liege = "you"; R.hold[id].lord = null; } R.hold.redford.liege = "you"; if (!R.hold.redford.lord) R.hold.redford.lord = { name: "Lord Test", sex: "m", traits: ["proud"], gen: 3, op: 50, opL: 50, house: "Test" }; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="army"]');
    if (await need('[data-a="grantopen"]', "grant button")) { await tap('[data-a="grantopen"]'); await shot("12-grant"); await tap('[data-a="grant"]'); await tap('[data-a="grantseal"]'); }
    await tap('[data-a="tab"][data-t="court"]'); await has('details[data-k^="lord-"]'); await page.evaluate(() => { const d = document.querySelector('details[data-k^="lord-"]'); if (d) { d.open = true; d.scrollIntoView(); } }); await shot("13-lord-warden");
    if (await need('[data-a="warden"]', "warden button")) await tap('[data-a="warden"]');
    // Night March
    await ev(() => { const s = window.__BL_UI.S; s.hero.mana = window.BL.maxMana(s); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]');
    await tap('[data-a="act"][data-id="war"]');
    if (await has('[data-a="warpick"]')) { await tap('[data-a="warpick"]'); if (await need('[data-a="warnight"][data-v="1"]', "night march")) { await tap('[data-a="warnight"][data-v="1"]'); await shot("14-war-night"); }
      await tap('[data-a="wargo"]'); await page.waitForTimeout(150);
      const p = await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.type);
      if (p === "battle") { await tap('[data-a="bbegin"]'); await shot("15-battle-round"); if (await need('[data-a="bround"][data-id="wraiths"]:not([disabled])', "wraith host")) { await tap('[data-a="bround"][data-id="wraiths"]'); await shot("16-wraiths"); } }
      await resolve();
    } else await tap('[data-a="close"]');
    await tap('[data-a="tab"][data-t="home"]'); if (await has('[data-a="endturn"]')) { await tap('[data-a="endturn"]'); await resolve(); }
    if (await ev(() => !!window.__BL_UI.S.siege)) { await ev(() => { const s = window.__BL_UI.S; s.hero.mana = window.BL.maxMana(s); window.__BL_UI.render(); }); await need('[data-a="act"][data-id="siege_wraiths"]', "siege wraiths"); await shot("17-siege"); }
    // a Wallsworn learns the secret
    await ev(() => { const s = window.__BL_UI.S, X = window.BL._; const w = s.court.wall[0]; if (w) { w.knows = 1; w.sawWhy = "the dead in battle"; s.queue = ["wall_secret:" + w.id]; s.flow = "events"; X.nextQueued(s); } window.__BL_UI.render(); });
    if (await has('[data-a="choose"]')) { await shot("18-wall-secret"); await tap('[data-a="choose"]'); await shot("19-wall-secret-result"); await resolve(); }
    // King: six seats and seven swords
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; BL.becomeKing(s, "usurp"); BL.refreshCourt(s); window.__BL_UI.render(); }); await resolve();
    await tap('[data-a="tab"][data-t="court"]'); await shot("20-king-court");
    // v1.8.35 (Renzio): "why is the pronoun him for a lady?" A plotting lady's ask says her, and the adviser's name starts with a capital
    { const r = await ev(() => { const s = window.__BL_UI.S, BL = window.BL, R = s.realm; const id = Object.keys(R.hold).find(x => R.hold[x].liege === "you" && R.hold[x].lord) || Object.keys(R.hold).find(x => R.hold[x].lord);
        R.hold[id].liege = "you"; const L = R.hold[id].lord; L.sex = "f"; L.name = "Lady Edda Rook"; s.pending = null; s.stack = []; s.queue = []; s.flow = "act";
        s.court.asks.push({ id: 9901, seat: "spymaster", kind: "plot", key: id, title: "Lady Edda Rook is plotting", text: "Old text.", cost: 200, opts: [["gift", "Win him back (200 gold)"], ["arrest", "Arrest him"], ["watch", "Keep watching"]], def: "gift", who: "the Pale Envoy", t: s.turn });
        window.__BL_UI.V.tab = "home"; window.__BL_UI.V.sheet = null; window.__BL_UI.render(); const c = [...document.querySelectorAll(".card")].find(x => /Lady Edda Rook is plotting/.test(x.textContent)); return c ? c.textContent : ""; });
      if (!r || /\bhim\b/.test(r) || !/Win her back/.test(r) || /the Pale Envoy would/.test(r)) errors.push(`${tag}: a lady's plot ask is wrong (${r.slice(0, 160)})`); }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "court UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();
