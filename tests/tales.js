/* v0.6 tales: one event from each part of a life, opened and answered on the phone screen.
   node tests/tales.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-tales";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8778);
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
    const ev = (f, a) => page.evaluate(f, a);
    const resolve = async () => { for (let g = 0; g < 60; g++) { const p = await ev(() => window.__BL_UI.S.pending && window.__BL_UI.S.pending.type); if (!p) return; await ev(() => { const s = window.__BL_UI.S, p = s.pending, BL = window.BL;
        if (p.type === "event") { if (p.result != null) BL.eventContinue(s); else BL.choose(s, (p.id === "hollow_call" ? p.choices.filter(c => c.ok).slice(-1)[0] : p.choices.find(c => c.ok)).i); }   // v1.8.32: never send the hero down into the deep Hollow mid-test
        else if (p.type === "battle") { if (p.phase === "setup") BL.battleSetup(s, "begin"); else if (p.phase === "done") BL.battleContinue(s); else BL.battleRound(s, BL.roundChoices(s).find(c => c.ok && !["summon", "wraiths"].includes(c.id)).id); }
        else if (p.type === "raise") BL.raise(s, "leave"); else if (p.type === "trophy") BL.trophy(s, BL.trophyChoices(s).find(c => c.ok).id); else if (p.type === "fall") BL.fallChoose(s, BL.fallChoices(s)[0].id);
        else if (p.type === "fight") { if (p.over) BL.fightContinue(s); else BL.fight(s, "strike"); } else if (p.type === "mask") BL.maskDone(s, "the Grey Rider");
        else if (p.type === "dungeon") BL.dungeon(s, "leave"); else if (p.type === "house") BL.houseDone(s, "Ashborne", "We hold.", s.company.banner);
        window.__BL_UI.render(); }); } };
    await page.goto("http://localhost:8778/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v5.1.0"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    const n = await ev(() => window.BLE.filter(e => e.tale).length);
    if (n < 170) errors.push(`${tag}: only ${n} tales loaded`);
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.renown = 400; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 900; BL.recruit(s, "infantry", 900, null, 1); s.title = 5; s.wins = 3;
      if (!s.origin) window.BL._.H.setOrigin(s, "witch"); s.queue = []; s.hollow.skeleton = 30; s.hero.age = 50; s.realm.laws.tax = "high";
      BL.refreshCourt(s); const K = s.court; BL.appoint(s, "spymaster", K.cands.spymaster[0].id); BL.appoint(s, "treasurer", K.cands.treasurer[0].id); BL.wallSeats = () => 7; s.gold = Math.max(s.gold, 2000); for (const w of K.wallC.slice()) { if (K.wall.length >= 2) break; K.sworeAt = -1; w.back = 1; BL.swear(s, w.id); }   /* v3.0.5: seats, the ceremony and willingness aside: this test needs two Pillars */
      const r = s.realm.hold.redford; r.liege = "you"; r.lord = { name: "Lord Aldo Rook", sex: "m", traits: [], gen: 3, op: 50, opL: 0, house: "Rook" };
      s.dyn.kids.push({ id: 991, name: "Wren", sex: "f", born: s.turn - 44, alive: 1, pot: { might: 9, agility: 10, arcana: 13, will: 11, presence: 10, cunning: 12 }, traits: [], blood: true, edu: null, tutor: null, eduPts: 0, love: 50, knows: 0, ward: null, wed: null, resent: 0 });
      window.__BL_UI.render(); });
    let i = 0;
    for (const id of ["deserters", "bridge_knight", "tax_petition", "blight_year", "precedence", "intercepted_letter", "child_sees", "spouse_ill", "relic_test", "plague_pit", "north_refugees", "king_petitions"]) {
      const ok = await ev(id => { const s = window.__BL_UI.S, e = window.BLE.find(x => x.id === id); s.stack = []; s.pending = null; s.queue = []; s.title = id === "king_petitions" ? 6 : ["deserters", "bridge_knight"].includes(id) ? 2 : 5; if (id === "precedence") { const r = s.realm.hold.greywood; r.liege = "you"; r.lord = { name: "Lady Bryn Hale", sex: "f", traits: [], gen: 3, op: 50, opL: 0, house: "Hale" }; } if (id === "plague_pit") { s.hero.necro = 3000; s.hero.lore = 4; } if (id === "north_refugees") s.dark.pressure = 50; if (id === "spouse_ill" && !s.intr.spouse) return "skip"; if (id === "blight_year") s.realm.harvest = 0;
        if (e.when && !e.when(s, window.BL.H)) return "not eligible"; window.BL._.openEvent(s, id); window.__BL_UI.render(); return s.pending && s.pending.id === id ? "ok" : "didn't open"; }, id);
      if (ok === "skip") continue;
      if (ok !== "ok") { errors.push(`${tag}: ${id} ${ok}`); continue; }
      i++; await shot(`${String(i).padStart(2, "0")}-${id}`);
      await tap('[data-a="choose"]'); await page.waitForTimeout(100);
      if (i <= 3) await shot(`${String(i).padStart(2, "0")}-${id}-result`);
      await resolve();
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "tales UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();
