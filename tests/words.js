// v7.8.0 phone test (Renzio, 26 Dec 2026: "I get discouraged from playing because every screen looks like a page from a book"): how many words are in view
// before anybody scrolls, at 390x844, top bar and buttons included, in a new life, a middle one and a late king's. The six pages have his targets (90, the Chronicle 120);
// a pop-up may not grow past about half of what 7.7.2 had. Don't raise a number: cut words. SAVE=file tries one more save against the same numbers. node tests/words.js
const { chromium } = require("playwright"), fs = require("fs"), { serve, old, count, clean, SCREENS, open } = require("../tools/words.js"), path = require("path");
const MAX = { home: 90, hero: 90, army: 90, court: 90, realm: 90, chron: 120, "a job": 120, "who goes": 92, battle: 87, "season report": 102, council: 80, recruit: 70, "a captain": 104, "a Pillar": 70, treasury: 100, "send a lord": 95 };
(async () => {
  const srv = await serve(path.join(__dirname, "..")), b = await chromium.launch(), bad = [], said = {}; let n = 0;
  const LIVES = [["new", ""], ["middle", old("v1.1.0-0")], ["lord", old("v3.2.9-lord-2")]].concat(process.env.SAVE ? [["save", fs.readFileSync(process.env.SAVE, "utf8")]] : []);
  await Promise.all(LIVES.map(async ([who, raw]) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" })).newPage(); p.on("pageerror", e => bad.push(`${who}: ${e.message}`));
    await p.route(/fonts\./, r => r.abort()); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__BL_UI);
    for (const [name, view, prep] of SCREENS) {
      const err = await p.evaluate(open, [raw, view, prep, name, clean]).catch(e => "broke: " + String(e).slice(0, 160)); if (/^broke/.test(err)) bad.push(`${who} ${name}: ${err}`); if (err) continue; await p.waitForTimeout(150);
      const oops = await p.evaluate(() => { const t = document.querySelector("#toast"); return t && /hit a bug/.test(t.textContent) ? t.textContent : window.__BL_UI.V.lastErr || ""; }); if (oops) bad.push(`${who} ${name}: ${oops.slice(0, 160)}`);
      const w = await p.evaluate(count), max = MAX[name]; n++; (said[name] = said[name] || []).push(w.all); if (w.all > max) bad.push(`${who} ${name}: ${w.all} words in view, ${max} at most`);
      // no naming box that an iPhone would offer his own name in
      const box = await p.evaluate(() => [...document.querySelectorAll("input")].filter(i => i.type === "text" && i.inputMode !== "numeric" && i.id !== "cmdbox").map(i => i.id)); if (box.length) bad.push(`${who} ${name}: a text box Safari may fill in: ${box}`);
    }
  }));
  const src = fs.readdirSync(path.join(__dirname, "..")).filter(f => /^ui.*\.js$/.test(f)).map(f => fs.readFileSync(path.join(__dirname, "..", f), "utf8")).join("\n"), raw = (src.match(/<input [^>]*type="text"[^>]*>/g) || []).filter(x => !/numeric|cmdbox/.test(x)); if (raw.length) bad.push(`naming boxes should use NAMEBOX: ${raw.map(x => x.slice(0, 60))}`);
  console.log(Object.entries(said).map(([k, v]) => `${k} ${v.join("/")}`).join(", ")); await b.close(); srv.close();
  if (bad.length) { console.log("FAIL\n" + bad.join("\n")); process.exit(1); } console.log(`words: ${n} screens within what they may say`);
})().catch(e => { console.log(e); process.exit(1); });
