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
    if (!(await has("text=v1.8.28"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 200; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 4; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 3000; BL.recruit(s, "infantry", 2500, null, 1);
      s.hero.mind = 3200; s.hero.lore = 5; s.hero.stats.arcana = 20; s.hero.mana = BL.maxMana(s); s.queue = []; s.pending = null;
      for (const c of s.companies) if (!c.captain && BL.ownCo(c)) BL.raiseCaptain(s, c.id, 0); window.__BL_UI.render(); });
    // the audience: odds are a guess until you read him; leaning on his mind raises them
    await tap('[data-a="act"][data-id="scheme"]'); await page.waitForTimeout(150); await shot("01-audience");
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
        if (await has(`#sheet [data-a="schemeopen"][data-id="${id}"]`)) { await tap(`#sheet [data-a="schemeopen"][data-id="${id}"]`); await shot("02b-audience-one");
          const n = await ev(() => new Set([...document.querySelectorAll('#sheet [data-a="go"][data-id="scheme"]')].map(b => b.dataset.o)).size);
          if (n !== 1) errors.push(`${tag}: Turn from a keep shows ${n} lords, not just him`);
          await tap('#sheet .popback'); if ((await ev(() => window.__BL_UI.V.sheet)) !== "keep") errors.push(`${tag}: Back didn't return to the keep`); }
        else errors.push(`${tag}: no Turn on the keep page`);
        await ev(() => { window.__BL_UI.V.sheet = null; window.__BL_UI.render(); }); } }
    // a siege: their food unknown, spirit unknown, the stronghold's trait, terms with odds, a parley
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL, id = "redford", h = s.realm.hold[id].liege; BL.declareWar(s, h); s.queue = [];
      s.siege = { target: id, gar: 220, food: BL.holdout(s, id), seasons: 0, levies: [], supply: "haul", burned: 0, night: 0 }; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]'); await page.locator(".card", { hasText: "Siege of" }).first().scrollIntoViewIfNeeded(); await shot("03-siege");
    const sc = await page.locator(".card", { hasText: "Siege of" }).first().innerText();
    if (!/unknown/.test(sc) || !/River crossing/.test(sc) || !/Generous terms/.test(sc)) errors.push(`${tag}: siege card missing unknown food, trait or terms (${sc.slice(0, 120)})`);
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
