/* v1.8.3: Domination earned (groundwork, rising price), the puppet pop-up and its releases, household knights
   (knight a veteran, grant to your knights or kin), battlefield knightings, Fire S holy forging, the forgetting.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/fealty.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-fealty";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8789);
(async () => {
  const browser = await chromium.launch(); const errors = [];
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); await page.route(/fonts\./, r => r.abort());
    page.on("pageerror", e => errors.push(`${vp.width}: ${e.message}`)); page.on("dialog", d => d.accept());
    const tag = vp.width, shot = async n => { await page.waitForTimeout(150); const w = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errors.push(`${tag} ${n}: ${w}px too wide`); await page.screenshot({ path: `${OUT}/${tag}-${n}.png`, fullPage: false }); };
    const P = require("./phone.js")(page), tap = P.tap, has = P.has;
    const ev = (f, a) => page.evaluate(f, a);
    const back = async () => { for (let i = 0; i < 4 && (await page.locator("#sheet:not([hidden])").count()); i++) { const c = page.locator('#sheet [data-a="close"]'); if (!(await c.count())) break; await c.first().click(); await page.waitForTimeout(80); } };
    await page.goto("http://localhost:8789/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v7.10.0"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    // a knighted lord with the Mind at B
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 160; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 900; BL.recruit(s, "infantry", 600, null, 1); s.hero.knight = { year: s.year, by: "a lord", how: "test" };
      s.hero.mind = 800; s.hero.lore = 4; s.hero.stats.arcana = 20; s.hero.stats.will = 20; s.hero.mana = BL.maxMana(s); s.queue = []; s.pending = null;
      for (const c of s.companies) if (!c.captain && BL.ownCo(c)) BL.raiseCaptain(s, c.id, 0);
      const v = BL.newCaptain(s, { bond: 70, skill: 6 }); v.from = "Redford"; s.realm.standouts.push(v); window.__vet = v.id; window.__BL_UI.render(); });
    // knight the veteran from the Army tab's standouts
    const vid = await ev(() => window.__vet);
    await tap('[data-a="tab"][data-t="army"]');
    await tap(`[data-a="dub"][data-r="vet:${vid}"]`); await page.waitForTimeout(150); await shot("01-knighted-vet");
    if (!(await ev(() => window.__BL_UI.S.realm.standouts.some(v => /^(Ser|Dame) /.test(v.name))))) errors.push(`${tag}: veteran not knighted`);
    await back(); await tap('[data-a="tab"][data-t="hero"]');
    // groundwork on a lord of another house, one touch a season, then Domination
    await tap('[data-a="mindopen"]'); await shot("02-mind-sheet");
    const key = await ev(() => { const T = window.BL.mindTargets(window.__BL_UI.S).find(t => t.dom && t.key.startsWith("foe:")); return T && T.key; });
    if (!key) errors.push(`${tag}: no foe to dominate`);
    else {
      const mt = async () => { await ev(k => { const V = window.__BL_UI.V; V.mindT = k; V.ptab = V.ptab || {}; V.ptab.mind = "foes"; window.__BL_UI.render(); }, key); };   // v1.8.34: a target's own page
      await mt(); await page.locator(`#sheet [data-a="mind"][data-k="${key}"][data-p="3"]`).click(); await page.waitForTimeout(150);
      if (await ev(() => window.BL.puppets(window.__BL_UI.S).length)) errors.push(`${tag}: Domination worked with no groundwork`);
      for (let i = 0; i < 3; i++) { await back(); await tap('[data-a="mindopen"]'); await mt(); const nx = await ev(k => window.BL.mindTargets(window.__BL_UI.S).find(t => t.key === k).dom.next, key);
        await page.locator(`#sheet [data-a="mind"][data-k="${key}"][data-p="${nx}"]`).click(); await page.waitForTimeout(150); if (i === 1) await shot("03-groundwork"); await ev(() => { window.__BL_UI.S.turn++; window.__BL_UI.S.hero.mana = window.BL.maxMana(window.__BL_UI.S); }); }
      await back(); await tap('[data-a="mindopen"]'); await mt(); await shot("04-ready");
      const cost0 = await ev(() => window.BL.domCost(window.__BL_UI.S));
      await page.locator(`#sheet [data-a="mind"][data-k="${key}"][data-p="3"]`).click(); await page.waitForTimeout(200); await shot("05-dominated");
      const P1 = await ev(() => window.BL.puppets(window.__BL_UI.S));
      if (P1.length !== 1) errors.push(`${tag}: Domination failed after groundwork`);
      if ((await ev(() => window.BL.domCost(window.__BL_UI.S))) !== cost0 + 5) errors.push(`${tag}: price didn't rise`);
      // the puppet pop-up: preview, warmth, then a last order: step down
      await back(); await tap('[data-a="mindopen"]'); await ev(() => { const V = window.__BL_UI.V; V.ptab.mind = "pups"; V.mindT = null; window.__BL_UI.render(); }); await tap(`#sheet [data-a="pupopen"][data-id="${P1[0]}"]`); await shot("06-puppet");
      const txt = await page.locator("#sheet").innerText(); if (!/Wake gently/.test(txt) || !/Just let go/.test(txt) || !/1 in 3 remembers/.test(txt)) errors.push(`${tag}: puppet pop-up missing the preview`);
      await tap('#sheet [data-a="pupwarm"]'); await page.waitForTimeout(150); await back(); await tap('[data-a="mindopen"]'); await ev(() => { const V = window.__BL_UI.V; V.ptab.mind = "pups"; V.mindT = null; window.__BL_UI.render(); }); await tap(`#sheet [data-a="pupopen"][data-id="${P1[0]}"]`);
      await tap('#sheet [data-a="pupfree"][data-o="keep"]'); await page.waitForTimeout(200); await shot("07-stepped-down");
      if (!(await ev(id => window.BL.direct(window.__BL_UI.S).includes(id), P1[0]))) errors.push(`${tag}: step down didn't give you the keep`);
      // grant it: your knights first, then kin, then a stranger
      await back(); await ev(id => { window.__BL_UI.V && 0; }, P1[0]);
      await page.evaluate(id => { const b = document.createElement("button"); b.dataset.a = "grantopen"; b.dataset.id = id; b.id = "tgrant"; document.body.appendChild(b); }, P1[0]);
      await page.locator("#tgrant").click(); await page.waitForTimeout(150); await shot("08-grant");
      const g = await page.locator("#sheet").innerText(), gs = await ev(() => document.querySelector("#sheet").textContent); if (!/Your knights/.test(g) || !(await page.locator('#sheet [data-a="ptab"][data-k="grant"][data-v="stranger"]').count())) errors.push(`${tag}: grant sheet missing knights or the stranger (v1.8.34: pages)`);
      await page.locator('#sheet [data-a="grant"][data-who^="vet:"]').first().click(); await page.locator('#sheet [data-a="grantseal"]').click(); await page.waitForTimeout(200);
      const L = await ev(id => { const r = window.__BL_UI.S.realm.hold[id]; return r.lord ? { name: r.lord.name, gap: r.rootGap || 0 } : null; }, P1[0]);
      if (!L || !L.gap) errors.push(`${tag}: knight not granted, or no roots gap (${JSON.stringify(L)})`); await shot("09-granted");
    }
    // battlefield knighting: a won battle you led queues the pop-up
    await back();
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL, c = s.companies.find(x => x.captain && !/^Ser /.test(x.captain.name)); if (!c) return;
      BL.captainsAfterBattle(s, { result: "won", led: null, name: "the Test Field", start: { them: 100 }, you: { units: [{ co: c.id }] } }); s.queue = s.queue.filter(q => q === "fe_field"); BL.settle && 0; window.__BL_EV = 1; });
    await ev(() => { const s = window.__BL_UI.S; s.flow = "events"; window.BL.settle(s); window.__BL_UI.render(); });
    await page.waitForTimeout(200); await shot("10-field");
    if (!(await page.locator("text=Knighted on the field").count())) errors.push(`${tag}: no field knighting pop-up`);
    else { await page.locator('[data-a="choose"]').first().click(); await page.waitForTimeout(150); await tap('[data-a="evcont"]'); }
    // Fire S: holy forging with no smith; the Mind S: the forgetting
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.hero.fire = 3200; s.title = 4; const F = BL.sf(s); F.raw = 4; F.lore = 0; s.gold = 9000; s.hero.mana = BL.maxMana(s); s.pending = null; s.queue = []; s.flow = "act"; window.__BL_UI.render(); });
    if (!(await has('[data-a="forge"][data-how="holy"]'))) errors.push(`${tag}: no holy fire way at Fire S`);
    else { await tap('[data-a="forge"][data-how="holy"]'); await page.locator("#bladename").fill("Whitefire"); await tap('[data-a="forge"][data-ok="1"]'); await page.waitForTimeout(200); await shot("11-holy");
      const hb = await ev(() => { const s = window.__BL_UI.S; const b = window.BL.bladesAt(s, "you").map(b => window.BLC.BLADES[b]).find(b => b.name === "Whitefire"); return b && Object.assign({}, b, { want: window.BLC.FORGE_KINDS[b.kind].pow + 2 }); });
      if (!hb || !hb.holy || hb.pow !== hb.want) errors.push(`${tag}: holy blade wrong (${JSON.stringify(hb && { pow: hb.pow, holy: hb.holy, want: hb.want })})`); }   // holy fire: the kind's power +2
    await back();
    await ev(() => { const s = window.__BL_UI.S; s.hero.mind = 3200; s.hero.lore = 5; s.suspicion = 70; s.hero.mana = window.BL.maxMana(s); window.__BL_UI.render(); });
    await tap('[data-a="mindopen"]'); await tap('#sheet [data-a="forget"]'); await page.waitForTimeout(200); await shot("12-forget");
    if ((await ev(() => window.__BL_UI.S.suspicion)) !== 0) errors.push(`${tag}: the forgetting didn't clear suspicion`);
    await back();
    // v1.8.19: trade seats with a friendly lord; buy another out and grant the keep to one of yours
    { const ids = await ev(() => { const s = window.__BL_UI.S; s.pending = null; s.stack = []; s.queue = []; s.gold = 99999; const R = s.realm; for (const id of Object.keys(R.hold).filter(id => R.hold[id].lord && !R.hold[id].lord.head && R.hold[id].liege !== "you").slice(0, 2)) R.hold[id].liege = "you";
      const L = window.BL.sworn(s).filter(id => !s.realm.hold[id].lord.head && !s.realm.hold[id].lord.dominated); L.forEach(id => { s.realm.hold[id].lord.op = 80; }); window.__BL_UI.render(); return L; });
      if (ids.length < 2) errors.push(`${tag}: not enough sworn lords to test unseating (${ids.length})`);
      else { await tap('[data-a="tab"][data-t="court"]'); await tap(`[data-a="unseatopen"][data-id="${ids[0]}"]`); await page.waitForTimeout(150); await shot("13-unseat");
        // 16 Dec (Renzio): trading keeps with a lord away on campaign broke Home. Now it waits until he's home
        await ev(id => { const s = window.__BL_UI.S, R = s.realm; R.campaigns.push({ lord: id, target: { kind: "trouble", id }, orders: "careful", wall: null, with: [], co: null, cos: [], left: 1, stage: "march" }); window.__BL_UI.render(); }, ids[0]);
        if (!(await ev(id => /campaign/.test(window.BL.swapOk(window.__BL_UI.S, id)), ids[0]))) errors.push(`${tag}: can trade keeps with a lord in the field`);
        if (await ev(id => { const s = window.__BL_UI.S, R = s.realm, L = R.hold[id].lord; R.hold[id].lord = null; window.__BL_UI.V.tab = "home"; window.__BL_UI.render();
            const broke = document.body.innerText.includes("This page hit a bug"); R.hold[id].lord = L; R.campaigns = []; window.__BL_UI.V.tab = "court"; window.__BL_UI.render(); return broke; }, ids[0])) errors.push(`${tag}: Home breaks on a campaign whose lord is gone`);
        if (!(await has('#sheet [data-a="swapseat"]:not([disabled])'))) errors.push(`${tag}: can't trade seats`); else { await tap('#sheet [data-a="swapseat"]'); await page.waitForTimeout(150); }
        if ((await ev(() => window.BL.seatOf(window.__BL_UI.S))) !== ids[0]) errors.push(`${tag}: the seat didn't move`);
        // 16 Dec (Renzio): after trading seats Home wouldn't open and the autosave wouldn't load
        await back(); await tap('[data-a="tab"][data-t="home"]'); await page.waitForTimeout(150); await shot("13a-home-after-swap");
        { const r = await ev(() => { try { const B = window.BL, s2 = B.load(JSON.stringify(window.__BL_UI.S)); window.__BL_UI.render(); return s2 ? "ok" : "null"; } catch (e) { return String(e && e.stack || e).slice(0, 400); } });
          if (r !== "ok") errors.push(`${tag}: a save after trading seats won't load: ${r}`); }
        // a page that hits a bug shows it and the rest of the game still works
        await ev(() => { window.__keepSL = window.BL.slotsLeft; window.BL.slotsLeft = () => { throw new Error("TEST-BOUNDARY"); }; window.__BL_UI.V.tab = "home"; window.__BL_UI.render(); });
        if (!(await has("text=This page hit a bug"))) errors.push(`${tag}: a broken page took the game down`); else await shot("13b-page-bug");
        await tap('[data-a="tab"][data-t="hero"]'); if (await has("text=This page hit a bug")) errors.push(`${tag}: the other tabs broke too`);
        await ev(() => { window.BL.slotsLeft = window.__keepSL; window.__BL_UI.render(); });
        await tap('[data-a="tab"][data-t="court"]');
        await tap(`[data-a="unseatopen"][data-id="${ids[1]}"]`); await page.waitForTimeout(150);
        if (!(await has('#sheet [data-a="unseat"][data-k="buy"]:not([disabled])'))) errors.push(`${tag}: can't buy a lord out`);
        else { await tap('#sheet [data-a="unseat"][data-k="buy"]'); await page.waitForTimeout(150); await shot("14-grant-after");
          if (!(await page.locator('#sheet [data-a="grant"]').count())) errors.push(`${tag}: no grant sheet after unseating`); else { await page.locator('#sheet [data-a="grant"]').first().click(); await page.locator('#sheet [data-a="grantseal"]').click(); await page.waitForTimeout(150); }
          if (!(await ev((id) => !!window.__BL_UI.S.realm.hold[id].lord, ids[1]))) errors.push(`${tag}: the keep wasn't granted`); } } }
    // v1.8.32 (Renzio): the living world. A lord dies and his heir takes the keep; a great seat falls and its family is yours to decide;
    // a house's lord rises and you back him; houses marry and ally
    await ev(() => { const V = window.__BL_UI.V; V.sheet = null; window.__BL_UI.render(); });
    { const r = await ev(() => { const s = window.__BL_UI.S, BL = window.BL, R = s.realm, out = {};
        const id = BL.sworn(s)[0]; if (!id) return { err: "no sworn lord" }; const L = R.hold[id].lord; L.born = s.year - 90; L.die = 60;
        for (let i = 0; i < 80 && R.hold[id].lord === L; i++) { s.queue = []; BL.realmSeason(s); }
        out.died = R.hold[id].lord !== L; out.heirOf = R.hold[id].lord.heirOf === L.name; out.age = BL.lordAge(s, R.hold[id].lord);
        // a house's lord rises: back him with gold
        const hid = Object.keys(R.hold).find(x => { const r = R.hold[x]; return r.lord && window.BLC.HOUSES[r.liege] && !window.BLC.HOLDINGS[x].seat && !BL.crownHouse(s, r.liege); });
        R.risings = [{ id: hid, house: R.hold[hid].liege, lord: R.hold[hid].lord.name, left: 3, since: s.turn, gold: 0, men: null }];
        const d0 = BL.defenders(s, Object.keys(R.hold).find(x => R.hold[x].liege === R.hold[hid].liege && x !== hid) || hid);
        out.rid = hid; out.weak = BL.risingWeak(s, R.hold[hid].liege); s.gold = Math.max(s.gold, 5000);
        // a great seat falls; the family is taken
        const h = Object.keys(window.BLC.HOUSES).find(k => { const st = window.BLC.HOUSES[k].seat, r2 = st && R.hold[st]; return r2 && r2.liege === k && !r2.lord && !BL.crownHouse(s, k); });
        out.h = h; BL._.push(s, { type: "fall", id: window.BLC.HOUSES[h].seat, from: h, how: "storm", seat: true }); BL.fallChoose(s, "hold");
        s.pending = null; s.stack = []; s.queue = []; s.flow = "act";
        out.fallen = BL.fallen(s).length; out.was = R.hold[window.BLC.HOUSES[h].seat].was === h;
        // v1.8.36 (Renzio): the province's lords answer: each swore to you or refused (and is easier to turn)
        const pv = window.BLC.HOLDINGS[window.BLC.HOUSES[h].seat].prov, pl = Object.keys(R.hold).filter(x => window.BLC.HOLDINGS[x].prov === pv && x !== window.BLC.HOUSES[h].seat && R.hold[x].lord);
        out.answered = pl.every(x => R.hold[x].liege === "you" || R.hold[x].refusedSeat === pv) && s.report.some(t => /the lords of/.test(t));
        const ref = pl.find(x => R.hold[x].refusedSeat === pv); if (ref) { const p0 = BL.turnChance(s, ref, "bribe"); delete R.hold[ref].refusedSeat; out.easier = p0 > BL.turnChance(s, ref, "bribe"); R.hold[ref].refusedSeat = pv; } else out.easier = true;
        // two houses marry
        const hs = Object.keys(window.BLC.HOUSES).filter(k => k !== h && BL.houseHoldings(s, k).length && !BL.crownHouse(s, k)); R.alliances = [{ a: hs[0], b: hs[1], since: s.turn }]; out.ally = hs[0];
        window.__BL_UI.V.tab = "realm"; window.__BL_UI.render(); return out; });
      if (r.err || !r.died || !r.heirOf || !(r.age >= 16) || r.weak !== 0.75 || r.fallen !== 1 || !r.was || !r.answered || !r.easier) errors.push(`${tag}: the living world is off (${JSON.stringify(r)})`);
      await tap('[data-a="tab"][data-t="realm"]'); await page.waitForTimeout(150);
      await has('[data-card="fallen"]'); const fc = page.locator('[data-card="fallen"]'); if (!(await fc.count())) errors.push(`${tag}: no card for the fallen house's family`);
      else { await fc.scrollIntoViewIfNeeded(); await shot("15-fallen");
        await ev(() => document.querySelectorAll('[data-card="fallen"] details').forEach(d => d.open = true));
        const b = fc.locator('[data-a="fallen"][data-k="ward"]').first(); if (!(await b.count())) errors.push(`${tag}: can't make the heir your ward`);
        else { await b.click(); await page.waitForTimeout(150); await back();
          const f = await ev(h => window.BL.fallenOf(window.__BL_UI.S, h).ppl.find(p => p.role === "heir").fate, r.h); if (f !== "ward") errors.push(`${tag}: the heir isn't your ward (${f})`); }
        await ev(() => document.querySelectorAll('[data-card="fallen"] details').forEach(d => d.open = true));
        const kids = page.locator('[data-card="fallen"] [data-a="fallen"][data-k="foster"]'); if (await kids.count()) { await kids.first().click(); await page.waitForTimeout(150); await back(); } }
      await tap('[data-a="tab"][data-t="realm"]');
      await has(`[data-rising="${r.rid}"]`); const rc = page.locator(`[data-rising="${r.rid}"]`); if (!(await rc.count())) errors.push(`${tag}: no card for the rising`);
      else { await rc.scrollIntoViewIfNeeded(); await shot("16-rising"); await rc.locator('[data-a="backrise"][data-k="gold"]').click(); await page.waitForTimeout(150); await back();
        if (!(await ev(id => window.BL.risingAt(window.__BL_UI.S, id).gold, r.rid))) errors.push(`${tag}: backing the rising with gold didn't take`); }
      // the house's history and the alliance show
      await ev(h => { window.__BL_UI.V.loreHouse = h; window.__BL_UI.V.sheet = "lore"; window.__BL_UI.render(); }, r.h); await page.waitForTimeout(150); await page.locator('#sheet [data-a="ptab"][data-v="people"]').click(); await page.waitForTimeout(100); await shot("17-lore-fallen");
      if (!(await page.locator("#sheet", { hasText: "your ward" }).count())) errors.push(`${tag}: the house's family doesn't show the heir as your ward`);
      await page.locator('#sheet [data-a="ptab"][data-v="past"]').click(); await page.waitForTimeout(100);   // v2.0.2: History is its own page
      { const ib = page.locator('#sheet [data-a="info"][data-k="lorehist"]'); if (await ib.count() && !(await ev(() => document.querySelector("#sheet").textContent.includes("The family was taken")))) { await ib.first().click(); await page.waitForTimeout(150); } }
      if (!(await ev(() => document.querySelector("#sheet").textContent.includes("The family was taken")))) errors.push(`${tag}: the house's history doesn't say the family was taken`);
      await back(); await tap('[data-a="tab"][data-t="realm"]');
      if (!(await has(`[data-allies="${r.ally}"]`))) errors.push(`${tag}: the great houses don't show the alliance`); }
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log(errors.join("\n")); process.exit(1); }
  console.log("fealty UI test passed, no page errors.");
})();
