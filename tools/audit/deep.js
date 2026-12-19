/* v2.8.22 polish audit: like tests/length.js, but over any saves (paths), and checking text too. Opens every tab and
   section (and the Night page), taps every button that opens a pop-up (3 of each kind) and every action in the action
   lists, then for each page and pop-up: height at 390x844, page errors, and text that looks wrong (undefined, NaN,
   "0 gold", "1 seasons", "a apple", doubled words, a space before a comma). One screenshot per pop-up kind per save.
   WP=0|1 picks the port (run two at a time). Output: /tmp/aud/deep-N.txt and /tmp/aud/deep/<save>--<key>.png
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers NODE_PATH=$(npm root -g) node tools/audit/deep.js /tmp/aud/s3-king.json ... */
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), PORT = 8870 + (+process.env.WP || 0), OUT = "/tmp/aud/deep";
fs.mkdirSync(OUT, { recursive: true });
const SKIP = new Set(["tab", "sec", "close", "endturn", "endforce", "new", "continue", "export", "exportauto", "import", "copyerr", "del", "delete", "quit", "title", "info", "sound", "motion", "set", "font", "repeat", "chpin", "nstep", "rtype", "rinto", "bset", "brandom", "habit", "tile", "nightview", "dayview"]);
const PER = 3, BUDGET = 1266;
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(PORT);
const issues = [], seenShot = {};
(async () => {
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), page = await ctx.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  let where = ""; page.on("pageerror", e => issues.push(`${where}: PAGEERROR ${e.message}`)); page.on("dialog", d => d.dismiss());
  await page.goto(`http://localhost:${PORT}/`); await page.waitForSelector("text=New life");
  await page.evaluate(() => { window.confirm = () => false; window.__V0 = JSON.stringify(window.__BL_UI.V); });
  const check = async (tag, sheet) => {
    const r = await page.evaluate(sheet => { const sh = document.getElementById("sheet"), on = sh && !sh.hidden, root = sheet && on ? sh : document.querySelector("main") || document.body;
      const txt = root.innerText;
      const bad = (txt.match(/[^\n]{0,36}(undefined|NaN|\[object|\bnull\b|Infinity|(?<![\d,.])\b0 (gold|mana|men|food)\b|\b1 (seasons|years|holdings|lords|battles)\b|\ba (?=[aeiou][a-z]+\b(?<!\bun\w*|\bus\w*|\bon\w*)))[^\n]{0,36}/gi) || []).slice(0, 4);
      const dbl = (txt.match(/\b([A-Za-z]+) \1\b/g) || []).filter(x => !/^(that that|had had|bye bye|very very)$/i.test(x)).slice(0, 3);
      // v2.8.23: proper nouns lower-cased ("the white stag of the hoarfells")
      const C0 = window.BL._.C, PN = window.__PN || (window.__PN = [...new Set([].concat(Object.values(C0.PLACES || {}).map(p => p.name), Object.values(C0.HOLDINGS || {}).map(h => h.name)).filter(n => n && /[A-Z]/.test(n.replace(/^The /, ""))).map(n => n.replace(/^the /i, "")))]);
      const low = PN.filter(n => n.length > 4 && new RegExp("\\b" + n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(txt)).slice(0, 3);
      if (low.length) bad.push("lower-cased: " + low.join(", "));
      const raw = txt.match(/.{0,30}(<span|<b>|class="|data-[a-z]+=")/); if (raw) bad.push("raw markup: " + raw[0]); const z0 = txt.match(/.{0,30}(\+ 0\b|\b0 from\b|\(0\)|· 0 [a-z]).{0,20}/); if (z0) bad.push("a zero: " + z0[0]);   // v2.8.29: escaped HTML showing as text
      // v2.8.24: anything that runs off the right edge (a chip that wouldn't wrap was cut off inside a pop-up)
      const scrolls = el => { for (let e = el.parentElement; e; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === "auto" || o === "scroll") return true; } return false; };
      const off = [...root.querySelectorAll("button, .chip, .pill, b, p, span")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !scrolls(e); }).slice(0, 2).map(e => "off the edge: " + e.textContent.trim().slice(0, 50));
      bad.push(...off);
      const wide = document.documentElement.scrollWidth - innerWidth;
      return { bad, dbl, wide, h: on ? sh.scrollHeight : Math.round((document.querySelector("main") || document.body).getBoundingClientRect().height) }; }, sheet);
    if (r.bad.length) issues.push(`${tag}: TEXT ${r.bad.join(" | ")}`); if (r.dbl.length) issues.push(`${tag}: DOUBLED ${r.dbl.join(" | ")}`); if (r.wide > 1) issues.push(`${tag}: TOO WIDE ${r.wide}px`);
    if (r.h > BUDGET * (sheet ? 1.15 : 1.6)) issues.push(`${tag}: LONG ${r.h}px`);
    return r.h; };
  for (const f of process.argv.slice(2)) {
    const nm = path.basename(f, ".json"), txt = fs.readFileSync(f, "utf8");
    const snap = await page.evaluate(t => { const U = window.__BL_UI; U.start(window.BL.load(t)); const s = U.S; s.pending = null; s.stack = []; s.newborns = null; s.arise = []; U.V.sheet = null; U.V.cres = null; U.V.wantLedger = 0; U.render(); return window.BL.serialize(s); }, txt);
    const restore = (tab, sec, night) => page.evaluate(([t, tab, sec, night]) => { const U = window.__BL_UI; for (const k of Object.keys(U.OPEN || {})) delete U.OPEN[k]; for (const k of Object.keys(U.V)) delete U.V[k]; Object.assign(U.V, JSON.parse(window.__V0)); U.start(window.BL.load(t)); const s = U.S; s.newborns = null; s.pending = null; s.stack = []; s.arise = []; Object.assign(U.V, { sheet: null, cres: null, wantLedger: 0, pick: null, tab }); if (night) { U.V.night = 1; U.V.nightTurn = s.turn; } U.V.sec = U.V.sec || {}; if (sec) U.V.sec[tab] = sec; try { U.render(); } catch (e) { console.error("render " + tab + "/" + sec + ": " + e.message); } window.scrollTo(0, 0); }, [snap, tab, sec, night]);
    const sheetKey = () => page.evaluate(() => { const V = window.__BL_UI.V, sh = document.getElementById("sheet"); if (!sh || sh.hidden) return null; return V.sheet + (V.sheet === "pick" && V.pick ? ":" + V.pick : V.sheet === "acts" && V.grpK ? ":" + V.grpK : ""); });
    const pop = async (tag) => { const k = await sheetKey(); if (!k) return null; const t2 = `${nm}/${tag}>${k}`; where = t2; await check(t2, true);
      const sk = `${nm}|${k}`; if (!seenShot[sk]) { seenShot[sk] = 1; await page.screenshot({ path: `${OUT}/${nm}--${k.replace(/[^\w-]+/g, "_")}.png`, fullPage: true }); } return k; };
    const views = [];
    for (const tab of ["home", "hero", "army", "court", "realm", "chron"]) for (const night of tab === "home" ? [0, 1] : [0]) {
      await restore(tab, null, night); const secs = await page.$$eval('[data-a="sec"]', b => b.map(x => x.dataset.v)); for (const sec of secs.length ? secs : [null]) views.push([tab, sec, night]); }
    for (const [tab, sec, night] of views) {
      await restore(tab, sec, night); const tag = `${tab}${night ? "-night" : ""}/${sec || "-"}`; where = `${nm}/${tag}`; await check(where, false);
      const btns = await page.$$eval("#app [data-a]", (L, skip) => { const per = {}; return L.map((b, i) => [i, b.dataset.a + (b.dataset.s ? ":" + b.dataset.s : b.dataset.a === "grp" ? ":" + b.dataset.k : ""), b.disabled]).filter(([i, k, dis]) => !dis && !skip.includes(k.split(":")[0]) && (per[k] = (per[k] || 0) + 1) <= 3).map(([i]) => i); }, [...SKIP]);
      for (const i of btns) {
        await restore(tab, sec, night);
        try { await page.evaluate(i => { const b = document.querySelectorAll("#app [data-a]")[i]; b.closest("details") && (b.closest("details").open = true); b.click(); }, i); } catch (e) { continue; }
        await page.waitForTimeout(20);
        const k = await pop(tag); if (!k) continue;
        if (/^acts/.test(k)) {
          const tiles = await page.$$eval('#sheet [data-a="tile"]', L => L.map(x => x.dataset.id));
          for (const id of tiles) {
            await page.evaluate(([i, id]) => { const b = document.querySelectorAll("#app [data-a]")[i]; b && b.click(); const t = document.querySelector(`#sheet [data-a="tile"][data-id="${id}"]`); t && t.click(); const a = document.querySelector(`#sheet [data-a="act"][data-id="${id}"]:not([disabled])`); a && a.click(); }, [i, id]);
            await page.waitForTimeout(20); const k2 = await sheetKey(); if (k2 && !/^acts/.test(k2)) await pop(`${tag}>${k}`);
            await restore(tab, sec, night);
          }
        }
      }
    }
    console.log(`${nm}: walked`);
  }
  fs.writeFileSync(`/tmp/aud/deep-${process.env.WP || 0}.txt`, [...new Set(issues)].join("\n")); console.log(issues.length, "issues");
  await browser.close(); server.close();
})();
