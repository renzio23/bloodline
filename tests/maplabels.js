// v7.0.0 phone test (Renzio, 24 Dec 2026): no name on the map sits on another. Every zoom, at 360, 375, 390 and 430 px, with nothing picked, with each
// province picked, and with every keep picked in turn; and close up, where every keep has its name, every keep's name is there.
// PLAYWRIGHT_BROWSERS_PATH=... NODE_PATH=$(npm root -g) node tests/maplabels.js     SAVE=file another save, WIDTH=390 one width, V=1 what it saw
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.join(__dirname, ".."), TY = { ".js": "text/javascript", ".html": "text/html" }, PORT = +(process.env.LABEL_PORT || 8451); let n = 0; const bad = {};
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TY[path.extname(f)] || "application/octet-stream" }); r.end(b); }); }).listen(PORT);
const read = f => { const b = fs.readFileSync(f); return (/gz$/.test(f) ? zlib.gunzipSync(b) : b).toString(); };
const look = async (br, w, file) => {
  const page = await (await br.newContext({ viewport: { width: w, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" })).newPage(); page.on("pageerror", e => { bad["page error " + e.message] = 1; }); await page.route(/fonts\./, r => r.abort()); await page.goto(`http://localhost:${PORT}/`);
  const R = await page.evaluate(j => {
    const s = window.BL.load(j), U = window.__BL_UI, C = window.BLC; s.queue = []; s.pending = null; s.stack = []; s.newborns = null; s.arise = []; U.start(s); s.queue = []; s.pending = null; U.V.sheet = null; U.V.tab = "realm"; U.V.sec = { realm: "map" }; const out = [], seen = {}; let n = 0;
    // a word as it lies: its box, turned with it, a hair inside the letters
    const box = t => { const b = t.getBBox(), m = t.getScreenCTM(), i = b.height * 0.2, P = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; return [P(b.x + 0.2, b.y + i), P(b.x + b.width - 0.2, b.y + i), P(b.x + b.width - 0.2, b.y + b.height - i), P(b.x + 0.2, b.y + b.height - i)]; };
    const cross = (A, B) => { for (const Q of [A, B]) for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4], nx = b[1] - a[1], ny = a[0] - b[0], pr = L => L.map(p => p[0] * nx + p[1] * ny), x = pr(A), y = pr(B); if (Math.max(...x) <= Math.min(...y) || Math.max(...y) <= Math.min(...x)) return false; } return true; };
    const see = (z, what) => { const T = [...document.querySelectorAll("#atlas .over .lab text")].map(t => ({ t: t.textContent, c: t.getAttribute("class") || "", b: box(t) })); n++; const W = [...T.filter(x => x.c === "wa")]; seen[z] = seen[z] || { wa: 0, nm: 0, looks: 0 }; seen[z].looks++; seen[z].wa += W.length; seen[z].nm = Math.max(seen[z].nm, T.filter(x => /^nm/.test(x.c)).length);
      for (let i = 0; i < T.length; i++) for (let k = i + 1; k < T.length; k++) if (T[i].t !== "N" && T[k].t !== "N" && cross(T[i].b, T[k].b)) out.push(`${z}x: ${[T[i].t, T[k].t].sort().join(" / ")} (${what})`);
      if (z >= 4) for (const id in s.realm.hold) { const nm = C.HOLDINGS[id].name.replace(/^the /, ""); if (!T.some(x => x.t === nm)) out.push(`${z}x: ${nm} has no name (${what})`); } };
    const wide = Object.keys(s.realm.hold), P = Object.keys(C.PROVINCES);
    for (const z of window.BLA.ZOOMS) { U.V.atlas = z; for (const lens of ["land", "realm"]) { U.V.lens = lens; U.V.prov = null; U.V.keepId = null; U.render(); see(z, lens); }
      U.V.lens = "land"; for (const p of P) { U.V.prov = p; U.V.keepId = null; U.render(); see(z, p); } for (const id of wide) { U.V.prov = C.HOLDINGS[id].prov; U.V.keepId = id; U.render(); see(z, id + " picked"); } U.V.prov = null; }
    return { out, seen, n }; }, read(file));
  for (const t of R.out) { const k = t.replace(/ \(.*/, ""); (bad[`${w}px ${k}`] = bad[`${w}px ${k}`] || []).push((/\((.*)\)/.exec(t) || [])[1]); } n += R.n; if (process.env.V) console.log(w, JSON.stringify(R.seen)); if (!(R.seen[5].wa / R.seen[5].looks >= 6)) bad[`${w}px close up, the rivers have no names`] = 1; await page.close();
};
(async () => { const br = await chromium.launch(), F = process.env.SAVE ? [process.env.SAVE] : ["v3.2.9-lord-2", "v2.1.1-lord-2"].map(f => path.join(ROOT, `saves/${f}.json.gz`)); for (const f of F) await Promise.all((process.env.WIDTH ? [+process.env.WIDTH] : [360, 375, 390, 430]).map(w => look(br, w, f)));
  await br.close(); srv.close(); const K = Object.keys(bad); for (const k of K) console.log(`FAIL ${k}${Array.isArray(bad[k]) ? `: ${bad[k].length} views, ${bad[k][0]}` : ""}`); console.log(`maplabels: ${n} views, ${K.length} pairs of names on each other`); process.exit(K.length ? 1 : 0); })();
