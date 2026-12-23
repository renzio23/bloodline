// v6.0.0: the lists. node tools/listsim.js [rides]: who wins what at each sword rank, whether the odds shown are the odds, and what it costs you
const B = require("../engine.js"); for (const m of require("../modules.js")) require("../" + m); const X = B._, C = X.C, N = +process.argv[2] || 150;
const fresh = (i, r) => { const s = B.newGame({ seed: 100 + i, name: "Edda", sex: "f", background: "squire", start: "kess" }); s.pending = null; s.queue = []; s.flow = "act"; s.title = 1; s.gold = 500; s.renown = 200; s.hero.age = 24; s.hero.sword = C.SWORD_XP[r]; s.hero.gear = s.hero.gear || {}; s.hero.hp = B.maxHp(s); return s; };
function shownOf(t) { return /reels/.test(t) ? "reel" : /guard|waits|defensive|watching|hunkers|coils|crouches behind|paces|beats its wings/i.test(t) ? "guard" : /heavy|crush|winds|high|rears|rises|lifts|arches|glow|spring|everything/i.test(t) ? "heavy" : "attack"; }
const BEAT = { early: "late", late: "hard", hard: "early" };   // the answer to each plan
const cur = s => s.ty && s.ty.cur, opp = c => { const r = c.br[c.br.length - 1].find(q => q[0] === "you" || q[1] === "you"); return c.field.find(p => p.k === (r[0] === "you" ? r[1] : r[0])); };
// read: 1 believes the tell, 0 guesses, "quick" gets every bout over with
function play(s, how, st) {
  let g = 0; while (s.pending && !s.dead && g++ < 200) { const p = s.pending;
    if (p.type === "fight") { while (!p.over) { const M = B.fightMoves(s).filter(m => m.ok), T = M.filter(x => x.tech), w = T.find(x => x.id === "t_finish") || T.find(x => x.id !== "t_read"); B.fight(s, how === 0 && Math.random() < 0.3 ? "strike" : w ? w.id : { guard: "feint", reel: "strike", attack: "parry", heavy: "parry" }[shownOf(p.tell)]); } B.fightContinue(s); continue; }
    if (p.result != null) { B.eventContinue(s); continue; } if (st.open && p.id !== "ty_pass") { const c2 = cur(s); st.b.push([st.open.q, c2.beat.length > st.open.w0 ? 1 : 0]); st.open = null; } const c = cur(s), ch = re => p.choices.find(x => x.ok && re.test(x.t)); let k;
    if (p.id === "ty_bout") { k = ch(how === "quick" ? /over with/ : /lance|Go out/); const q = +(/(\d+)%/.exec(p.choices.map(x => x.hint).join(" ")) || [0, 0])[1], o = opp(c).name, w0 = c.beat.length; st.open = { q, w0 }; }
    else if (p.id === "ty_pass") { const seen = /dancing|down already|leaning/.test(p.text) ? "early" : /very still|isn't looking|lets the horse/.test(p.text) ? "late" : "hard"; k = how === 0 ? p.choices[Math.floor(Math.random() * 3)] : p.choices[{ early: 0, late: 1, hard: 2 }[BEAT[seen]]]; }
    else if (p.id === "ty_melee") k = ch(/^Go now/) ? /trying not/.test(p.text) ? ch(/^Go now/) : ch(/^Let them/) : ch(/Back to back/) || ch(/edge/);
    else k = p.id === "ty_open" ? ch(/^(Ride|Go in|Fight)$/) : ch(/^Send the horses|^Take the|^Go /) || p.choices[p.choices.length - 1];
    if (p.id === "ty_end" || p.id === "ty_open") st.end = 1; B.choose(s, (k || p.choices.find(x => x.ok)).i);
}
}
const T = [["meadow", 1, "joust"], ["town", 2, "melee"], ["house", 0, "duel"]];
for (const how of [1, 0, "quick"]) { console.log(how === 1 ? "\nReading them" : how ? "\nGetting every bout over with" : "\nGuessing"); for (const [k, se, d] of T) { const row = []; for (let r = 0; r <= 5; r++) { let w = 0, dead = 0, wounds = 0, hp = 0; const st = { b: [] }; for (let i = 0; i < N; i++) { const s = fresh(i, r); s.season = se; if (k === "house") { const L = ["talbrook", "garrow", "caddoc", "orrin", "vael", "aurel", "skarde"]; for (let y = 1; y < 40; y++) { s.year = y; const c = B.listsOn(s); if (c && c.disc === d) break; } } s.used = null; if (!B.act(s, "lists")) throw new Error("no lists " + k + " " + (B.listsOn(s) || {}).why); play(s, how, st); if (s.dead) dead++; w += ((B.listsRec(s, "Edda") || {}).won || 0) ? 1 : 0; wounds += s.hero.wounds || 0; hp += Math.max(0, s.hero.hp) / B.maxHp(s); }
      const m = st.b.length ? st.b.reduce((a, b) => a + b[0], 0) / st.b.length : 0, a = st.b.length ? st.b.reduce((x, b) => x + b[1], 0) / st.b.length * 100 : 0; row.push(`${Math.round(w / N * 100)}%${d === "melee" ? "" : ` (${Math.round(m)}→${Math.round(a)})`} w${(wounds / N).toFixed(1)}${dead ? " †" + dead : ""}`); } console.log(k.padEnd(7), d.padEnd(6), row.join(" | ")); } }
console.log("\nEach cell: how often a hero of that sword rank (0 to 5) wins the day; for bouts, (odds shown → bouts really won); wounds a day; † deaths in " + N);
