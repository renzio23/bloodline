/* v7.0.0: a ruler who earns well and spends little, because the ordinary bot spends what it has and hides the question.
   node tools/quietsim.js [reigns] [seasons] [first seed]     ROOT=dir measures another version, SPEND=1 lets them use what there is to spend it on (BL.lastWays, if this version has it)
   Lords and crowned heads from the old saves, played on: no wars begun, peace asked for, pay and bread met, people's evenings kept, nothing built that isn't asked for.
   Prints the pile at the end, what a year brings in, and how many years of that the pile is. */
process.env.FOCUS = 1; const path = require("path"), fs = require("fs"), Z = require("zlib"), R = process.env.ROOT ? path.resolve(process.env.ROOT) : path.join(__dirname, "..");
const [N = 8, T = 160, F = 1] = process.argv.slice(2).map(Number); process.argv.length = 2;
const P = require(R + "/tools/play.js"), B = require(R + "/engine.js"), C = B._.C, dir = path.join(__dirname, "../saves");
const seeded = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const FIX = ["v3.2.9-lord-1", "v3.2.9-lord-2", "v2.1.1-lord-1", "v2.1.1-lord-2", "v1.8.32-world-1", "v1.8.13-lord-1205", "v1.8.23-held-1", "v1.5.0-4"], out = []; let err = 0;
const log = console.log; console.log = () => {};
for (let i = 0; i < N; i++) { const name = FIX[i % FIX.length]; Math.random = seeded(F * 1000 + i);
  try { const s = B.load(Z.gunzipSync(fs.readFileSync(path.join(dir, name + ".json.gz"))).toString()); s.rng = ((s.rng || 1) + (F * 97 + i) * 7919) >>> 0; P.resolvePending(s, true); const g0 = s.gold, ys = []; let spent = 0, last = s.gold, t = 0;
    for (; t < T && !s.dead; t++) {
      for (const h of B.atWar(s)) if (s.gold > B.peaceCost(s, h) * 1.5) B.suePeace(s, h);
      if (B.quietSpend && process.env.SPEND) spent += B.quietSpend(s);
      for (const id of B.direct(s)) if (s.realm.hold[id].gar < 200) B.setGarrison(s, id, 200);
      while (B.men(s) && B.troubles(s).length && B.slotsLeft(s) > 0 && !s.pending && s.flow === "act" && B.act(s, "trouble", { id: B.troubles(s)[0] })) P.resolvePending(s, true);
      if (s.flow === "act" && !s.dead) { B.act(s, "rest"); P.resolvePending(s, true); }
      if (s.flow === "act" && !s.dead) B.endTurn(s); P.resolvePending(s, true);
      ys.push(s.gold - last); last = s.gold; }
    const inc = ys.slice(-40).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(40, ys.length)) * 4;
    out.push({ name, title: s.title, t, g0, g: s.gold, inc: B.landIncome ? 0 : 0, yr: inc, spent, net: s.realm && s.title >= 4 && B.realmIncome ? (B.realmIncome(s).gold - (B.realmIncome(s).wages || 0)) * 4 : 0, gen: s.dyn && s.dyn.gen, keeps: B.direct(s).length + B.sworn(s).length, dead: !!s.dead, s }); } catch (e) { err++; log("error", name, e.stack.split("\n").slice(0, 3).join(" ")); } }
console.log = log; const f = n => Math.round(n).toLocaleString("en-US");
for (const o of out) log(`${o.name.padEnd(18)} ${["nobody", "captain", "captain", "captain", "lord", "high lord", "crowned"][o.title].padEnd(9)} ${String(o.t).padStart(4)} seasons, gen ${o.gen}, ${String(o.keeps).padStart(2)} keeps${o.dead ? ", the line ended" : ""}: ${f(o.g0)} to ${f(o.g)} gold, ${o.net > 0 ? `${(o.g / o.net).toFixed(1)} years of what the lands bring (${f(o.net)}), ` : ""}${f(o.yr)} a year lately${o.spent ? `, ${f(o.spent)} spent on what lasts` : ""}`);
const G = out.map(o => o.g).sort((a, b) => a - b); log(`${R.split("/").pop()}: ${out.length} reigns, median pile ${f(G[G.length >> 1] || 0)}, biggest ${f(G[G.length - 1] || 0)}, ${err} errors`);
