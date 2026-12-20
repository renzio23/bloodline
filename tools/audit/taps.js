/* v3.0.4 play-as-Renzio audit (20 Dec): tap every enabled button on every tab, section and pop-up of a save (two levels
   deep), each from a fresh load, and flag what a player would trip on:
   REFUSED  the button is live but the game says no ("You can't...", "already...") - it should have been greyed or hidden
   DEAD     nothing happens at all (no change, no message)
   ERROR    a page error
   Usage (two at a time, WP=0/1): WP=0 PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers NODE_PATH=$(npm root -g) node tools/audit/taps.js a.json b.json
   Results: /tmp/aud2/taps-<WP>.txt */
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const PORT = 8840 + (+process.env.WP || 0), DEPTH = +(process.env.DEPTH || 2);
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": types[path.extname(f)] || "text/plain" }); r.end(fs.readFileSync(f)); }).listen(PORT);
const SKIP = /^(new|newlife|wipe|reset|import|export|share|install|delsave|quit|restart|copy|savefile|loadfile|sfx|mute|theme|textsize|tut)/i;
const NAV = new Set(["tab", "sec", "close", "ptab", "back", "chronmore", "batmore", "more"]);
const REFUSE = /can't|cannot|won't|already|^no\b|not enough|\bneeds?\b|you've|isn't|must\b|too few|no one|nobody|not yet|only\b.*\bonce|nothing to|unavailable|you have no|there's no|they can't|choose a/i;
const saves = process.argv.slice(2); const out = [];
(async () => {
  const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  let errs = []; page.on("pageerror", e => errs.push(e.message)); page.on("dialog", d => d.accept()); await page.route(/fonts\./, r => r.abort());
  await page.goto(`http://localhost:${PORT}/`); await page.waitForSelector("text=New life");
  for (const f of saves) {
    const nm = path.basename(f, ".json"), txt = fs.readFileSync(f, "utf8"); let clicks = 0; const seen = new Set(), found = new Map();
    const base = async (st) => page.evaluate(([t, st]) => { const U = window.__BL_UI, BL = window.BL; for (const k of Object.keys(U.V)) delete U.V[k];
      U.start(BL.load(t)); const s = U.S; s.pending = null; s.stack = []; s.queue = []; s.newborns = null; s.arise = []; U.V.wantLedger = 0; U.V.sheet = null;
      U.V.tab = st.tab; U.V.night = st.night ? 1 : 0; U.V.nightTurn = st.night ? s.turn : -1; if (st.sec) { U.V.sec = {}; U.V.sec[st.tab] = st.sec; } U.render();
      const T = document.getElementById("toast"); if (T) { T.textContent = ""; T.classList.remove("on"); }
      document.querySelectorAll("details").forEach(d => d.open = true); }, [txt, st]);
    // the buttons a player can see and tap now (folds opened)
    const list = () => page.evaluate(() => { document.querySelectorAll("details").forEach(d => d.open = true);
      const sh = document.getElementById("sheet"), root = sh && !sh.hidden ? sh : document.getElementById("app") || document.body;
      return [...root.querySelectorAll("[data-a]")].filter(e => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden")
        .map(e => ({ sig: JSON.stringify(Object.assign({}, e.dataset)), label: (e.innerText || e.getAttribute("aria-label") || "").trim().split("\n")[0].slice(0, 60) })); });
    const tap = sig => page.evaluate(sig => { const want = JSON.parse(sig); document.querySelectorAll("details").forEach(d => d.open = true);
      const sh = document.getElementById("sheet"), root = sh && !sh.hidden ? sh : document.getElementById("app") || document.body;
      const el = [...root.querySelectorAll("[data-a]")].find(e => !e.disabled && e.getClientRects().length && JSON.stringify(Object.assign({}, e.dataset)) === JSON.stringify(want)); if (!el) return false; el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); return true; }, sig);
    const snap = () => page.evaluate(() => { const U = window.__BL_UI, s = U.S, sh = document.getElementById("sheet"), T = document.getElementById("toast"); if (!s) return { sheet: "GONE", pick: "", view: "", turn: -1, gold: 0, pend: "", toast: "", sum: 0 };
      return { sheet: U.V.sheet || "", pick: U.V.pick || "", view: (() => { const h = (sh && !sh.hidden ? sh.innerHTML : (document.getElementById("app") || document.body).innerHTML); let x = 0; for (let i = 0; i < h.length; i++) x = (x * 31 + h.charCodeAt(i)) | 0; return x; })() + ":" + JSON.stringify(U.V).length,
        turn: s.turn, gold: Math.round(s.gold), pend: s.pending ? s.pending.type : "", toast: T && T.classList.contains("on") ? T.textContent : "", sum: JSON.stringify(s).length }; });
    const starts = [];
    for (const tab of ["home", "hero", "army", "court", "realm", "chron"]) {
      await base({ tab }); const secs = await page.locator('#app [data-a="sec"]').evaluateAll(els => els.map(e => e.dataset.v || e.dataset.k));
      for (const sec of secs.length ? secs : [null]) starts.push({ tab, sec });
      if (tab === "home") starts.push({ tab, night: 1 });
    }
    const queue = starts.map(st => ({ st, path: [] }));
    while (queue.length) {
      const { st, path: P } = queue.shift(); await base(st); let ok = true; for (const sg of P) { if (!(await tap(sg))) { ok = false; break; } await page.waitForTimeout(25); }
      if (!ok) continue; const here = await snap(), key = here.sheet + "|" + here.pick + "|" + here.view; if (seen.has(key)) continue; seen.add(key);
      const btns = await list();
      for (const B of btns) {
        const d = JSON.parse(B.sig); if (SKIP.test(d.a || "") || d.a === "close") continue;
        await base(st); for (const sg of P) { await tap(sg); await page.waitForTimeout(25); }
        const before = await snap(); errs = [];
        if (!(await tap(B.sig))) continue; clicks++; await page.waitForTimeout(60);
        const after = await snap(), where = `${nm} ${st.tab}${st.night ? "-night" : ""}/${st.sec || "-"}${P.length ? " > " + P.map(x => { const o = JSON.parse(x); return o.a + (o.s || o.id || o.v || o.h ? ":" + (o.s || o.id || o.v || o.h) : ""); }).join(" > ") : ""}`;
        const tag = `${d.a}${d.id ? ":" + d.id : d.s ? ":" + d.s : d.v ? ":" + d.v : d.h ? ":" + d.h : ""} "${B.label}"`;
        const note = (k, m) => { const key2 = k + tag + m; if (!found.has(key2)) found.set(key2, `${k} ${where} | ${tag}${m ? " -> " + m : ""}`); };
        if (errs.length) note("ERROR", errs[0]);
        if (after.toast && REFUSE.test(after.toast)) note("REFUSED", after.toast);
        const same = after.sheet === before.sheet && after.pick === before.pick && after.view === before.view && after.turn === before.turn && after.gold === before.gold && after.pend === before.pend && after.sum === before.sum;
        if (same && !after.toast && !NAV.has(d.a)) note("DEAD", "");
        const opened = after.sheet !== before.sheet || after.pick !== before.pick || (d.a === "ptab" && after.view !== before.view);
        if (opened && after.sheet && P.length + 1 < DEPTH + 1 && P.length < DEPTH) queue.push({ st, path: P.concat(B.sig) });
      }
    }
    for (const v of found.values()) out.push(v);
    console.log(nm, clicks, "taps,", found.size, "flags");
    fs.mkdirSync("/tmp/aud2", { recursive: true }); fs.writeFileSync(`/tmp/aud2/taps-${process.env.WP || 0}.txt`, out.join("\n"));
  }
  await b.close(); server.close();
})();
