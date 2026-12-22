/* v5.3.0: people shaped by service.
   A captain is what they've done under you, and who taught them. Officers count the battles they fought and under whom; they
   remember what you asked of them (sent alone against a larger host, over a wall, prisoners killed in front of them, a company bled
   white, and the times you stood there with them). When a captain of weight dies the company doesn't close over the gap: you choose who
   follows, or let the men choose, or leave the saddle empty until they win one for the dead and take the name. A successor who served
   under them carries one habit on; a stranger leads two command worse until the men know them. Old captains ask to stop, and can.
   Those who hired you when you were nobody have names, and one of them comes back.
   Everything told is from the record: nothing here invents a deed, a relative or a death.
   State, all optional: officer.mem [{k,at,d,n}], officer.under [{who,n}], officer.green, officer.learned {t,who}, officer.vow {k,until},
   company.saddle {who,at,until}, company.honour {who,at,d}, s.roll { fell[], done[], hirers[], word, back }. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, cap } = X;
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him";
const bare = n => String(n || "").replace(/^(Ser|Dame) /, ""), first = n => bare(n).split(" ")[0], times = n => n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`, R = s => (s.roll = s.roll || { fell: [], done: [], hirers: [] }), peek = s => s.roll || { fell: [], done: [], hirers: [] };
const warm = (k, n) => { k.bond = clamp((k.bond || 0) + n, 0, 100); }, own = c => B.ownCo(c), hist = k => k.battles || 0;
const spot = n => String(n || "the field").replace(/^The /, "the ").replace(/^at /, "");
const LIM = { mem: 6, fell: 40, done: 20 };

/* ================= what they've done, and under whom ================= */
const ASK = { odds: "sent alone against a larger host", storm: "sent over the wall", sword: "the prisoners", cost: "a third of the company, in one day", with: "you beside them, outnumbered" };
const HARD = ["odds", "storm", "sword", "cost"];
const remember = (s, k, kind, at) => { k.mem = k.mem || []; k.mem.push({ k: kind, at, d: B.date(s), n: s.turn }); while (k.mem.length > LIM.mem) { const i = k.mem.findIndex((m, i) => k.mem.some((o, j) => j > i && o.k === m.k)); k.mem.splice(i < 0 ? 0 : i, 1); } k.asks = k.asks || {}; k.asks[kind] = (k.asks[kind] || 0) + 1; };
B.officerHard = k => HARD.reduce((a, x) => a + ((k.asks || {})[x] || 0), 0);
B.memLine = (m, s) => { const o = s && B.ruledThen(s, m.n), Y = o ? o.name.split(" ")[0] : "You"; return ({ odds: `${Y} sent them alone against a larger host at ${m.at}, ${m.d}.`, storm: `Over the wall at ${m.at}, ${m.d}.`, sword: `The prisoners at ${m.at}, ${m.d}.`, cost: `${cap(m.at)}, ${m.d}: a third of the company in one day.`, with: `${Y} stood with them at ${m.at}, outnumbered, ${m.d}.` })[m.k]; };   // v5.7.0: an heir didn't send anyone
B.underLine = k => { const u = (k.under || []).slice().sort((a, b) => b.n - a.n)[0]; return u ? `${plural(u.n, "battle")} under ${u.who}` : ""; };
B.officerLines = function (k) { const L = []; if (k.horse) L.push(`Rides ${k.horse.name}, from your own stud: half as likely to be killed in a battle.`); if (k.learned) L.push(`${C.CAPTAIN_TRAITS[k.learned.t].name}: learned from ${k.learned.who}.`); const u = B.underLine(k); if (u) L.push(`${u}.`); if (k.green) L.push(`The men don't know ${him(k)} yet: command −${k.green}, one less for every victory.`); if (k.vow) L.push(k.vow.k === "storm" ? "You gave your word: no walls." : "You gave your word: never alone against a larger host."); return L; };
const _cmd = B.cmdOf; B.cmdOf = k => Math.max(1, _cmd(k) - ((k && k.green) || 0));

const _after = B.captainsAfterBattle;
B.captainsAfterBattle = function (s, b) {
  // who stood where before anyone fell
  const was = s.companies.filter(c => c.captain && own(c) && !c.captain.acting).map(c => ({ c, k: c.captain, lts: (c.lts || []).slice(), u: b.you.units.find(u => u.co === c.id && !u.ally) }));
  const saddles = s.companies.filter(c => c.saddle && b.you.units.some(u => u.co === c.id && !u.ally));
  _after.apply(this, arguments); if (b.result === "declined" || b.hollowHost) return;
  const won = b.result === "won", at = spot(C.PLACES[b.place] ? C.PLACES[b.place].name : b.name), start = b.start || {}, bigger = start.them > start.you * 1.15, storm = b.war && b.war.kind === "storm", killed = won && s.orders && s.orders.prisoners === "execute";
  for (const { c, k, lts, u } of was) {
    if (!u) continue; const men = [k, ...lts], lost = u.m0 >= 30 ? 1 - u.men / u.m0 : 0;
    for (const l of lts) { l.battles = hist(l) + 1; l.under = l.under || []; let x = l.under.find(x => x.who === k.name); if (!x) { l.under.push(x = { who: k.name, n: 0 }); if (l.under.length > 3) l.under.shift(); } x.n++; }
    if (won && k.green) { k.green--; if (!k.green) { delete k.green; if (c.captain === k) say(s, `${cap(c.name)} have stopped calling ${k.name} the new captain.`); } }
    for (const o of men) {
      if (storm) remember(s, o, "storm", at); else if (bigger && b.led) remember(s, o, "odds", at); else if (bigger && won && !b.led) { remember(s, o, "with", at); warm(o, 4); }
      if (killed) remember(s, o, "sword", at); if (lost > 0.33) remember(s, o, "cost", at);
      if (o.vow && s.turn <= o.vow.until && (o.vow.k === "storm" ? storm : bigger && b.led)) broke(s, c, o, at);
    }
  }
  for (const c of saddles) if (c.saddle && !c.captain && s.companies.includes(c) && won) honour(s, c, at);
};
function broke(s, c, k, at) {
  delete k.vow; if (c.captain !== k && !(c.lts || []).includes(k)) return;
  if (c.captain === k) { c.captain = null; c.raise = 1; c.vacant = 1; } else c.lts = c.lts.filter(l => l !== k);
  const r = R(s); r.done.push({ name: k.name, sex: k.sex, co: c.name, at, d: B.date(s), n: s.turn, battles: hist(k), how: "word" }); while (r.done.length > LIM.done) r.done.shift();
  say(s, `${k.name} comes to you after ${at}, puts ${his(k)} sash on the table, and doesn't say anything. You'd given your word. ${cap(he(k))}'s gone by dark.`); chron(s, `${k.name} left after ${at}. A promise had been broken.`, true);
}
function honour(s, c, at) {
  const w = c.saddle; delete c.saddle; c.honour = { who: w.who, at, d: B.date(s) }; c.xp += 1;
  say(s, `${cap(c.name)} won ${at} with nobody in ${w.who}'s saddle. They've started calling themselves ${bare(w.who)}'s, and nobody is going to stop them.`); chron(s, `The men of ${c.name} took ${w.who}'s name after ${at}.`, true);
}
B.honourName = c => c.honour ? `${bare(c.honour.who)}'s own` : "";

