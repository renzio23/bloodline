// v6.0.0: eight campaigns in pairs: the same realm and the same luck, and one thing done differently beforehand.  node tools/campaigns.js [only] [seeds]
// Decisions about promises are fixed by the campaign; the sim player fights and answers everything else. V=1 prints the war's own record.
const fs = require("fs"), z = require("zlib"), path = require("path"), P = require("./play.js"), B = require("../engine.js"), C = require("../content.js"), X = B._;
process.env.NOGC = "1"; const N = +process.argv[3] || 5;
const seed = n => { let a = n >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const peace = s => { for (const h in s.realm.houses) B.endWar(s.realm.houses[h]); s.gold = Math.max(s.gold, 6000); }, like = (s, op, bel) => { for (const h of B.voices(s)) { s.realm.houses[h].op = op; for (let i = 0; i < 4 && B.belief(s, h) < bel; i++) B.believe(s, h, 1, "set up"); } };
const pick = (s, L) => { const p = s.pending; if (!p || p.type !== "event") return; const ok = p.choices.filter(c => c.ok), c = L.map(r => ok.find(c => r.test(c.t))).find(Boolean) || ok[ok.length - 1]; B.choose(s, c.i); let g = 0; while (s.pending && s.pending.type === "event" && s.pending.result != null && g++ < 5) B.eventContinue(s); };
const table = (s, lead, L) => { s.gc = s.gc || {}; s.gc.sat = s.gc.to = s.turn; s.gc.how = "crown"; X.openEvent(s, "gc_lead"); pick(s, lead); for (const h of B.voices(s)) if (!B.gcTalk(s, h)) pick(s, L); };
const RIDE = [/ to ride with you$/, /instead$/], HOLD = [/ to stand at /, / to ride with you$/], SOFT = [/instead$/, / to ride with you$/];
const K = "v3.2.9-lord-1", HL = "v1.5.0-4", FR = "v1.8.2-19", NP = "v2.1.1-lord-1";
const go = (op, bel, lead, L, x) => s => { peace(s); like(s, op, bel); if (L) table(s, lead, L); Object.assign(s, x); }, bones = s => { s.hollow.skeleton = Math.max(400, s.hollow.skeleton); }, ASK = [/^Ask for|^Keep|^Say/];
const A = [
  [FR, "a friend of the king's, who gives the command away", go(35, 1, [/^Give it/], HOLD), "the same friend, who asks nobody", go(35, 1)],
  [HL, "houses that think it's a story", go(20, 0, ASK, RIDE), "houses that were shown it first", go(20, 2, ASK, RIDE)],
  [NP, "no pact and no powers", go(35, 2, ASK, RIDE), "no pact, and asks nobody", go(35, 2)],
  [K, "everybody knows about the dead: they stand in front", s => { go(30, 2, ASK, HOLD, { t_shown: /^In front/ })(s); bones(s); s.crown.revealed = 1; }, "nobody knows", s => { go(30, 2, ASK, HOLD)(s); bones(s); }],
  [K, "promises kept: he goes himself", go(45, 2, ASK, RIDE), "promises broken: he stays at home", go(45, 2, ASK, RIDE, { t_home: 1 })],
  [K, "the place they were sent to is lost", go(60, 3, ASK, HOLD, { t_lose: 1, t_home: 1 }), "it isn't", go(60, 3, ASK, HOLD, { t_home: 1 })],
  [K, "the ruler dies getting ready, and the heir signs", go(40, 2, ASK, RIDE, { t_die: 1, t_heir: /^Sign/ }), "the heir lets them off", go(40, 2, ASK, RIDE, { t_die: 1, t_heir: /^Let them/ })],
  [HL, "bread, roofs and ships", go(45, 2, ASK, SOFT), "men", go(45, 2, ASK, RIDE)],
];
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : "-"; };
function run(f, set, i) {
  seed(4000 + i * 131); const s = B.load(z.gunzipSync(fs.readFileSync(path.join(__dirname, "../saves", f + ".json.gz"))).toString()); s.pending = null; s.queue = []; s.stack = []; s.flow = "act"; s.siege = null; s.stop = null; s.rng = (s.rng + i * 7919) >>> 0;
  const D = s.dark; if (!D.come) { D.at = s.turn + 3; D.kind = "grey"; } else { D.host = D.host0; D.fallen = []; D.comeAt = s.turn; D.kind = "grey"; } delete D.warden; D.st.battles = D.st.won = 0; D.log = []; const t0 = D.tide || 0; set(s); const m = { shown: s.t_shown, home: s.t_home, lose: s.t_lose, die: s.t_die, heir: s.t_heir }; for (const x of ["t_shown", "t_home", "t_lose", "t_die", "t_heir"]) delete s[x];
  process.env.NORIDE = m.home ? "1" : ""; if (!m.home) delete process.env.NORIDE; const said = (B.gcList(s) || []).length; let worst = 0, came = null, went = new Set(), names = [], end = "still on";
  for (let t = 0; t < 60 && !s.dead; t++) {
    if (m.die && t === 1) { const who = s.hero.name; X.die ? X.die(s, "a fever") : B.onDeath(s, "a fever"); P.resolvePending(s, true); if (s.gc && s.gc.heir) { X.openEvent(s, "gc_heir"); pick(s, [m.heir]); s.queue = s.queue.filter(q => q !== "gc_heir"); } if (s.hero.name === who) return null; }
    if (s.queue.includes("gc_shown") || m.shown && s.gc && !s.gc.shown && B.gloamActive(s) && B.gcList(s).some(p => p.st === "here") && s.flow === "act" && !s.pending) { s.queue = s.queue.filter(q => q !== "gc_shown"); X.openEvent(s, "gc_shown"); pick(s, [m.shown || /river/]); }
    P.life(0, true, 1, s); if (D.come && came == null) came = s.turn; for (const p of B.gcList(s)) if (p.st === "here") went.add(p.h);
    if (m.lose && D.come && B.gcList(s).some(p => p.st === "here" && p.id)) { const id = B.gcList(s).find(p => p.st === "here" && p.id).id; if (!D.fallen.includes(id)) { D.fallen.push(id); (D.fell = D.fell || []).push({ id, liege: s.realm.hold[id].liege }); } m.lose = 0; }
    worst = Math.max(worst, D.fallen.length); if (D.brokeRealm != null) { end = "the realm broke"; break; } if ((D.tide || 0) > t0 || came != null && !D.come) { end = "it broke"; break; }
  }
  if (s.dead && end === "still on") end = "you died";
  const G = (s.gc && s.gc.past || [])[0]; if (process.env.V) { console.log(`    ${end} after ${s.turn - came} seasons, ${D.st.won}/${D.st.battles} battles`); if (G) for (const c of G.came) console.log(`      ${c.who}: ${c.w}`); if (G) for (const c of G.not) console.log(`      not ${c.who}: ${c.w}`); }
  if (process.env.V && s.dead) console.log("    dead:", JSON.stringify(s.dead).slice(0, 200), "age", s.hero.age); return { end, len: s.turn - came, worst, b: D.st.battles, said, went: went.size, dead: !!s.dead };
}
A.forEach((R, k) => { if (process.argv[2] && process.argv[2] !== "all" && !process.argv[2].split(",").includes(String(k))) return;
  for (const [name, fn] of [[R[1], R[2]], [R[3], R[4]]]) { const L = []; for (let i = 0; i < N; i++) { if (process.env.V) console.log(`  ${name} #${i}`); const r = run(R[0], fn, i); if (r) L.push(r); }
    console.log(`${k} ${name.padEnd(52)} promised ${med(L.map(r => r.said))}, came ${med(L.map(r => r.went))} | ${L.filter(r => r.end === "it broke").length}/${L.length} won, median ${med(L.map(r => r.len))} seasons, ${med(L.map(r => r.b))} battles, worst ${med(L.map(r => r.worst))} keeps lost${L.some(r => r.end === "the realm broke") ? `, realm broke ${L.filter(r => r.end === "the realm broke").length}` : ""}${L.some(r => r.end === "you died") ? `, you died with nobody to follow ${L.filter(r => r.end === "you died").length}` : ""}`); } });
