/* v7.0.0: how it feels on a slower phone. Opens the game in a phone-sized browser, at full speed and with the processor slowed four times:
   the time to the menu, to each tab, and to the end of a season (five of them, middle one shown), and the longest single hold-up.
   node tools/phonespeed.js [save,save] [JSON out]     ROOT=dir measures another version, RATE=4. A stand-in: nobody has tried a real iPhone. */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), Z = require("zlib");
const R = process.env.ROOT ? path.resolve(process.env.ROOT) : path.join(__dirname, ".."), SV = (process.argv[2] || "v1.8.13-lord-1205,v3.2.9-lord-2").split(","), OUT = process.argv[3], TYPE = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" };
const srv = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); r.end(b); }); });
const mid = L => L.slice().sort((a, b) => a - b)[L.length >> 1];
(async () => {
  await new Promise(k => srv.listen(0, k)); const url = `http://localhost:${srv.address().port}/`, br = await chromium.launch(), out = {};
  for (const rate of [1, +process.env.RATE || 4]) {
    const page = await (await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: "block" })).newPage(); await page.route(/fonts\./, r => r.abort());
    const cdp = await page.context().newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const load = []; for (let i = 0; i < 5; i++) { await page.goto(url); await page.waitForFunction(() => window.__BL_UI && document.querySelector("[data-a]")); load.push(await page.evaluate(() => performance.now())); }
    const o = out["x" + rate] = { load: Math.round(mid(load)), saves: {} };
    for (const n of SV) { const t = Z.gunzipSync(fs.readFileSync(path.join(__dirname, "../saves", n + ".json.gz"))).toString();
      o.saves[n] = await page.evaluate(async t => { const U = window.__BL_UI, BL = window.BL, res = {}, mid = L => L.slice().sort((a, b) => a - b)[L.length >> 1], wait = n => new Promise(k => setTimeout(k, n)); let long = 0; const ob = window.PerformanceObserver && new PerformanceObserver(l => { for (const e of l.getEntries()) long = Math.max(long, e.duration); }); try { ob.observe({ entryTypes: ["longtask"] }); } catch (e) {}
        const calm = () => { const s = U.S; s.pending = null; s.stack = []; s.queue = []; s.flow = "act"; s.siege = null; U.V.sheet = null; }; U.start(BL.load(t)); calm();
        for (const tab of ["home", "hero", "army", "court", "realm", "chron"]) { const L = []; for (let i = 0; i < 5; i++) { U.V.tab = tab; U.V.sheet = null; const a = performance.now(); U.render(); document.body.offsetHeight; L.push(performance.now() - a); await wait(0); } res[tab] = Math.round(mid(L) * 10) / 10; }
        const L = []; for (let i = 0; i < 5; i++) { calm(); const a = performance.now(); BL.endTurn(U.S); L.push(performance.now() - a); await wait(0); } res.season = Math.round(mid(L) * 10) / 10; await wait(600); res.longest = Math.round(long); return res; }, t); }
    await page.context().close(); }
  await br.close(); srv.close(); for (const k in out) { console.log(`${k}: menu in ${out[k].load} ms`); for (const n in out[k].saves) console.log(`   ${n.padEnd(20)} ${Object.entries(out[k].saves[n]).map(([a, b]) => `${a} ${b}`).join(", ")}`); } if (OUT) fs.writeFileSync(OUT, JSON.stringify(out));
})().catch(e => { console.log("FAIL", e.message); process.exit(1); });
