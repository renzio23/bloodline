/* v7.10.3 (Renzio, 26 Dec 2026: "A zealot who's a sworn brother stays"): faith and an oath pulling against each other.
   A Pillar, a husband or wife, or a spymaster who's as close to you as a sworn brother (80 or more) stays when they learn what you are, for
   certain, believer or not. It costs a believer something: a scene of their own, and one thing they ask of you, that your own dead be left in
   blessed ground. You may say no; they stay. Break your word and it hurts them badly. If they ever fall below 50 they struggle with it again,
   and say so to your face a year before anything comes of it. Below 80 nothing changes, except that believers have their own words.
   (No captain can be a zealot, and no captain ever learns the secret, so there's nothing for one to leave over.)
   State, on the person: zeal = { at, how: "told" | "found", word: 1 | 0, broke: n, warn: turn they told you they were struggling }. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, chance, chron, say, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); }, by = id => E.find(e => e.id === id);
const f = p => p.sex === "f", he = p => f(p) ? "she" : "he", his = p => f(p) ? "her" : "his", him = p => f(p) ? "her" : "him", He = p => cap(he(p)), first = p => B.given(p.name);
const CLOSE = 80, LOW = 50, YEAR = 4, HURT = 40;
C.ZEAL = { CLOSE, LOW, YEAR, HURT };
const open = s => !!(s.crown && s.crown.revealed), warm = p => p.bond != null ? p.bond : p.op || 0;
B.zealot = p => !!p && (p.flaw === "zealot" || (p.traits || []).some(t => t === "zealous" || t === "pious"));
B.zealWarm = warm; B.zealSure = p => !!p && warm(p) >= CLOSE;
const bump = (p, n) => { const k = p.bond != null ? "bond" : "op", a = p[k]; p[k] = clamp(a + n, 0, 100); const d = Math.round(p[k] - a); return d ? ` (${d > 0 ? "+" : "−"}${Math.abs(d)} ${k === "op" ? "opinion" : "bond"})` : ""; };
// who could be one: [ref for a scene, person, what they are to you]
const folk = s => { const L = [], K = s.court, p = s.intr && s.intr.spouse; if (K) { for (const w of K.wall) L.push(["wall~" + w.id, w, "Pillar"]); const c = K.seats.spymaster; if (c && !c.companion) L.push(["spy", c, "spymaster"]); } if (p && !p.dead) L.push(["sp", p, f(p) ? "wife" : "husband"]); return L; };
const at = (s, i = 0) => (s.evArg || [])[i], one = (s, ref) => folk(s).find(x => x[0] === ref), who = s => (one(s, at(s)) || [])[1], role = s => (one(s, at(s)) || [])[2];
const here = p => !B.absent(p);
// the believers who stayed, and those of them who have your word
B.zealKept = s => folk(s).filter(x => x[1].zeal && x[1].knows).map(x => x[1]);
B.zealWord = s => B.zealKept(s).filter(p => p.zeal.word);

/* ---------- how sure it is ---------- */
const _po = B.tellPillarOdds; B.tellPillarOdds = (s, w) => B.zealSure(w) ? 1 : _po(s, w);
B.tellMateOdds = (s, p) => B.zealSure(p) ? 1 : clamp(0.2 + p.bond / 100 + (p.traits.includes("dark") ? 0.6 : 0) - (p.traits.includes("pious") ? 0.35 : 0) + s.hero.stats.presence * 0.015, 0.05, 0.97);
B.tellSpyOdds = (s, c) => B.zealSure(c) ? 1 : c.traits.includes("zealous") ? 0 : c.traits.includes("discreet") || c.traits.includes("loyal") || c.op >= 60 ? 0.85 : 0.45;
B.zealOdds = (s, ref) => { const x = one(s, ref); return !x ? 0 : ref === "sp" ? B.tellMateOdds(s, x[1]) : ref === "spy" ? B.tellSpyOdds(s, x[1]) : B.tellPillarOdds(s, x[1]); };
B.tellHim = (s, ref) => { const x = one(s, ref); return x ? him(x[1]) : "them"; };
B.tellWhy = (s, ref) => { const x = one(s, ref); return !x || !s.origin || open(s) || x[1].knows ? "no" : !here(x[1]) ? "away" : s.pending || s.dead ? "busy" : ""; };