/* ================= a captain falls ================= */
B.weighty = k => !!k && (hist(k) >= 5 || (k.bond || 0) >= 60);
const heirs = (s, c, who) => (c.lts || []).concat(c.captain && c.captain.fieldUp ? [c.captain] : []).filter(l => !l.held && !B.hurt(s, l)).sort((a, b) => served(b, who) - served(a, who) || B.rankCmp(a, b));
const served = (l, who) => ((l.under || []).find(u => u.who === who) || { n: 0 }).n;
const teachable = (s, l, f) => served(l, f.name) >= 4 ? (f.traits || []).find(t => !["greedy", "proud", "loyal"].includes(t) && !(l.traits || []).includes(t)) : null;
B.officerFell = function (s, c, k, at) {
  if (!own(c) || !B.weighty(k) || k.acting) return;
  const r = R(s), f = { id: (r.next = (r.next || 0) + 1), name: k.name, sex: k.sex, co: c.name, cid: c.id, at: spot(at), d: B.date(s), n: s.turn, battles: hist(k), wins: (k.colours || {}).wins || 0, traits: (k.known || []).slice(), mem: (k.mem || []).slice(-3), since: k.since || 0, how: "fell" }; if (k.horse) f.horse = Object.assign({}, k.horse);
  r.fell.push(f); while (r.fell.length > LIM.fell) r.fell.shift();
  if (s.queue.some(q => /^cap_next:/.test(q))) return; s.queue.push(`cap_next:${f.id}`);
};
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const NX = s => { const r = peek(s), f = r.fell.concat(r.done).find(f => f.id === +(s.evArg || [])[0]), c = f && s.companies.find(c => c.id === f.cid && c.men > 0); return c && own(c) && (!c.captain || c.captain.fieldUp) ? { f, c } : null; };
const post = (s, c, l) => { if (c.captain && c.captain !== l) c.lts = [c.captain].concat(c.lts || []).slice(0, 4); c.lts = (c.lts || []).filter(x => x !== l); delete l.fieldUp; delete l.acting; if (c.captain) { delete c.captain.fieldUp; delete c.captain.acting; } l.since = s.turn; c.captain = l; c.raise = 0; delete c.vacant; delete c.saddle; const f = peek(s).fell.find(f => f.horse && f.cid === c.id); if (f && !l.horse) { l.horse = f.horse; delete f.horse; } };
function follow(s, f, l) { const t = teachable(s, l, f); if (t) { l.traits = (l.traits || []).concat(t); l.known = (l.known || []).concat(t); l.learned = { t, who: f.name }; } else if (served(l, f.name) < 3) l.green = 2; f.next = l.name; return t; }
ev({ id: "cap_next", valid: s => !!NX(s), title: s => { const { f } = NX(s); return f.how === "fell" ? `${f.name} is dead` : `After ${f.name}`; },
  text: s => { const { f, c } = NX(s), m = (f.mem || []).slice(-1)[0], yrs = Math.floor((f.n - f.since) / 4), sm = (f.mem || []).filter(m => m.k !== "with").length;
    return f.how === "fell" ? `${f.name} fell at ${f.at}, after ${plural(f.battles, "battle")}${yrs > 1 ? ` and ${yrs} years at the head of ${c.name}` : ""}.${m && m.at !== f.at ? ` ${B.memLine(m, s).replace(/them\b/, him(f))}` : ""} ${sm > 1 ? `${cap(he(f))} never once brought it up. ` : ""}${f.horse ? `${f.horse.name} came back without ${him(f)}, and won't be led. ` : ""}Tonight ${fmt(c.men)} men are standing about in the wet because nobody has told them to sit down.`
      : `${f.name} has handed in ${his(f)} keys. ${cap(c.name)} need someone to shout at them.${f.named ? ` "${first(f.named)}," ${he(f)} says, on the way out. "If you're asking. You weren't."` : ""}`; },
  choices: s => { const z = NX(s); if (!z) return [{ t: "Not now", go: () => "" }]; const { f, c } = z, L = heirs(s, c, f.name).slice(0, 2), V = ((s.realm && s.realm.standouts) || []).filter(v => !v.held && !B.hurt(s, v)).sort(B.rankCmp)[0];
    return [...L.map(l => { const n = served(l, f.name), t = teachable(s, l, f); return { t: `${l.name} takes it`, hint: `Command ${Math.max(1, (l.skill || 1) - (n >= 3 ? 0 : 2))}. ${n ? `${cap(plural(n, "battle"))} at ${first(f.name)}'s side` : `Never served under ${first(f.name)}`}${t ? `, and leads like ${him(f)}: ${C.CAPTAIN_TRAITS[t].name.toLowerCase()}` : n < 3 ? ". The men will need two victories to get used to it" : ""}.${f.named === l.name ? ` ${first(f.name)}'s own choice.` : ""}`, go: s2 => { const z2 = NX(s2), x = heirs(s2, z2.c, z2.f.name).find(x => x.name === l.name); post(s2, z2.c, x); const t2 = follow(s2, z2.f, x); warm(x, f.named === l.name ? 14 : 8); const over = (z2.c.lts || []).find(o => served(o, f.name) > served(x, f.name)); if (over) warm(over, -8); chron(s2, `${x.name} took ${c.name} after ${f.name}.`);
        return `${x.name} tells them to sit down. ${t2 ? `It's the voice that does it: ${he(x)} says it exactly the way ${first(f.name)} did.` : "They do, after a moment."}${over ? ` ${over.name}, who'd stood there longer, says congratulations and nothing else.` : ""}`; } }; }),
      ...(V ? [{ t: `Send for ${V.name}`, hint: `Command ${V.skill || 1}, and a stranger here: two worse until they've won twice together.`, go: s2 => { const z2 = NX(s2), x = s2.realm.standouts.find(v => v.id === V.id); s2.realm.standouts = s2.realm.standouts.filter(v => v !== x); delete x.back; post(s2, z2.c, x); follow(s2, z2.f, x); warm(x, 6); for (const l of z2.c.lts || []) warm(l, -4); chron(s2, `${x.name} was sent to lead ${c.name} after ${f.name}.`); return `${x.name} arrives with one bag, reads the roll aloud, and gets every name right but one. It's ${first(f.name)}'s. Somebody hadn't crossed it off.`; } }] : []),
      { t: "Let the men choose", hint: `They'll name who they trust, not who's best. Whoever it is, they'll follow from the first day.`, go: s2 => { const z2 = NX(s2), H = heirs(s2, z2.c, z2.f.name); let x = H.sort((a, b) => served(b, f.name) - served(a, f.name) || hist(b) - hist(a))[0]; if (!x) { x = B.newCaptain(s2, { skill: clamp(B.vet(z2.c) + 1, 1, 5), traits: 1, bond: 35 }); x.ranks = 1; } post(s2, z2.c, x); const t2 = follow(s2, z2.f, x); delete x.green; z2.c.xp += 1; chron(s2, `The men of ${c.name} chose ${x.name} to follow ${f.name}.`); return `It takes them as long as it takes to drink a barrel. ${x.name} is pushed forward, looking as if ${he(x)}'d rather be anywhere else. Nobody asks if you agree. (Command ${B.cmdOf(x)}.${t2 ? ` ${C.CAPTAIN_TRAITS[t2].name}, like ${first(f.name)}.` : ""})`; } },
      ...(f.how === "fell" ? [{ t: `Nobody. Leave ${first(f.name)}'s saddle empty`, hint: "No captain until you name one. If they win a battle like that, they take the name for good, and fight harder whenever they're outnumbered.", go: s2 => { const z2 = NX(s2); if (z2.c.captain) { const l = z2.c.captain; delete l.fieldUp; delete l.acting; z2.c.lts = [l].concat(z2.c.lts || []).slice(0, 4); z2.c.captain = null; } z2.c.raise = 1; z2.c.vacant = 1; z2.c.saddle = { who: f.name, at: f.at }; return `The horse goes out in front of ${c.name} the next morning, with nobody on it. The new men ask. The old ones tell them.`; } }]
        : [{ t: "I'll choose later", hint: "The post stays open on the Army tab.", go: s2 => { const z2 = NX(s2); z2.c.raise = 1; z2.c.vacant = 1; return `For a while they shout at each other, and it more or less works.`; } }])]; } });

