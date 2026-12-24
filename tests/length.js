/* v2.0.0 (Bloodline 2.0, interface rule 9): page and pop-up lengths on a phone.
   Loads late-game saves, opens every tab and section, then taps every button on each page (and every action in the action
   lists) that opens a pop-up, and measures how tall each page and pop-up is at 390x844. Budget: 1.5 screens (1,266 px).
   Screens already known to be long are listed in tests/lengths.json with the height they may not grow past (a ratchet):
   a new screen over budget, or a listed one that grew by more than 10%, fails the run. As screens are fixed they come off
   the list. LENGTH_WRITE=1 rewrites the list from this run (only after a deliberate change).
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tests/length.js [outdir] */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.join(__dirname, ".."), LIST = path.join(__dirname, "lengths.json");
const BUDGET = Math.round(844 * 1.5), GROW = 1.1;
const PORT = +process.env.LENGTH_PORT || 8780;   // so parts can run side by side: LENGTH_SAVES=a,b LENGTH_PORT=8781
const SAVES = (process.env.LENGTH_SAVES || "v1.8.32-world-1,v1.8.32-world-2,v1.8.13-lord-1205,v1.8.23-held-1,v1.8.2-5,v1.5.0-3,v1.1.0-2,v3.2.9-lord-2").split(",");
// buttons never tapped: they leave the game, change settings, or only move between tabs and sections (measured anyway)
const SKIP = new Set(["tab", "sec", "close", "endturn", "endforce", "new", "continue", "export", "exportauto", "import", "copyerr", "del", "delete", "quit", "title", "info", "sound", "motion", "set", "font", "repeat", "chpin", "nstep", "rtype", "rinto", "bset", "brandom", "habit", "tile"]);
const PER = 3;   // taps per kind of button on one page (a list of 30 keeps opens the same pop-up 30 times)
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
}).listen(PORT);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  require("./phone.js")(page, { fold: 1 });
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  page.on("dialog", d => d.dismiss());
  await page.goto(`http://localhost:${PORT}/`); await page.waitForSelector("text=New life");
  await page.evaluate(() => { window.confirm = () => false; window.__V0 = JSON.stringify(window.__BL_UI.V); });   // every tap starts from a fresh view too
  const seen = {};   // key -> { h, where }
  const note = (key, h, where) => { if (!seen[key] || h > seen[key].h) seen[key] = { h, where }; };
  for (const name of SAVES) {
    const f = ["", ".gz"].map(x => path.join(ROOT, "saves", name + ".json" + x)).find(fs.existsSync); if (!f) { console.log("no save", name); continue; }
    const txt = f.endsWith(".gz") ? zlib.gunzipSync(fs.readFileSync(f)).toString("utf8") : fs.readFileSync(f, "utf8");
    // load once, settle anything pending, and keep that as the snapshot every tap starts from
    const snap = await page.evaluate(t => {
      const U = window.__BL_UI; U.start(window.BL.load(t)); const s = U.S;
      s.pending = null; s.stack = []; s.newborns = null; U.V.sheet = null; U.V.cres = null; U.V.wantLedger = 0; U.render(); return window.BL.serialize(s);
    }, txt);
    const restore = async (tab, sec) => page.evaluate(([t, tab, sec]) => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; Object.assign(U.V, { sheet: null, cres: null, wantLedger: 0, pick: null, tab }); U.V.sec = U.V.sec || {}; if (sec) U.V.sec[tab] = sec; try { U.render(); } catch (e) { console.error("render " + tab + "/" + sec + ": " + e.message); } window.scrollTo(0, 0); }, [snap, tab, sec]);
    const sheetKey = () => page.evaluate(() => { const V = window.__BL_UI.V, sh = document.getElementById("sheet"); if (!sh || sh.hidden) return null; return { k: V.sheet + (V.sheet === "pick" && V.pick ? ":" + V.pick : V.sheet === "acts" && V.grpK ? ":" + V.grpK : ""), h: sh.scrollHeight }; });
    for (const tab of ["home", "hero", "army", "court", "realm", "chron"]) {
      await restore(tab, null);
      const secs = await page.$$eval('[data-a="sec"]', b => b.map(x => x.dataset.v));
      for (const sec of secs.length ? secs : [null]) {
        await restore(tab, sec);
        const ph = await page.evaluate(() => { const m = document.querySelector("main"); return m ? Math.round(m.getBoundingClientRect().height) : 0; });
        note(`page ${tab}${sec ? "/" + sec : ""}`, ph, name);
        // every button that may open a pop-up, a few of each kind
        const btns = await page.$$eval("#app [data-a]", (L, skip) => { const per = {}; return L.map((b, i) => [i, b.dataset.a + (b.dataset.s ? ":" + b.dataset.s : b.dataset.a === "grp" ? ":" + b.dataset.k : ""), b.disabled]).filter(([i, k, dis]) => !dis && !skip.includes(k.split(":")[0]) && (per[k] = (per[k] || 0) + 1) <= 3).map(x => x[0]); }, [...SKIP]);
        for (const i of btns) {
          await restore(tab, sec);
          try { await page.evaluate(i => { const b = document.querySelectorAll("#app [data-a]")[i]; b.closest("details") && (b.closest("details").open = true); b.click(); }, i); } catch (e) { continue; }
          await page.waitForTimeout(20);
          const k = await sheetKey(); if (!k) continue;
          note(`pop ${k.k}`, k.h, name);
          // an action list: each action that opens its own picker
          if (/^acts/.test(k.k)) {
            const tiles = await page.$$eval('#sheet [data-a="tile"]', L => L.map(x => x.dataset.id));
            for (const id of tiles) {
              await page.evaluate(([i, id]) => { const b = document.querySelectorAll("#app [data-a]")[i]; b && b.click(); const t = document.querySelector(`#sheet [data-a="tile"][data-id="${id}"]`); t && t.click(); const a = document.querySelector(`#sheet [data-a="act"][data-id="${id}"]:not([disabled])`); a && a.click(); }, [i, id]);
              await page.waitForTimeout(20);
              const k2 = await sheetKey(); if (k2 && !/^acts/.test(k2.k)) note(`pop ${k2.k}`, k2.h, name);
              await restore(tab, sec);
            }
          }
        }
      }
    }
    console.log(`${name}: measured`);
  }
  // v7.0.0 (24 Dec 2026): a king at war with three houses, his keeps in trouble, five deeds on his list and half a season behind him: Home and the list still fit,
  // everything's still on them, and no letter has shrunk
  const fails = []; { const busy = `s.title=6;s.crown.house="you";s.crown.vacant=0;s.renown=4000;s.gold=90000;if(s.kc)s.kc.wall=[];s.legends.forEach(l=>{if(l.at==="king")l.at="free"});const c0=s.contracts[0];const D=["Your people expect their lord to come. Kingsreach grows richer.","Outlaws prey on the roads near Brightwater. Hunting them is your duty. Brightwater grows richer.","A lord on your border is testing you. Answer him in the field, and be seen to.","The pass is the realm's door, and yours to keep shut. Nobody else will do it."];s.contracts=D.concat(D[0]).map((d,i)=>({...c0,id:"t"+i,name:["Run down the reavers burning Kingsreach's farms","Hunt Roderic the Grey's brotherhood","Ride against Lord Davin Crane","Hold the Cinder Gorge for the realm","One more"][i],desc:d,deed:1,pay:i<2?3400:0}));const H=Object.keys(s.realm.houses).filter(h=>C.HOUSES[h]&&BL.houseHoldings(s,h).length).slice(0,3);H.forEach(h=>s.realm.houses[h].war=1);let n=0;const n0=BL.direct(s)[0];for(const id in s.realm.hold){const r=s.realm.hold[id];if(r.liege==="you"&&n++<4)r.trouble={kind:"bandits",men:1200,since:s.turn}}s.report=["They found Hornback bones, whole. A beast like a walking wall, with a crest of horns. Old as the mountains."];BL.used(s);s.used.h=1;s.used.hero="dig";s.used.ids=["dig"];void n0`;
    for (const [f, k, js, sel] of [["v2.1.1-lord-2", "page home", 'V.tab = "home"', "main"], ["v3.2.9-lord-2", "pop pick:contracts", 'V.sheet = "pick"; V.pick = "contracts"', "#sheet"]]) { const txt = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, "saves", f + ".json.gz"))).toString("utf8");
      const d = await page.evaluate(([t, b, sel]) => { const U = window.__BL_UI, s = window.BL.load(t); s.queue = []; s.pending = null; s.stack = []; s.newborns = null; s.arise = []; U.start(s); for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; s.queue = []; s.pending = null; U.V.sheet = null; new Function("s", "BL", "C", "V", b)(s, window.BL, window.BLC, U.V); U.render(); const e = document.querySelector(sel), px = [...e.querySelectorAll("b,p,span,i,h2,h3")].filter(x => x.offsetHeight).map(x => parseFloat(getComputedStyle(x).fontSize)); const low = [...e.querySelectorAll("button")].filter(x => x.offsetHeight && x.offsetHeight < 40 && !x.closest(".wdot,.chapline,h2,p,.seg,summary") && !/ibtn|link|chip|pill/.test(x.className)).length; const r = { h: Math.round(sel === "main" ? e.getBoundingClientRect().height : e.scrollHeight), err: U.V.lastErr || "", small: Math.min(...px), low, text: e.innerText.length }; U.V.sheet = null; U.render(); return r; }, [txt, busy + ";" + js, sel]);
      if (d.err || d.text < 300) errors.push(`a busy king, ${k}: ${d.err || "nothing on it"}`); if (d.h > BUDGET) fails.push(`a busy king's ${k} is ${d.h}px, over the ${BUDGET}px budget`); if (d.small < 11) errors.push(`a busy king, ${k}: letters ${d.small}px`); if (d.low) errors.push(`a busy king, ${k}: ${d.low} buttons under 40 px`); } }
  // the season digest (rule 6): a busy season shows the numbers, 3 lines that matter, the rest folded by topic
  { const f = path.join(ROOT, "saves", "v1.8.23-held-1.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    const d = await page.evaluate(t => { const U = window.__BL_UI; U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = "season"; U.render(); const q = x => document.querySelectorAll("#sheet " + x).length; return { strip: q(".dg-c"), top: q(".dg-top > li"), topics: q("details.dg-t"), lines: (U.S.sys || []).length + U.S.report.filter(Boolean).length }; }, txt);
    if (d.strip < 4 || d.top !== 3 || d.topics < 3) errors.push(`season digest: ${JSON.stringify(d)}`); }
  // v2.0.1: previews (a tile's detail, each delve in the picker) and the why line on a result
  { const f = path.join(ROOT, "saves", "v1.8.32-world-1.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    await page.evaluate(t => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = null; U.render(); }, txt);
    await page.click('[data-a="grp"][data-k="venture"]'); await page.click('#sheet [data-a="tile"][data-id="pit"]'); await page.waitForTimeout(400);
    const pv = await page.$$eval("#sheet .pv .pvc", L => L.map(x => x.textContent));
    if (!pv.some(x => /^Wins /.test(x)) || !pv.some(x => /^Gold /.test(x))) errors.push(`pit preview: ${JSON.stringify(pv)}`);
    await page.click('#sheet [data-a="act"][data-id="pit"]'); await page.waitForTimeout(150);
    for (let i = 0; i < 60; i++) { const st = await page.evaluate(() => { const S = window.__BL_UI.S, p = S.pending; if (!p) return "none"; if (p.type === "fight" && !p.over) { window.BL.fight(S, "parry"); window.__BL_UI.render(); return "f"; } if (p.type === "fight") { window.BL.fightContinue(S); window.__BL_UI.render(); return "o"; } return p.type; }); if (st === "none") break; if (st !== "f" && st !== "o") { errors.push("pit left " + st); break; } }
    await page.waitForTimeout(200);
    const why = await page.$$eval("#sheet .whyl", L => L.map(x => x.textContent));
    if (!why.length || !/sword/.test(why[0])) errors.push(`no why line after the pits: ${JSON.stringify(why)}`);
    await page.evaluate(() => { const U = window.__BL_UI; U.V.cres = null; U.V.sheet = null; U.render(); });
    await page.click('[data-a="grp"][data-k="venture"]'); await page.click('#sheet [data-a="tile"][data-id="delve"]'); await page.click('#sheet [data-a="act"][data-id="delve"]'); await page.waitForTimeout(800);
    const dl = await page.$$eval('#sheet [data-a="go"][data-id="delve"] .pvin', L => L.map(x => x.textContent));
    if (!dl.length || !dl.every(x => /Wins|Gold/.test(x))) errors.push(`delve picker previews: ${JSON.stringify(dl)}`);
  }
  // v2.1.0: rents as one visible sum: Treasury > a land > its keep page shows the factors, and they multiply to the total
  { const f = path.join(ROOT, "saves", "v1.8.13-lord-1205.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    const r = await page.evaluate(t => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = "treasury"; U.render();
      const a = document.querySelector('#sheet [data-a="keep"]'); if (!a) return { err: "no land link in the treasury" }; a.click();
      const b = document.querySelector("#sheet [data-rent]"); if (!b) return { err: "no rent row on the keep page" };
      const B = window.BL.rentBreak(U.S, U.V.keepId), prod = B.rows.reduce((m, x) => m * x.x, B.base);
      return { total: +b.dataset.rent, prod: Math.round(prod), names: B.rows.map(x => x.name).length, back: !!document.querySelector('#sheet [data-a="keepback"]') }; }, txt);
    if (r.err || r.total !== r.prod || !r.back) errors.push(`rent breakdown: ${JSON.stringify(r)}`); }
  // v2.2.0: the season's agenda: Home's You slot leads with up to 3 suggestions, each with a reason
  { const f = path.join(ROOT, "saves", "v1.8.2-5.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    const r = await page.evaluate(t => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = null; U.V.tab = "home"; U.render(); const off = document.querySelectorAll('.sugg [data-a="sugt"]').length; U.SET.sugg = true; U.render();
      const B = [...document.querySelectorAll('.sugg [data-a="sugt"]')]; const res = { off, n: B.length, why: B.map(b => (b.querySelector(".vq") || b.querySelector("span") || {}).textContent || "") }; U.SET.sugg = false; U.render(); return res; }, txt);
    if (r.off || r.n < 1 || r.n > 3 || r.why.some(w => !w)) errors.push(`agenda suggestions: ${JSON.stringify(r)}`); }
  // v2.2.1: Rumours on Realm > News: each lead has what people say and how to follow it
  { const f = path.join(ROOT, "saves", "v1.8.2-5.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    const r = await page.evaluate(t => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = null; U.V.tab = "realm"; U.V.sec = Object.assign(U.V.sec || {}, { realm: "news" }); U.render();
      const c = document.querySelector("[data-rumours]"); return { n: c ? +c.dataset.rumours : 0, rows: c ? c.querySelectorAll(".co").length : 0, want: window.BL.rumours(U.S).length }; }, txt);
    if (!r.want || r.n !== r.want || !r.rows) errors.push(`rumours: ${JSON.stringify(r)}`); }
  // v2.2.2: the Codex (Chronicle > Codex): a page per rule met, each with lines
  { const f = path.join(ROOT, "saves", "v1.8.2-5.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    const r = await page.evaluate(t => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = null; U.V.tab = "chron"; U.V.sec = Object.assign(U.V.sec || {}, { chron: "codex" }); U.render();
      const c = document.querySelector("[data-codex]"); return { n: c ? +c.dataset.codex : 0, folds: c ? c.querySelectorAll("details.fold").length : 0, want: window.BL.codex(U.S).length }; }, txt);
    if (r.want < 5 || r.n !== r.want || r.folds !== r.want) errors.push(`codex: ${JSON.stringify(r)}`); }
  // v2.2.3: the guide (a new game's notes): shows one note, Got it puts it away until next season; old saves load without it
  { const f = path.join(ROOT, "saves", "v1.1.0-2.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    const r = await page.evaluate(t => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = null; U.V.tab = "home"; U.render();
      const old = !!document.querySelector("[data-guide]"); U.S.guide = { n: 0, seen: {} }; U.S.turn = 2; U.render();
      const g = document.querySelector("[data-guide]"); const first = g && g.dataset.guide; if (g) g.querySelector('[data-a="guideok"]').click();
      return { old, first, after: !!document.querySelector("[data-guide]") }; }, txt);
    if (r.old || !r.first || r.after) errors.push(`guide: ${JSON.stringify(r)}`); }
  // v2.3.0: the witchfinder card on Court > Shadows: who hunts you, their steps, the apprentice, those before
  { const f = path.join(ROOT, "saves", "v1.8.2-5.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    const r = await page.evaluate(t => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = null;
      U.S.wf = { on: 1, n: 2, name: "Sister Maud Harrow", sex: "f", step: 2, since: 0, mem: 1, hist: [{ name: "Brother Aldous Venn", sex: "m", end: "killed", year: 3 }], next: { name: "Brother Osric Penn", sex: "m" } };
      U.V.tab = "court"; U.V.sec = Object.assign(U.V.sec || {}, { court: "shadows" }); U.render();
      const c = document.querySelector("[data-wf]"); return { step: c && c.dataset.wf, text: c ? c.textContent : "" }; }, txt);
    if (r.step !== "2" || !/Sister Maud Harrow/.test(r.text) || !/Osric Penn/.test(r.text) || !/2nd/.test(r.text)) errors.push(`witchfinder card: ${JSON.stringify(r).slice(0, 300)}`); }
  // v2.3.1: the Envoy's arc after the twist: Court > Yours shows the King Beneath and the door
  { const f = path.join(ROOT, "saves", "v1.8.2-5.json.gz"), txt = zlib.gunzipSync(fs.readFileSync(f)).toString("utf8");
    const r = await page.evaluate(t => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); U.S.newborns = null; U.V.sheet = null;
      U.S.arc = { b: 4, door: 37.4, side: "shut", envoy: "yours", at: 0 }; U.V.tab = "court"; U.V.sec = Object.assign(U.V.sec || {}, { court: "circle" }); U.render();
      const c = document.querySelector("[data-arc]"); return { b: c && c.dataset.arc, text: c ? c.textContent : "" }; }, txt);
    if (r.b !== "4" || !/King Beneath/.test(r.text) || !/37%/.test(r.text) || !/stands with your house/.test(r.text)) errors.push(`arc card: ${JSON.stringify(r).slice(0, 300)}`); }
  // v7.0.0: every tab, every section and every keep in every save there is, as they open. The taps above only meet a few of them. LENGTH_SAVES= keeps to its own saves
  for (const f of (process.env.LENGTH_SAVES ? SAVES.map(n => n + ".json.gz") : fs.readdirSync(path.join(ROOT, "saves"))).filter(f => /\.gz$/.test(f) && fs.existsSync(path.join(ROOT, "saves", f)))) { const txt = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, "saves", f))).toString("utf8");
    const got = await page.evaluate(t => { const U = window.__BL_UI, V = U.V; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(V)) delete V[k]; Object.assign(V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); const s = U.S, o = []; s.pending = null; s.stack = []; s.newborns = null; s.arise = [];
      for (const tab of ["home", "hero", "army", "court", "realm", "chron"]) { V.sheet = null; V.tab = tab; V.sec = {}; U.render(); const L = [...document.querySelectorAll('[data-a="sec"]')].map(b => b.dataset.v); for (const sec of L.length ? L : [null]) { V.sheet = null; if (sec) V.sec[tab] = sec; U.render(); const m = document.querySelector("main"); o.push([`page ${tab}${sec ? "/" + sec : ""}`, m ? Math.round(m.getBoundingClientRect().height) : 0, ""]); } }
      for (const id of Object.keys((s.realm || {}).hold || {})) { V.keepId = id; V.sheet = "keep"; U.render(); o.push(["pop keep", document.getElementById("sheet").scrollHeight, id]); } return o; }, txt); for (const [k, h, at] of got) note(k, h, f.replace(".json.gz", "") + (at && ": " + at)); }
  // compare with the list
  const known = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, "utf8")) : {};
  const long = [];
  for (const [k, v] of Object.entries(seen).sort((a, b) => b[1].h - a[1].h)) {
    if (v.h <= BUDGET) continue;
    long.push(`${k}: ${v.h}px (${(v.h / 844).toFixed(1)} screens, ${v.where})${known[k] ? ` · listed at ${known[k]}` : ""}`);
    if (!known[k]) fails.push(`${k} is ${v.h}px, over the ${BUDGET}px budget (${v.where})`);
    else if (v.h > known[k] * GROW) fails.push(`${k} grew to ${v.h}px (listed at ${known[k]}, ${v.where})`);
  }
  const fixed = Object.keys(known).filter(k => seen[k] && seen[k].h <= BUDGET);
  console.log(`\nOver budget (${BUDGET}px), longest first:\n  ` + (long.join("\n  ") || "none"));
  if (fixed.length) console.log(`\nNow within budget (take off the list): ${fixed.join(", ")}`);
  if (process.env.LENGTH_WRITE) { const out = {}; for (const [k, v] of Object.entries(seen)) if (v.h > BUDGET) out[k] = v.h; fs.writeFileSync(LIST, JSON.stringify(out, null, 1) + "\n"); console.log(`wrote ${Object.keys(out).length} to tests/lengths.json`); }
  else for (const f of fails) console.log("TOO LONG:", f);
  for (const e of errors.slice(0, 5)) console.log("PAGE ERROR:", e);
  await browser.close(); server.close();
  const n = Object.keys(seen).length, bad = fails.length && !process.env.LENGTH_WRITE;
  console.log(bad || errors.length ? `FAIL: ${fails.length} too long, ${errors.length} page errors (${n} screens)` : `OK: ${n} screens, ${long.length} long ones listed, none grew`);
  process.exit(bad || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
