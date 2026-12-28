/* v0.5 part 2 screens: lords' agendas and factions, council feuds, the Wall's red lines, the ledger, rivals, feasts,
   tourneys and hunts, trade, guilds and the bank, witches and the cult, new missions and tactics, the command box.
   node tests/depth.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-depth";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8777);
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
    await page.goto("http://localhost:8777/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v9.1.0"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    // a High Lord with sworn lords, a spymaster, a Wall and a town
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL, C = window.BL._.C; s.renown = 400; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 900; BL.recruit(s, "infantry", 900, null, 1); s.title = 5; s.hollow.skeleton = 50;
      if (!s.origin) window.BL._.H.setOrigin(s, "witch"); s.queue = [];
      const mk = (id, name) => { const r = s.realm.hold[id]; r.liege = "you"; r.lord = { name, sex: "m", traits: ["ambitious"], gen: 3, op: 30, opL: 0, house: name.split(" ").pop() }; };
      mk("redford", "Lord Aldo Rook"); mk("greywood", "Lord Piers Hale"); mk("highgate", "Lord Corwin Vane"); s.realm.hold.harrowgate.liege = "you"; s.realm.hold.harrowgate.lord = null;
      BL.refreshCourt(s); const K = s.court; BL.appoint(s, "spymaster", K.cands.spymaster[0].id); BL.appoint(s, "treasurer", K.cands.treasurer[0].id); BL.appoint(s, "marshal", K.cands.marshal[0].id);
      BL.wallSeats = () => 7; s.gold = Math.max(s.gold, 2000); for (const w of K.wallC.slice()) { if (K.wall.length >= 2) break; w.back = 1; BL.swear(s, w.id); }   /* v3.0.5: seats, the ceremony and willingness aside: this test needs two Pillars */ if (K.wall[0]) { K.wall[0].con = "honourable"; K.wall[0].bond = 8; }
      s.realm.hold.redford.lord.agenda = { kind: "lowtax", h: null, at: s.turn, until: s.turn + 12 }; s.realm.laws.tax = "high";
      s.realm.hold.greywood.lord.agenda = { kind: "war", h: "garrow", at: s.turn, until: s.turn + 12 };
      s.dep.factions.push({ id: 900, kind: "liberty", leader: "redford", members: ["redford", "greywood", "highgate"], since: s.turn - 6, warned: 0 });
      BL.ledger(s, { kind: "favour", house: "talbrook", desc: "You freed Ser Test without ransom." }); BL.ledger(s, { kind: "debt", house: "aurel", desc: "House Aurel sent levies against the Gloam." }); BL.ledger(s, { kind: "secret", hold: "highgate", desc: "Lord Corwin Vane keeps a second family in Harrowgate." });
      BL.addRival(s, { name: "Ser Hal Ivers", sex: "m", from: "wall", knows: 1, grudge: 70 });
      s.dep.witches.push({ id: 901, name: "Maudlin of the Fen", sex: "f", art: "fire", where: "redford", power: 2, att: 20, known: 1, status: "free", knowsYou: 0 });
      s.dep.cult = { str: 34, known: 1, rooted: 0 }; s.realm.houses.talbrook.op = 40; s.realm.houses.aurel.op = 30; for (const k in s.hero.stats) s.hero.stats[k] = Math.max(s.hero.stats[k], 14); s.hero.hp = BL.maxHp(s);
      window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="court"]'); await shot("01-court-lords");
    await P.has('text=The ledger'); await page.locator('text=The ledger').first().scrollIntoViewIfNeeded(); await shot("02-ledger");
    await P.has('text=Other witches'); await page.locator('text=Other witches').first().scrollIntoViewIfNeeded(); await shot("03-witches");
    // the faction comes
    await ev(() => { const s = window.__BL_UI.S; window.BL._.openEvent(s, "faction_ultimatum:900"); window.__BL_UI.render(); });
    if (await need('[data-a="choose"]', "faction ultimatum")) { await shot("04-ultimatum"); await ev(() => { const s = window.__BL_UI.S, p = s.pending; window.BL.choose(s, p.choices.find(c => /secret/.test(c.t)).i); window.__BL_UI.render(); }); await shot("05-ultimatum-done"); await tap('[data-a="evcont"]'); }
    if (await ev(() => window.__BL_UI.S.dep.factions.length)) errors.push(`${tag}: faction not broken by the secret`);
    // council feud, red line
    await ev(() => { const s = window.__BL_UI.S; window.BL._.openEvent(s, "council_feud:spymaster:treasurer"); window.__BL_UI.render(); }); await shot("06-feud"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    await ev(() => { const s = window.__BL_UI.S, w = s.court.wall[0]; if (w) { w.bond = 5; window.BL._.openEvent(s, "wall_redline:" + w.id); } window.__BL_UI.render(); });
    if (await has('[data-a="choose"]')) { await shot("07-redline"); await ev(() => { const s = window.__BL_UI.S, p = s.pending; window.BL.choose(s, p.choices.find(c => /Release/.test(c.t)).i); window.__BL_UI.render(); }); await tap('[data-a="evcont"]'); }
    // ledger: call a favour
    await tap('[data-a="tab"][data-t="court"]'); await P.has('text=The ledger'); await page.locator('text=The ledger').first().scrollIntoViewIfNeeded();
    if (await need('[data-a="callfav"][data-k="gold"]', "call a favour")) await tap('[data-a="callfav"][data-k="gold"]');
    // a rival comes back
    await ev(() => { const s = window.__BL_UI.S, r = s.dep.rivals.find(x => x.name === "Ser Hal Ivers"); r.as = "church"; window.BL._.openEvent(s, "rival_back:" + r.id); window.__BL_UI.render(); });
    if (await need('[data-a="choose"]', "rival back")) { await shot("08-rival-back"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await resolve();
    // seek the witch
    await tap('[data-a="tab"][data-t="court"]'); await P.has('text=Other witches'); await page.locator('text=Other witches').first().scrollIntoViewIfNeeded();
    if (await need('[data-a="seekwitch"]', "seek a witch")) { await ev(() => { window.BL._.H.chance = () => true; }); await tap('[data-a="seekwitch"]'); await shot("09-witch-meet"); await tap('[data-a="choose"]'); await shot("10-witch-ally"); await tap('[data-a="evcont"]'); }
    await resolve();
    // the Realm tab: trade and the bank
    await tap('[data-a="tab"][data-t="realm"]'); await P.has('text=Trade and coin'); await page.locator('text=Trade and coin').first().scrollIntoViewIfNeeded(); await shot("11-trade");
    await page.evaluate(() => { const d = document.querySelector('details[data-k="routeopen"]'); if (d) d.open = true; });
    if (await need('[data-a="openroute"][data-h="talbrook"]', "open a route")) await tap('[data-a="openroute"][data-h="talbrook"]');
    await page.evaluate(() => { const d = document.querySelector('details[data-k="gu-harrowgate"]'); if (d) d.open = true; });
    if (await need('[data-a="charter"][data-id="harrowgate"][data-k="merchants"]', "charter a guild")) await tap('[data-a="charter"][data-id="harrowgate"][data-k="merchants"]');
    if (await need('[data-a="borrow"]', "borrow")) await tap('[data-a="borrow"]');
    await P.has('text=Trade and coin'); await page.locator('text=Trade and coin').first().scrollIntoViewIfNeeded(); await shot("12-trade-after");
    if (!(await ev(() => Object.keys(window.__BL_UI.S.dep.routes).length && window.__BL_UI.S.dep.loans.length))) errors.push(`${tag}: route or loan missing`);
    // the bank wants its gold
    await ev(() => { const s = window.__BL_UI.S, l = s.dep.loans[0]; s.gold = 10; window.BL._.openEvent(s, "bank_default:" + l.id); window.__BL_UI.render(); });
    if (await need('[data-a="choose"]', "bank default")) { await shot("13-bank"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await ev(() => { const s = window.__BL_UI.S; s.gold = 9000; window.__BL_UI.render(); });
    // feasts, tourneys, hunts
    await tap('[data-a="tab"][data-t="home"]');
    if (await need('[data-a="act"][data-id="feast"]', "feast")) { await tap('[data-a="act"][data-id="feast"]'); await page.waitForTimeout(150); }
    await ev(() => { const s = window.__BL_UI.S; window.BL._.openEvent(s, "feast_plot:poison"); window.__BL_UI.render(); }); await shot("14-feast-poison"); await tap('[data-a="choose"]'); await shot("15-poison-result"); await tap('[data-a="evcont"]'); await resolve();
    await tap('[data-a="tab"][data-t="home"]'); if (await has('[data-a="endturn"]')) await tap('[data-a="endturn"]'); await resolve();
    if (await need('[data-a="act"][data-id="hunt_guest"]', "hunt")) { await tap('[data-a="act"][data-id="hunt_guest"]'); await shot("16-hunt-pick"); await tap('[data-a="close"]'); }
    await tap('[data-a="sheet"][data-s="lists"]'); if (await need('[data-a="listsgo"][data-k="tourney"]', "tourney")) { await ev(() => { const s = window.__BL_UI.S; s.hero.wounds = 0; s.hero.hp = window.BL.maxHp(s); }); await tap('[data-a="listsgo"][data-k="tourney"]'); await page.waitForTimeout(150); }
    // v6.0.0: the day itself: what sort, who rides, a bout, a pass
    for (const [id, name] of [["ty_host", "17-what-sort"], ["ty_open", "17b-lists"], ["ty_bout", "17c-bout"], ["ty_pass", "18-joust"]]) { const at = await ev(() => { const p = window.__BL_UI.S.pending; return p && p.id; }); if (at !== id) { errors.push(`the lists: expected ${id}, got ${at}`); break; } await shot(name); const all = id === "ty_open" ? await ev(() => { const c = window.__BL_UI.S.pending.choices.find(c => /^(Ride|Go in|Fight)$/.test(c.t)); return c ? c.i : null; }) : null; await tap(all != null ? `[data-a="choose"][data-i="${all}"]` : '[data-a="choose"]'); await page.waitForTimeout(150); if (await has('[data-a="evcont"]')) await tap('[data-a="evcont"]'); }
    await resolve();
    // the cult, and rooting it out
    await tap('[data-a="tab"][data-t="home"]'); if (await has('[data-a="endturn"]')) await tap('[data-a="endturn"]'); await resolve();
    await ev(() => { const s = window.__BL_UI.S; s.dep.cult.gone = 0; s.dep.cult.known = 1; s.dep.cult.str = Math.max(30, s.dep.cult.str); window.__BL_UI.render(); });
    await need('[data-a="act"][data-id="root_cult"]', "root out the cult");
    // the command box (v1.1.3: off Home unless turned on in Settings)
    if (await page.locator('#cmdbox').count()) errors.push(`${tag}: command box shows with the setting off`);
    await page.locator('header [data-a="sheet"][data-s="settings"]').first().click(); await page.waitForTimeout(150); await tap('[data-a="set"][data-k="cmdline"]'); await page.locator('#sheet [data-a="close"]').first().click(); await page.waitForTimeout(150);
    await P.has('#cmdbox'); await page.locator('#cmdbox').first().scrollIntoViewIfNeeded(); await page.fill('#cmdbox', "help"); await tap('[data-a="cmd"]'); await shot("19-command-help");
    await page.fill('#cmdbox', "feast"); await tap('[data-a="cmd"]'); await page.waitForTimeout(200); await shot("20-command-feast");
    if (!(await ev(() => window.__BL_UI.S.dep.st.feasts >= 2))) errors.push(`${tag}: the command box didn't hold a feast`);
    await resolve();
    // the new missions
    await tap('[data-a="tab"][data-t="court"]');
    if (await need('[data-a="misopen"]', "missions")) { await tap('[data-a="misopen"]'); if (!(await has("text=Sow discord"))) errors.push(`${tag}: no Sow discord mission`); await shot("21-missions"); await tap('[data-a="close"]'); }
    // the new tactics in battle
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.tactics.oblique = { uses: 0, m: 0 }; s.tactics.fabian = { uses: 0, m: 0 }; s.tactics.pikering = { uses: 0, m: 0 }; for (const c of s.companies) { c.drills.oblique = 1; c.drills.pikering = 1; }
      s.realm.hold.ashford.trouble = null; BL.startTrouble(s, "ashford", "bandits"); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]'); if (await has('[data-a="endturn"]')) { await tap('[data-a="endturn"]'); await resolve(); }
    await ev(() => { const s = window.__BL_UI.S; if (!s.realm.hold.ashford.trouble) window.BL.startTrouble(s, "ashford", "bandits"); window.__BL_UI.render(); });
    if (await need('[data-a="act"][data-id="trouble"]', "trouble")) { await tap('[data-a="act"][data-id="trouble"]'); if (await page.locator('#sheet [data-a="trpick"]').count()) await page.locator('#sheet [data-a="trpick"]').first().click(); await tap('[data-a="go"][data-id="trouble"]'); await shot("22-tactics");
      if (!(await has("text=Oblique order"))) errors.push(`${tag}: no oblique order`); if (!(await has("text=Avoid battle"))) errors.push(`${tag}: no avoid battle`); }
    await resolve();
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "depth UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();
