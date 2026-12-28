/* v1.1.2: the starfall forge: pick a weapon, forge it, keep ore in a vault or the Hollow, melt a blade.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/forge.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-forge";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8781);
(async () => {
  const browser = await chromium.launch(); const errors = [];
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort());
    page.on("pageerror", e => errors.push(`${vp.width}: ${e.message}`)); page.on("dialog", d => d.accept());
    const tag = vp.width, shot = async n => { await page.waitForTimeout(150); const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errors.push(`${tag} ${n}: ${w}px too wide`); await page.screenshot({ path: `${OUT}/${tag}-${n}.png` }); };
    const P = require("./phone.js")(page), tap = P.tap;
    await page.goto("http://localhost:8781/"); await page.waitForSelector("text=New life");
    // v1.2: pick where you start; each region shows its perk and beasts, and the game begins there
    for (const [rid, town] of [["dusk", "Heron Ford"], ["winter", "Rime Ford"]]) {
      await page.evaluate(() => localStorage.clear()); await page.goto("http://localhost:8781/"); await page.waitForSelector("text=New life");
      await tap('[data-a="new"]'); await tap(`[data-a="pickstart"][data-id="${rid}"]`);
      if (!(await page.locator(`[data-a="pickstart"][data-id="${rid}"].on`, { hasText: "Beasts to tame" }).count())) errors.push(`${tag}: ${rid} card shows no perk/beasts`);
      if (rid === "dusk") { await page.locator(`[data-a="pickstart"][data-id="${rid}"]`).scrollIntoViewIfNeeded(); await shot("start-pick"); }
      await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
      const st = await page.evaluate(() => { const s = window.__BL_UI.S; return { start: s.start, txt: document.body.innerText }; });
      if (st.start !== rid) errors.push(`${tag}: started in ${st.start}, not ${rid}`);
      if (/\{[a-zA-Z]+\}/.test(st.txt)) errors.push(`${tag}: raw token on screen in ${rid}: ${st.txt.match(/\{[a-zA-Z]+\}/)[0]}`);
      if (!st.txt.includes(town)) errors.push(`${tag}: ${rid} start never names ${town} (its own battle)`);
    }
    // v7.6.0: the zoom lock is back (Renzio and the director, 25 Dec 2026), in place of v5's rule that a pinch must enlarge.
    // Verify both the iOS gesture path and that Chromium's scale really stays put..
    const locked = await page.evaluate(() => {
      const event = new Event("gesturestart", { cancelable: true });
      document.dispatchEvent(event);
      const viewport = document.querySelector('meta[name="viewport"]').content;
      return event.defaultPrevented && /user-scalable\s*=\s*(no|0)/i.test(viewport) && /maximum-scale\s*=\s*1\b/i.test(viewport);
    });
    if (!locked) errors.push(`${tag}: the page still lets the browser zoom`);
    const cdp = await ctx.newCDPSession(page);
    const initial = await page.evaluate(() => visualViewport.scale);
    const x = Math.floor(vp.width/2), y = Math.floor(vp.height/2);
    for (let step=0; step<=10; step++) {
      const offset=50+step*12;
      await cdp.send("Input.dispatchTouchEvent", {
        type: step ? "touchMove" : "touchStart",
        touchPoints: [{id:1,x,y:y-offset},{id:2,x,y:y+offset}]
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {type:"touchEnd",touchPoints:[]});
    await page.waitForTimeout(400);
    const enlarged = await page.evaluate(() => visualViewport.scale);
    console.log(`${tag}: pinch ${initial} → ${enlarged}`);
    if (enlarged !== initial) errors.push(`${tag}: a pinch enlarged the page`);
    await cdp.send("Emulation.setPageScaleFactor", {pageScaleFactor:initial});
    await cdp.detach();
    // v1.3.4: a typed name survives Random and Begin, and the next New life remembers it
    await page.evaluate(() => localStorage.clear()); await page.goto("http://localhost:8781/"); await page.waitForSelector("text=New life");
    await tap('[data-a="new"]'); await page.locator("#cname").fill("Renzio"); await tap('[data-a="randomlife"]'); await tap('[data-a="begin"]');
    const nm = await page.evaluate(() => window.__BL_UI.S.hero.name); if (nm !== "Renzio") errors.push(`${tag}: typed name became ${nm}`);
    await page.goto("http://localhost:8781/"); await page.waitForSelector("text=New life"); await tap('[data-a="new"]');
    if ((await page.locator("#cname").inputValue()) !== "Renzio") errors.push(`${tag}: New life forgot the last name`);
    await page.evaluate(() => localStorage.clear()); await page.goto("http://localhost:8781/"); await page.waitForSelector("text=New life");
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 140; s.gold = 9000; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.queue = []; if (!s.crown) BL.initCrown(s); s.origin = s.origin || "necro"; s.hero.mana = 100;
      const F = BL.sf(s); F.lore = 100; F.raw = 6; window.__BL_UI.render(); });
    // v1.1.3: the recruit cap and the night-target picker
    // v1.3.8: tap your gold for the Treasury
    await page.evaluate(() => { const U = window.__BL_UI; U.V.sheet = null; U.V.tab = "home"; U.render(); });
    if (await P.has('[data-a="sheet"][data-s="treasury"]')) { await tap('[data-a="sheet"][data-s="treasury"]'); if (!(await page.locator("#sheet", { hasText: "Coming in" }).count())) errors.push(`${tag}: treasury sheet empty`); await shot("treasury"); await tap('[data-a="close"]'); }
    else errors.push(`${tag}: gold stat doesn't open the treasury`);
    await page.evaluate(() => { const s = window.__BL_UI.S, U = window.__BL_UI; s.gold = 300; s.pool.infantry = 500; s.companies[0].men = 3000; s.food = 0; U.V.sheet = "recruit"; U.render(); });
    if (!(await page.locator("#sheet", { hasText: "this season and next" }).count())) errors.push(`${tag}: no recruit cap note`);
    // v1.3.5: the card says how many you have, and the preview shows the company before and after
    if (!(await page.locator("#sheet", { hasText: "you have 3,000" }).count())) errors.push(`${tag}: recruit card doesn't say how many you have`);
    if (!(await page.locator("#sheet dt", { hasText: "Men" }).count())) errors.push(`${tag}: no Men row in the recruit preview`);
    await page.waitForTimeout(500); await page.locator("#sheet", { hasText: "season" }).first().screenshot({ path: `${OUT}/${tag}-recruit-none.png` });
    // v1.1.4: the live preview turns red past what you can keep, and the Hire button stops
    await page.evaluate(() => { const s = window.__BL_UI.S, U = window.__BL_UI; s.gold = 300; for (let m = 100; m < 5000; m += 25) { s.companies[0].men = m; const x = window.BL.recruitMax(s, "infantry"); if (x > 0 && x < 60) break; } window.__mx = window.BL.recruitMax(s, "infantry"); U.V.n_infantry = 75; U.render(); });
    if (!(await page.locator("#rprev_infantry", { hasText: "Safe up to" }).count())) errors.push(`${tag}: no red warning past the cap (cap ${await page.evaluate(() => window.__mx)})`);
    // v1.3.3: past the cap, Hire asks first and then lets you
    await tap('[data-a="hire"][data-t="infantry"][data-n="75"]');
    if (!(await page.locator("#sheet", { hasText: "Hire anyway?" }).count())) errors.push(`${tag}: no warning before hiring past the cap`);
    else { await shot("hire-anyway"); const m0 = await page.evaluate(() => window.__BL_UI.S.companies.reduce((a, c) => a + c.men, 0)); await tap('[data-a="hire"][data-force="1"]');
      const m1 = await page.evaluate(() => window.__BL_UI.S.companies.reduce((a, c) => a + c.men, 0)); if (m1 - m0 !== 75) errors.push(`${tag}: hire anyway gave ${m1 - m0} men, not 75`);
      await page.evaluate(() => { const s = window.__BL_UI.S, U = window.__BL_UI; s.gold = 300; s.companies[0].men -= 75; U.V.sheet = "recruit"; U.render(); }); }
    await page.locator("#n_infantry").fill("20"); await page.waitForTimeout(100);
    if (!(await page.locator("#rprev_infantry", { hasText: "220" }).count())) errors.push(`${tag}: preview didn't follow the typed number`);
    await page.waitForTimeout(300); await page.locator("#sheet", { hasText: "season" }).first().screenshot({ path: `${OUT}/${tag}-recruit.png` });
    await page.evaluate(() => { const s = window.__BL_UI.S, U = window.__BL_UI; s.gold = 9000; s.night.unlocked = 1; s.night.name = "the Pale Rider"; U.V.sheet = "nightcall"; U.V.callId = Object.keys(s.realm.hold).find(id => window.BL.nightCalls(s, id).length); s.hero.mana = 60; U.render(); });   // v9.1.0: what you do to a house has its own page
    if (!(await page.locator("#sheet", { hasText: /loses men and rents/ }).count())) errors.push(`${tag}: night picker has no target info`);
    await shot("night-targets"); await page.evaluate(() => { const U = window.__BL_UI; U.V.sheet = null; U.V.callId = null; U.render(); });
    // v1.3.1: your Marshal can lead a contract in a captain's place, and the replay shows the Marshal's symbol
    const mOk = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, U = window.__BL_UI; s.title = 4; s.court.seats.marshal = { id: 999, name: "Conrad Ullock", sex: "m", skill: 5, traits: ["loyal"], known: [], op: 60 };
      if (!s.companies[0].captain) s.companies[0].captain = BL.newCaptain(s); s.companies[0].men = 400; s.food = 500; s.gold = 9000; if (!s.contracts.length) return "no contracts";
      U.V.sheet = "pick"; U.V.pick = "contracts"; U.render(); return ""; });
    if (mOk) errors.push(`${tag}: ${mOk}`);
    else {
      await page.evaluate(() => document.querySelectorAll("details.bdfold").forEach(d => { d.open = true; })); if (await page.locator('[data-a="blead"][data-v="by:marshal"]').count()) { await page.locator('[data-a="blead"][data-v="by:marshal"]').click(); await page.waitForTimeout(100); }
      if (!(await page.locator('[data-a="go"][data-by="marshal"]').count())) errors.push(`${tag}: no Send your Marshal button ` + await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; return JSON.stringify([BL.seatLeaders(s), document.querySelectorAll('[data-a="go"]').length, BL.freeCos(s).map(c => !!c.captain), s.flow, (document.querySelector("#sheet") || document.body).innerText.slice(0, 300)]); }));
      else { await page.locator('[data-a="go"][data-by="marshal"]').first().scrollIntoViewIfNeeded(); await shot("send-marshal"); await tap('[data-a="go"][data-by="marshal"]');
        const cmd = await page.evaluate(() => { const s = window.__BL_UI.S, b = s.pending && s.pending.type === "battle" ? s.pending : s.battles[s.battles.length - 1]; return b && b.cmd ? b.cmd.you.sym + ":" + b.cmd.you.n : JSON.stringify(s.report.slice(-1)); });
        if (!/^marshal:Conrad/.test(cmd) && !/caravan|turned down/.test(cmd)) errors.push(`${tag}: Marshal didn't command (${cmd})`); }
      await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, U = window.__BL_UI; for (let g = 0; g < 30 && s.pending; g++) { const p = s.pending; if (p.type === "battle") { if (p.phase === "done") BL.battleContinue(s); else break; } else if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, 0); } else break; }
        s.flow = "act"; U.V.pick = null; U.V.sheet = null; U.render(); });
    }
    // v1.3.4: training asks first, showing the XP it gives; Confirm spends the action
    const tr = await page.evaluate(() => { const s = window.__BL_UI.S, U = window.__BL_UI; s.pending = null; s.flow = "act"; s.used = null; U.V.grpK = "train"; U.V.tile = null; U.V.sheet = "acts"; U.render(); return !!document.querySelector('[data-a="tile"][data-id="train_sword"]'); });
    if (!tr) errors.push(`${tag}: no train tile in the actions sheet`);
    else { // v1.3.5: the tile itself shows the xp and this season's gain
      await shot("train-tiles"); if (!(await page.locator('[data-a="tile"][data-id="train_sword"] .txp', { hasText: "/" }).count())) errors.push(`${tag}: train tile shows no xp`);
      await tap('[data-a="tile"][data-id="train_sword"]');
      if (!(await page.locator("#sheet", { hasText: "This season" }).count())) errors.push(`${tag}: no training pop-up`);
      else { await shot("train-confirm"); const want = await page.evaluate(() => window.BL.trainPreview(window.__BL_UI.S, "train_sword").sword), x0 = await page.evaluate(() => window.__BL_UI.S.hero.sword);
        await tap('[data-a="act"][data-id="train_sword"][data-ok="1"]'); const x1 = await page.evaluate(() => window.__BL_UI.S.hero.sword);
        if (x1 - x0 !== want) errors.push(`${tag}: training gave ${x1 - x0}, the pop-up said ${want}`); }
      await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, U = window.__BL_UI; for (let g = 0; g < 20 && s.pending; g++) { const p = s.pending; if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, 0); } else break; } U.V.sheet = null; U.render(); }); }
    // v1.3.2: the Book of Pillars: swear a knight, then read their page
    const bk = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, U = window.__BL_UI, K = s.court; s.title = 6;
      if (!K.wallC.length) K.wallC.push({ id: K.next++, name: "Ser Hamon Test", sex: "m", age: 30, sword: 3, skill: 4, con: "honourable", flaw: "none", conKnown: 0, flawKnown: 0, bond: 20, knows: 0, since: s.turn, src: "a hedge knight with no lord", capId: null, battles: 0 }); const w = K.wallC[0]; w.back = 1; s.gold = Math.max(s.gold, 500); const t = BL.swear(s, w.id);   /* v3.0.5: the test needs one sworn, willing or not */ BL.makeKeeper(s, w.id); U.V.sheet = "book"; U.render(); return K.wall.length ? "" : t; });
    if (bk) errors.push(`${tag}: ${bk}`);
    else { if (!(await page.locator("#sheet", { hasText: "The Book of Pillars" }).count())) errors.push(`${tag}: no Book of Pillars`);
      await page.locator("#sheet details.fold summary").first().click(); await page.waitForTimeout(150);
      if (!(await page.locator("#sheet", { hasText: "Sworn " }).count())) errors.push(`${tag}: book page has no sworn line`);
      await shot("book"); await page.evaluate(() => { const U = window.__BL_UI; U.V.sheet = null; U.render(); }); }
    await tap('[data-a="tab"][data-t="hero"]'); await tap('[data-a="sec"][data-v="arts"]');
    if (!(await page.locator('[data-a="fkind"]').count())) errors.push(`${tag}: no weapon picker`);
    if (!(await page.locator('[data-a="forge"][data-how="church"]:disabled').count())) errors.push(`${tag}: forging allowed with no smith`);
    await page.locator('[data-a="hiresmith"][data-id="master"]').scrollIntoViewIfNeeded(); await shot("smiths"); await tap('[data-a="hiresmith"][data-id="master"]');
    if (!(await page.evaluate(() => !!(window.__BL_UI.S.smiths || {}).master))) errors.push(`${tag}: master smith not hired`);
    // v1.1.3: rename a risen champion
    await page.evaluate(() => { const s = window.__BL_UI.S; s.hollow.deathknight = 1; s.hollow.dkNames = ["Ser Bren the Grey"]; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="army"]'); await tap('[data-a="dksopen"][data-i=""]'); await tap('[data-a="dksel"]'); await tap('[data-a="dkren"]'); await page.locator("#dkname").fill("Ser Grim"); await tap('[data-a="dkname"]'); await tap('[data-a="close"]');   // v1.8.1: death knights live in a pop-up
    if ((await page.evaluate(() => window.__BL_UI.S.hollow.dkNames[0])) !== "Ser Grim") errors.push(`${tag}: rename failed`);
    await tap('[data-a="tab"][data-t="hero"]'); await tap('[data-a="sec"][data-v="arts"]');
    await page.locator('[data-a="fkind"][data-id="spear"]').scrollIntoViewIfNeeded(); await tap('[data-a="fkind"][data-id="spear"]'); await shot("forge-pick");
    await tap('[data-a="forge"][data-how="church"]'); await shot("forge-confirm"); await page.locator("#bladename").fill("Thornreach"); await tap('[data-a="forge"][data-ok="1"]'); await page.waitForTimeout(200);   // v1.8.2: name and confirm in a pop-up
    const got = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL; return BL.bladesAt(s, "you").map(b => BL.bladeKind(b) + ":" + window.BLC.BLADES[b].name); });
    if (!got.some(x => /^spear:Thornreach/.test(x))) errors.push(`${tag}: spear not forged (${got})`);
    // 16 Dec (Renzio): the Hero page names the starfall blade you carry; tap a blade for its page: carry, give, rename, melt
    { const b = await page.evaluate(() => { const s = window.__BL_UI.S, BL = window.BL, b = BL.bladesAt(s, "you").find(x => window.BLC.BLADES[x].name === "Thornreach"); s.hero.blade = b; BL.sf(s).lore = 100; window.__BL_UI.render(); return b; });
      await tap('[data-a="sec"][data-v="you"]');
      if (!(await page.locator('[data-a="blade"]', { hasText: "Thornreach" }).count())) errors.push(`${tag}: the Hero page doesn't name your starfall blade`);
      await tap('[data-a="sec"][data-v="arts"]'); await page.locator(`.card [data-a="blade"][data-b="${b}"]:visible`).first().click(); await page.waitForTimeout(150); await shot("blade-page");
      await page.locator("#rebladename").fill("Thornspike"); await tap('#sheet [data-a="renameblade"]');
      if ((await page.evaluate(b => window.BLC.BLADES[b].name, b)) !== "Thornspike") errors.push(`${tag}: rename didn't take`);
      if (!(await P.has('#sheet [data-a="meltask"]:not([disabled])'))) errors.push(`${tag}: no Melt it down on the blade's page`);
      else { await tap('#sheet [data-a="meltask"]'); if (!(await P.has('#sheet [data-a="meltno"]'))) errors.push(`${tag}: melting doesn't ask first`); await shot("blade-melt-ask"); await tap('#sheet [data-a="meltno"]'); }
      if ((await page.evaluate(b => window.__BL_UI.S.crown.blades[b].at, b)) !== "you") errors.push(`${tag}: Keep it didn't keep it`);
      await tap('#sheet [data-a="close"]'); await tap('[data-a="sec"][data-v="arts"]'); }
    await tap('[data-a="orestore"][data-id="hollow"]'); await page.waitForTimeout(150);
    if ((await page.evaluate(() => window.BL.sf(window.__BL_UI.S).store)) !== "hollow") errors.push(`${tag}: ore not moved to the Hollow`);
    await page.locator(".card", { hasText: "The starfall forge" }).first().scrollIntoViewIfNeeded(); await shot("forge-after");
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log(errors.join("\n")); process.exit(1); }
  console.log("forge UI test passed, no page errors.");
})();
