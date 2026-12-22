// v5.6.0 phone test: the map changes with the world, places in the search, when a life was last backed up, 44 px touch targets, why a repeat stopped
// PLAYWRIGHT_BROWSERS_PATH=... NODE_PATH=$(npm root -g) node tests/worldmap.js
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.join(__dirname, ".."), T = { ".js": "text/javascript", ".html": "text/html" }, errors = [], PORT = 8402; let n = 0;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b); }); }).listen(PORT);
const ok = (t, v, more = "") => { n++; if (!v) errors.push(`${t} ${more}`); };
(async () => {
  const br = await chromium.launch(), page = await (await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block", acceptDownloads: true })).newPage();
  page.on("pageerror", e => errors.push("page error: " + e.message)); await page.route(/fonts\./, r => r.abort());
  await page.goto(`http://localhost:${PORT}/`); await page.waitForTimeout(300);
  const J = f => zlib.gunzipSync(fs.readFileSync(path.join(ROOT, `saves/${f}.json.gz`))).toString(), ev = (f, a) => page.evaluate(f, a);
  const start = (f, prep) => ev(([j, p]) => { const s = window.BL.load(j), U = window.__BL_UI; s.queue = []; s.pending = null; s.stack = []; s.newborns = null; s.arise = []; new Function("s", "BL", "C", p || "")(s, window.BL, window.BLC); U.start(s); s.queue = []; s.pending = null; U.V.sheet = null; U.render(); }, [J(f), prep]);
  const signs = () => ev(() => { const s = window.__BL_UI.S, d = document.createElement("div"); d.innerHTML = window.BLM.realm(s); const at = {}; d.querySelectorAll('g[data-a="keep"]').forEach(g => { at[g.dataset.id] = [...g.querySelectorAll("[data-sign]")].map(x => x.dataset.sign).join(" "); }); return { at, wide: [...d.querySelectorAll('svg > [data-sign]')].map(x => x.dataset.sign), key: window.BLM.signKey(s), bad: /NaN|undefined/.test(d.innerHTML) }; });
  const L = "v2.1.1-lord-2", CLEAN = `for (const r of Object.values(s.realm.hold)) { r.scar = 0; r.build = {}; delete r.work; } s.realm.threats = []; s.siege = null; s.dark.come = 0; s.dark.fallen = []; delete s.nth; for (const h in s.realm.houses) s.realm.houses[h].war = 0;`;
  // nothing happened: a clean map, and nothing said about signs
  await start(L, CLEAN); let m = await signs(); ok("a quiet realm has no marks of war or work", !m.key.some(k => !/ally/.test(k)), m.key.join()); ok("no broken numbers", !m.bad);
  // each thing marks its own place and no other, and the key names only what's there
  await start(L, CLEAN + `const d = BL.direct(s); s.realm.hold.ashford.scar = 0.3; s.realm.hold[d[0]].build = { granary: { left: 2 } }; s.realm.hold[d[1]].work = { k: Object.keys(C.GREAT_WORKS)[0], done: 3 }; s.realm.threats.push({ id: d[2], house: "orrin", men: 900, left: 2 }); window.__d = d; s.nth = { b: {}, why: {}, done: {}, shut: s.turn, light: { st: "left" } }; const h = Object.keys(C.HOUSES).find(h => Object.keys(C.HOLDINGS).some(id => C.HOLDINGS[id].seat && s.realm.hold[id].liege === h)); window.__h = h; window.__seat = Object.keys(C.HOLDINGS).find(id => C.HOLDINGS[id].seat && s.realm.hold[id].liege === h); s.realm.houses[h].war = 1;`);
  m = await signs(); const d = await ev(() => [window.__d, window.__seat]);
  ok("burnt fields", /burnt/.test(m.at.ashford)); ok("masons", /building/.test(m.at[d[0][0]])); ok("a great work", /great/.test(m.at[d[0][1]])); ok("a siege", /smoke/.test(m.at[d[0][2]])); ok("a seat at war", /war/.test(m.at[d[1]]), m.at[d[1]]);
  ok("the pass and the light", m.wide.includes("rocks") && m.wide.includes("light"), m.wide.join()); ok("the key says seven things", m.key.length === 7 || (m.key.length === 8 && m.key.some(k => /ally/.test(k))), m.key.join()); ok("no broken numbers", !m.bad);
  ok("fire is only where it burned", Object.values(m.at).filter(x => /burnt/.test(x)).length === 1);
  await start(L, CLEAN + `const o = Object.keys(s.realm.hold).find(id => s.realm.hold[id].liege !== "you"); window.__o = o; s.realm.hold[o].build = { walls: { left: 2 } };`); m = await signs(); ok("what another house builds isn't given away", !/building/.test(m.at[await ev(() => window.__o)]));
  await start(L, CLEAN + `s.realm.hold.ashford.scar = 0.3;`);
  // rebuilding takes the mark away
  await ev(() => { window.__BL_UI.S.realm.hold.ashford.scar = 0; }); m = await signs(); ok("a mended field loses its mark", !/burnt/.test(m.at.ashford));
  // a keep's own mark never takes the tap from the keep
  await ev(() => { const U = window.__BL_UI; U.V.tab = "realm"; U.V.sec = { realm: "map" }; U.render(); }); ok("the key is on the page", /Drawn on it now/.test(await page.locator("#app, body").first().innerText()));
  ok("marks let taps through", await ev(() => [...document.querySelectorAll("svg.realm-map [data-sign]")].every(g => g.getAttribute("pointer-events") === "none")));
  // touch: pills and "i" buttons answer 22 px from their middle
  const reach = async sel => ev(q => [...document.querySelectorAll(q)].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.top > 60 && r.bottom < 640 && r.left > 24 && r.right < 340; }).slice(0, 4).map(b => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [-21, 21].every(dy => { const e = document.elementFromPoint(x, y + dy); return e && e.closest(q) === b; }); }), sel);
  let r = await reach(".secs button"); ok("section pills are 44 px tall to a finger", r.length && r.every(Boolean), JSON.stringify(r));
  // places in the search
  await ev(() => { const U = window.__BL_UI; U.V.sheet = "find"; U.V.findQ = "redford"; U.render(); }); ok("a keep can be found by name", await page.locator('#findres [data-a="keep"][data-id="redford"]').count() === 1);
  await page.locator('#findres [data-a="keep"][data-id="redford"]').click(); ok("and opens its page", await ev(() => window.__BL_UI.V.sheet) === "keep" || await ev(() => window.__BL_UI.V.keepId) === "redford");
  // when this life was last backed up
  const line = async () => { await ev(() => { const U = window.__BL_UI; U.V.sheet = "saves"; U.render(); }); return page.locator("[data-bkp]").innerText(); };
  ok("never backed up", /never been backed up/.test(await line())); const dl = page.waitForEvent("download"); await page.locator('[data-a="export"]').click(); const file = await (await dl).path(); ok("exported this season", /exported this season/i.test(await line()));
  ok("the file knows it too", JSON.parse(fs.readFileSync(file, "utf8")).bkp || /"bkp"/.test(fs.readFileSync(file, "utf8"))); await ev(() => { window.__BL_UI.S.turn += 5; }); ok("five seasons later", /5 seasons ago/.test(await line()));
  // why a repeated action stopped, and lore from the lock
  await start(L, `s.hero.necro = 99999; s.hero.lore = 1;`); await ev(() => { const U = window.__BL_UI; U.V.tab = "hero"; U.V.sec = { hero: "arts" }; U.render(); }); ok("the lore lock has its road", await page.locator('[data-a="act"][data-id="seek"]').count() >= 1);
  const two = await ev(() => { const s = window.__BL_UI.S, B = window.BL; s.hero.necro = 99999; s.hero.lore = 4; delete s.ar; B.ariseCheck(s); s.ar.nr = 3; s.arise = []; B.ariseCheck(s); s.hero.lore = 5; B.ariseCheck(s); return s.arise.filter(a => a.kind === "necro"); }); ok("two ranks at once are one card, from the first to the last", two.length === 1 && two[0].from === "B" && two[0].to === "S", JSON.stringify(two));
  console.log(errors.length ? errors.join("\n") : `worldmap: ${n} checks passed, no page errors`); await br.close(); srv.close(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.log(e.stack); process.exit(1); });