/* ================= a horse from your own stud ================= */
const NAGS = ["Pepper", "Bishop", "Thursday", "Widow", "Oatmeal", "Magistrate", "Bramble", "Second Helping", "Ash", "Trouble", "Candle", "Old Money", "Kestrel", "Sorrow", "Butter", "Lanterns"];
const riders = s => s.companies.filter(c => own(c) && c.captain && !c.captain.horse && !c.captain.acting && !c.captain.held).sort((a, b) => (b.type === "cavalry") - (a.type === "cavalry") || (b.captain.bond || 0) - (a.captain.bond || 0)).slice(0, 3);
const studs = s => s.realm && s.title >= 4 ? B.direct(s).filter(id => B.hasBuilt(s, id, "stud")) : [];
const _guard = B.swordGuard; B.swordGuard = p => _guard(p) * (p && p.horse ? 0.5 : 1);
ev({ id: "stud_foal", valid: s => studs(s).includes((s.evArg || [])[0]) && !!s.roll && !!s.roll.foal && riders(s).length > 0, title: s => `The stud at ${B._.C.HOLDINGS[s.evArg[0]].name}`,
  text: s => `They've sent you one worth looking at. Four years old, black to the knees, and already on a third groom. The boys call ${s.roll.foal.sex === "f" ? "her" : "him"} ${s.roll.foal.name}. "${s.roll.foal.sex === "f" ? "She" : "He"} doesn't throw people," the stud master says. "${s.roll.foal.sex === "f" ? "She" : "He"} brings them back. It's the only thing ${s.roll.foal.sex === "f" ? "she" : "he"}'s any good at."`,
  choices: s => { const f = s.roll.foal, sw = B.sworn(s).filter(id => !B.quiet(s, s.realm.hold[id].lord)).sort((a, b) => s.realm.hold[a].lord.op - s.realm.hold[b].lord.op)[0], L = sw && s.realm.hold[sw].lord; if (!f) return [{ t: "Not now", go: () => "" }];
    return [...riders(s).map(c => { const k = c.captain; return { t: `${k.name} rides ${f.name}`, hint: `${cap(c.name)}. Half as likely to be killed in a battle, and thinks the world of you (+8).`, go: s2 => { const c2 = s2.companies.find(x => x.id === c.id), k2 = c2 && c2.captain; if (!k2) return "There's nobody there to ride."; k2.horse = { name: f.name, sex: f.sex, n: s2.turn }; warm(k2, 8); delete s2.roll.foal; return `${k2.name} and ${f.name} look at each other for some time. Neither seems impressed. By evening nobody else can get near either of them.`; } }; }),
      ...(L ? [{ t: `A present for ${L.name}`, hint: `Your least contented lord. +12 opinion.`, go: s2 => { s2.realm.hold[sw].lord.op = clamp(s2.realm.hold[sw].lord.op + 12, 0, 100); delete s2.roll.foal; return `${L.name} writes to say ${f.name} is magnificent. ${cap(he(L))} writes again a week later to ask how you get ${f.sex === "f" ? "her" : "him"} to stop.`; } }] : [])]; } });