/* ---------- the scene ---------- */
const FOUND = {
  Pillar: [(p, saw) => `${p.name} saw ${saw}. It's past midnight when ${he(p)} knocks, and there's chapel dust on ${his(p)} knees.\n\n"I asked what I ought to do," ${he(p)} says. "Nobody answered. So I came to where I stand." And ${he(p)} takes ${his(p)} place at your door, facing out.`,
    (p, saw) => `${p.name} saw ${saw}. The gate sergeant says ${he(p)} rode out at dusk with a letter for the Hierarch, and sat on ${his(p)} horse at the first milestone until the rain stopped.\n\nNow ${he(p)} puts the letter in your fire and watches all of it go. "I swore to the Church first," ${he(p)} says. "I was twelve. I hadn't met you."`,
    (p, saw) => `${p.name} saw ${saw}. ${He(p)} has brought you ${his(p)} prayer book and ${his(p)} sword, and has laid them side by side on your table, very straight.\n\n"I've been trying to put one of them down since Tuesday," ${he(p)} says. After a time ${he(p)} picks up the sword, and then, looking at you, the book as well.`],
  spouse: [p => `${first(p)} has been holding the beads so long that they've marked ${his(p)} palm.\n\n"I followed you," ${he(p)} says. "I know what they'd have me do. I got as far as the pen." ${He(p)} moves over, to leave room. "You're freezing. Come here."`],
  spymaster: [p => `${p.name} has written to the Hierarch every week for years. ${He(p)} shows you this week's. It says that the roads are bad and the harvest's fair.\n\n"That's the first lie I've ever sent him," ${he(p)} says. "It took me four days. It's only six lines."`] };
const TOLD = {
  Pillar: [p => `${p.name} hears all of it standing. Then ${he(p)} asks if ${he(p)} may sit, which ${he(p)} never has.\n\n"If I'd found it for myself, I don't know what I'd have done," ${he(p)} says. "But you told me." ${He(p)} looks at ${his(p)} hands. "I'll answer for it when I'm asked. Not before, and not to them."`,
    p => `${p.name} says a prayer under ${his(p)} breath, all the way to the end. You wait. It's a long one.\n\n"That was for you," ${he(p)} says. "You'll be getting one every morning, so you may as well know." ${He(p)} hasn't let go of ${his(p)} sword, and it takes you a moment to see which way ${he(p)}'s facing: the door.`],
  spouse: [p => `${first(p)} doesn't say anything for so long that the candle needs seeing to. ${He(p)} sees to it.\n\n"I've prayed for you every night since we were married," ${he(p)} says. "I never knew what for." ${He(p)} puts the beads down on your side of the bed. "Well. Now I can be exact."`],
  spymaster: [p => `${p.name} listens with ${his(p)} pen in ${his(p)} hand, and doesn't write any of it down.\n\n"I'd have had it by the spring, you know," ${he(p)} says. "I was close. I'm glad it was you who told me." ${He(p)} wipes the pen. "I'll go to confession as usual. I'll be very dull."`] };
