// v5.3.0 phone test: what a job comes to, who is asking, a captain's history, who follows the dead, and the roll. 390x844 on old saves.
// PLAYWRIGHT_BROWSERS_PATH=... NODE_PATH=$(npm root -g) node tests/roster.js [shotdir]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.join(__dirname, ".."), out = process.argv[2], T = { ".js": "text/javascript", ".html": "text/html" }, errors = [], PORT = 8398;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b); }); }).listen(PORT);
(async () => {
  const br = await chromium.launch(), page = await (await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" })).newPage();
  page.on("pageerror", e => errors.push("page error: " + e.message)); page.on("console", m => m.type() === "error" && !/404/.test(m.text()) && errors.push("console: " + m.text()));
  await page.goto(`http://localhost:${PORT}/`); await page.waitForTimeout(300);
  const J = f => zlib.gunzipSync(fs.readFileSync(path.join(ROOT, `saves/${f}.json.gz`))).toString(), ev = (f, a) => page.evaluate(f, a), S = () => ev(() => JSON.parse(JSON.stringify(window.__BL_UI.S))), check = (c, t) => { if (!c) errors.push(t); };
  let n = 0; const shot = async (t, max = 1450) => { n++; const x = await ev(() => { const e = document.querySelector("#sheet"), d = e && !e.hidden ? e : document.documentElement; return { over: document.documentElement.scrollWidth > 391, h: d.scrollHeight, bad: /undefined|NaN|\[object/.test(d.innerText) }; }); if (x.over) errors.push(t + ": wider than the phone"); if (x.bad) errors.push(t + ": broken text"); if (x.h > max) errors.push(`${t}: ${x.h}px tall`); if (out) await page.waitForTimeout(400); if (out) await page.screenshot({ path: path.join(out, `${String(n).padStart(2, "0")}-${t}.png`) }); };
  const tap = async (sel, t) => { const l = page.locator(sel).first(); if (!(await l.count())) { errors.push(`${t || sel}: nothing to tap`); return false; } await l.click(); await page.waitForTimeout(120); return true; };
  const open = (sheet, o) => ev(([k, v]) => { const U = window.__BL_UI; Object.assign(U.V, { sheet: k }, v); U.render(); }, [sheet, o || {}]);
  const start = (j, prep) => ev(([j, p]) => { const s = window.BL.load(j); s.queue = []; s.pending = null; s.stack = []; if (s.dyn) s.dyn.kids.forEach(k => delete k.unnamed); new Function("s", "BL", p)(s, window.BL); window.__BL_UI.start(s); }, [J(j), prep || ""]);
  // the board: the forecast is there, follows who leads and who goes, and says who is asking
  await start("v1.1.0-0", "for (const c of s.contracts) BL.dressJob(s, c);");
  await open("pick", { pick: "contracts" }); const board = async () => (await page.locator("#sheet [data-jobf]").allInnerTexts()); let b = await board();
  check(b.length && b.every(t => /Likely .* dead · (clears|costs) about/.test(t)), "no forecast: " + b.join(" | ")); await shot("board", 2200);
  // a captain's own page: who taught them, what they remember
  await start("v1.8.32-world-2", `const c = s.companies.find(c => BL.ownCo(c) && c.men > 40); c.captain = Object.assign(BL.newCaptain(s, { skill: 6, bond: 70, traits: 0 }), { name: "Osric Tane", sex: "m", traits: ["steady"], known: ["steady"], battles: 14, since: s.turn - 24, green: 1, learned: { t: "steady", who: "Ada Penn" }, vow: { k: "storm", until: s.turn + 8 }, mem: [{ k: "storm", at: "Redford", d: "Spring, year 9", n: 30 }, { k: "with", at: "the Kess", d: "Summer, year 9", n: 31 }] });
    c.lts = [["Maud Harl", 9], ["Pell Ashby", 2]].map(([name, n]) => Object.assign(BL.newCaptain(s, { skill: 4, bond: 40, traits: 0 }), { name, sex: "f", traits: [], known: [], under: [{ who: "Osric Tane", n }] })); s.gold = 9000; window.__co = c.id;`);
  const id = await ev(() => window.__co); await open("capone", { offCo: id }); await shot("captain"); check(/learned from Ada Penn/.test(await page.locator("#sheet").innerText()), "their history isn't shown");
  // he dies: the scene, the lieutenant who was there, and the roll
  await ev(i => { const U = window.__BL_UI, s = U.S, c = s.companies.find(c => c.id === i), k = c.captain; c.captain = null; c.raise = 1; window.BL.officerFell(s, c, k, "at Redford"); U.V.sheet = null; window.BL._.openEvent(s, s.queue.shift()); U.render(); }, id);
  await shot("fallen", 1700); const pick = page.locator("button", { hasText: "Maud Harl takes it" }); if (await pick.count()) { await pick.first().click(); await page.waitForTimeout(200); await shot("followed", 1700); check((await S()).companies.find(c => c.id === id).captain.name === "Maud Harl", "nobody took command"); await tap('button:has-text("Continue")', "continue"); } else errors.push("the scene didn't open");
  { const k = page.locator("button", { hasText: "Keep the suggested names" }); if (await k.count()) { await k.click(); await page.waitForTimeout(150); } }
  await open("roll"); await shot("roll"); check(/Osric Tane/.test(await page.locator("#sheet").innerText()), "not on the roll");
  await ev(i => { const U = window.__BL_UI, c = U.S.companies.find(c => c.id === i); c.honour = { who: "Osric Tane", at: "Redford", d: "x" }; Object.assign(U.V, { sheet: null, tab: "army" }); U.S.pending = null; U.render(); }, id); await shot("army", 9000);
  console.log(errors.length ? errors.join("\n") : `roster: ${n} screens, no errors`); await br.close(); srv.close(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.log(e.stack); process.exit(1); });
