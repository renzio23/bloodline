// v5.3.0 phone test (Renzio: "any freeze blocks a release"): nothing on a phone may freeze, trap you or go blank. 390x844.
// PLAYWRIGHT_BROWSERS_PATH=... NODE_PATH=$(npm root -g) node tests/frozen.js [crawl|play|real]   (no word: all three)
//  crawl: every button on every tab and page of a new game and the biggest late saves, two pages deep: something must happen, no page may
//         be blank, every pop-up must close, nothing may take longer than SLOW ms.  FROZEN_SAVES=a,b picks the saves.
//  play:  seasons played by taps chosen at random (double taps, Back, a save and load in the middle of anything), PLAY=n seasons each.
//  real:  real touches: a reload in the middle of an event, a double tap on a choice, leaving and coming back, every new page's buttons.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = process.env.ROOT || path.join(__dirname, ".."), WHAT = ["crawl", "play", "real"].find(w => process.argv.includes(w)) || "all", PORT = +process.env.FROZEN_PORT || 8399, T = { ".js": "text/javascript", ".html": "text/html" }, errors = [], SLOW = +process.env.SLOW || 2500;
const SAVES = (process.env.FROZEN_SAVES || "new,v3.2.9-lord-2,v2.1.1-lord-2,v1.8.32-world-2,v1.1.0-0").split(",");
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "text/plain" }); r.end(b); }); }).listen(PORT);
const J = f => f === "new" ? null : zlib.gunzipSync(fs.readFileSync(path.join(ROOT, `saves/${f}.json.gz`))).toString();

// everything below runs inside the page
function inPage() {
  const U = window.__BL_UI, BL = window.BL, W = window.__fz = { errs: [], toasts: 0 };
  window.confirm = () => true; window.prompt = () => null; URL.createObjectURL = () => "#"; HTMLAnchorElement.prototype.click = function () { if (this.dataset.a) this.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); };
  const ce = console.error; console.error = (...a) => { W.errs.push(a.map(x => x && x.stack ? x.stack.split("\n").slice(0, 2).join(" ") : String(x)).join(" ").slice(0, 300)); ce.apply(console, a); };
  const sh = () => document.querySelector("#sheet"), open = () => { const s = sh(); return s && !s.hidden; }, over = () => document.querySelector("body > .pickov"), area = () => over() || (open() ? sh() : document.body);
  W.area = area; W.open = open;
  W.btns = () => [...area().querySelectorAll("[data-a], summary")].filter(b => !b.disabled && b.getClientRects().length && !b.closest("details:not([open]) > :not(summary)"));
  W.lab = b => (b.dataset.a || "fold") + " \"" + (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 48) + "\"";
  W.sig = () => { const a = area(), s = U.S; return a.innerHTML + "|" + (s ? [s.turn, s.rng, s.gold, s.pending && s.pending.type, JSON.stringify(s).length].join() : "-") + "|" + (document.querySelector("#toast") || {}).textContent + JSON.stringify(U.V.lastToast || 0); };
  W.start = (j, prep) => { let s = j ? BL.load(j) : BL.newGame({ name: "Test", sex: "f", background: "soldier", seed: 11 }); if (prep) new Function("s", "BL", prep)(s, BL); U.start(s); };
  // is the player stuck here? nothing to tap, or an empty page
  W.stuck = () => { const a = area(), txt = (a.textContent || "").trim(); if (txt.length < 12) return "blank"; const s = U.S; if (s && s.pending && !open() && U.V.screen === "game") return "something waits but nothing is shown: " + s.pending.type; if (open() && !W.btns().filter(b => b.dataset.a).length) return "a pop-up with nothing to tap: " + txt.slice(0, 80); if (/This page hit a bug/.test(txt)) return "the bug card: " + (U.V.lastErr || "").slice(0, 200); return ""; };
  // close whatever is open, the way a player would
  W.shut = () => { for (let i = 0; i < 9 && (open() || over()); i++) { if (U.S && (U.S.pending || U.S.dead)) return ""; const c = [...area().querySelectorAll('[data-a="close"],[data-a="yeardone"],[data-a="trainno"],[data-a="keepback"],[data-a="dismiss"],[data-a="born"],[data-a="capback"]')].concat([...area().querySelectorAll("[data-a]")].filter(x => /^(\u2039 )?(Back|Done|Close|Cancel|Not now)$/.test(x.textContent.trim()))).filter(x => !x.disabled && x.getClientRects().length); if (!c.length) return "no way to close " + (U.V.sheet || "?") + ": " + W.btns().map(W.lab).slice(0, 6).join(", "); c[c.length - 1].click(); } return open() ? "won't close: " + U.V.sheet : ""; };
  const hit = b => b.click ? b.click() : b.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));   // the map's marks are drawings
  W.hit = hit; W.tap = (b, twice) => { const t = performance.now(), n = W.errs.length; hit(b); if (twice && b.isConnected) hit(b); return { ms: performance.now() - t, err: W.errs.slice(n) }; };
}

