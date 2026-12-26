/* v1.8.4: sieges (hidden stores, spirit, the stronghold's trait, terms both ways, a parley with the Mind), request an
   audience (read him first, lean on his mind), the King's peace, mastery tags.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/siege.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-siege";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8791);
(async () => {
  const browser = await chromium.launch(); const errors = [];
  for (const vp of [{ width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort());
    page.on("pageerror", e => errors.push(`${vp.width}: ${e.message}`)); page.on("dialog", d => d.accept());
    const tag = vp.width, shot = async n => { await page.waitForTimeout(150); const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errors.push(`${tag} ${n}: ${w}px too wide`); await page.screenshot({ path: `${OUT}/${tag}-${n}.png`, fullPage: false }); };
    const P = require("./phone.js")(page), tap = P.tap, has = P.has;
    const ev = (f, a) => page.evaluate(f, a);
    const back = async () => { for (let i = 0; i < 4 && (await page.locator("#sheet:not([hidden])").count()); i++) { const c = page.locator('#sheet [data-a="close"]'); if (!(await c.count())) break; await c.first().click(); await page.waitForTimeout(80); } };
    await page.goto("http://localhost:8791/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v7.10.1"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 200; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 4; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 3000; BL.recruit(s, "infantry", 2500, null, 1);
      s.hero.mind = 3200; s.hero.lore = 5; s.hero.stats.arcana = 20; s.hero.mana = BL.maxMana(s); s.queue = []; s.pending = null;
      for (const c of s.companies) if (!c.captain && BL.ownCo(c)) BL.raiseCaptain(s, c.id, 0); window.__BL_UI.render(); });
    // the audience: odds are a guess until you read him; leaning on his mind raises them
    await tap('[data-a="act"][data-id="scheme"]'); await page.waitForTimeout(150); await shot("01-audience");
    // v1.8.34: lords listed by house first; one lord's page has the offers, and Back returns to the list
    if (await page.locator('#sheet [data-a="audpick"]').count()) { await page.locator('#sheet [data-a="audpick"]').first().click(); await page.waitForTimeout(150); await shot("01b-audience-lord");
      if (!(await page.locator('#sheet [data-a="go"][data-id="scheme"]').count())) errors.push(`${tag}: a lord's audience page has no offers`); }
    if (!(await page.locator("text=Request an audience").count())) errors.push(`${tag}: no audience sheet`);
    const rd = page.locator('#sheet [data-a="audread"]').first(); if (await rd.count()) { await rd.click(); await page.waitForTimeout(200); }
    if (!(await page.locator("#sheet", { hasText: "You've read him" }).count())) errors.push(`${tag}: reading him didn't show the exact odds`);
    await tap('#sheet [data-a="audmind"][data-v="1"]'); await page.waitForTimeout(120); await shot("02-audience-mind");
    // 16 Dec (Renzio): Back pinned at the top left of every pop-up
    if (!(await has('#sheet .popback'))) errors.push(`${tag}: no Back at the top of the pop-up`);
    await back();
    // 16 Dec (Renzio): "Turn" from a keep's page shows only that lord, and Back returns to the keep
    { const id = await ev(() => window.BL.schemeTargets(window.__BL_UI.S)[0]);
      if (id) { await ev(id => { const V = window.__BL_UI.V; V.keepId = id; V.sheet = "keep"; window.__BL_UI.render(); }, id);
        if (await has(`#sheet [data-a="winopen"][data-id="${id}"]`)) { await tap(`#sheet [data-a="winopen"][data-id="${id}"]`); if (!(await has(`#sheet [data-a="schemeopen"][data-id="${id}"]`))) errors.push(`${tag}: no audience among the ways to win him`); await tap(`#sheet [data-a="schemeopen"][data-id="${id}"]`); await shot("02b-audience-one");
          const n = await ev(() => new Set([...document.querySelectorAll('#sheet [data-a="go"][data-id="scheme"]')].map(b => b.dataset.o)).size);
          if (n !== 1) errors.push(`${tag}: Turn from a keep shows ${n} lords, not just him`);
          await tap('#sheet .popback'); if ((await ev(() => window.__BL_UI.V.sheet)) !== "win") errors.push(`${tag}: Back from the audience didn't return to the ways to win him`); await tap('#sheet .popback'); if ((await ev(() => window.__BL_UI.V.sheet)) !== "keep") errors.push(`${tag}: Back didn't return to the keep`); }
        else errors.push(`${tag}: no Win him over on the keep page`);
        await ev(() => { window.__BL_UI.V.sheet = null; window.__BL_UI.render(); }); } }
    // v1.8.33 (Renzio: the audience opened with nothing to tap): a lord out of reach has a disabled Turn with the reason, and an empty audience says why
    { const far = await ev(() => { const s = window.__BL_UI.S, BL = window.BL; return Object.keys(s.realm.hold).find(id => { const r = s.realm.hold[id]; return r.lord && r.liege !== "you" && !window.BLC.HOLDINGS[id].seat && BL.schemeWhy(s, id); }); });
      if (far) { await ev(id => { const V = window.__BL_UI.V; V.keepId = id; V.sheet = "keep"; window.__BL_UI.render(); }, far);
        const t = await ev(id => { const U = window.__BL_UI; U.V.winId = id; document.querySelector(`#sheet [data-a="winopen"][data-id="${id}"]`)?.click(); const b = document.querySelector("#sheet [data-way]") || document.querySelector(`#sheet [data-a="winopen"]`); return b ? (b.disabled ? b.innerText : "enabled") : "none"; }, far);
        if (t === "enabled" || t === "none" || !/Too far|truce|Crown|seat/.test(t)) errors.push(`${tag}: an out-of-reach lord's Turn isn't disabled with a reason (${t.slice(0, 80)})`);
        await ev(id => { const V = window.__BL_UI.V; V.audOnly = id; V.pick = "scheme"; V.sheet = "pick"; window.__BL_UI.render(); }, far); await shot("02c-audience-empty");
        if (!(await page.locator("#sheet", { hasText: "can't be approached" }).count())) errors.push(`${tag}: an empty audience doesn't say why`);
        await ev(() => { const V = window.__BL_UI.V; V.audOnly = null; V.sheet = null; window.__BL_UI.render(); }); } }
    // a siege: their food unknown, spirit unknown, the stronghold's trait, terms with odds, a parley
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL, id = "redford", h = s.realm.hold[id].liege; BL.declareWar(s, h); s.queue = [];
      s.siege = { target: id, gar: 220, food: BL.holdout(s, id), seasons: 0, levies: [], supply: "haul", burned: 0, night: 0 }; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]'); await page.locator(".card", { hasText: "Siege of" }).first().scrollIntoViewIfNeeded(); await shot("03-siege");
    const sc = await page.locator(".card", { hasText: "Siege of" }).first().innerText();
    if (!/unknown/.test(sc) || !/River crossing/.test(sc) || !/Generous terms/.test(sc)) errors.push(`${tag}: siege card missing unknown food, trait or terms (${sc.slice(0, 120)})`);
    // v1.8.29 (Renzio): the odds of storming and how long waiting takes, on the card and on the actions
    if (!/Storm it/.test(sc) || !/Starved out in about/.test(sc) || !(await has('.card [data-odds]'))) errors.push(`${tag}: siege card has no storm odds or outlook (${sc.slice(0, 160)})`);
    { const o = await ev(() => { const s = window.__BL_UI.S, O = window.BL.stormOdds(s), A = window.BL.siegeActions(s); return { win: O.win, st: (A.find(a => a.id === "siege_storm") || {}).desc, sv: (A.find(a => a.id === "siege_starve") || {}).desc, shown: +document.querySelector(".card [data-odds]").dataset.odds }; });
      if (o.shown !== o.win || !o.st.includes(`about ${o.win}%`) || !/Starved out/.test(o.sv)) errors.push(`${tag}: storm/starve actions don't show the odds (${JSON.stringify(o)})`); }
    // v1.8.31 (Renzio): seize their source (you take its yield each season) or burn it (they starve faster, it earns half for years)
    { const r = await ev(() => { const s = window.__BL_UI.S, BL = window.BL, S2 = s.siege, A = BL.siegeActions(s), out = {};
        out.acts = A.filter(a => /^siege_(seize|burn)$/.test(a.id)).map(a => a.id + ":" + a.name);
        const snap = JSON.stringify(s); const g0 = s.gold, f0 = s.food, food0 = S2.food;
        BL.act(s, "siege_seize", {}); out.seized = s.siege && s.siege.src; out.gain = s.gold - g0;
        Object.assign(s, JSON.parse(snap)); BL.siegeInfo(s); const W0 = BL.siegeOutlook(s); s.siege.src = "burned"; const W1 = BL.siegeOutlook(s); s.siege.src = null;
        out.faster = W1.starve[W1.starve.length - 1] <= W0.starve[W0.starve.length - 1];
        BL.act(s, "siege_burn", {}); out.burned = s.siege && s.siege.src; out.burnt = s.realm.hold[S2.target].burnt > s.turn; out.half = BL.burntMult(s, S2.target);
        out.after = BL.siegeActions(s).filter(a => /^siege_(seize|burn)$/.test(a.id)).length;
        Object.assign(s, JSON.parse(snap)); s.siege.src = "seized"; window.__BL_UI.render(); return out; });
      if (r.acts.length !== 2 || r.seized !== "seized" || !(r.gain > 0) || !r.faster || r.burned !== "burned" || !r.burnt || r.half !== 0.5 || r.after !== 0) errors.push(`${tag}: seize or burn their source is off (${JSON.stringify(r)})`);
      await page.locator(".card", { hasText: "Siege of" }).first().scrollIntoViewIfNeeded(); await shot("03b-seized");
      if (!(await page.locator('.card [data-siegesrc="seized"]').count())) errors.push(`${tag}: the siege card doesn't say their source is yours`);
      await ev(() => { window.__BL_UI.S.siege.src = null; window.__BL_UI.render(); }); }
    await page.locator('[data-a="siegemind"][data-p="1"]').first().click(); await page.waitForTimeout(200);
    if ((await page.locator(".card", { hasText: "Siege of" }).first().innerText()).includes("unknown")) errors.push(`${tag}: parley didn't reveal their stores`);
    // wear them down, then their herald comes; accept, and keep your word
    await ev(() => { const s = window.__BL_UI.S; s.siege.mor = 15; s.queue = ["sg_terms"]; s.flow = "events"; window.BL.settle(s); window.__BL_UI.render(); });
    await page.waitForTimeout(200); await shot("04-herald");
    if (!(await page.locator("text=A herald from the walls").count())) errors.push(`${tag}: no herald from the walls`);
    else { await page.locator('[data-a="choose"]').first().click(); await page.waitForTimeout(200); await shot("05-surrender");
      const evc = page.locator('[data-a="evcont"]'); if (await evc.count()) { await evc.first().click(); await page.waitForTimeout(200); }
      await shot("06-fall");
      const keep = page.locator("button", { hasText: "Keeps your word" }).first();
      if (!(await keep.count())) errors.push(`${tag}: fall choices don't say which keep your word`);
      else { await keep.click(); await page.waitForTimeout(200); }
      const T = await ev(() => window.__BL_UI.S.terms); if (!T || T.kept !== 1) errors.push(`${tag}: keeping terms not counted (${JSON.stringify(T)})`); }
    // v1.8.29 (Renzio): Send a lord shows its odds, the same as BL.campaignOdds; a busy season's repeats fold into one line
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL, R = s.realm; s.pending = null; s.stack = []; s.queue = []; s.flow = "act"; s.siege = null;
      const id = BL.direct(s)[0]; R.hold[id].trouble = { kind: "raiders", men: 400, since: s.turn };
      const ids = Object.keys(R.hold).filter(x => R.hold[x].liege === "aurel" || R.hold[x].liege === "talbrook").slice(0, 1);
      for (const x of ids) { R.hold[x].liege = "you"; R.hold[x].lord = R.hold[x].lord || { name: "Lord Test Marrow", sex: "m", traits: ["loyal"], gen: 4, op: 70, opL: 0 }; R.hold[x].lord.op = 70; R.hold[x].lord.traits = ["loyal"]; }
      window.__BL_UI.V.send = {}; window.__BL_UI.V.sheet = "send"; window.__BL_UI.render(); });
    await page.waitForTimeout(150); await shot("07a-send-odds");
    { const o = await ev(() => { const s = window.__BL_UI.S, V = window.__BL_UI.V, [kind, id] = V.send.target.split(":"); const A = window.BL.campaignOdds(s, { lord: V.send.lord, with: [], target: { kind, id }, orders: V.send.orders || "careful" }); const el = document.querySelector("#sheet [data-sendodds]"); return { win: A && A.win, shown: el ? +el.dataset.sendodds : null, pills: document.querySelectorAll("#sheet [data-sodds]").length }; });
      if (o.win == null || o.shown !== o.win || o.pills < 2) errors.push(`${tag}: Send a lord doesn't show the odds (${JSON.stringify(o)})`); }
    await ev(() => { const s = window.__BL_UI.S; window.__BL_UI.V.sheet = null; s.repDate = "Spring, year 9";
      s.report = ["Victory at Wolfgap. You lost 10 men; they lost 90. +400 gold, +12 renown.", "Wages: -50 gold.", "Victory at the Barrow Downs. You lost 20 men; they lost 60. +300 gold, +8 renown.", "Victory at Ashford. You lost 5 men; they lost 40. +540 gold, +4 renown."];
      s.sys = ["[SYSTEM] Generalship 1 → 2.", "[SYSTEM] Sword xp +12."]; const V = window.__BL_UI.V; V.sec = V.sec || {}; V.sec.home = "house"; window.__BL_UI.render(); });   // v2.6.1: last season's report is under Your house
    await tap('[data-a="tab"][data-t="home"]'); await page.waitForTimeout(150);
    { const g = page.locator('.card.log details.grp[data-n="3"]').first(); const t = (await g.count()) ? await g.innerText() : "";
      if (!/3 victories/.test(t) || !/\+1,240 gold/.test(t) || !/\+24 renown/.test(t)) errors.push(`${tag}: repeated victories not folded on Home (${t.slice(0, 120)})`);
      else { await g.locator("summary").click(); await page.waitForTimeout(100); if (!(await g.locator("p", { hasText: "Barrow Downs" }).count())) errors.push(`${tag}: tapping the group didn't show each line`); }
      await g.scrollIntoViewIfNeeded().catch(() => {}); await shot("07b-grouped"); }
    { const pend = await ev(() => { const s = window.__BL_UI.S, p = s.pending; window.__BL_UI.V.sheet = "season"; window.__BL_UI.render(); return p ? p.type + ":" + (p.id || p.name) : ""; }); if (pend) errors.push(`${tag}: something pending before the report (${pend})`); }
    await page.waitForTimeout(150);
    if (!(await page.locator('#sheet details.grp[data-n="3"]').count()) || !(await page.locator('#sheet details.grp[data-n="2"]').count())) errors.push(`${tag}: the full report doesn't fold repeats`);
    await shot("07c-report"); await back();
    // the King's peace: a new war brings his herald
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.pending = null; s.stack = []; const h = Object.keys(window.BLC.HOUSES).find(x => x !== "caddoc" && !s.realm.houses[x].war && BL.houseHoldings(s, x).length); BL.declareWar(s, h); s.flow = "events"; BL.settle(s); window.__BL_UI.render(); });
    await page.waitForTimeout(200); await shot("07-kings-peace");
    if (!(await page.locator("text=The King's peace").count())) errors.push(`${tag}: no King's peace herald`);
    else { await page.locator('[data-a="choose"]').first().click(); await page.waitForTimeout(150); const evc = page.locator('[data-a="evcont"]'); if (await evc.count()) await evc.first().click(); }
    // mastery tags on the Mind card
    await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; s.flow = "act"; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="hero"]'); await page.waitForTimeout(150);
    if (!(await has("text=mastered +"))) errors.push(`${tag}: no mastery tags`);
    else { const pw = page.locator('summary', { hasText: "Powers" }).first(); if (await pw.count()) { await pw.click(); await page.waitForTimeout(100); } }
    await page.locator("text=mastered +").first().scrollIntoViewIfNeeded().catch(() => {}); await shot("08-mastery");
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log(errors.join("\n")); process.exit(1); }
  console.log("siege UI test passed, no page errors.");
})();
