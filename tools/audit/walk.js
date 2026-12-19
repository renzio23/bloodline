/* v2.8.21 polish audit (19 Dec): load saves and walk every tab, section, the Night page and every pop-up a page opens, at
   390x844. Flags: page errors, text with undefined/NaN/[object, doubled words, horizontal overflow, very long pages/pop-ups.
   Screenshots to /tmp/aud/shots, issues to /tmp/aud/issues-N.txt. Usage (two at a time, WP=0/1 picks the port):
   WP=0 PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers NODE_PATH=$(npm root -g) node tools/audit/walk.js /tmp/aud/s3-king.json ... */
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const PORT = 8830 + (+process.env.WP || 0);
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(PORT);
const saves = process.argv.slice(2); const OUT = "/tmp/aud/shots"; fs.mkdirSync(OUT, { recursive: true });
const issues = [];
(async () => { const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  let cur = ""; page.on("pageerror", e => issues.push(`${cur}: PAGEERROR ${e.message}`)); page.on("dialog", d => d.dismiss()); await page.route(/fonts\./, r => r.abort());
  await page.goto(`http://localhost:${PORT}/`); await page.waitForSelector("text=New life");
  const check = async tag => {
    const r = await page.evaluate(() => { const sh = document.getElementById("sheet"), on = sh && !sh.hidden, root = on ? sh : document.getElementById("app") || document.body;
      const txt = root.innerText; const bad = (txt.match(/[^\n]{0,40}(undefined|NaN|\[object|null\b|Infinity|(?<![\d,.])0 (gold|mana|men|food)\b|\b1 (seasons|years|men|holdings|lords)\b|\b(a) (?=[aeiou]\w)|\bthe the\b|\.\.(?!\.)|\s[,.](?!\d))[^\n]{0,40}/gi) || []).slice(0, 4);
      const wide = document.documentElement.scrollWidth - innerWidth; const h = on ? sh.scrollHeight : document.documentElement.scrollHeight;
      const dbl = (txt.match(/\b(\w+) \1\b/g) || []).filter(x => !/^(\d+) \1$/.test(x) && !/^(that that|had had|bye bye)$/i.test(x)).slice(0, 3);
      return { bad, wide, h, dbl }; });
    if (r.bad.length) issues.push(`${tag}: BADTEXT ${r.bad.join(" | ")}`); if (r.wide > 1) issues.push(`${tag}: TOO WIDE ${r.wide}px`); if (r.dbl.length) issues.push(`${tag}: DOUBLED ${r.dbl.join(" | ")}`);
    return r.h; };
  for (const f of saves) { const nm = path.basename(f, ".json"); const txt = fs.readFileSync(f, "utf8");
    const load = () => page.evaluate(t => { const U = window.__BL_UI, BL = window.BL; for (const k of Object.keys(U.V)) delete U.V[k]; U.start(BL.load(t)); const s = U.S; s.pending = null; s.stack = []; s.newborns = null; s.arise = []; U.V.wantLedger = 0; U.V.sheet = null; U.render(); }, txt);
    await load();
    const tabs = ["home", "hero", "army", "court", "realm", "chron"];
    for (const t of tabs) for (const night of t === "home" ? [0, 1] : [0]) {
      await page.evaluate(([t, n]) => { const U = window.__BL_UI; U.V.sheet = null; U.V.tab = t; U.V.night = n; U.V.nightTurn = n ? U.S.turn : -1; U.render(); }, [t, night]);
      const secs = await page.locator('[data-a="sec"]').evaluateAll(els => els.map(e => e.dataset.v || e.dataset.k));
      for (const sec of (secs.length ? secs : [null])) {
        if (sec) await page.evaluate(([t, sec]) => { const U = window.__BL_UI; U.V.sec = U.V.sec || {}; U.V.sec[t] = sec; U.V.sheet = null; U.render(); }, [t, sec]);
        cur = `${nm}/${t}${night ? "-night" : ""}/${sec || "-"}`; await page.waitForTimeout(60);
        const h = await check(cur); await page.screenshot({ path: `${OUT}/${nm}--${t}${night ? "N" : ""}--${sec || "x"}.png`, fullPage: true });
        if (h > 2600) issues.push(`${cur}: LONG PAGE ${h}px`);
        const sheets = await page.locator('#app [data-a="sheet"]:not([disabled])').evaluateAll(els => [...new Set(els.map(e => e.dataset.s))]);
        for (const sh of sheets) { await page.evaluate(sh => { const U = window.__BL_UI; U.V.sheet = sh; U.render(); }, sh); await page.waitForTimeout(40);
          const c2 = `${cur}>sheet:${sh}`; cur = c2; const hh = await check(c2); if (hh > 1900) issues.push(`${c2}: LONG SHEET ${hh}px`);
          if (!fs.existsSync(`${OUT}/sheet-${sh}.png`) || /king|end|gloam/.test(nm)) await page.screenshot({ path: `${OUT}/${nm}--sheet-${sh}.png`, fullPage: true });
          await page.evaluate(() => { const U = window.__BL_UI; U.V.sheet = null; U.render(); }); cur = `${nm}/${t}/${sec || "-"}`; }
      }
    }
  }
  fs.writeFileSync(`/tmp/aud/issues-${process.env.WP || 0}.txt`, issues.join("\n")); console.log(issues.length, "issues"); await b.close(); server.close(); })();