(async () => {
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
  const page = await ctx.newPage(); page.on("pageerror", e => errors.push("page error: " + e.message)); page.on("dialog", d => d.accept());
  const go = async () => { await page.goto(`http://localhost:${PORT}/`); await page.waitForFunction(() => window.__BL_UI && document.querySelector("[data-a]")); await page.evaluate(inPage); };
  await go(); let taps = 0; const say = [];

  if (WHAT === "all" || WHAT === "crawl") for (const f of SAVES) {
    const r = await page.evaluate(([j, SLOW]) => {
      const W = window.__fz, U = window.__BL_UI, BL = window.BL, bad = [], seen = {}, slow = [], done = {}; let n = 0; W.start(j, "s.queue=[];s.pending=null;s.stack=[];if(s.dyn)s.dyn.kids.forEach(k=>delete k.unnamed);s.newborns=null;s.yearCard=null;s.arise=[];"); const base = BL.serialize(U.S);
      const V0 = JSON.stringify(U.V), reset = () => { for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(V0)); const s = BL.load(base); U.start(s); };
      const skip = /^(totitle|new|export|exportauto|copysave|copyerr|slotload|slotsave|slotdel|install|importtext|begin|title)$/;
      const leaf = (steps) => { reset(); for (const [t, i] of steps) { if (t === "tab") { const b = document.querySelector(`[data-a="tab"][data-t="${i}"]`); if (b) b.click(); } else { const b = W.btns()[i]; if (!b) return false; W.hit(b); } } return true; };
      const visit = (steps, depth) => { if (!leaf(steps)) return; const here = (U.V.sheet || (U.S.pending ? "p:" + U.S.pending.type : "tab:" + U.V.tab + ":" + ((U.V.sec || {})[U.V.tab] || ""))) , B = W.btns(), L = B.map(W.lab), A = B.map(b => b.dataset.a || "fold"), D = B.map(b => b.classList.contains("on") || b.classList.contains("sel") || b.classList.contains("primary") || b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-selected") === "true");
        for (let i = 0; i < B.length; i++) { const key = here + ">" + A[i]; if (skip.test(A[i]) || A[i] === "tab") continue; seen[key] = (seen[key] || 0) + 1; if (seen[key] > 2) continue;
          if (!leaf(steps)) return; const b = W.btns()[i]; if (!b) continue; const s0 = W.sig(), at = `${steps.map(x => x.join(" ")).join(" > ")} > ${L[i]}`; const open0 = b.tagName === "SUMMARY" ? b.parentElement.open : null; const R = W.tap(b); n++;
          if (R.err.length) bad.push(`error: ${at}: ${R.err[0]}`); if (R.ms > SLOW) slow.push(`${Math.round(R.ms)} ms: ${at}`);
          const st = W.stuck(); if (st) bad.push(`stuck: ${at}: ${st}`);
          if (b.tagName === "SUMMARY") { continue; }
          if (!D[i] && !/^(prov|chfind)$/.test(A[i]) && W.sig() === s0)   /* the whole realm is already shown; an empty search finds the same */
            bad.push(`dead button: ${at}`);
          const wasOpen = W.open(), sheet = U.V.sheet, pend = !!U.S.pending; const c = W.shut(); if (c) bad.push(`trapped: ${at}: ${c}`); const st2 = W.stuck(); if (st2) bad.push(`stuck after closing: ${at}: ${st2}`);
          if (depth > 0 && wasOpen && !pend && sheet && !done[sheet + A[i]]) { done[sheet + A[i]] = 1; visit(steps.concat([["", i]]), depth - 1); if (n > 1500) return; } } };
      for (const t of ["home", "hero", "army", "court", "realm", "chron"]) { reset(); if (!document.querySelector(`[data-a="tab"][data-t="${t}"]`)) continue; const tb = [["tab", t]]; visit(tb, 2); leaf(tb); const secs = W.btns().map((b, i) => [b, i]).filter(([b]) => b.dataset.a === "sec" && !b.classList.contains("on")).map(([, i]) => i); for (const i of secs) visit(tb.concat([["", i]]), 2); }
      return { n, bad, slow };
    }, [J(f), SLOW]);
    taps += r.n; say.push(`crawl ${f}: ${r.n} buttons`); const u = [...new Set(r.bad)]; for (const b of u.slice(0, 25)) errors.push(`${f}: ${b}`); if (u.length > 25) errors.push(`${f}: and ${u.length - 25} more`); for (const b of r.slow.slice(0, 5)) errors.push(`${f}: slow: ${b}`);
  }

  if (WHAT === "all" || WHAT === "play") { const N = +process.env.PLAY || 24; for (const f of SAVES) for (const seed of (process.env.SEEDS || "1,2").split(",").map(Number)) {
    const r = await page.evaluate(async ([j, seed, N, SLOW]) => {
      const W = window.__fz, U = window.__BL_UI, BL = window.BL, bad = [], trail = []; let a = seed * 7919 >>> 0, taps = 0, worst = 0, deaths = 0, reloads = 0; const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      W.start(j); U.SET.endwarn = seed % 2 === 0; U.SET.seasonpop = true; const t0 = U.S.turn; let same = 0, last = "", gen = U.S.dyn && U.S.dyn.gen, stop = Date.now() + 75000;
      const no = /^(totitle|new|export|exportauto|copysave|copyerr|slotload|slotsave|slotdel|install|importtext|begin|title|reveal|set|abdicate|hireok)$/;
      while (U.S && !U.S.dead && U.S.turn < t0 + N && Date.now() < stop) { taps++; if (taps % 400 === 0) await new Promise(r => setTimeout(r, 0));
        const st = W.stuck(); if (st) { bad.push(`stuck: ${st} · after ${trail.slice(-8).join(" > ")}`); break; }
        if (rnd() < 0.02) { reloads++; const t = BL.serialize(U.S); for (const k of ["sheet", "pick"]) U.V[k] = null; U.start(BL.load(t)); trail.push("reload"); continue; }
        let B = W.btns().filter(b => !no.test(b.dataset.a || "")); if (!B.length) { bad.push("nothing to tap after " + trail.slice(-8).join(" > ")); break; }
        let b = null; const inP = U.S.pending, e = document.querySelector('[data-a="endturn"]:not([disabled])'); if (!inP && !W.open() && e && rnd() < 0.18) b = e; else if (W.open() && !inP && rnd() < 0.35) b = B.filter(x => /close|endforce|yeardone|trainno/.test(x.dataset.a || "")).pop();
        b = b || B[Math.floor(rnd() * B.length)]; const lab = W.lab(b), R = W.tap(b, rnd() < 0.12); trail.push(lab); worst = Math.max(worst, R.ms); if (R.err.length) { bad.push(`error: ${R.err[0]} · after ${trail.slice(-6).join(" > ")}`); if (bad.length > 4) break; } if (R.ms > SLOW) bad.push(`slow: ${Math.round(R.ms)} ms on ${lab}`);
        const g = W.sig(); if (g === last) same++; else same = 0; last = g; if (same > 60) { bad.push(`nothing changes: ${trail.slice(-8).join(" > ")}`); break; }
        if (U.S && U.S.dyn && U.S.dyn.gen !== gen) { gen = U.S.dyn.gen; deaths++; } }
      return { bad, taps, seasons: U.S ? U.S.turn - t0 : -1, dead: !!(U.S && U.S.dead), worst: Math.round(worst), deaths, reloads, late: Date.now() >= stop };
    }, [J(f), seed, N, SLOW]);
    taps += r.taps; say.push(`play ${f} #${seed}: ${r.seasons} seasons, ${r.taps} taps, ${r.reloads} reloads, ${r.deaths} successions${r.dead ? ", died" : ""}, slowest ${r.worst} ms${r.late ? " (time up)" : ""}`); for (const b of r.bad) errors.push(`${f} #${seed}: ${b}`); if (r.seasons < 1 && !r.dead) errors.push(`${f} #${seed}: no season ended in ${r.taps} taps`); } }

  if (WHAT === "all" || WHAT === "real") {
    const T1 = async (sel, times = 1) => { const l = page.locator(sel).first(); if (!(await l.count())) { errors.push("real: nothing at " + sel); return; } await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); const x = b.x + b.width / 2, y = b.y + Math.min(b.height / 2, 30); for (let i = 0; i < times; i++) { await page.touchscreen.tap(x, y); taps++; if (i + 1 < times) await page.waitForTimeout(90); } await page.waitForTimeout(140); };
    const st = f => page.evaluate(f), big = J("v3.2.9-lord-2"), begin = (j, p) => page.evaluate(([j, p]) => window.__fz.start(j, p), [j, p]), ok = (c, t) => { if (!c) errors.push("real: " + t); };
    const clean = "s.queue=[];s.pending=null;s.stack=[];if(s.dyn)s.dyn.kids.forEach(k=>delete k.unnamed);s.newborns=null;s.yearCard=null;s.arise=[];", scene = id => `${clean}s.gold=90000;BL._.openEvent(s,${id});`;
    const cap = `const c=s.companies.find(c=>BL.ownCo(c)&&c.men>40);c.captain=Object.assign(BL.newCaptain(s,{skill:6,bond:70,traits:0}),{name:"Osric Tane",sex:"m",traits:["steady"],known:["steady"],battles:14,asks:{storm:3},mem:[{k:"storm",at:"Redford",d:"spring, year 3",n:1}]});const k=c.captain;`;
    const SC = { "a captain's death": cap + clean + 's.gold=90000;c.captain=null;c.raise=1;BL.officerFell(s,c,k,"at Redford");BL._.openEvent(s,s.queue.shift());', "a veteran's promise": clean + cap + 's.gold=90000;BL.serviceSeason(s);s.queue=[];BL._.openEvent(s,"vet_word:"+k.id);', "a poor town": clean + 's.gold=90000;s.pop=s.pop||{fav:50};const id=BL.direct(s)[0],r=s.realm.hold[id];r.pros=25;r.trouble=null;r.town={name:"Wat Miller",sex:"m",trade:"ferry-keeper",d:"Spring, year 9",n:s.turn};BL._.openEvent(s,"town_asks:"+id);' };
    for (const [name, prep] of Object.entries(SC)) {
      await begin(big, prep); if (!(await st(() => !!window.__BL_UI.S.pending))) { errors.push(`real: ${name} didn't open`); continue; }
      const n = await page.locator('#sheet [data-a="choose"]:not([disabled])').count(); ok(n >= 2, `${name}: ${n} choices`);
      // reload in the middle of it: it's still there, still answerable
      await page.waitForTimeout(450); await page.reload(); await page.waitForFunction(() => window.__BL_UI && document.querySelector('[data-a="continue"]')); await page.evaluate(inPage); await T1('[data-a="continue"]');
      ok(await st(() => !!(window.__BL_UI.S && window.__BL_UI.S.pending && window.__BL_UI.S.pending.result == null)), `${name}: gone after a reload`);
      // a double tap picks once and leaves the result to be read
      await T1('#sheet [data-a="choose"]:not([disabled])', 2); ok(await st(() => { const p = window.__BL_UI.S.pending; return p && p.result != null; }), `${name}: a double tap skipped what happened`);
      await page.waitForTimeout(400); await T1('#sheet [data-a="evcont"]'); for (let i = 0; i < 4 && await st(() => !!window.__BL_UI.S.pending && window.__BL_UI.S.pending.result == null); i++) { await T1('#sheet [data-a="choose"]:not([disabled])'); await page.waitForTimeout(380); await T1('#sheet [data-a="evcont"]'); }
      ok(!(await st(() => window.__fz.stuck())), `${name}: ${await st(() => window.__fz.stuck())}`); }
    // the new pages, a real touch on each button: nothing may be covered by something else
    for (const [name, prep, sheet] of [["the job board", clean, { sheet: "pick", pick: "contracts" }], ["the wars", clean + 'const h=BL.warTargets(s).map(i=>s.realm.hold[i].liege)[0];s.realm.houses[h].war=1;s.gold=60000;', { sheet: "wars" }], ["the march", clean + "s.siege=null;", { sheet: "pick", pick: "war" }], ["the roll", clean + 'BL.serviceSeason(s);s.queue=[];', { sheet: "roll" }]]) {
      await begin(name === "the job board" ? J("v1.1.0-0") : name === "the roll" ? big : J("v1.8.32-world-2"), prep); const V1 = o => page.evaluate(o => { const U = window.__BL_UI; Object.assign(U.V, o); U.render(); }, o); await V1(sheet); if (name === "the march") await T1('#sheet [data-a="warpick"]');
      const c = await st(() => { const bad = []; for (const b of document.querySelectorAll("#sheet [data-a]:not([disabled])")) { if (!b.getClientRects().length || b.closest("details:not([open]) > :not(summary)")) continue; b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!e || !(b === e || b.contains(e))) bad.push(window.__fz.lab(b)); } return bad; });
      ok(!c.length, `${name}: something lies over ${c.join(", ")}`); await T1('#sheet [data-a="close"] >> nth=-1'); ok(!(await st(() => window.__fz.stuck())), `${name}: stuck after Back`); }
    // leaving at once after a tap keeps the tap; a scene that can't be drawn can be closed, also after a reload
    await begin(big, clean); await page.waitForTimeout(500); await page.evaluate(() => { const U = window.__BL_UI; U.S.gold = 424242; const b = document.querySelector('[data-a="tab"][data-t="hero"]'); b.click(); window.BL.setOrder(U.S, "retreat", 3); const o = document.createElement("button"); o.dataset.a = "order"; o.dataset.k = "retreat"; o.dataset.v = "3"; document.body.appendChild(o); o.click(); o.remove(); window.dispatchEvent(new Event("pagehide")); });
    await page.reload(); await page.waitForFunction(() => window.__BL_UI && window.__BL_UI.V.auto); ok(/"gold":424242/.test(await st(() => window.__BL_UI.V.auto.json)), "the last tap was lost on leaving"); await page.evaluate(inPage);
    await begin(big, clean + 's.pending={type:"event",id:"no_such",title:"x",text:"y",choices:null,result:null};'); await T1('[data-a="skipscene"]'); ok(await st(() => !window.__BL_UI.S.pending && !window.__fz.stuck()), "a broken scene traps you"); errors.splice(0, errors.length, ...errors.filter(e => !/TEST/.test(e)));
    await begin(big, clean + 's.pending={type:"event",id:"no_such",title:"x",text:"y",choices:[{i:0,t:"No",ok:false,why:"No"}],result:null};'); await T1('[data-a="skipscene"]'); ok(await st(() => !window.__BL_UI.S.pending), "a scene with no answer traps you");
    say.push("real touches: scenes reloaded and double tapped, the new pages' buttons, leaving, broken scenes"); }

  if (WHAT !== "real" && !taps) errors.push("nothing was tapped: this checked nothing");
  console.log(say.join("\n")); console.log(errors.length ? errors.join("\n") + `\nfrozen: ${errors.length} problem(s)` : `frozen: ${taps} taps, nothing froze`); await br.close(); srv.close(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.log(e.stack); process.exit(1); });
