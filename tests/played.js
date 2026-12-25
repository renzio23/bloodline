// v7.8.0 phone test: what playing three lives by hand found, so that it can't come back.
// node tests/played.js   (PLAYED_PORT, SHOTS=dir)
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), ROOT = process.env.ROOT || path.join(__dirname, ".."), PORT = +process.env.PLAYED_PORT || 8697;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split("?")[0] === "/" ? "index.html" : q.url.split("?")[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": /\.js$/.test(f) ? "text/javascript" : /\.html$/.test(f) ? "text/html" : "application/octet-stream" }); r.end(b); }); });
const save = f => zlib.gunzipSync(fs.readFileSync(path.join(ROOT, "saves", f + ".json.gz"))).toString(); let n = 0; const errs = [], ok = (c, t) => { n++; if (!c) errs.push(t); };
(async () => {
  await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" })).newPage();
  p.on("pageerror", e => errs.push("page error: " + e.message)); await p.route(/fonts\./, r => r.abort()); await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__BL_UI);
  const open = (raw, f, a) => p.evaluate(([raw, f, a]) => { const U = window.__BL_UI, BL = window.BL, s = BL.load(raw); s.pending = null; s.queue = []; s.newborns = null; U.start(s); U.V.sheet = null; (0, eval)("(" + f + ")")(U, U.S, BL, a); U.render(); }, [raw, String(f), a]);
  const text = sel => p.locator(sel).first().innerText().catch(() => ""), shot = async k => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `played-${k}.png`) }); };
  const lord = save("v2.1.1-lord-1"), old = save("v3.2.9-lord-2");
  // a baby who isn't in this ruler's family any more opened a page with nothing on it but Continue
  await open(lord, (U, s) => { s.newborns = [999999]; }); ok(await p.locator("#sheet").isHidden(), "a birth nobody can name opened an empty page"); ok(await p.evaluate(() => !window.__BL_UI.S.newborns), "and it stayed in the save");
  // the dots off Home: a new season showed two until you went back to Home
  for (const tab of ["realm", "hero", "army", "chron"]) { await open(lord, (U, s, BL, t) => { s.turn += 1; s.used = null; delete s._caps; U.V.tab = t; }, tab); const d = await p.locator(".nextdock .dots i:not(.u)").count(), r = await p.evaluate(() => { const s = window.__BL_UI.S; window.BL.actions(s); return window.BL.slotsLeft(s); }); ok(d === r && r > 2, `${tab}: ${d} dots for ${r} actions`); }
  // officers are called by their names, not "Ser"
  await open(lord, (U, s) => { U.V.tab = "army"; });
  const chips = await p.evaluate(() => { const s = window.__BL_UI.S, own = s.companies.filter(c => window.BL.ownCo(c)), a = own[0], z = own[1] || a, d = document.createElement("div"); for (const c of own) for (const l of [c.captain].concat(c.lts || [])) if (l) l.name = "Ser " + l.name.replace(/^(Ser|Dame) /, ""); a.lts = [{ name: "Ser Tobin Marsh", skill: 3, traits: [], known: [] }]; const k = a.captain; let h = coRow(s, a, []) + capCtl(s, a) + captainLine(a); a.captain = null; h += coRow(s, a, []) + capCtl(s, a) + capCtl(s, z); a.captain = k; d.innerHTML = h; return [...d.querySelectorAll("button, span")].map(e => e.textContent.trim()); });
  ok(chips.some(x => /Tobin/.test(x)), "no lieutenant on any button: " + chips.slice(0, 6).join(" | ")); ok(!chips.some(x => /\b(Ser|Dame)( captain| \(| cmd|$)/.test(x)), "an officer called only Ser: " + chips.filter(x => /\b(Ser|Dame)( captain| \(| cmd|$)/.test(x)).join(" | "));
  // a night deed has a name
  await open(old, (U, s, BL) => { if (!s.night) return; s.night.plan = { deed: Object.keys(BL._.C.NIGHT_DEEDS)[0], target: null }; }); ok(!/undefined/.test(await text(".nextdock")), "Tonight: undefined"); ok(/Tonight: \w/.test(await text(".nextdock")), "tonight's deed isn't on the button");
  // more suspicion is bad news, and says so in red
  ok(await p.evaluate(() => { const el = document.createElement("div"); el.innerHTML = paintLine("+4 suspicion, -2 infamy, +2 renown"); return [...el.querySelectorAll("b")].map(b => b.className).join() === "neg,pos,pos"; }), "suspicion painted as good news");
  // the banner's colours sit in one row, and nothing said at the bottom is a thin tall box
  await open(save("v1.1.0-1"), (U, s) => { U.V.tab = "home"; }); 
  ok(await p.evaluate(() => { const d = document.createElement("div"); d.className = "swatches"; d.style.width = "330px"; d.innerHTML = '<button class="swatch"></button>'.repeat(8); document.body.append(d); const y = new Set([...d.children].map(e => Math.round(e.getBoundingClientRect().top))).size; d.remove(); return y === 1; }), "colours wrap onto a second row");
  ok(await p.evaluate(() => { const t = document.querySelector(".toast"); if (!t) return true; const was = t.textContent; t.textContent = "Ser Conrad Half-Hand goes back to the ranks, among the veterans who stood out. The post is empty."; const w = t.getBoundingClientRect().width; t.textContent = was; return w > 300; }), "a long message in a narrow box");
  // names at the council table don't sit on the table
  await open(lord, (U, s) => { U.V.tab = "court"; }); await shot("council");
  ok(await p.evaluate(() => { const t = document.querySelector(".ctable ellipse"); if (!t) return true; const e = t.getBoundingClientRect(), cx = e.x + e.width / 2, cy = e.y + e.height / 2; return ![...document.querySelectorAll(".ctable .seat text")].some(x => { const r = x.getBoundingClientRect(); return [[r.left, r.bottom], [r.right, r.bottom], [r.left, r.top], [r.right, r.top]].some(([a, b]) => ((a - cx) / (e.width / 2)) ** 2 + ((b - cy) / (e.height / 2)) ** 2 < .92); }); }), "a name lies across the council table");
  await b.close(); srv.close(); console.log(errs.length ? "ERRORS:\n" + errs.join("\n") : `played: ${n} checks passed`); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.log(e.stack); process.exit(1); });