/* ================= a veteran's word ================= */
const officers = s => s.companies.filter(own).flatMap(c => [c.captain, ...(c.lts || [])].filter(k => k && k.traits && !k.held).map(k => ({ c, k })));
B.officerBy = (s, id) => officers(s).find(o => o.k.id === +id) || null;
const VW = s => B.officerBy(s, (s.evArg || [])[0]), worst = k => ["storm", "odds"].sort((a, b) => ((k.asks || {})[b] || 0) - ((k.asks || {})[a] || 0))[0];
ev({ id: "vet_word", valid: s => { const o = VW(s); return !!o && B.officerHard(o.k) >= 3; }, title: s => `${VW(s).k.name} is counting`,
  text: s => { const { k, c } = VW(s), M = (k.mem || []).filter(m => HARD.includes(m.k)).slice(-3), a = k.asks || {}; return `"${M.map(m => cap(m.at)).filter((x, i, L) => L.indexOf(x) === i).join(". ")}," says ${k.name}, ${hist(k)} battles with ${c.name}. ${cap(he(k))}'s turning a cup around on the table. "${[a.odds && `Alone against more of them, ${times(a.odds)}`, a.storm && `over a wall, ${times(a.storm)}`, a.cost && `a third of my people in a day, ${times(a.cost)}`, a.sword && `and the prisoners, ${times(a.sword)}`].filter(Boolean).map((x, i) => i ? x.replace(/^A/, "a") : cap(x)).join("; ")}. I'm not complaining. I'm counting."`; },
  choices: s => { const z = VW(s); if (!z) return [{ t: "Not now", go: () => "" }]; const { k, c } = z, w = worst(k), cost = Math.max(20, Math.round(c.men * 0.8)), hardy = (k.known || []).some(t => /bold|proud|butcher/.test(t)), at = s2 => VW(s2).k;
    return [{ t: w === "storm" ? `"You won't go over another wall for me."` : `"I won't send you out alone again."`, hint: `A promise, for two years. ${w === "storm" ? "If you send them at a wall before then" : "If you send them against a larger host without you before then"}, ${he(k)} leaves for good. Keep it, and you'll have ${him(k)} for life.`, go: s2 => { const x = at(s2); x.vow = { k: w, until: s2.turn + 8 }; warm(x, 12); return `${cap(he(x))} looks at you long enough to be rude. "All right," ${he(x)} says. "I'll hold you to that. I'm good at counting."`; } },
      { t: `Double pay for the whole company`, hint: `${fmt(cost)} gold.`, req: s2 => s2.gold < cost ? "Not enough gold." : null, go: s2 => { const o = VW(s2); s2.gold -= cost; warm(o.k, 8); for (const l of o.c.lts || []) warm(l, 5); return `"That's for them," ${he(k)} says, and pushes ${his(k)} own share back across the table. "Mine you can owe me."`; } },
      { t: `"I'd ask it again."`, hint: hardy ? "Bold and proud people like to hear it." : "It's true, at least. Not everyone wants the truth.", go: s2 => { const x = at(s2); if ((x.traits || []).some(t => /bold|proud|butcher/.test(t))) { warm(x, 15); return `${cap(he(x))} laughs until ${he(x)} has to put the cup down. "Good. I was afraid you'd say sorry."`; } warm(x, -12); return `"I know," ${he(x)} says. "That's what I was counting."`; } },
      { t: "Sit, and let them talk", hint: "All of it, with the names. It takes the night.", go: s2 => { const x = at(s2); warm(x, 6); x.asks = {}; for (const m of x.mem || []) m.said = 1; return `You learn ${plural(Math.max(3, Math.min(20, hist(x))), "name")} you should have known already. By the end there's grey in the window, and ${he(x)} starts the count again from nothing.`; } }]; } });

/* ================= an old captain asks to stop ================= */
const yard = s => s.realm && s.title >= 4 ? B.direct(s).filter(id => !s.realm.hold[id].trouble && B.hasBuilt(s, id, "barracks") && !s.realm.hold[id].master)[0] || null : null;
const poor = s => s.realm && s.title >= 4 ? B.direct(s).filter(id => id !== B.seatOf(s) && !s.realm.hold[id].reeve && s.realm.hold[id].pros < 45).sort((a, b) => s.realm.hold[a].pros - s.realm.hold[b].pros)[0] || null : null;
const hm = id => C.HOLDINGS[id].name.replace(/^the /, "The ");
B.capRetires = function (s, c, k) { if (!own(c) || !B.weighty(k)) return false; if (k.stay > s.turn || s.queue.some(q => /^cap_(old|next):/.test(q))) return true; s.queue.push(`cap_old:${k.id}`); return true; };
const OLD = s => { const o = VW(s); return o && o.c.captain === o.k ? o : null; };
const rest = (s, how, f) => s2 => { const { c, k } = OLD(s2), r = R(s2), H = (c.lts || []).slice().sort((a, b) => served(b, k.name) - served(a, k.name))[0], e = { id: (r.next = (r.next || 0) + 1), name: k.name, sex: k.sex, co: c.name, cid: c.id, d: B.date(s2), n: s2.turn, since: k.since || 0, battles: hist(k), wins: (k.colours || {}).wins || 0, traits: (k.known || []).slice(), mem: (k.mem || []).slice(-3), how, named: H && served(H, k.name) >= 2 ? H.name : null };
  r.done.push(e); while (r.done.length > LIM.done) r.done.shift(); c.captain = null; c.raise = 1; c.vacant = 1; const t = f(s2, k, c, e); s2.queue.push(`cap_next:${e.id}`); return t; };
