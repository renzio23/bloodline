// v7.8.0 (Renzio, 26 Dec 2026: "every screen looks like a page from a book"): how many words are in view before anybody scrolls, at 390x844, top bar and buttons
// included. The one counter for tests/words.js and for looking: node tools/words.js [out folder] (ROOT=dir another version, SAVE=file one more save, ONLY=text, W=width, LIST=1 the words)
const path = require("path"), fs = require("fs"), zlib = require("zlib"), http = require("http"); const HERE = path.join(__dirname, "..");
const T = { ".html": "text/html", ".js": "text/javascript", ".webmanifest": "application/json", ".png": "image/png", ".woff2": "font/woff2" };
const serve = root => new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "text/plain" }); r.end(b || ""); }); }).listen(0, () => ok(s)); });
const old = f => zlib.gunzipSync(fs.readFileSync(path.join(HERE, "saves", f + ".json.gz"))).toString();
// runs in the page. "all" is how Renzio's director counts: every word laid out on the first screen, under the bottom bar too. "seen" leaves out what's behind something or folded away
const count = () => { let all = 0; const seen = [], W = innerWidth, H = innerHeight, sheet = document.querySelector("#sheet"), up = sheet && !sheet.hidden, walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const n = walk.currentNode, e = n.parentElement; if (!e || !n.textContent.trim() || e.closest("style,script,noscript") || up && !e.closest("#sheet")) continue; const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); if (!q.width || q.top >= H || q.bottom <= 0) continue; all += n.textContent.trim().split(/\s+/).length;
    const cs = getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0) continue; const re = /\S*[\p{L}\p{N}]\S*/gu; let m;
    while ((m = re.exec(n.textContent))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect(); if (!b.width || b.bottom <= 0 || b.top >= H || b.right <= 0 || b.left >= W) continue; const x = Math.min(W - 1, Math.max(0, b.left + b.width / 2)), y = Math.min(H - 1, Math.max(0, b.top + b.height / 2)), top = document.elementFromPoint(x, y), sv = e.closest("svg"); if (top && !top.contains(e) && !e.contains(top) && !(sv && (sv.contains(top) || top.contains(sv)))) continue; seen.push(m[0]); } }
  return { all, seen }; };
const clean = `s.queue=[];s.pending=null;s.stack=[];s.newborns=null;s.arise=[];s.siege=null;s.stop=null;s.flow="act";delete s.then;`;
const TABS = ["home", "hero", "army", "court", "realm", "chron"];
module.exports = { serve, old, count, clean, TABS };

// the screens: name, view state, code run on the life first (s, V, B), page or pop-up
const SCREENS = [...TABS.map(t => [t, { tab: t }, "", "page"]),
  ["a job", { sheet: "pick", pick: "contracts" }, "", "pop"], ["who goes", { sheet: "pick", pick: "contracts" }, "V.folds=V.folds||{};V.fold=V.fold||{};", "pop"], ["battle", { tab: "home" }, "", "pop"], ["season report", { sheet: "season" }, "for(let i=0;i<2;i++){B.endTurn(s);let g=0;while(s.pending&&g++<30){const p=s.pending;if(p.type==='event'){if(p.result!=null)B.eventContinue(s);else{const c=p.choices.find(c=>c.ok)||p.choices[0];B.choose(s,c.i)}}else s.pending=null}}" + clean, "pop"], ["council", { tab: "court", sheet: "council", seat: "marshal" }, "", "pop"], ["recruit", { sheet: "recruit" }, "", "pop"],
  ["a captain", { sheet: "capone" }, "V.offCo=(s.companies.find(c=>c.captain)||{}).id;", "pop"], ["a Pillar", { sheet: "pillar" }, "V.pid=(s.court&&s.court.wall[0]||{}).id;", "pop"], ["treasury", { sheet: "treasury" }, "", "pop"], ["send a lord", { sheet: "send" }, "", "pop"]];
module.exports = { serve, old, count, clean, TABS, SCREENS };
if (require.main === module) (async () => {
  const { chromium } = require("playwright"), out = process.argv[2], W = +process.env.W || 390, only = process.env.ONLY && new RegExp(process.env.ONLY), srv = await serve(process.env.ROOT || HERE), b = await chromium.launch();
  const LIVES = [["new", ""], ["middle", old("v1.1.0-0")], ["lord", old("v3.2.9-lord-2")]].concat(process.env.SAVE ? [["king", fs.readFileSync(process.env.SAVE, "utf8")]] : []).filter(l => !process.env.LIFE || l[0] === process.env.LIFE), R = {};
  await Promise.all(LIVES.map(async ([who, raw]) => {
    const p = await (await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: out ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: "block" })).newPage(); await p.route(/fonts\./, r => r.abort()); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__BL_UI);
    for (const [name, view, prep, kind] of SCREENS) { if (only && !only.test(name)) continue; const err = await p.evaluate(open, [raw, view, prep, name, clean]).catch(e => String(e).slice(0, 160)); await p.waitForTimeout(out ? 900 : 250); const w = err ? null : await p.evaluate(count); (R[name] = R[name] || {})[who] = err ? "-" : `${w.all}/${w.seen.length}`; if (process.env.LIST && w) console.log(who, name, w.all, w.seen.length, w.seen.join(" ")); if (err && process.env.V) console.log(who, name, err); if (out && !err) await p.screenshot({ path: `${out}/${name.replace(/ /g, "-")}-${who}.png` }); }
  }));
  const L = LIVES.map(l => l[0]); console.log("all/seen".padEnd(16) + L.map(l => l.padStart(8)).join("")); for (const [n] of SCREENS) if (R[n]) console.log(n.padEnd(16) + L.map(l => String(R[n][l]).padStart(8)).join("")); await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
// in the page: open a life on a screen
function open([raw, view, prep, name, clean]) {
  const U = window.__BL_UI, B = window.BL, V = U.V; let s = raw ? B.load(raw) : B.newGame({ seed: 7, name: "Edda", sex: "f", background: "squire", start: "kess" }); const run = c => new Function("s", "V", "B", c)(s, V, B);
  run(clean); U.start(s); s = U.S; run(clean); Object.assign(V, { sheet: null, cres: null, pick: null, night: 0, ptab: {}, sec: {}, cardOpen: {}, wantLedger: 0, tab: "home" });
  if (name === "battle") { const c = (s.contracts || [])[0]; if (!c || !B.men(s)) return "no battle"; B.act(s, "contracts", { id: c.id }); if (!s.pending || s.pending.type !== "battle") return "no battle"; }
  run(prep); if (name === "a captain" && V.offCo == null || name === "a Pillar" && V.pid == null || name === "council" && s.title < 4 || name === "send a lord" && s.title < 4) return "none";
  Object.assign(V, view); U.render(); if (name === "who goes") { const d = document.querySelector('#sheet details[data-k="bd-men"]'); if (d) d.open = true; } window.scrollTo(0, 0); return "";
}
