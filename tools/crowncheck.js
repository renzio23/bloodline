// v6.0.0: what a coronation does to the realm, from the same saves, in any version.
//   node tools/crowncheck.js                     a summary table
//   ROOT=dir node tools/crowncheck.js record F   every house and keep, before and after, into F
//   node tools/crowncheck.js check F             this version against F: money, men and command may not move (exit 1 if they do)
// Two groups: every old save that is a lord or high lord, crowned on the spot; and every old save that already wears the crown, as it loads.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), ROOT = process.env.ROOT || path.join(__dirname, "..");
require(path.join(ROOT, "tools/play.js")); const B = require(path.join(ROOT, "engine.js")), { C } = B._, dir = path.join(__dirname, "../saves");
const [, , what, file] = process.argv, copy = s => JSON.parse(JSON.stringify(s)), H = Object.keys(C.HOUSES), safe = (f, d) => { try { return f(); } catch (e) { return d === undefined ? "ERR " + e.message : d; } };
const load = f => { const s = B.load((/gz$/.test(f) ? zlib.gunzipSync(fs.readFileSync(path.join(dir, f))) : fs.readFileSync(path.join(dir, f))).toString()); s.pending = null; s.queue = []; s.stack = []; s.flow = "act"; return s; };
const kid = s => ({ id: 987654, name: "Test Child", sex: "f", age: 17, born: s.turn - 68, alive: 1, stats: {}, traits: [] });
function look(s) {
  const c = copy(s), I = B.realmIncome(c), M = B.muster(copy(s)), k = kid(s), o = { income: I.gold, food: I.food, garrison: I.wages, dues: B.sworn(c).filter(id => c.realm.hold[id].lord.op >= 25).length,
    banners: M.reduce((a, m) => a + (m.men || 0), 0), answering: Math.round(safe(() => B.callBanners(copy(s), false).units.reduce((a, u) => a + u.men, 0), 0)), units: M.length, direct: B.direct(c).length, sworn: B.sworn(c).length, keeps: {}, houses: {}, voice: {} };
  for (const id in c.realm.hold) { const r = c.realm.hold[id]; o.keeps[id] = [r.liege, r.lord ? r.lord.name : "", r.lord && r.lord.kneeled || "", r.was || "", r.levy]; }
  for (const h of H) { const W = c.realm.houses[h]; if (!W) continue; const kn = B.sworn(c).filter(id => c.realm.hold[id].lord.kneeled === h); o.houses[h] = { out: B.houseHoldings(c, h).length, knelt: kn.length, men: B.houseStrength(c, h), kneltMen: kn.reduce((a, id) => a + c.realm.hold[id].levy, 0), op: Math.round(W.op), war: W.war || 0, belief: safe(() => B.belief(c, h), 0) }; }
  const V = o.voice, only = L => (Array.isArray(L) ? L : []).map(x => typeof x === "string" ? x : x && (x.h || x.house || x.key || x.id) || "").map(x => String(x).replace(/^h:/, "")).filter(x => C.HOUSES[x]);
  V.foster = only(safe(() => B.fosterTargets(copy(s)))); V.trade = only(safe(() => B.routeTargets(copy(s)))); V.arrange = only(safe(() => B.arrangeTargets(copy(s)))); V.betroth = only(safe(() => B.betrothHouses(copy(s), k)));
  V.credit = only(safe(() => B.debtKeys ? B.debtKeys(copy(s)) : [])); V.missions = only(safe(() => B.missionTargets(copy(s), "envoy")));
  V.credit = V.credit.length ? V.credit : H.filter(h => safe(() => !!B.debtor(copy(s), "h:" + h), false));
  // the north: what the houses' belief is worth, and who really comes to a battle
  const g = copy(s); g.dark.come = 1; g.dark.comeAt = g.turn; g.dark.host = 30000; g.dark.broken = 0; g.dark.lost = 0; g.dark.warden = 1; g.nth = g.nth || { b: {}, why: {}, done: {} }; for (const h of H) g.nth.b[h] = h === "garrow" ? 0 : 2;
  o.fight = +(B.nthFight ? B.nthFight(g) : 0).toFixed(3); const A = safe(() => B.gloamAllies(g).units, []); o.field = Array.isArray(A) ? Math.round(A.reduce((a, u) => a + u.men, 0)) : 0; o.fieldHouses = Array.isArray(A) ? A.filter(u => /^House /.test(u.name)).length : 0;
  return o;
}
const out = {}, files = fs.readdirSync(dir).filter(f => /\.json(\.gz)?$/.test(f)).sort();
for (const f of files) { let s; try { s = load(f); } catch (e) { console.log(f, "won't load:", e.message); continue; } if (s.dead || !s.realm || s.title < 4) continue; const n = f.replace(/\.json.*/, "");
  if (s.title >= 6) { out["king " + n] = { after: look(s) }; continue; }
  const before = look(s), c = copy(s); B.becomeKing(c, false); c.queue = []; c.pending = null; out["new " + n] = { before, after: look(c) }; }