ev({ id: "cap_old", valid: s => !!OLD(s), title: s => `${OLD(s).k.name} wants to stop`,
  text: s => { const { k, c } = OLD(s), m = (k.mem || []).slice(-1)[0], a = k.asks || {}; return `${k.name} is ${k.age}. ${cap(plural(hist(k), "battle"))}${(k.colours || {}).wins ? `, ${k.colours.wins} of them won with ${c.name}` : ""}. ${m ? B.memLine(m, s).replace(/\bthem\b/g, him(k)) + " " : ""}"It takes me two tries to get on the horse," ${he(k)} says. "The men pretend to be looking at something else.${B.officerHard(k) >= 4 && !a.with ? ` I never asked you for anything. I'd like that noted, before I do.` : ""}"`; },
  choices: s => { const z = OLD(s); if (!z) return [{ t: "Not now", go: () => "" }]; const { k } = z, y = yard(s), p = poor(s), gold = 40 + hist(k) * 15;
    return [...(y ? [{ t: `The yard at ${hm(y)}`, hint: `The barracks gets a master: everyone you raise from the ranks starts one command better${(k.known || []).some(t => !/greedy|proud|loyal/.test(t)) ? `, and some will be ${C.CAPTAIN_TRAITS[k.known.find(t => !/greedy|proud|loyal/.test(t))].name.toLowerCase()}, like ${him(k)}` : ""}.`, go: rest(s, "yard", (s2, k2) => { s2.realm.hold[y].master = { name: k2.name, sex: k2.sex, age: k2.age, traits: (k2.known || []).filter(t => !/greedy|proud|loyal/.test(t)), battles: hist(k2), since: s2.turn, taught: 0 }; chron(s2, `${k2.name} hung up ${his(k2)} spurs and took the yard at ${hm(y)}.`, true); return `By the end of the week forty boys at ${hm(y)} can't lift their arms, and hate ${him(k2)}, and stand up straighter when ${he(k2)} goes by.`; }) }] : []),
      ...(p ? [{ t: `${hm(p)} needs someone honest`, hint: `Reeve of a poor town. It gets a little richer every season until it can stand.`, go: rest(s, "reeve", (s2, k2) => { s2.realm.hold[p].reeve = { name: k2.name, sex: k2.sex, age: k2.age, since: s2.turn, was: `captain of ${z.c.name}` }; chron(s2, `${k2.name} left the saddle to be reeve of ${hm(p)}.`, true); return `"I can't read," ${he(k2)} says. "Neither can they," you say. ${cap(he(k2))} thinks about it. "I can count, though."`; }) }] : []),
      { t: "A chair by my own fire", hint: `${fmt(gold)} gold, once. ${cap(he(k))}'ll be there for your heir too: at the next succession, if it comes within twelve years, ${he(k)} vouches for them and every officer warms to them (+8).`, req: s2 => s2.gold < gold ? "Not enough gold." : null, go: rest(s, "fire", (s2, k2) => { s2.gold -= gold; chron(s2, `${k2.name} retired to a chair in the hall after ${plural(hist(k2), "battle")}.`, true); return `It's the second-best chair. Within a month nobody else would dream of sitting in it.`; }) },
      { t: "One more year", hint: k.stay ? "You said that last time." : "You need them. They'll do it, because it's you.", go: s2 => { const o = OLD(s2); warm(o.k, o.k.stay ? -20 : -4); o.k.stay = s2.turn + 4; return k.stay ? `${cap(he(k))} nods, and goes, and doesn't quite close the door.` : `"One," says ${k.name}. ${cap(he(k))} holds up a finger, so there can be no mistake later.`; } }]; } });

/* ================= the people who hired you first ================= */
const TRADES = { escort: ["salt", "wool", "wine", "grain", "silver", "spice"] };
const hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const HIRE = { escort: (s, c) => `${(/Guard a (\w+) caravan/.exec(c.name) || [0, "salt"])[1]} merchant`, bandits: s => `reeve of ${B.home(s).town}`, raiders: (s, c) => `alderman of ${(/^Defend (.+) from/.exec(c.name) || [0, B.home(s).town])[1]}` };
B.hirerFor = function (s, c) {   // no dice: the same board always has the same names on it
  if (s.title >= 4 || !HIRE[c.kind]) return null; const key = c.kind === "raiders" ? c.name : c.kind, z = hash(s.seed + key), sex = z % 5 < 2 ? "f" : "m", N = C.NAMES[sex], S = C.MINOR_SURNAMES;
  return { key, name: `${N[(z >>> 3) % N.length]} ${S[(z >>> 9) % S.length]}`, sex, trade: HIRE[c.kind](s, c), kind: c.kind }; };
const hirerOf = (s, c) => { const h = c.hirer; if (!h) return null; const L = R(s).hirers; let x = L.find(x => x.key === h.key); if (!x) { L.push(x = { ...h, jobs: 0, won: 0, paid: 0, first: { job: c.name, at: spot((C.PLACES[c.place] || {}).name), d: B.date(s), n: s.turn, pay: c.pay, men: B.men(s) } }); if (L.length > 8) L.sort((a, b) => b.jobs - a.jobs).length = 8; } return x; };
B.hirerKnown = (s, key) => peek(s).hirers.find(x => x.key === key) || null;
B.dressJob = function (s, c) { const h = B.hirerFor(s, c); if (!h) return; c.hirer = h; const x = B.hirerKnown(s, h.key); if (x && x.won >= 3 && x.won > x.jobs - x.won) { c.pay = Math.round(c.pay * 1.1); c.known = 1; } };
B.jobDone = function (s, c, won) { const x = hirerOf(s, c); if (!x) return; x.jobs++; x.last = s.turn; if (won) { x.won++; x.paid += c.pay; if (x.won === 3) say(s, `${x.name}, ${x.trade}, shakes your hand twice. From now on you're asked for by name, and paid a tenth more.`); } };
B.hirerLine = (s, c) => { const h = c.hirer; if (!h) return ""; const x = B.hirerKnown(s, h.key); return `For ${h.name}, ${h.trade}${x && x.jobs ? ` · ${x.won} of ${x.jobs} done${c.known ? " · pays you a tenth more" : ""}` : ""}`; };
const HB = s => { const x = B.hirerKnown(s, String((s.evArg || [])[0] || "").replace(/_/g, " ")); return x && s.title >= 4 && s.realm ? x : null; };
const market = s => B.direct(s).filter(id => !s.realm.hold[id].trouble && s.realm.hold[id].pros < 90).sort((a, b) => s.realm.hold[b].pros - s.realm.hold[a].pros)[0] || null;
ev({ id: "hirer_back", valid: s => !!HB(s), title: s => HB(s).name,
  text: s => { const x = HB(s), f = x.first, yrs = Math.max(1, Math.round((s.turn - f.n) / 4)); return x.won > x.jobs / 2
    ? `Your steward has turned away an old ${x.sex === "f" ? "woman" : "man"} twice, and now ${he(x)}'s sitting on the steps. It's ${x.name}, once ${x.trade}. ${yrs} years ago ${he(x)} paid you ${fmt(f.pay)} gold${f.men > 1 ? ` and you had ${fmt(f.men)} men to your name` : ""}. "${f.job}," ${he(x)} says, when you come out. "${cap(f.d)}. You looked about twelve." ${cap(he(x))} looks up at the walls. "I tell everyone I found you. Nobody believes me."`
    : `${x.name} was ${x.trade} when you were nobody, and ${he(x)} hired you. "${f.job}," ${he(x)} says. "${cap(f.d)}. ${x.jobs - x.won === 1 ? "You lost" : `You lost ${times(x.jobs - x.won)}`}, and I'd put everything I had on you." ${cap(he(x))} isn't angry. It might be easier if ${he(x)} were.`; },
  choices: s => { const x = HB(s); if (!x) return [{ t: "Not now", go: () => "" }]; const good = x.won > x.jobs / 2, id = market(s), pay = Math.max(50, good ? x.first.pay : x.first.pay * 3), end = f => s2 => { const y = HB(s2); y.back = s2.turn; return f(s2, y); };
    const seat = s.court && B.seatsFor(s).includes("treasurer");
    return [...(good && seat ? [{ t: "I need someone who can count", hint: `${cap(he(x))} waits at court for the ${B.seatName(s, "treasurer")}'s chair: skill 7, and loyal.`, go: end((s2, y) => { const K = s2.court; K.cands.treasurer = [{ id: K.next++, name: y.name, sex: y.sex, age: 58, skill: 7, traits: ["loyal"], known: ["loyal"], op: 75, src: `hired you once, ${y.first.d}`, auth: "ask", since: s2.turn, stolen: 0, audited: -99, seat: "treasurer" }].concat(K.cands.treasurer || []); chron(s2, `${y.name}, who hired me when I was nobody, came to court.`, true); return `"What does it pay?" says ${y.name}. You tell ${him(y)}. "I paid you better than that," ${he(y)} says, and goes to find the ledgers.`; }) }] : []),
      ...(id ? [{ t: `Give ${him(x)} the market at ${hm(id)}`, hint: `${hm(id)} gets a little richer (+8), and everyone hears you remember.`, go: end((s2, y) => { const r = s2.realm.hold[id]; r.pros = clamp(r.pros + 8, 0, 100); s2.renown += 4; if (s2.pop) s2.pop.fav = clamp(s2.pop.fav + 3, 0, 100); chron(s2, `Gave ${y.name}, my first employer, the market at ${hm(id)}.`, true); return `The first stall has a sign on it by midsummer: "By appointment." Under that, smaller: "I found ${B.heroName(s2)}."`; }) }] : []),
      { t: good ? `Pay ${him(x)} back, to the coin` : `Give ${him(x)} back three times what ${he(x)} lost`, hint: `${fmt(pay)} gold.${good ? "" : " It squares it."}`, req: s2 => s2.gold < pay ? "Not enough gold." : null, go: end((s2, y) => { s2.gold -= pay; s2.renown += good ? 2 : 5; if (!good) y.won = y.jobs; return good ? `${cap(he(y))} counts it, on the steps, in front of everybody. Then ${he(y)} hands one coin back. "You were late," ${he(y)} says.` : `"I didn't come for that," says ${y.name}, and takes it, and stands there a while longer. "I came to see if you'd know me."`; }) },
      { t: "I don't remember you", hint: "People will hear that too.", go: end((s2, y) => { s2.renown = Math.max(0, s2.renown - 5); s2.infamy += 1; return `"No," ${he(y)} says. "Well." ${cap(he(y))} goes down the steps one at a time.`; }) }]; } });

// The lord who first gave you land, if he did and he's still alive: a real lord in a real keep
B.firstPatron = function (s) {
  if (!s.realm || s.title < 5 || s.flags.landWon !== "service" || (s.roll && s.roll.patron)) return null; const id = B.start(s).patron, r = s.realm.hold[id], L = r && r.lord; if (!L) return null;
  const e = (s.chronicle || []).find(e => /^Granted .+ by .+ for victory at /.test(e.t)), who = e && /by (.+) for victory/.exec(e.t)[1]; return who && who.split(" ").slice(1).every(w => L.name.includes(w)) && who.split(" ").length > 1 ? { id, L, r, e } : null; };
const pupil = s => s.dyn ? B.kids(s).filter(k => k.alive && !k.out && !k.ward && B.kidAge(s, k) >= 6 && B.kidAge(s, k) < C.ADULT).sort((a, b) => (b.id === s.dyn.heir) - (a.id === s.dyn.heir) || a.born - b.born)[0] || null : null;
ev({ id: "patron_back", valid: s => !!B.firstPatron(s), title: s => `${B.firstPatron(s).L.name} remembers`,
  text: s => { const { L, id, e } = B.firstPatron(s), n = Math.max(1, Math.round((s.turn - (e.n != null ? e.n : s.turn - 40)) / 4)); return `${L.name} of ${hm(id)} has asked for an hour, with nobody else in the room. ${cap(he(L))} brings the old grant with ${him(L)}, ${/^\w+, year/.test(e.d) ? `dated ${e.d.toLowerCase()}` : "with the wax gone brown"}. "${e.t.replace(/ by .+ for/, " to you for")}" ${he(L)} reads. "I thought I was hiring a sword. My steward said you'd be dead in a year." ${cap(he(L))} looks around at the room. "I've kept the steward. I like to remind him."`; },
  choices: s => { const z = B.firstPatron(s); if (!z) return [{ t: "Not now", go: () => "" }]; const k = pupil(s), mine = z.r.liege === "you", up = (s2, n) => { const L = B.firstPatron(s2).L; if (mine) L.op = clamp(L.op + n, 0, 100); return L; }, end = f => s2 => { const t = f(s2); R(s2).patron = s2.turn; return t; };
    return [...(k ? [{ t: "Tell my heir what you told me".replace("my heir", k.id === s.dyn.heir ? "my heir" : first(k.name)), hint: `A winter's lessons for ${first(k.name)}: a year ahead of ${his(k)} studies.`, go: end(s2 => { const x = B.kids(s2).find(x => x.id === k.id); x.eduPts = (x.eduPts || 0) + 4; up(s2, 10); return `${cap(he(z.L))} sits ${first(k.name)} down and starts with the river, and where everyone was standing. By the end ${first(k.name)} is asking what you did wrong. There's quite a list.`; }) }] : []),
      { t: "I wanted to see your face when you walked in", hint: mine ? "He'll think better of you, and ask for nothing for five years.".replace("He", cap(he(z.L))) : "People like a ruler who remembers who came first.", go: end(s2 => { const L = up(s2, 25); if (mine) L.held = Math.max(L.held || 0, s2.turn + 20); else s2.renown += 6; return `"And?" says ${z.L.name}. You tell ${him(z.L)}. ${cap(he(z.L))} laughs so hard the guard looks in.`; }) },
      { t: "You were the first who paid me what you'd promised", hint: "Said in front of the hall. Every lord who serves you hears what you think matters.", go: end(s2 => { up(s2, 12); for (const id of B.sworn(s2)) { const L = s2.realm.hold[id].lord; L.op = clamp(L.op + 3, 0, 100); } chron(s2, `Honoured ${z.L.name}, who gave this house its first land.`, true); return `${cap(he(z.L))} goes red to the ears. Three lords at the lower table are suddenly very busy remembering what they've promised people.`; }) }]; } });

/* ================= the captains and the heir ================= */
B.oldChair = s => peek(s).done.find(d => d.how === "fire" && s.turn - d.n <= 48) || null;
const vets = s => officers(s).filter(o => hist(o.k) >= 5).sort((a, b) => hist(b.k) - hist(a.k)).slice(0, 3);
ev({ id: "roll_call", valid: s => vets(s).length > 0, title: "The captains are in the yard",
  text: s => { const L = vets(s), old = (s.dyn && s.dyn.lastSucc && s.dyn.lastSucc.from) || "The old ruler", F = B.oldChair(s); const used = [], line = k => { const M = (k.mem || []).slice().reverse(), m = M.find(m => !used.some(u => u.k === m.k && u.at === m.at)), x = m || M[0]; if (!x) return ""; if (m) { const n = used.filter(u => u.k === m.k).length; used.push(m); return ({   // v5.7.0: three who remember the same kind of thing don't say it in the same words
          odds: [`${old} sent me out alone at ${m.at}. I came back.`, `Alone for me too, at ${m.at}. I counted them. Then I stopped counting.`, `${cap(m.at)}. Same order. I've still got it, in ${old}'s writing.`],
          storm: [`I went over the wall at ${m.at} because ${old} asked.`, `${cap(m.at)}. I was second up the ladder. You don't ask about the first.`, `My wall was ${m.at}. They've mended it since. I went and looked.`],
          sword: [`${old} had me see to the prisoners at ${m.at}. I still do, some nights.`, `I had the ones at ${m.at}. One of them asked me what day it was.`, `${cap(m.at)}, for me. We don't talk about it. We're not talking about it now.`],
          cost: [`I left a third of my people at ${m.at}.`, `${cap(m.at)}. I read the names out myself, and it took until dark.`, `I'd a full company until ${m.at}.`],
          with: [`${old} stood next to me at ${m.at}. Right next to me.`, `At ${m.at} somebody took my horse, and ${old} gave me another one and didn't say whose.`, `${cap(m.at)}. We were losing, and ${old} was laughing. I never found out what at.`] })[m.k][Math.min(2, n)]; }
      if (used.echo) return "And me."; used.echo = 1; return ({ odds: `The same, at ${x.at}. Alone. The same.`, storm: `Same wall. Same reason.`, sword: `I was there too. I don't talk about it.`, cost: `So did I.`, with: `${cap(x.at)}. I had the other side.` })[x.k]; };
    const W = L.map(({ k }) => ({ k, w: line(k) })), Q = W.filter(x => !x.w).map(x => `${x.k.name}, ${hist(x.k)} battles`), q = Q.length > 1 ? `${Q.slice(0, -1).join("; ")}; and ${Q[Q.length - 1]}` : Q[0];
    return `Nobody sent for them. ${W.filter(x => x.w).map(({ k, w }) => `${k.name}, ${hist(k)} battles: "${w}" `).join("")}${q ? `${q}, ${Q.length > 1 ? "don't say anything, and don't" : "doesn't say anything, and doesn't"} leave. ` : ""}${F ? `From the chair by the fire, ${F.name} has told them you're worth the trouble, and says to go out and talk to them.` : "They're waiting to see what you are."}`; },
  choices: s => { const n = peek(s).fell.length, all = s2 => officers(s2).map(o => o.k); return [
    ...(n ? [{ t: `Read them the names of the dead`, hint: `${n === 1 ? "There's one captain" : `There are ${n} captains`} on the roll. Every officer will think better of you.`, go: s2 => { for (const k of all(s2)) warm(k, 14); const L = peek(s2).fell.slice(-5); return `You read it by torchlight. ${L.map(f => `${f.name}, at ${f.at}.`).join(" ")} Somebody at the back says each name after you, quietly, and then everybody does.`; } }] : []),
    { t: `"Whatever was promised you, I promise you."`, hint: "They warm to you a little. Any word already given to them stands.", go: s2 => { for (const k of all(s2)) warm(k, 7); return `"Nothing was promised," says somebody. There's a laugh, the first one in days, and it isn't unkind.`; } },
    { t: `"Anyone who wants to go home can go."`, hint: "Those who never warmed to your family will. The ones who stay are yours.", go: s2 => { const out = []; for (const { c, k } of officers(s2)) { if ((k.bond || 0) < 18) { out.push(k.name); if (c.captain === k) { c.captain = null; c.raise = 1; c.vacant = 1; } else c.lts = c.lts.filter(l => l !== k); } else warm(k, 20); } return out.length ? `${out.join(" and ")} ${out.length === 1 ? "goes" : "go"}. The rest watch the gate close, and then look at you differently.` : "Nobody moves. You count to ten, to be fair, and nobody moves."; } }]; } });
const _os = B.onSucceed;
B.onSucceed = function (s) { if (_os) _os.apply(this, arguments); const F = B.oldChair(s); if (F) for (const { k } of officers(s)) warm(k, 8); if (vets(s).length && !s.queue.includes("roll_call")) s.queue.push("roll_call"); };

/* ================= what a job really comes to ================= */
// Share of the men sent who die, by how strong they are against the other side. Measured, not guessed: tools/jobsim.js
C.JOB_LOSS = [[0.6, 0.115], [1, 0.077], [1.5, 0.058], [2.4, 0.04], [4.8, 0.021], [9, 0.012]];
const lossAt = r => { const T = C.JOB_LOSS; if (r <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (r <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + (y - x) * (r - a) / (b - a); } return T[T.length - 1][1]; };
B.jobForecast = function (s, c, A) {
  const send = (A && A.send) || {}, cos = Object.keys(send).filter(k => send[k] > 0).map(Number), sent = s.companies.filter(x => cos.includes(x.id)), all = sent.reduce((a, x) => a + x.men, 0), n = cos.reduce((a, k) => a + +send[k], 0); if (!all || !n) return null;
  const lead = A.lead || {}, led = lead.k && lead.k !== "you", o = B.sendOdds(s, c, send, !led, (A && A.champs) || 0), idle = c.kind === "escort" ? 0.6 : 1, mid = lossAt(o.ratio) * n;
  const hire = sent.reduce((a, x) => a + C.UNITS[x.type].hire * x.men, 0) / all, own = sent.filter(x => !x.band && !x.levy).reduce((a, x) => a + x.men, 0) / all, w = o.fight / 100;
  const k = lead.co && lead.co.captain, d = k ? (w * 0.01 + (1 - w) * 0.06) * ((k.known || []).includes("bold") ? 1.5 : 1) * ((k.known || []).includes("cautious") ? 0.5 : 1) * (c.est >= 300 ? 1.4 : 1) * B.swordGuard(k) * idle : 0;
  return { men: o.men, win: o.win, lo: Math.round(mid * 0.6 * (idle < 1 ? 0 : 1)), hi: Math.max(1, Math.round(mid * 1.5)), net: Math.round((c.pay || 0) * (idle < 1 ? 1 - idle * (1 - w) : w) + c.est * idle * w * 0.3 - mid * idle * hire * own), who: k ? first(k.name) : "", risk: d ? `1 in ${Math.max(2, Math.round(1 / d))}` : "" };
};

/* ================= the season ================= */
const quiet = s => !s.queue.some(q => /^(cap_|vet_word|hirer_|patron_back|roll_call|stud_|town_|war_aim|debt_|land_|kept_)/.test(q));
B.serviceSeason = function (s) {
  const r = R(s);
  if (!r.recalled) { r.recalled = 1; for (const e of s.chronicle || []) { const m = /^Captain (.+?) of (.+) fell (?:at|during the fighting at) (.+)\.$/.exec(e.t || ""); if (m && !r.fell.some(f => f.name === m[1] && f.d === e.d)) r.fell.push({ id: (r.next = (r.next || 0) + 1), name: m[1], co: m[2], at: m[3].replace(/^(Clear|Defend|Guard|Hold|Fight) /, x => "the job to " + x.toLowerCase()), d: e.d, n: e.n, how: "fell", old: 1 }); } while (r.fell.length > LIM.fell) r.fell.shift(); }
  for (const { k } of officers(s)) if (k.vow && s.turn > k.vow.until) { delete k.vow; warm(k, 20); if (!(k.traits || []).includes("loyal")) { k.traits = (k.traits || []).concat("loyal"); k.known = (k.known || []).concat("loyal"); } say(s, `Two years, and you kept your word to ${k.name}. ${cap(he(k))} doesn't mention it. ${cap(he(k))} just stops counting.`); k.asks = {}; }
  for (const f of r.fell) if (s.companies.length && !s.companies.some(c => c.id === f.cid)) delete f.cid;
  if (s.realm) for (const id in s.realm.hold) { const h = s.realm.hold[id];
    for (const p of ["reeve", "master"]) { const m = h[p]; if (!m) continue; if (h.liege !== "you" || (p === "master" && !B.hasBuilt(s, id, "barracks"))) { delete h[p]; continue; } if (s.season === 0) { m.age++; if (m.age > 66 && chance(s, 0.12)) { delete h[p]; say(s, `${m.name} died in ${his(m)} sleep at ${hm(id)}. ${p === "reeve" ? "The whole town walked behind." : m.taught ? `${plural(m.taught, "officer")} ${m.taught === 1 ? "was" : "were"} there who'd learned to stand up straight in that yard.` : "The boys in the yard did the drill anyway."}`); chron(s, `${m.name} died at ${hm(id)}.`); } } }
    if (h.reeve && h.pros < 55) h.pros = Math.min(55, h.pros + 1.2); }
  for (const { k } of officers(s)) if (k.horse && s.turn - k.horse.n > 48 && chance(s, 0.08)) { say(s, `${k.horse.name} died in the night, of being old. ${k.name} asked for the morning off.`); delete k.horse; }
  if (!quiet(s)) return;
  { const S = studs(s); if (S.length && s.turn - (r.stud ?? -99) >= 10 && riders(s).length && chance(s, 0.45)) { r.stud = s.turn; const used = officers(s).map(o => o.k.horse && o.k.horse.name), N = NAGS.filter(n => !used.includes(n)); r.foal = { name: N[Math.floor(X.rf(s, 0, N.length - 0.001))] || NAGS[0], sex: chance(s, 0.5) ? "f" : "m" }; s.queue.push(`stud_foal:${S[0]}`); return; } }
  const V = officers(s).filter(o => B.officerHard(o.k) >= 3 && !o.k.vow && (o.k.bond || 0) >= 20).sort((a, b) => B.officerHard(b.k) - B.officerHard(a.k))[0];
  if (V && s.turn - (r.word ?? -99) >= 12 && chance(s, 0.2)) { r.word = s.turn; s.queue.push(`vet_word:${V.k.id}`); return; }
  if (B.firstPatron(s) && chance(s, 0.08)) { s.queue.push("patron_back"); return; }
  if (s.title >= 4 && s.realm && s.turn - (r.back ?? -99) >= 48 && r.hirers.filter(x => x.back).length < 2) { const x = r.hirers.filter(x => !x.back && x.jobs && s.turn - x.last >= 10).sort((a, b) => b.jobs - a.jobs)[0]; if (x && chance(s, 0.1)) { r.back = s.turn; s.queue.push(`hirer_back:${x.key.replace(/ /g, "_")}`); } }
};
const _end = B.realmSeason;
B.realmSeason = function (s) { _end.apply(this, arguments); if (!s.dead) B.serviceSeason(s); };
// a master in the yard: those you raise start better, and some lead the way he did
const _cc = B.captainChoices;
B.captainChoices = function (s, id) { const L = _cc(s, id), h = s.realm && Object.values(s.realm.hold).find(h => h.master && h.liege === "you" && !h.lord); if (h) for (const [i, k] of L.entries()) if (!k.taught) { k.taught = h.master.name; k.skill = Math.min(10, k.skill + 1); const t = h.master.traits[0]; if (t && i === 0 && !k.traits.includes(t)) { k.traits.push(t); k.known.push(t); k.learned = { t, who: h.master.name }; } } return L; };
const _rc = B.raiseCaptain;
B.raiseCaptain = function (s, id, i, lt) { const k = (B.captainChoices(s, id) || [])[i], out = _rc(s, id, i, lt); if (out && k && k.taught && s.realm) { const h = Object.values(s.realm.hold).find(h => h.master && h.master.name === k.taught); if (h) h.master.taught++; } return out; };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
