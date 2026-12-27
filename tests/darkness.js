/* v0.5 part 1 screens: the Wilds, beast raids, fossils, the Fire art (fight and battle), signs, the Gloam, its assault,
   the council, taking a holding back, the pyre, its end, the saviour's crown, and the realm lost. node tests/darkness.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-darkness";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8776);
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
        if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, (p.id === "hollow_call" ? p.choices.filter(c => c.ok).pop() : p.choices.find(c => c.ok)).i); }   // as in court.js: a 16-year-old lord walking into the deep Hollow can die there
        else if (p.type === "battle") { if (p.phase === "setup") BL.battleSetup(s, "begin"); else if (p.phase === "done") BL.battleContinue(s); else BL.battleRound(s, BL.roundChoices(s).find(c => c.ok && !["summon", "wraiths"].includes(c.id)).id); }
        else if (p.type === "raise") BL.raise(s, "leave"); else if (p.type === "trophy") BL.trophy(s, BL.trophyChoices(s).find(c => c.ok).id); else if (p.type === "fall") BL.fallChoose(s, BL.fallChoices(s)[0].id);
        else if (p.type === "fight") { if (p.over) BL.fightContinue(s); else BL.fight(s, "strike"); } else if (p.type === "mask") BL.maskDone(s, "the Grey Rider");
        else if (p.type === "dungeon") BL.dungeon(s, "leave"); else if (p.type === "house") BL.houseDone(s, "Ashborne", "We hold.", s.company.banner);
        window.__BL_UI.render(); }); } };
    await page.goto("http://localhost:8776/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v8.0.0"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    // a lord of Ashford with a Hollow and some art
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 300; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 900; BL.recruit(s, "infantry", 900, null, 1); s.hollow.skeleton = 300;
      if (!s.origin) window.BL._.H.setOrigin(s, "witch"); s.hero.necro = 1500; s.hero.lore = 4; s.hero.stats.arcana = 16; s.hero.mana = BL.maxMana(s); s.queue = [];
      s.dark.pressure = 60; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="realm"]'); await P.has('text=The Wilds'); await page.locator('text=The Wilds').first().scrollIntoViewIfNeeded(); await shot("01-wilds");
    // ride into the Ashen Reach: the bones and the burnt ring
    await tap('[data-a="tab"][data-t="home"]');
    if (await need('[data-a="act"][data-id="wilds"]', "ride into the Wilds")) { await tap('[data-a="act"][data-id="wilds"]'); await shot("02-pick-wilds");
      await ev(() => { window.BL._.H.chance = () => true; });
      await tap('[data-a="go"][data-id="wilds"][data-o="ashreach"]'); await page.waitForTimeout(200); }
    await resolve(); if (await has('[data-a="endturn"]')) { await tap('[data-a="endturn"]'); } 
    await ev(() => { const s = window.__BL_UI.S; if (s.pending && s.pending.id !== "fire_found" && s.pending.type !== "fight") { s.queue = s.queue.filter(q => !/fire_found/.test(q)); window.BL._.openEvent(s, "fire_found:ring"); } });
    await ev(() => { const s = window.__BL_UI.S; s.dark.bed = 1; s.dark.ring = 1; s.queue = s.queue.filter(q => !/fire_found/.test(q)); if (s.hero.fire < 0 && !(s.pending && s.pending.id === "fire_found")) { if (s.pending) return; window.BL._.openEvent(s, "fire_found:ring"); } window.__BL_UI.render(); });
    if (await ev(() => { const p = window.__BL_UI.S.pending; return !!(p && p.id === "fire_found"); })) { await shot("03-fire-found"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await resolve();
    if (await ev(() => window.__BL_UI.S.hero.fire < 0)) errors.push(`${tag}: Fire not found`);
    // fossils dug and raised
    await ev(() => { const s = window.__BL_UI.S; s.dark.bones = ["hornback", "ashdrake"]; s.hero.necro = 1500; s.hero.mana = window.BL.maxMana(s); window.__BL_UI.render(); });
    // v0.7.0: the Unburied: champions, a marshal, patrols, and the deep Hollow (summon free there, with the slider)
    await ev(() => { const s = window.__BL_UI.S; s.hollow.deathknight = 2; window.BL.syncDK(s); s.hollow.skeleton = Math.max(s.hollow.skeleton, 80); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="army"]');
    // v1.8.1: death knights open in their own pop-up; tap one, then name them marshal
    if (await need('[data-a="dksopen"][data-i=""]', "death knights row")) { await tap('[data-a="dksopen"][data-i=""]'); await tap('[data-a="dksel"]'); }
    if (await need('[data-a="marshal"]', "marshal button")) { await tap('[data-a="marshal"]'); await tap('[data-a="close"]'); await tap('[data-a="patrol"][data-n="25"]'); await shot("03b-unburied");
      if (!(await ev(() => !!window.BL.marshal(window.__BL_UI.S) && window.__BL_UI.S.hollow.patrol === 25))) errors.push(`${tag}: marshal or patrol not set`); }
    await ev(() => { const s = window.__BL_UI.S; s.hero.hp = window.BL.maxHp(s); window.BL._.ACT.hollowexplore(s); window.__BL_UI.render(); });
    if (await ev(() => { const p = window.__BL_UI.S.pending; return !!(p && p.type === "dungeon" && p.site === "deephollow"); })) {
      await shot("03c-deep-hollow");
      await ev(() => { const s = window.__BL_UI.S, g = s.pending; g.room = { kind: "fight", foe: "hollowshade", text: "A shade." }; s.hollow.deathknight = Math.max(2, s.hollow.deathknight || 0); window.BL.syncDK(s); window.BL.dungeon(s, "fight"); window.__BL_UI.render(); });
      if (await need('[data-a="move"][data-m="summon"]', "summon in the Hollow")) { await tap('[data-a="move"][data-m="summon"]'); await shot("03d-summon-free");
        if (!(await page.locator("text=Summon · free").count())) errors.push(`${tag}: summon in the Hollow not free`); await tap('[data-a="sumgo"]'); }
      await resolve();
    } else errors.push(`${tag}: deep Hollow didn't open`);
    await resolve();
    await tap('[data-a="tab"][data-t="realm"]'); await P.has('text=Bones from the Ashen Reach'); await page.locator('text=Bones from the Ashen Reach').first().scrollIntoViewIfNeeded(); await shot("04-bones");
    if (await need('[data-a="fossil"][data-i="0"]', "raise a fossil")) await tap('[data-a="fossil"][data-i="0"]');
    if (!(await ev(() => window.__BL_UI.S.hollow.creatures.some(c => c.key === "hornback")))) errors.push(`${tag}: Hornback not raised`);
    if (await need('[data-a="watch"][data-n="100"]', "dead on watch")) await tap('[data-a="watch"][data-n="100"]');
    await P.has('text=Dead on watch'); await page.locator('text=Dead on watch').first().scrollIntoViewIfNeeded(); await shot("05-watch");
    // the Fire card
    await ev(() => { const s = window.__BL_UI.S; s.hero.fire = 320; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="hero"]'); await ev(() => { const h = [...document.querySelectorAll(".card h2")].find(x => /^Fire/.test(x.textContent)); if (h) h.scrollIntoView(); }); await shot("06-fire-card");
    await resolve(); await tap('[data-a="tab"][data-t="home"]'); if (await has('[data-a="endturn"]')) await tap('[data-a="endturn"]'); await resolve();
    // a beast raid, fought with fire
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.realm.hold.ashford.trouble = null; BL.startTrouble(s, "ashford", "beasts"); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]');
    if (await need('[data-a="act"][data-id="trouble"]', "beast raid")) { await tap('[data-a="act"][data-id="trouble"]'); if (await page.locator('#sheet [data-a="trpick"]').count()) await page.locator('#sheet [data-a="trpick"]').first().click(); await tap('[data-a="go"][data-id="trouble"]');
      if (await has('[data-a="bbegin"]')) await tap('[data-a="bbegin"]');
      if (await need('[data-a="bround"][data-id="firestorm"]', "call down fire")) { await shot("07-battle-fire"); await tap('[data-a="bround"][data-id="firestorm"]'); await shot("08-after-fire"); } }
    await resolve();
    // a fight with Kindle
    await ev(() => { const s = window.__BL_UI.S; s.hero.mana = Math.max(s.hero.mana, 40); /* v8.0.0: whoever ended that battle may have raised the dead with it, and that takes nearly all there is */ window.BL.startFight(s, window.BL._.foeFrom(s, "wight", 1), { kind: "test", witnesses: false, flee: true, done: null }, "A wight steps out of the barrow."); window.__BL_UI.render(); });
    if (await need('[data-a="move"][data-m="fire"]', "Kindle")) { await tap('[data-a="move"][data-m="fire"]'); await shot("09-kindle"); }
    await resolve();
    // the signs
    await ev(() => { const s = window.__BL_UI.S; s.dark.signs = 2; window.BL._.openEvent(s, "gloam_sign:2"); window.__BL_UI.render(); });
    await shot("10-sign"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); await resolve();
    // the Gloam comes
    await ev(() => { const s = window.__BL_UI.S, D = s.dark; s.title = 5; D.gen = 1; D.at = s.turn; D.come = 1; D.host = 30000; D.host0 = 30000; window.BL._.openEvent(s, "gloam_comes"); window.__BL_UI.render(); });
    await shot("11-gloam-comes"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); await resolve();
    // a holding falls; the council
    await ev(() => { const s = window.__BL_UI.S; s.realm.hold.greyhelm.levy = 10; window.BL._.H.chance = () => false; for (let i = 0; i < 1; i++) { s.dark.fallen.push("greyhelm"); s.realm.hold.greyhelm.levy = 0; } s.dark.council = 1; window.BL._.openEvent(s, "gloam_council"); window.__BL_UI.render(); });
    await shot("12-council"); await ev(() => { window.BL._.H.chance = () => true; }); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); await resolve();
    if (!(await ev(() => window.__BL_UI.S.dark.warden))) errors.push(`${tag}: not named Warden`);
    await tap('[data-a="tab"][data-t="realm"]'); await shot("13-realm-gloam"); await P.has('text=March against it'); await page.locator('text=March against it').first().scrollIntoViewIfNeeded(); await shot("14-gloam-card");
    // it comes for Ashford
    await ev(() => { const s = window.__BL_UI.S; window.BL._.openEvent(s, "gloam_assault:ashford"); window.__BL_UI.render(); });
    if (await need('[data-a="choose"]', "assault event")) { await shot("15-assault"); }
    await ev(() => { const s = window.__BL_UI.S, p = s.pending; window.BL.choose(s, p.choices.find(c => /Trust/.test(c.t)).i); window.__BL_UI.render(); }); await tap('[data-a="evcont"]'); await resolve();
    await tap('[data-a="tab"][data-t="home"]'); if (await has('[data-a="endturn"]')) await tap('[data-a="endturn"]'); await resolve();
    await ev(() => { const s = window.__BL_UI.S; if (!s.dark.fallen.includes("greyhelm")) s.dark.fallen.push("greyhelm"); s.dark.host = Math.max(s.dark.host, 20000); s.dark.lost = 0; s.dark.broken = 0; window.__BL_UI.render(); });
    // march to take Greyhelm back
    await tap('[data-a="tab"][data-t="home"]');
    if (await need('[data-a="act"][data-id="gloam"]', "fight the Gloam")) { await tap('[data-a="act"][data-id="gloam"]'); await shot("16-pick-gloam"); await tap('[data-a="go"][data-id="gloam"][data-o="greyhelm"]'); await shot("17-gloam-battle"); }
    await resolve();
    // the pyre
    await ev(() => { const s = window.__BL_UI.S; s.hero.fire = 800; s.hero.stats.arcana = 18; s.hero.mana = window.BL.maxMana(s) + 60; if (!s.dark.fallen.includes("frostford")) { s.dark.fallen.push("frostford"); s.realm.hold.frostford.levy = 0; } window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="realm"]');
    if (await need('[data-a="pyre"]', "the pyre")) { await P.has('[data-a="pyre"]'); await page.locator('[data-a="pyre"]').first().scrollIntoViewIfNeeded(); await shot("18-pyre-button"); await tap('[data-a="pyre"]'); await shot("19-pyre-done"); }
    // it breaks; the realm offers the crown
    await ev(() => { const s = window.__BL_UI.S; s.dark.host = 0; s.dark.broken = 1; s.dark.credit = window.BLC.SAVIOUR + 5; s.dark.crownOffered = 0; window.BL._.openEvent(s, "gloam_broken"); window.__BL_UI.render(); });
    await shot("20-broken"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    if (await ev(() => { const p = window.__BL_UI.S.pending; return !!(p && p.id === "saviour_crown"); })) { await shot("21-saviour-crown"); await tap('[data-a="choose"]'); await shot("22-crowned"); await tap('[data-a="evcont"]'); }
    else { await ev(() => { window.BL._.nextQueued(window.__BL_UI.S); window.__BL_UI.render(); }); if (await has('text=The realm\'s saviour')) { await shot("21-saviour-crown"); await tap('[data-a="choose"]'); await shot("22-crowned"); await tap('[data-a="evcont"]'); } else errors.push(`${tag}: no saviour crown`); }
    await resolve();
    if (!(await ev(() => window.__BL_UI.S.title >= 6))) errors.push(`${tag}: not crowned as saviour`);
    await tap('[data-a="tab"][data-t="realm"]'); await shot("23-realm-after");
    // v1.8.11: it ebbs instead of dying, and rises again as another kind of tide
    if (!(await ev(() => { const D = window.__BL_UI.S.dark; return D.tide >= 1 && !D.come && !D.broken && D.at > window.__BL_UI.S.turn; }))) errors.push(`${tag}: the Gloam didn't ebb after breaking`);
    if (!(await P.has('text=Ebbing'))) errors.push(`${tag}: no ebb card on the Realm tab`); else { await page.locator('text=Ebbing').first().scrollIntoViewIfNeeded(); await shot("23a-ebb"); }
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; window.BL._.openEvent(s, "gloam_vision"); window.__BL_UI.render(); });
    if (!(await has('text=What the master saw'))) errors.push(`${tag}: no vision`); else { await shot("23b-vision"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.dark.warden = 1; window.BL._.openEvent(s, "quiet_years"); window.__BL_UI.render(); });
    if (!(await has('text=Six quiet years'))) errors.push(`${tag}: no quiet years`); else { await tap('[data-a="choose"][data-i="1"]'); await tap('[data-a="evcont"]'); }
    await ev(() => { const s = window.__BL_UI.S, D = s.dark; s.pending = null; s.stack = []; s.queue = []; D.kind = "winter"; D.risen = 1; window.BL._.openEvent(s, "tide_rising"); window.__BL_UI.render(); });
    if (!(await has('text=The tide is rising'))) errors.push(`${tag}: no rising tide`); else { await shot("23c-rising"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await ev(() => { const s = window.__BL_UI.S, D = s.dark; s.pending = null; s.stack = []; s.queue = []; D.at = s.turn; window.BL.darkSeason(s); });
    if (!(await ev(() => { const D = window.__BL_UI.S.dark; return D.come === 1 && D.kind === "winter" && D.host > 0; }))) errors.push(`${tag}: the winter tide didn't come`);
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; window.BL._.openEvent(s, "gloam_comes"); window.__BL_UI.render(); });
    if (!(await has('text=The winter tide'))) errors.push(`${tag}: the second tide isn't named`); else { await shot("23d-winter"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await resolve();
    // v1.8.12: new kinds of dead: bind from a field, a wight from a champion, a revenant of your own
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; s.hero.necro = 99999; s.hero.lore = 5; s.hero.stats.will = 30; s.hero.mana = 500;
      s.pending = { type: "raise", arm: 0, bodies: 400, champions: ["Ser Aldric Venn"], where: "battle", witnesses: 0, done: 0 }; window.__BL_UI.render(); });
    for (const k of ["bonegiant", "bonearchers", "graveriders", "wight"]) { const b = page.locator(`#sheet [data-a="bind"][data-k="${k}"]:not([disabled]), [data-a="bind"][data-k="${k}"]:not([disabled])`); if (!(await b.count())) { errors.push(`${tag}: can't bind ${k}`); continue; } if (k === "bonegiant") await shot("23e-bind"); await b.first().click(); await page.waitForTimeout(120); }
    { const got = await ev(() => window.__BL_UI.S.hollow.creatures.map(c => c.key).join(",")); for (const k of ["bonegiant", "bonearchers", "graveriders", "wight"]) if (!got.includes(k)) errors.push(`${tag}: no ${k} in the Hollow (${got})`); }
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.legion = { fallen: [{ name: "Ser Hal Brandt", sex: "m", sword: 3, cmd: 5, post: "captain of the infantry", t: s.turn, present: 1 }] }; window.BL._.openEvent(s, "lg_revenant:Ser Hal Brandt"); window.__BL_UI.render(); });
    if (!(await has('text=Ser Hal Brandt, cold'))) errors.push(`${tag}: no revenant choice`); else { await shot("23f-revenant"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    if ((await ev(() => (window.__BL_UI.S.hollow.creatures.find(c => c.key === "revenant") || {}).pw)) !== 46) errors.push(`${tag}: the revenant isn't sword- and command-strong`);
    // v1.8.14: a legend who fell far away: ride out, and he rises as a fallen legend
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.used = { hero: 0, hero2: 0, h: 0, co: 0, cos: {}, cur: null, ids: [], pts: { train: 0, venture: 0 } }; s.hero.mana = 500;
      s.legion.fallen.push({ name: "Ser Corran Halloran", sex: "m", sword: 5, cmd: 6, post: "of the Pillars", con: "honourable", legend: "starcrest", house: "aurel", t: s.turn, present: 0 }); window.BL._.openEvent(s, "lg_revenant:Ser Corran Halloran"); window.__BL_UI.render(); });
    if (!(await has('text=Ride out and raise Corran'))) errors.push(`${tag}: no ride out`); else { await shot("23f2-rideout"); await tap('[data-a="choose"]'); await shot("23f3-legend"); await tap('[data-a="evcont"]'); }
    { const r = await ev(() => { const s = window.__BL_UI.S, c = s.hollow.creatures.find(x => x.key === "fallenlegend"); return c ? [c.pw, c.fl.kind, c.fl.loyal == null && window.BL.summonPreset(s, "all").creatures.includes(s.hollow.creatures.indexOf(c)), (s.used.ids || []).includes("rideout")] : null; });
      if (!r || r[0] !== 84 || r[1] !== "duel" || r[2] !== true || !r[3]) errors.push(`${tag}: the fallen legend is wrong: ${JSON.stringify(r)}`); }
    await resolve(); await tap('[data-a="tab"][data-t="army"]');
    if (!(await P.has('text=Bone giant'))) errors.push(`${tag}: the Hollow doesn't list the bone giant`); else { await page.locator('text=Bone giant').first().scrollIntoViewIfNeeded(); await shot("23g-hollow"); }
    if (!(await P.has('text=Fallen legends · 1'))) errors.push(`${tag}: no fallen legends on the Hollow card`);
    // v1.8.13: Hollow sovereigns: face one, raise one (one chance), it speaks, they quarrel, and (v8.0.0) every one of them comes when it's called
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; s.hero.hp = window.BL.maxHp(s); s.sov = { st: { sexton: { met: s.turn, xp: 0, loyal: 50 } }, gone: [] }; window.BL._.openEvent(s, "sov_found:sexton"); window.__BL_UI.render(); });
    if (!(await has('text=The Sexton'))) errors.push(`${tag}: no sovereign encounter`); else { await shot("23h-sov-found"); await tap('[data-a="choose"]'); }
    if (!(await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.type === "fight"))) errors.push(`${tag}: facing a sovereign didn't start a fight`);
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; s.hero.mana = 900; window.BL._.H.chance = () => true; s.sov.st.firstknight = { met: s.turn, xp: 0, loyal: 50, beaten: 1 }; window.BL._.openEvent(s, "sov_rise:firstknight"); window.__BL_UI.render(); });
    if (!(await has('text=Raise the First Knight?'))) errors.push(`${tag}: no rise choice`); else { await shot("23i-sov-rise"); await tap('[data-a="choose"]'); await shot("23j-sov-risen"); await tap('[data-a="evcont"]'); }
    if (!(await ev(() => window.BL.sovHas(window.__BL_UI.S, "firstknight")))) errors.push(`${tag}: the First Knight wasn't raised`);
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; s.sov.st.greyherald = { met: s.turn, xp: 0, loyal: 50, beaten: 1 }; window.BL._.openEvent(s, "sov_rise:greyherald"); window.__BL_UI.render(); });
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; window.BL._.openEvent(s, "sov_quarrel:firstknight:greyherald"); window.__BL_UI.render(); });
    if (!(await has('text=Your sovereigns quarrel'))) errors.push(`${tag}: no quarrel`); else { await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; window.BL._.openEvent(s, "sov_counsel:firstknight"); window.__BL_UI.render(); });
    if (!(await has('text=The First Knight speaks'))) errors.push(`${tag}: no counsel`); else { await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    // v8.0.0: an old save's sulking sovereign, loaded: no loyalty left on it, and it answers the call
    { const r = await ev(() => { const o = JSON.parse(window.BL.serialize(window.__BL_UI.S)); o.sov.st.greyherald.loyal = 10; const s = window.BL.load(JSON.stringify(o)), i = s.hollow.creatures.findIndex(c => c.sov === "greyherald"); return [s.sov.st.greyherald.loyal === undefined, window.BL.summonPreset(s, "all").creatures.includes(i)]; }); if (!r[0] || !r[1]) errors.push(`${tag}: an old save's sulking sovereign won't come: ${r}`); }
    await tap('[data-a="tab"][data-t="army"]');
    if (!(await P.has('text=Sovereigns · 2'))) errors.push(`${tag}: no sovereigns on the Hollow card`);
    else { if (!(await page.locator('details[data-k="sov-greyherald"][open]').count())) { await page.locator('details[data-k="sov-greyherald"] > summary').click(); await page.waitForTimeout(150); }
      await page.locator('details[data-k="sov-greyherald"]').scrollIntoViewIfNeeded(); await shot("23k-sovereigns");
      if (await page.locator('[data-a="sovmend"], [data-a="flmend"]').count() || await P.has("text=Loyalty")) errors.push(`${tag}: the dead still have a loyalty to mend`); }
    // v2.8.22: the realm breaks, and the house lives on (Renzio's pick: survivable)
    await ev(() => { const s = window.__BL_UI.S, D = s.dark; D.broken = 0; D.lost = 1; D.come = 1; D.fallen = ["kingsreach"]; window.BL._.openEvent(s, "gloam_overrun"); window.__BL_UI.render(); });
    await shot("24-overrun"); await tap('[data-a="choose"]'); await page.waitForTimeout(300);
    if (await has('[data-a="evcont"]')) await tap('[data-a="evcont"]');
    await page.waitForTimeout(300); if (await has("text=Here lies")) errors.push(`${tag}: the game ended when the realm broke`);
    { const D = await ev(() => { const s = window.__BL_UI.S; return { dead: !!s.dead, lost: s.dark.lost, over: s.dark.overruns, fallen: s.dark.fallen.length, come: s.dark.come }; });
      if (D.dead || D.lost || D.over !== 1 || D.fallen || D.come) errors.push(`${tag}: after the realm broke: ${JSON.stringify(D)}`); }
    await shot("25-realm-broke");
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "darkness UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();