if (what === "record") { fs.writeFileSync(file, JSON.stringify(out)); console.log(`recorded ${Object.keys(out).length} realms from ${ROOT}`); }
const med = L => { L = L.slice().sort((a, b) => a - b); return L.length ? L[L.length >> 1] : 0; }, vs = Object.values(out), nw = vs.filter(v => v.before);
const row = (t, f) => console.log(t.padEnd(44), String(med(nw.map(v => f(v.before)))).padStart(8), String(med(nw.map(v => f(v.after)))).padStart(8), String(med(vs.filter(v => !v.before).map(v => f(v.after)))).padStart(8));
if (what !== "check") {
  console.log(`${nw.length} rulers crowned on the spot, ${vs.length - nw.length} who were kings already (medians)\n${"".padEnd(44)}   before    after    kings`);
  row("great houses with land of their own", o => Object.values(o.houses).filter(h => h.out).length); row("great houses that have knelt", o => Object.values(o.houses).filter(h => !h.out && h.knelt).length);
  for (const k of ["foster", "trade", "arrange", "betroth", "credit", "missions"]) row(`houses you can reach: ${k}`, o => o.voice[k].length);
  row("rents and dues", o => o.income); row("banners", o => o.banners); row("banners that come unpaid", o => o.answering); row("how hard the realm fights the Gloam x100", o => Math.round(o.fight * 100)); row("allies in a battle with it", o => o.field); row("of them, great houses by name", o => o.fieldHouses);
  let moved = 0, un = {}, unN = 0; for (const v of nw) for (const id in v.before.keeps) { const a = v.before.keeps[id], b = v.after.keeps[id]; if (a[0] !== b[0]) { moved++; if (!b[2] && !b[3]) { unN++; un[id] = (un[id] || 0) + 1; } } }
  console.log(`keeps that changed hands: ${moved}; with no mark of whose they were: ${unN} ${JSON.stringify(un)}`);
}
if (what === "check") {
  const old = JSON.parse(fs.readFileSync(file)); let bad = 0, n = 0, worst = {}; const say = (k, t) => { bad++; if (bad <= 20) console.log(`${k}: ${t}`); };
  for (const k in old) { const a = old[k].after, b = out[k] && out[k].after; n++; if (!b) { say(k, "missing"); continue; }
    for (const q of ["income", "food", "garrison", "dues", "banners", "answering", "direct", "sworn"]) { const d = a[q] ? (b[q] - a[q]) / a[q] : b[q] - a[q]; if (Math.abs(d) > Math.abs(worst[q] || 0)) worst[q] = +d.toFixed(4); if (a[q] !== b[q]) say(k, `${q} was ${a[q]}, is ${b[q]}`); }
    for (const id in a.keeps) for (const i of [0, 1, 4]) if (a.keeps[id][i] !== b.keeps[id][i]) say(k, `${id} ${["holder", "lord", "", "", "levy"][i]} was ${a.keeps[id][i]}, is ${b.keeps[id][i]}`); }
  console.log(`crowncheck: ${n} realms, ${bad ? bad + " differences" : "money, men and command the same"}${Object.keys(worst).length ? " worst " + JSON.stringify(worst) : ""}`); process.exit(bad ? 1 : 0);
}