const kindOf = (s, ref) => ref === "sp" ? "spouse" : ref === "spy" ? "spymaster" : "Pillar", hash = t => [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const ASK = p => `"One thing," ${he(p)} says. "Our own dead. They go in blessed ground, with the words said, and they stay there. You don't get them up again."`;
const scene = (s, ref, p, how) => { const L = (how === "told" ? TOLD : FOUND)[kindOf(s, ref)]; return `${L[hash(p.name) % L.length](p, p.sawWhy || "the dead walk")}\n\n${ASK(p)}`; };
// what the two answers do. Told, it sits easier than found out
const answers = (s, ref, how) => { const p = one(s, ref)[1], stay = (s2, word) => { p.knows = 1; p.zeal = { at: s2.turn, how, word: word ? 1 : 0, broke: 0 }; const t = bump(p, (how === "told" ? 4 : -6) + (word ? 4 : -4)); if (B.bookDeed && ref.startsWith("wall")) B.bookDeed(s2, p, how === "told" ? "Was told the truth, and stayed." : "Learned the truth, and stayed."); chron(s2, `${p.name} learned the truth, and stayed.`, true); return t; };
  return [{ t: "Give your word", hint: `None of your own dead raised while ${he(p)}'s with you. Breaking it would hurt ${him(p)} badly.`, go: s2 => `You give it. ${He(p)} nods, as though something heavy had been put down where it could be found again. ${p.name} stays, and ${he(p)}'ll tell nobody.${stay(s2, 1)}` },
    { t: "Tell the truth: you can't promise that", hint: `${He(p)} stays all the same.`, go: s2 => `"No," ${he(p)} says, after a while. "I didn't think you would. Thank you for not saying it." ${p.name} stays, and ${he(p)}'ll tell nobody.${stay(s2, 0)}` }]; };
ev({ id: "zeal_oath", valid: s => { const p = who(s); return !!(p && s.origin && !open(s) && B.zealot(p) && B.zealSure(p) && !p.zeal); }, title: s => `${who(s).name}, and the truth`,
  text: s => scene(s, at(s), who(s), at(s, 1) === "told" ? "told" : "found"), choices: s => answers(s, at(s), at(s, 1) === "told" ? "told" : "found") });

/* ---------- a Pillar who saw ---------- */
const WS = by("wall_secret"), w0 = s => B.wallById(s, +at(s)), sworn = s => { const w = w0(s); return w && B.zealot(w) && B.zealSure(w); };
if (WS) { const t0 = WS.text, c0 = WS.choices;
  WS.text = s => { const w = w0(s); if (sworn(s)) return scene(s, "wall~" + w.id, w, "found"); if (w.bond < LOW || !B.zealot(w)) return t0(s);
    const saw = w.sawWhy || "the dead walk", V = [`${w.name} saw ${saw}. ${He(w)} finds you alone that night. "I've prayed on it," ${he(w)} says. "I've had no answer. I'd like to hear yours before I go looking for somebody else's."`,
      `${w.name} saw ${saw}. ${He(w)} hasn't slept, and ${he(w)} hasn't written to anybody. "I'm fond of you," ${he(w)} says. "That's what's making it so hard."`]; return `${V[w.id % 2]} (${B.wallTier(w.bond)}, ${w.conKnown ? C.CONSCIENCE[w.con].name.toLowerCase() : "conscience unknown"}.)`; };
  WS.choices = s => { const w = w0(s); if (sworn(s)) return answers(s, "wall~" + w.id, "found"); const L = c0(s); if (B.zealot(w)) for (const c of L) if (/honestly/.test(c.t)) c.hint = `${Math.round(_po(s, w) * 100)}%. Presence and your bond.`; return L; }; }

/* ---------- telling them yourself ---------- */
// true if there's a scene to answer; otherwise the words say what happened
const _tp = B.tellPillar; B.tellPillar = function (s, id) { const w = B.wallById(s, id); return w && !w.knows && B.zealot(w) && B.zealSure(w) ? (B.zealTell(s, "wall~" + w.id), "") : _tp.apply(this, arguments); };
B.zealTell = (s, ref) => { const x = one(s, ref); if (!x || B.tellWhy(s, ref) || !B.zealot(x[1]) || !B.zealSure(x[1])) return false; X.openEvent(s, `zeal_oath:${ref}:told`); return !!s.pending; };
const mateNo = (s, p) => { p.bond = clamp(p.bond - 25, 0, 100); if (s.crown) s.crown.church.gift -= 6; return `${p.name} doesn't scream. ${He(p)} just won't share your bed again, and writes long letters home. ${X.gain(s, { suspicion: 12 })}.`; };
B.tellMate = function (s) { if (B.tellWhy(s, "sp")) return ""; const p = s.intr.spouse; if (B.zealTell(s, "sp")) return "";
  if (!chance(s, B.tellMateOdds(s, p))) return mateNo(s, p); p.knows = 1; p.bond = clamp(p.bond + 10, 0, 100); chron(s, `Told ${p.name} the truth.`); return p.traits.includes("dark") ? `${p.name} takes your cold hand. "I've dreamed of them too. All my life." +10 bond.` : `${p.name} is quiet a long time. Then: "Then I'll be your alibi." +10 bond.`; };
B.tellSpy = function (s) { if (B.tellWhy(s, "spy")) return ""; const c = s.court.seats.spymaster; if (B.zealTell(s, "spy")) return ""; return spyTruth(s, c); };
const spyTruth = (s, c) => { const ch = by("spy_knows").choices(s)[0]; return ch.go0(s, X.H); };
const SK = by("spy_knows");
if (SK) { const c0 = SK.choices; SK.choices = s => { const c = s.court.seats.spymaster, L = c0(s), a = L[0], g = a.go, sure = B.zealSure(c), known = B.candTraits(c).includes("zealous");
    a.go0 = g; if (sure) { a.hint = `${He(c)}'ll stay.`; a.go = (s2, h) => { if (B.zealot(c)) { s2.then = "zeal_oath:spy"; return ""; } c.knows = 1; c.op = clamp(c.op + 10, 0, 100); return `${c.name} nods slowly. From now on the reports about you get lost.`; }; }
    else if (known) a.hint = `${He(c)}'d go straight to the Hierarch.`; return L; }; }
const SS = by("spouse_suspects");
if (SS) { const c0 = SS.choices; SS.choices = s => { const p = s.intr.spouse, L = c0(s), a = L[0]; if (B.zealSure(p)) { a.hint = `${He(p)}'ll stay.`; a.go = s2 => { if (B.zealot(p)) { s2.then = "zeal_oath:sp:told"; return ""; } p.knows = 1; p.bond = clamp(p.bond + 10, 0, 100); return p.traits.includes("dark") ? `${p.name} takes your cold hand. "I've dreamed of them too. All my life."` : `${p.name} is quiet a long time. Then: "Then I'll be your alibi."`; }; } return L; }; }

/* ---------- your word, and breaking it ---------- */
const names = L => L.length < 2 ? L.map(first).join("") : `${L.slice(0, -1).map(first).join(", ")} and ${first(L[L.length - 1])}`;
B.breakWord = function (s) { const L = B.zealWord(s); if (!L.length) return ""; let t = "";
  for (const p of L) { p.zeal.word = 0; p.zeal.broke = (p.zeal.broke || 0) + 1; const d = bump(p, -HURT); if (B.bookDeed && p.flaw) B.bookDeed(s, p, "Found an empty grave, and an empty promise."); t += ` ${L.length > 1 && p !== L[0] ? `${first(p)} walks there every morning too.` : `${first(p)} walks round the graves every morning, and knows how the turf ought to lie. ${He(p)} doesn't say anything. ${He(p)} only looks at you.`}${d}`; }
  chron(s, `Broke your word to ${names(L)}.`); return t; };
// the four doors to it: the cold tent, the two graves, the deathbed
for (const id of ["lg_revenant", "grave_great", "grave_mate", "spouse_died", "bed_said"]) { const e = by(id); if (!e) continue; const c0 = e.choices;
  e.choices = s => { const L = c0(s), W = B.zealWord(s); if (W.length) for (const c of L) if (/^(Raise|Ride out and raise) /.test(c.t)) { const g = c.go; c.hint = [c.hint, `Breaks your word to ${names(W)}.`].filter(Boolean).join(" "); c.go = (s2, h, p) => `${g(s2, h, p)}${B.breakWord(s2)}`; } return L; }; }

/* ---------- if it ever wears thin ---------- */
const doubts = s => { const p = who(s); return !!(p && p.zeal && p.knows && !open(s) && warm(p) < LOW && here(p)); };
const gone = (s, p, ref) => { if (ref === "sp") return; if (ref === "spy") s.court.seats.spymaster = null; else { s.court.wall = s.court.wall.filter(x => x !== p); if (B.arrangePosts) B.arrangePosts(s); } };
const askP = (s, p) => clamp(0.25 + warm(p) / 100 + s.hero.stats.presence * 0.02 - (p.zeal.broke ? 0.15 : 0), 0.1, 0.9);
const free = (p, ref) => ref === "sp" ? [] : [{ t: "Let " + him(p) + " go, with your thanks", hint: `${He(p)} leaves you, and keeps your secret.`, go: s2 => { gone(s2, p, ref); chron(s2, `${p.name} left your service for a quiet chapel, and kept your secret.`, true); return `${p.name} rides for a small chapel by the sea, where nobody will ask ${him(p)} anything. ${He(p)} never tells a soul. You get a letter at midwinter, about the roof.`; } }];
ev({ id: "zeal_doubt", valid: s => doubts(s) && who(s).zeal.warn == null, title: s => `${who(s).name} is struggling`,
  text: s => { const p = who(s), y = p.zeal; return `"I said I'd stay, and I haven't told anybody," says ${p.name}. "I want you to hear this from me. ${y.broke ? "You gave me your word, and I've seen the turf." : "It was easier when I knew why I was doing it."} I don't know if I can carry it much longer." ${He(p)} isn't threatening you. ${He(p)} looks tired.`; },
  choices: s => { const p = who(s), ref = at(s); return [{ t: "Ask for a year", hint: `${He(p)}'ll come to you again before ${he(p)} does anything. Get ${him(p)} back to ${LOW} ${p.bond != null ? "bond" : "opinion"} and it's settled.`, go: s2 => { p.zeal.warn = s2.turn; return `"A year, then," ${he(p)} says. "I'll pray on it. I'd do that anyway."`; } }, ...free(p, ref)]; } });
ev({ id: "zeal_choice", valid: s => doubts(s) && who(s).zeal.warn != null && s.turn - who(s).zeal.warn >= YEAR, title: s => `${who(s).name} has had a year`,
  text: s => { const p = who(s); return `It's a year to the week. ${p.name} has put on ${his(p)} good coat for it. "I said I'd come to you first," ${he(p)} says. "Give me a reason, if you've got one."`; },
  choices: s => { const p = who(s), ref = at(s); return [{ t: "Ask " + him(p) + " to stay", hint: `${Math.round(askP(s, p) * 100)}%. If not, ${ref === "sp" ? `${he(p)} writes home` : `${he(p)} leaves, and the Church hears`}.`, go: (s2, h) => { const ok = h.chance(s2, askP(s2, p)); delete p.zeal.warn;
      if (ok) { const k = p.bond != null ? "bond" : "op"; p[k] = Math.max(p[k], LOW + 10); return `You talk until it's light. ${p.name} stands up in the end and holds the door for you, the way ${he(p)} always has. "Ask me again when I'm old," ${he(p)} says.`; }
      if (ref === "sp") { delete p.zeal; return mateNo(s2, p); } gone(s2, p, ref); if (s2.crown) s2.crown.church.gift -= 10; chron(s2, `${p.name} left you for the Church, and told them why.`, true); return `"No," ${he(p)} says. "I'm sorry. I did want there to be one." ${He(p)} rides for Kingsreach in the morning, by the front gate, in daylight. ${h.gain(s2, { suspicion: 25 })}.`; } }, ...free(p, ref)]; } });
const _cs = B.courtSeason; B.courtSeason = function (s) { const r = _cs ? _cs.apply(this, arguments) : undefined;
  if (s.origin) for (const [ref, p] of folk(s)) { const z = p.zeal; if (!z) continue; if (!p.knows) { delete p.zeal; continue; } if (open(s)) { delete z.warn; continue; }
    if (warm(p) >= LOW) { if (z.warn != null) { delete z.warn; say(s, `${p.name} has stopped walking about at night. Whatever ${he(p)} was carrying, ${he(p)}'s decided to keep it.`); } continue; }
    const q = z.warn == null ? "zeal_doubt" : s.turn - z.warn >= YEAR ? "zeal_choice" : ""; if (q && !s.queue.some(x => x === `${q}:${ref}`)) s.queue.push(`${q}:${ref}`); }
  return r; };

/* ---------- on their page ---------- */
// what the button says before you tell them: that they'll stay, or the chance, or that you don't know them well enough to say
B.tellSays = function (s, ref) { const x = one(s, ref); if (!x) return ""; const p = x[1], o = B.zealOdds(s, ref); if (o >= 1) return `${He(p)}'ll stay, and keep it.`;
  const T = p.traits || [], known = ref.startsWith("wall") || (ref === "sp" ? !p.known || T.every(t => p.known.includes(t)) : T.every(t => !C.COUNCIL_TRAITS[t] || !C.COUNCIL_TRAITS[t].hidden || (p.known || []).includes(t)));
  return `${known ? `${Math.round(o * 100)}%.` : `A gamble: you don't know all of ${him(p)} yet.`} If not, ${ref === "sp" ? `${he(p)} writes home about it` : `${he(p)} leaves you, and the Church hears`}.`; };
B.zealLine = (s, p) => { const z = p && p.zeal; if (!z || !p.knows) return ""; if (z.warn != null && !open(s)) return `Struggling with what ${he(p)} knows. ${He(p)}'ll come to you in ${B.dateAt(s, z.warn + YEAR)}.`;
  return `Still prays for you every morning.${z.word ? " Has your word: your own dead stay buried." : z.broke ? " You broke your word." : ""}`; };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
