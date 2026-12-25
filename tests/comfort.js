// v7.6.0 (the director): the busy screens stay comfortable on a king's phone, at 360 and 390 wide. Long lists fold, a thing true of every
// row is said once, no text under 12px, nothing off the side. SAVE=file tries one save. Phone test
const path = require("path"), fs = require("fs"), zlib = require("zlib"), http = require("http"), { chromium } = require("playwright"); const root = path.join(__dirname, "..");
const T = { ".html": "text/html", ".js": "text/javascript", ".webmanifest": "application/json", ".png": "image/png" };
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log("FAIL " + m); } };
// a page or pop-up: how to open it, how many screens it may be, how many things to tap in a list before the rest folds away
const SCREENS = [["Home", { tab: "home" }, 1.4], ["council", { tab: "court", sec: "council" }, 1.1], ["lords", { tab: "court", sec: "lords" }, 1.5, "details.fold,details.lordrow", 24], ["family", { tab: "court", sec: "family" }, 1.5], ["the map", { tab: "realm", sec: "map" }, 1.4],
  ["send a lord: who", { sheet: "send", ptab: { send: "who" } }, 1.35, '[data-a="sendlord"]', 9], ["send a lord: against", { sheet: "send", ptab: { send: "against" } }, 1.35], ["the Pillars", { sheet: "wall" }, 1.35], ["the Mind", { sheet: "mind" }, 1.35, '[data-a="mindt"]', 7],
  ["the night's halls", { sheet: "night", nightDeed: "haunt" }, 1.35, '[data-a="nightset"]', 6], ["drill", { sheet: "pick", pick: "drill" }, 1.35], ["a guest for the hunt", { sheet: "pick", pick: "hunt_guest" }, 1.4], ["march to war", { sheet: "pick", pick: "war" }, 1.55, '[data-a="warpick"]', 7], ["a chair", { tab: "court", sheet: "council", councilSeat: "marshal" }, 1.4]];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "text/plain" }); r.end(b || ""); }); }).listen(0);
  const b = await chromium.launch(), old = f => zlib.gunzipSync(fs.readFileSync(path.join(root, "saves", f + ".json.gz"))).toString();
  for (const [from, raw] of process.env.SAVE ? [["yours", fs.readFileSync(process.env.SAVE, "utf8")]] : ["v3.2.9-lord-2", "v2.1.1-lord-2"].map(f => [f, old(f)])) await Promise.all([360, 390].map(async W => {
    const c = await b.newContext({ viewport: { width: W, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" }), p = await c.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); await p.route(/fonts\./, r => r.abort()); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__BL_UI);
    const open = o => p.evaluate(([t, o]) => { const U = window.__BL_UI, s = window.BL.load(t); s.title = Math.max(s.title, 6); s.gold = Math.max(s.gold, 5000); s.queue = []; s.pending = null; s.stack = []; s.newborns = null; s.arise = []; s.siege = null; if (window.BL.ensureCourt) window.BL.ensureCourt(s); U.start(s); const V = U.V; s.queue = []; s.pending = null; Object.assign(V, { sheet: null, cres: null, pick: null, tab: "home", nightDeed: null, ptab: {} }); if (o.sec) V.sec = { ...(V.sec || {}), [o.tab]: o.sec }; const { sec, ...rest } = o; Object.assign(V, rest); U.render(); }, [raw, o]);
    for (const [name, o, tall, row, most] of SCREENS) {
      await open(o); await p.waitForTimeout(o.sec === "map" ? 1500 : 60);
      const m = await p.evaluate(row => {
        const sh = document.querySelector("#sheet"), R = sh && !sh.hidden ? sh : document.querySelector("main"), seen = e => { if (!e || !e.getClientRects().length) return false; const q = e.closest("details:not([open])"), k = e.closest("summary"); return !q || !!k && k.parentElement === q; };
        const small = [], lines = {}, w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { const t = w.currentNode.textContent.trim(), e = w.currentNode.parentElement; if (!t || e.closest("style,script,.oldmap")) continue; const g = e.closest("svg"); if (!seen(g ? g.parentElement : e)) continue; const M = g && e.getScreenCTM && e.getScreenCTM(), px = parseFloat(getComputedStyle(e).fontSize) * (M ? Math.hypot(M.b, M.d) : 1); if (px < 11.8) small.push(`${t.slice(0, 20)} ${px.toFixed(1)}`); if (!g && t.split(/\s+/).length > 4) lines[t] = (lines[t] || 0) + 1; }
        return { h: Math.max(R.scrollHeight, R.getBoundingClientRect().height) / 844, small: small.slice(0, 4), said: Object.entries(lines).filter(([t, n]) => n > 2 && !/% to feel it/.test(t)).map(([t, n]) => `${n}x "${t.slice(0, 50)}"`), rows: row ? [...R.querySelectorAll(row)].filter(seen).length : 0, wide: document.documentElement.scrollWidth, words: R.innerText.length };
      }, row);
      if (o.nightDeed && !await p.evaluate(d => window.BL.nightTargets(window.__BL_UI.S, d).length, o.nightDeed).catch(() => 0)) continue;   // nobody in reach
      const at = `${from} ${W} ${name}`; ok(m.words > 40, `${at}: empty`); ok(m.h <= tall, `${at}: ${m.h.toFixed(2)} screens, ${tall} at most`); ok(!m.small.length, `${at}: too small: ${m.small.join(", ")}`); ok(!m.said.length, `${at}: said again and again: ${m.said.join(", ")}`); ok(!row || m.rows <= most, `${at}: ${m.rows} rows before the rest folds, ${most} at most`); ok(m.wide <= W, `${at}: ${m.wide} wide`);
    }
    ok(!errs.length, `${from} ${W}: ${errs.join("; ")}`); await c.close();
  }));
  await b.close(); srv.close(); console.log(bad ? `comfort: ${bad} of ${n} failed` : `comfort: all ${n} passed`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
