/* v0.3b screens: marriage and the royal road, arranged matches, agents and missions, the spy network, enemy spies,
   assassins, adventurers, and the Mind. PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/intrigue.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "/tmp/bl-intrigue";
fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8774);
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
    await page.goto("http://localhost:8774/"); await page.waitForSelector("text=New life");
    if (!(await has("text=v7.12.0"))) errors.push(`${tag}: version not on the title screen`);
    await tap('[data-a="new"]'); await tap('[data-a="pickbg"][data-id="sellchild"]'); await tap('[data-a="begin"]');
    await tap('[data-a="choose"]'); await tap('[data-a="evcont"]');
    // a lord with an army, an origin, a council and a spymaster
    await ev(() => { const s = window.__BL_UI.S, BL = window.BL; s.hero.age = Math.max(20, s.hero.age); s.renown = 200; s.gold = 9000; s.food = 900; BL.found(s, "the Grey Lances", null); s.title = 3; s.flags.landWon = "service";
      BL.foundHouse(s, "Ashborne", "We hold.", s.company.banner); s.pool.infantry = 900; BL.recruit(s, "infantry", 900, null, 1); s.hollow.skeleton = 200;
      if (!s.origin) { window.BL._.H.setOrigin(s, "witch"); } s.hero.necro = 1700; s.hero.lore = 4; s.hero.mana = BL.maxMana(s); s.queue = [];
      BL.refreshCourt(s); const K = s.court; BL.appoint(s, "spymaster", K.cands.spymaster[0].id); BL.appoint(s, "treasurer", K.cands.treasurer[0].id);
      s.realm.houses.caddoc.op = 40; s.realm.houses.talbrook.op = 30; s.crown.church.op = 20; s.crown.church.gift = 20; BL.refreshMatches(s); BL.refreshRecruits(s); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="court"]'); await P.has('[data-a="matchopen"]'); await page.locator('[data-a="matchopen"]').first().scrollIntoViewIfNeeded(); await shot("01-court-marriage");
    // a match: the royal one
    await tap('[data-a="matchopen"]'); await shot("02-matches");
    if (await need('.co[style*="6d5a2a"] [data-a="marry"]:not([disabled])', "royal match")) { await P.has('.co[style*="6d5a2a"] [data-a="marry"]'); await page.locator('.co[style*="6d5a2a"] [data-a="marry"]').first().scrollIntoViewIfNeeded(); await shot("03-royal-match"); await tap('.co[style*="6d5a2a"] [data-a="marry"]'); }
    await P.has('[data-a="sfocus"]'); await page.locator('[data-a="sfocus"]').first().scrollIntoViewIfNeeded(); await shot("04-spouse");
    await tap('[data-a="sfocus"][data-v="shadows"]'); await tap('[data-a="sheet"][data-s="jewels"]'); await tap('#sheet [data-a="sgift"][data-k="gift"]');   // v3.3.2: the gift opens the jewellery choices
    // agents and missions
    await tap('[data-a="agentsopen"]'); await shot("05-hire-agents"); await tap('[data-a="hireag"]'); await tap('[data-a="hireag"]'); await tap('[data-a="close"]');
    await P.has('[data-a="misopen"]'); await page.locator('[data-a="misopen"]').first().scrollIntoViewIfNeeded(); await shot("06-agents-card");
    await tap('[data-a="misopen"]'); await shot("07-mission-types");
    await tap('[data-a="misset"][data-v="assassinate"]'); await shot("08-mission-targets");
    // v1.8.22: a Pillar can ride with them; quiet work suits small men; a Pillar's own blade work is loud
    await ev(() => { const s = window.__BL_UI.S, K = s.court; if (K && !K.wall.length && K.wallC && K.wallC[0]) { K.wallC[0].back = 1; s.gold = Math.max(s.gold, 500); window.BL.swear(s, K.wallC[0].id); } window.__BL_UI.render(); });
    { const r = await ev(() => { const s = window.__BL_UI.S, B = window.BL, a = s.intr.agents[0], keep = a && a.build; if (!a) return null;
        a.build = "slight"; const sl = B.missionOdds(s, "spy", "ag:" + a.id, "h:garrow"); a.build = "huge"; const hu = B.missionOdds(s, "spy", "ag:" + a.id, "h:garrow"); a.build = keep;
        const w = s.court && s.court.wall[0], loud = w ? B.operatives(s, "assassinate").find(o => o.ref === "wall:" + w.id) : null;
        return { sl, hu, loud: loud ? loud.desc : "none" }; });
      if (!r) errors.push(`${tag}: no agent hired`); else { if (!(r.sl > r.hu)) errors.push(`${tag}: a slight spy isn't better than a huge one`); if (!/Loud/.test(r.loud)) errors.push(`${tag}: a Pillar's blade work isn't loud (${r.loud})`); } }
    if (await need('[data-a="misset"][data-v="heir"]', "the heir as a target")) { await tap('[data-a="misset"][data-v="heir"]'); await shot("09-mission-who");
      if (await has('[data-a="misset"][data-k="esc"][data-v]:not([data-v=""])')) { const before = await page.locator('[data-a="misgo"][data-ref^="ag:"]').first().innerText(); await page.locator('[data-a="misset"][data-k="esc"]:not([data-v=""])').first().click(); await page.waitForTimeout(120); await shot("09a-escort");
        const after = await page.locator('[data-a="misgo"][data-ref^="ag:"]').first().innerText(), pc = x => +((x.match(/(\d+)%/) || [0, 0])[1]); if (!(pc(after) > pc(before))) errors.push(`${tag}: an escort doesn't help (${pc(before)} -> ${pc(after)})`); }
      else errors.push(`${tag}: no escort choice`);
      await tap('[data-a="misgo"]');
      if (!(await ev(() => window.__BL_UI.S.court.wall.some(w => typeof w.away === "number")))) errors.push(`${tag}: the escort didn't ride out`); }
    await tap('[data-a="misopen"]'); await tap('[data-a="misset"][data-v="plant"]'); await tap('[data-a="misset"][data-v="church"]'); await tap('[data-a="misgo"]');
    // v1.8.40 (Renzio): the Envoy's shadows: mana not gold, never envoys, his free hand or your command
    await ev(() => { const s = window.__BL_UI.S; s.hero.necro = Math.max(s.hero.necro, 1e6); s.hero.lore = Math.max(s.hero.lore, 5); s.hero.mana = Math.max(s.hero.mana, 200); window.__BL_UI.render(); });
    await ev(() => { window.__BL_UI.V.sheet = "dark"; window.__BL_UI.render(); }); await page.waitForTimeout(120);   // v2.8.17: the shadows live on the Night page's "Into the dark"
    if (!(await has('#sheet [data-shadows]'))) errors.push(`${tag}: no shadows in the dark`); else {
      await shot("09b-shadows"); await tap('[data-a="shmode"][data-v="free"]');
      if ((await ev(() => window.BL.shadowMode(window.__BL_UI.S))) !== "free") errors.push(`${tag}: free hand didn't take`);
      await tap('[data-a="shmode"][data-v="command"]');
      if (await ev(() => window.BL.operatives(window.__BL_UI.S, "envoy").some(o => o.shadow))) errors.push(`${tag}: a shadow can carry an envoy's words`);
      await tap('#sheet [data-a="darkmis"][data-ref^="sh:"]'); await tap('[data-a="misset"][data-v="spy"]'); await page.locator('#sheet [data-a="misset"][data-k="key"][data-v]:not([data-v=""])').first().click(); await page.waitForTimeout(120);
      const B = await ev(() => ({ mana: window.__BL_UI.S.hero.mana, gold: window.__BL_UI.S.gold }));
      if (!(await has('#sheet [data-a="misgo"][data-ref^="sh:"]'))) errors.push(`${tag}: no shadow to send`); else {
        await shot("09c-shadow-send"); await tap('#sheet [data-a="misgo"][data-ref^="sh:"]');
        const A = await ev(() => ({ mana: window.__BL_UI.S.hero.mana, gold: window.__BL_UI.S.gold, out: window.__BL_UI.S.intr.missions.some(m => m.shadow) }));
        if (!A.out || A.gold !== B.gold || !(A.mana < B.mana)) errors.push(`${tag}: the shadow didn't go for mana alone (${JSON.stringify([B, A])})`); } }
    await ev(() => { const V = window.__BL_UI.V; V.sheet = null; V.mis = null; window.__BL_UI.render(); });
    // a season passes; the missions come back
    await tap('[data-a="tab"][data-t="home"]'); await tap('[data-a="endturn"]'); await resolve(); await tap('[data-a="endturn"]'); await resolve(); await tap('[data-a="endturn"]'); await resolve();
    if (await ev(() => { const s = window.__BL_UI.S; return !s.intr.missions.length && s.court.wall.some(w => typeof w.away === "number"); })) errors.push(`${tag}: the escort never came home`);
    await ev(() => { const s = window.__BL_UI.S; s.intr.secrets.garrow = 1; s.intr.net.garrow = { ag: null, lvl: 1, since: s.turn, double: 1 }; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="court"]'); await P.has('[data-a="misopen"]'); await page.locator('[data-a="misopen"]').first().scrollIntoViewIfNeeded(); await shot("10-network");
    if (await need('[data-a="secret"]', "use a secret")) await tap('[data-a="secret"]');
    // v1.8.23: your people held: a Pillar ransomed, a child rescued quietly, a storm only Pillars can do
    { const r = await ev(() => { const s = window.__BL_UI.S, B = window.BL, w = s.court.wall.find(x => !x.away); s.gold += 5000;
        const a = w ? B.takeCaptive(s, { kind: "wall", id: w.id, house: "garrow" }) : ""; const k = B.addChild(s, {}); k.born = s.turn - 40;
        const b = B.takeCaptive(s, { kind: "kid", id: k.id, house: "orrin" }); window.__BL_UI.render();
        return { a, b, n: (s.held || []).length, hurt: w ? B.hurt(s, w) : true, post: w ? B.postOf(s, w) : "away", storm: B.operatives(s, "storm").every(o => o.ref.startsWith("wall:")) }; });
      if (r.n < 2 || !r.a || !r.b) errors.push(`${tag}: couldn't take captives (${r.n})`);
      if (!r.hurt || r.post !== "away") errors.push(`${tag}: a held Pillar still works (${r.post})`);
      if (!r.storm) errors.push(`${tag}: someone other than a Pillar can storm the cells`); }
    if (await need('[data-a="ransom"]', "the held card")) { await page.locator('[data-a="ransom"]').first().scrollIntoViewIfNeeded(); await shot("10a-held");
      await page.locator('[data-a="ransom"]').first().click(); await page.waitForTimeout(150); await ev(() => { window.__BL_UI.render(); });
      if (await ev(() => (window.__BL_UI.S.held || []).length !== 1)) errors.push(`${tag}: ransom didn't free them`);
      if (await has('#sheet [data-a="close"]')) await tap('#sheet [data-a="close"]');
      await ev(() => { const S = window.__BL_UI.S; for (const a of (S.intr && S.intr.agents) || []) { a.away = 0; a.planted = 0; } window.__BL_UI.render(); });   // v3.2.1: the seeded game drifts; an agent must be home for this check
      if (await has('[data-a="heldmis"][data-t="rescue"]:not([disabled])')) { await tap('[data-a="heldmis"][data-t="rescue"]'); if (!(await has('#sheet [data-a="misgo"]'))) errors.push(`${tag}: no one to send on a rescue`); else { await shot("10b-rescue-who"); await tap('#sheet [data-a="misgo"]'); } }
      else errors.push(`${tag}: no quiet rescue button`); }
    // arranged match for a lord
    await ev(() => { const s = window.__BL_UI.S, R = s.realm; R.hold.redford.liege = "you"; if (!R.hold.redford.lord) R.hold.redford.lord = { name: "Lord Test", sex: "m", traits: ["ambitious"], gen: 3, op: 40, opL: 0, house: "Test" }; window.__BL_UI.render(); });
    if (await need('[data-a="arrangeopen"]', "arrange a match")) { await tap('[data-a="arrangeopen"]'); await tap('[data-a="arrlord"]'); await shot("11-arrange"); await tap('[data-a="arrange"]'); }
    // an enemy spy caught, and an assassin
    await ev(() => { const s = window.__BL_UI.S, X = window.BL._; s.intr.caught = [{ id: 901, house: "vael", name: "Wenna Quill", cover: "a laundress" }]; s.hero.hp = window.BL.maxHp(s); s.queue = ["mole_caught:901", "assassin:garrow"]; s.flow = "events"; X.nextQueued(s); window.__BL_UI.render(); });
    if (await has('[data-a="choose"]')) { await shot("12-mole"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    if (await has('[data-a="choose"]')) { await shot("13-assassin"); await resolve(); }
    // adventurers
    await ev(() => { const s = window.__BL_UI.S; s.lairs.troll = 1; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="court"]'); await P.has('[data-s="errands"]'); await page.locator('[data-s="errands"]').first().scrollIntoViewIfNeeded(); await shot("14-errands-card");
    // v2.1.1: adventurers are hired from the Errands board (Send someone), which also lists who's away
    await tap('[data-s="errands"]'); await shot("14b-errands-board");
    if (!(await page.locator('#sheet [data-a="advopen"]').count())) errors.push(`${tag}: no adventurers on the Errands board`);
    await tap('[data-a="advopen"]'); await shot("15-adv-hire"); await tap('[data-a="advhire"]');
    await ev(() => { const s = window.__BL_UI.S; s.intr.advs.push(Object.assign({}, s.intr.advs[0], { id: 9901, name: "the Copper Crows", busy: null })); s.gold = Math.max(s.gold, 3000); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]');
    if (await need('[data-a="act"][data-id="adventure"]:not([disabled])', "ride with adventurers")) { await tap('[data-a="act"][data-id="adventure"]'); await shot("16-adv-pick");
      // v1.8.33 (Renzio): pages: an area, then a place, then who rides
      if (await page.locator('#sheet [data-a="go"][data-id="adventure"]').count()) errors.push(`${tag}: the adventurers page lists every company and place at once`);
      if (!(await page.locator('#sheet [data-a="advarea"]').count())) errors.push(`${tag}: no area tabs on the adventurers page`);
      await tap('#sheet [data-a="advkey"]'); await shot("16b-adv-place"); await tap('[data-a="go"][data-id="adventure"]'); await shot("17-adv-peril"); if (await has('[data-a="choose"]')) { await tap('[data-a="choose"] >> nth=1'); await shot("18-adv-result"); } await resolve(); }
    // the Mind
    await ev(() => { const s = window.__BL_UI.S, X = window.BL._; window.__BL_UI.V.sheet = null; s.hero.mind = -1; s.queue = ["mind_found:companion"]; s.flow = "events"; X.nextQueued(s); window.__BL_UI.render(); });
    if (await need('[data-a="choose"]', "mind found")) { await shot("19-mind-found"); await tap('[data-a="choose"]'); await tap('[data-a="evcont"]'); }
    await ev(() => { const s = window.__BL_UI.S; s.hero.mind = 750; s.hero.mana = window.BL.maxMana(s); window.BL.addPrisoner(s, { name: "Lord Ulric Garrow", kind: "head", house: "garrow", val: 3000 }); window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="hero"]'); await P.has('[data-a="mindopen"]'); await page.locator('[data-a="mindopen"]').first().scrollIntoViewIfNeeded(); await shot("20-mind-card");
    await tap('[data-a="mindopen"]'); await shot("21-mind-sheet");
    // v1.8.34: the Mind lists people by page; tap one for their powers
    if (!(await page.locator('#sheet [data-a="mindt"]').count())) errors.push(`${tag}: the Mind doesn't list people to pick`);
    const mpick = async f => { for (let i = 0; i < 3 && (await page.evaluate(() => window.__BL_UI.V.sheet === "cresult")); i++) { await page.locator('#sheet [data-a="close"]').last().click(); await page.waitForTimeout(120); } const k = await ev(f); if (k) { await page.evaluate(k => { const V = window.__BL_UI.V; V.mindT = k; window.__BL_UI.render(); }, k); } return k; };
    await mpick(() => (window.BL.mindTargets(window.__BL_UI.S).find(t => t.powers.includes(0)) || {}).key); await tap('[data-a="mind"][data-p="0"]'); await shot("22-mind-read");
    await mpick(() => (window.BL.mindTargets(window.__BL_UI.S).find(t => t.powers.includes(3)) || {}).key);
    if (await need('[data-a="mind"][data-p="3"]', "domination")) await tap('[data-a="mind"][data-p="3"]');
    await shot("23-mind-dominate"); await tap('[data-a="close"]');
    await tap('[data-a="tab"][data-t="court"]'); await P.has('[data-a="wallopen"]'); await page.locator('[data-a="wallopen"]').first().scrollIntoViewIfNeeded(); await tap('[data-a="wallopen"]');
    if (await P.has('#sheet [data-a="ptab"][data-k="wall"][data-v="wand"]')) await tap('#sheet [data-a="ptab"][data-k="wall"][data-v="wand"]'); await tap('#sheet [data-a="cand"][data-kind="wall"]');   // v7.6.0: on their own page
    if (await need('[data-a="mind"][data-k^="wc:"]', "read a Wall candidate")) { await tap('[data-a="mind"][data-k^="wc:"]'); await shot("24-wall-read"); if (await P.has('[data-a="vetback"]')) await tap('[data-a="vetback"]'); }
    await tap('#sheet [data-a="candback"]'); await tap('[data-a="close"]');
    // the royal road: the heir dies, then the king
    await ev(() => { const s = window.__BL_UI.S, X = window.BL._; s.crown.heirDead = 1; s.crown.king.dies = s.turn; window.__BL_UI.render(); });
    await tap('[data-a="tab"][data-t="home"]'); await tap('[data-a="endturn"]');
    if (await need('[data-a="choose"]', "royal inheritance")) { await shot("25-royal-inherit"); await tap('[data-a="choose"]'); await shot("26-crowned"); }
    await resolve();
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "intrigue UI test passed, no page errors.");
  process.exit(errors.length ? 1 : 0);
})();
