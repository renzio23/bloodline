/* v7.8.0 (Renzio: "I beat a legend and they just appeared among my Pillars... so I missed it"): tidings. The handful of things you'd be upset to miss,
   or would remember years later, get a page of their own when they happen. Everyday things stay in the news.
   How: the realm is looked at before and after anything happens (a season ending, a battle, a fight, an answer in a scene), and what's different is a tiding.
   So an old save is never flooded: only what changes while you play counts. Nothing in the rules reads any of this, and no dice are thrown.
   State: s.tell = { q: [{ k, n: turn, bad, t: title, x: what happened, to: what changed, h: arms }], voice: [lines already used by a legend] } */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, cap } = X;
const HN = h => (C.HOUSES[h] || {}).name || "", hm = id => (C.HOLDINGS[id] || C.PLACES[id] || {}).name || "", he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him";
const list = L => L.length < 2 ? L.join("") : `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}`, T = s => s.tell || (s.tell = {}), first = n => B.given(n);
const bare = n => String(n || "").replace(/^(Ser|Dame|Lord|Lady) /, "").split(",")[0], put = (s, m) => { const z = T(s); z.q = (z.q || []).concat({ n: s.turn, ...m }).slice(-8); };
B.tidings = s => (s && s.tell && s.tell.q || []).slice().sort((a, b) => (b.big || 0) - (a.big || 0) || (b.bad || 0) - (a.bad || 0));   // what was asked for first, then the worst news, then the good
B.tidingsSeen = s => { if (s.tell) delete s.tell.q; };

/* ================= beating a legend, or not ================= */
// who they are decides how they sound: how hard, how old, what they want, what they were born to
const kind = (s, l) => { const a = B.legendAge(s, l); return l.con === "ruthless" ? "hard" : l.flaw === "greedy" ? "paid" : a >= 48 ? "old" : a <= 27 ? "young" : l.flaw === "bitter" ? "sour" : /^h:/.test(l.at || "") || l.halloran ? "proud" : l.con === "pragmatic" ? "dry" : "true"; };
const V = {
  swear: {
    hard: [l => `${cap(he(l))} looks at the blood on ${his(l)} glove as if it's somebody else's. "Point me at someone," ${he(l)} says.`, l => `"The last one who beat me died that winter. You seem healthier." ${cap(he(l))} picks up ${his(l)} things and stands behind you.`, l => `${cap(he(l))} doesn't get up until everybody's looking. "Remember this," ${he(l)} tells them, and then ${he(l)} kneels again, on purpose.`],
    paid: [l => `"I had a price," ${he(l)} says, feeling ${his(l)} ribs. "That was it." ${cap(he(l))} asks where ${he(l)}'ll be sleeping, and whether it's near the kitchen.`, l => `${cap(he(l))} sells ${his(l)} horse to the man beside ${him(l)}, there and then, and follows you home on foot. "Yours'll be better," ${he(l)} says.`],
    old: [l => `${cap(he(l))} stays on one knee a while. "I'm not being solemn," ${he(l)} says. "It's stuck." You give ${him(l)} your arm, and ${he(l)} keeps hold of it.`, l => `"I've been waiting thirty years to lose to somebody worth the walk," ${he(l)} says, and hands you ${his(l)} sword to carry. It's heavier than it looked.`, l => `${cap(he(l))} laughs until ${he(l)} has to sit down. Then ${he(l)} sends a boy to fetch ${his(l)} things. There's one bag.`],
    young: [l => `${cap(he(l))}'s grinning, with a split lip. "Again," ${he(l)} says. "Tomorrow. Every day. Can I?"`, l => `"Show me the last one," ${he(l)} says, still on ${his(l)} back in the mud. "The one I didn't see." You do. By then ${he(l)}'s yours.`],
    sour: [l => `"Well," ${he(l)} says, "everybody else I served was worse at it." ${cap(he(l))} doesn't smile, but ${he(l)} doesn't leave.`, l => `${cap(he(l))} looks for the trick in it, and there isn't one. "All right," ${he(l)} says at last, to nobody. "All right, then."`],
    proud: [l => `${cap(he(l))} takes ${his(l)} gauntlets off before ${he(l)} kneels, one finger at a time. "I don't do this," ${he(l)} says. "See that I needn't do it twice."`, l => `Nobody in the crowd has seen ${him(l)} look up at anybody. ${cap(he(l))} does it now, and holds your eye while ${he(l)} says the words.`, l => `"My mother will want to know your name," ${he(l)} says. "She'll want it spelled." Then ${he(l)} puts ${his(l)} sword at your feet.`],
    dry: [l => `"That's that settled," ${he(l)} says, and feels for a loose tooth. ${cap(he(l))}'s already asking your people who feeds the horses.`, l => `${cap(he(l))} thinks it over, on ${his(l)} back, looking at the sky. "I've had worse offers," ${he(l)} says, "from people I beat."`, l => `"I said I'd follow whoever did that," ${he(l)} says. "I'd rather hoped not to have to." ${cap(he(l))} puts ${his(l)} hand out to be pulled up.`],
    true: [l => `${cap(he(l))} gives you ${his(l)} sword the right way round, and waits. You give it back. That's all of it, and the crowd's gone very quiet.`, l => `"I said it in front of people," ${he(l)} says, "so I'll do it in front of people." ${cap(he(l))} does, bareheaded, and nobody coughs.`, l => `${cap(he(l))} asks what you'd have done with the win if you'd lost your temper. You tell ${him(l)}. ${cap(he(l))} nods, and kneels.`] },
  home: {
    hard: [l => `${cap(he(l))} spits, and it's red. "Once is luck," ${he(l)} says. "Come and find me, and we'll see about twice."`, l => `${cap(he(l))} looks you up and down for some time, like a man pricing a horse. "Not yet," ${he(l)} says, and rides off without having ${his(l)} arm seen to.`],
    any: [l => `${cap(he(l))} shakes your hand, and doesn't let go straight away. "Next year, maybe," ${he(l)} says.`] },
  land: {   // they'd swear, and there's nowhere for them to stand yet
    old: [l => `"I'd have followed you," ${he(l)} says, "but to where?" ${cap(he(l))} looks round for your hall, kindly. "Get one. I'll try not to die."`],
    young: [l => `${cap(he(l))}'d come now, tonight, with nothing. Somebody has to tell ${him(l)} you haven't a hall to stand in. "I'll wait," ${he(l)} says.`],
    proud: [l => `"I'll kneel in a hall," ${he(l)} says, looking at your tent, "not in a field." ${cap(he(l))} doesn't say it to be cruel. "Find one, and send for me."`],
    any: [l => `"I said I'd follow whoever beat me," ${he(l)} says, "and I would, if you'd somewhere to be followed to."`, l => `${cap(he(l))} asks where you keep your knights. You haven't any place to keep them. "Well," ${he(l)} says, "when you do."`] },
  lose: {
    hard: [l => `${cap(he(l))} stops with the point at your throat, and thinks about it for longer than you'd like. Then ${he(l)} goes to find some supper.`, l => `"You drop your shoulder," ${he(l)} says, and walks off, and doesn't say which.`],
    paid: [l => `${cap(he(l))} had money on it. ${cap(he(l))} buys you a drink out of what ${he(l)} won.`],
    old: [l => `"You're quicker than I am," ${he(l)} says, helping you up. "I've just seen that one before." ${cap(he(l))}'s breathing harder than you are.`, l => `${cap(he(l))} finds your sword for you in the long grass. "Thirty years," ${he(l)} says. "It's only that."`],
    young: [l => `${cap(he(l))} looks more surprised than you do. "Are you all right?" ${he(l)} says. "I didn't mean the last one."`],
    sour: [l => `${cap(he(l))} doesn't look pleased about it. "Somebody was going to," ${he(l)} says, and helps you up anyway.`],
    proud: [l => `${cap(he(l))} salutes you, properly, as ${he(l)} was taught to. It's worse than if ${he(l)}'d laughed.`, l => `"That was very nearly good," ${he(l)} says. ${cap(he(l))} means it. That's the trouble with it.`],
    dry: [l => `${cap(he(l))} pulls you up by the wrong arm. "Sorry," ${he(l)} says. "Put something cold on that."`, l => `"Don't do the thing with your feet," ${he(l)} says. "The rest's all right."`],
    true: [l => `${cap(he(l))} puts ${his(l)} own cloak round you before anybody can see how badly you're shaking.`, l => `${cap(he(l))} tells the crowd it was closer than it looked. It wasn't. You both know.`] }
};
// never the same line twice while there's another one left
const say1 = (s, what, l) => { const G = V[what], k = kind(s, l), K = G[k] ? k : "any", L = G[K] || G.dry, z = T(s), used = z.voice || [], i0 = ((l.id | 0) + s.turn) % L.length; let i = i0; for (let j = 0; j < L.length; j++) { const q = (i0 + j) % L.length; if (!used.includes(what + K + q)) { i = q; break; } } z.voice = used.filter(x => x !== what + K + i).concat(what + K + i).slice(-30); return L[i](l); };
B.legendWords = (s, what, l) => say1(s, what, l);
const armsOf = l => { const h = /^h:/.test(l.at || "") ? l.at.slice(2) : l.halloran ? "halloran" : null; return h; };
const _ef = X.DONE.eventFight;
X.DONE.eventFight = function (s, r, d, f) {
  const l = d && d.leg && (s.legends || []).find(l => l.id === d.leg); if (!l) return _ef.apply(this, arguments);
  const who = { name: l.name, ep: l.epithet, h: armsOf(l), o: B.legendOrigin ? B.legendOrigin(s, l).who || "" : "" }, ren = s.renown, was = kind(s, l), out = _ef.apply(this, arguments); if (s.dead) return out;
  const w = s.court && s.court.wall.find(w => w.poolId === l.id), wait = !w && s.court && (s.court.wallC || []).find(w => w.poolId === l.id), won = r === "won", up = Math.round(s.renown - ren), i = (s.report || []).map(t => String(t).startsWith(l.name)).lastIndexOf(true), old = i < 0 ? "" : s.report[i];
  const what = !won ? "lose" : w || wait ? "swear" : /If you were a lord/.test(old) ? "land" : "home";
  const why = wait ? B.wallWilling(s, wait) : "", to = !won ? "You can try again next year" : w ? "Now one of your Pillars" : wait ? (s.court.wall.length >= B.wallSeats(s) ? `Sworn to you, and waiting at court: every seat among your Pillars is taken` : `Sworn to you, and waiting at court. ${cap(String(why || "The oath comes next").replace(/\.$/, ""))}`) : what === "land" ? "Only a lord keeps Pillars. Come back with land of your own" : l.con === "ruthless" ? `Beat ${him(l)} again, and ${he(l)}'ll swear` : `${cap(he(l))} respects you, and goes home`;
  const x = say1(s, what, l); if (i >= 0) s.report[i] = `${l.name}, ${l.epithet}${won ? " yields" : " beats you"}. ${x} ${to}. ${up < 0 ? "−" : "+"}${Math.abs(up)} renown.`;   // the news says the same as the page did
  put(s, { k: "legend", big: 1, bad: won ? 0 : 1, t: who.name, ep: who.ep, h: who.h, lid: l.id, x, to, ren: up, end: what === "swear" ? (w ? "sworn" : "waits") : what, v: was });
  return out;
};

/* ================= everything else that's different afterwards ================= */
const snap = s => {
  const R = s.realm, K = s.court, o = { turn: s.turn, who: ((s.dyn || {}).rulers || []).length, title: s.title, ep: s.hero && s.hero.epithet, rev: !!(s.crown && s.crown.revealed), wall: new Map(), caps: new Map(), kids: new Map(), hold: {}, war: {}, ally: {}, blade: {}, seat: {} };
  if (K) { for (const w of K.wall || []) o.wall.set(w.id, { p: w, held: w.held, away: w.away }); for (const k in K.seats || {}) if (K.seats[k]) o.seat[K.seats[k].id != null ? K.seats[k].id : K.seats[k].name] = { p: K.seats[k], k }; }
  for (const c of s.companies || []) if (c.captain) o.caps.set(c.captain.id, { p: c.captain, co: c.name, held: c.captain.held, bond: c.captain.bond || 0 });
  if (s.dyn) for (const k of s.dyn.kids || []) o.kids.set(k.id, { p: k, alive: k.alive, wed: k.married && k.married.name || k.spouse && k.spouse.name, bet: k.betrothed && k.betrothed.name, held: k.held, ward: k.ward, out: k.out });
  if (R) { for (const id in R.hold) o.hold[id] = { l: R.hold[id].liege, n: R.hold[id].lord && R.hold[id].lord.name }; for (const h in R.houses) { o.war[h] = R.houses[h].war ? 1 : 0; o.ally[h] = B.isAlly && B.isAlly(s, h) ? 1 : 0; } }
  for (const b in (s.crown && s.crown.blades) || {}) o.blade[b] = s.crown.blades[b].at; o.fell = ((s.dark && s.dark.fallen) || []).slice(); o.rep = (s.report || []).slice(); o.chr = (s.chronicle || []).length; return o;
};
const DEAD = /\b(died|dies|dead|fell\b|falls|killed|slain|murdered|drown|didn't come back|cut down|buried)/i;
B.tidingsLook = snap; B.tellPage = put;   // v8.0.0: a page of its own for something a rule says matters
const two = t => { const S = String(t || "").replace(/\s*\([^)]*\)/g, "").replace(/ A seat stands empty\./, "").match(/[^.!?]+[.!?]+["']?/g) || [String(t || "")]; let o = ""; for (const x of S.slice(0, 2)) if (!o || (o + x).length < 170) o += x; return o.trim(); };
// what's different, and how it was told. `mode`: end (a season turned), scene, fight, battle. `shown`: the words already on the page in front of you
B.tidingsDiff = (s, a, mode, shown) => {
  if (!s || s.dead || !s.hero || !a) return; const b = snap(s); if (b.who !== a.who) return;   // somebody else rules now: that's a moment of its own
  const same = a.rep.length && a.rep.every((t, i) => s.report[i] === t), news = (same ? s.report.slice(a.rep.length) : s.report.slice()).filter(Boolean), chr = (s.chronicle || []).slice(a.chr).map(c => c.t), seen = String(shown || ""), out = [];
  const line = (re, ...names) => { const hit = L => L.find(t => names.every(n => !n || t.includes(n)) && (!re || re.test(t))); return hit(news) || hit(chr) || ""; }, told = (...n) => n.every(x => x && seen.includes(x)), Q = (s.queue || []).map(q => typeof q === "string" ? q : q && q.id || "").concat(s.pending && s.pending.id ? [`${s.pending.id}:${s.pending.title || ""}`] : []), waits = (re, n) => Q.some(q => re.test(q) && (!n || q.includes(n)));   // a scene that's about to tell it: never told twice
  const add = (k, bad, t, x, to, h, src) => out.push({ k, bad, t, x: two(x), to, h, src });
  // your Pillars. Matched by the whole name: two people can share a first one
  for (const [id, o] of a.wall) { const w = o.p, f = w.name.split(",")[0], now = b.wall.get(id);
    if (!now) { const L = line(null, f), dead = DEAD.test(L); if (told(f) || waits(/^(lg_revenant|bed_night|cap_next|rival_back)/, bare(f))) continue; if (dead) add("pillar", 3, `${f} is dead`, L, "A seat stands empty among your Pillars", null, L); else if (mode !== "scene" && L) add("pillar", 2, `${f} is gone`, L, "A seat stands empty among your Pillars", null, L); }
    else if (now.held && !o.held && !told(f)) { const L = line(/taken|cells|captur|held/i, f); add("taken", 3, `${f} is taken`, L || `${w.name} is in an enemy cell.`, "Pay, or go and get them", null, L); } }
  for (const [id, o] of b.wall) if (!a.wall.has(id) && mode === "end" && !told(o.p.name.split(",")[0])) { const L = line(null, o.p.name.split(",")[0]); add("joined", 0, o.p.name, L || `${o.p.name} takes the oath.`, "Now one of your Pillars", null, L); }
  // your captains: the ones who'd been with you
  for (const [id, o] of a.caps) { const p = o.p, f = p.name, now = b.caps.get(id); if (a.wall.size && [...a.wall.values()].some(w => w.p.capId === id)) continue;
    if (!now && !told(f) && !waits(/^cap_next/) && !waits(/^(lg_revenant|bed_night)/, bare(f))) { const L = line(null, f); if (!L) continue; if (DEAD.test(L)) { if (o.bond >= 60) add("captain", 2, `${p.name} is dead`, L, `${cap(o.co)} needs a captain`, null, L); } else if (mode === "end" && /left|gone|desert|went over|walk|rode (off|away)|won't/i.test(L)) add("captain", 1, `${p.name} is gone`, L, "", null, L); }
    else if (now && now.held && !o.held && !told(f)) { const L = line(/taken|cells|captur/i, f); add("taken", 2, `${p.name} is taken`, L || `${p.name} is in an enemy cell.`, "Pay, or go and get them", null, L); } }
  // your children
  for (const [id, o] of a.kids) { const k = o.p, now = b.kids.get(id); if (!now || !o.alive) continue;
    if (!now.alive && !k.exiled && !told(k.name)) { const L = line(DEAD, k.name) || line(null, k.name); if (L) add("child", 4, `${k.name} is dead`, L, `${cap(he(k))} was ${B.kidAge(s, k)}`, "me", L); }
    else if (now.wed && !o.wed && mode === "end" && !told(k.name)) { const L = line(/marr|wed/i, k.name), h = (k.married || k.spouse || {}).house; add("wed", 0, `${k.name} is married`, L, h && C.HOUSES[h] ? `House ${HN(h)} is family now` : "", h && C.HOUSES[h] ? h : "me", L); }
    else if (!now.bet && o.bet && !now.wed && mode === "end" && !told(k.name)) { const L = line(null, k.name, first(o.bet)); if (L && !/marries|married/.test(L)) add("broken", 1, `No wedding for ${k.name}`, L, "", "me", L); }
    else if (now.held && !o.held && !told(k.name)) { const L = line(null, k.name); add("taken", 4, `${k.name} is taken`, L, "", "me", L); } }
  // land and lords
  const L0 = [], L1 = [], swore = []; for (const id in b.hold) { const o = a.hold[id], n = b.hold[id]; if (!o || o.l === n.l) continue; if (o.l === "you") L0.push(id); else if (n.l === "you") (n.n && n.n === o.n ? swore : L1).push(id); }
  const fell = (b.fell || []).filter(id => !a.fell.includes(id) && L0.includes(id)), lost = L0.filter(id => !fell.includes(id) && !told(hm(id)));
  if (fell.length) { const L = line(null, hm(fell[0])); add("land", 4, `${list(fell.map(hm).slice(0, 3))} ${fell.length > 1 ? "are" : "is"} lost`, L || "The Gloam has it now.", "", null, L); }
  for (const id of lost.slice(0, 1)) { if (waits(/^lord_turned:/, id)) continue; const h = b.hold[id].l, L = line(/\b(fell|falls|lost|took|takes|taken|gone|yours no|broke|turned|betray|back)\b/i, hm(id)); if (L || mode !== "scene") add("land", 4, lost.length > 1 ? `${lost.length} keeps lost` : `${hm(id)} is lost`, L || `${hm(id)} isn't yours any more.`, lost.length > 1 ? list(lost.slice(0, 4).map(hm)) : C.HOUSES[h] ? `House ${HN(h)} holds it` : "", C.HOUSES[h] ? h : null, L); }
  if (mode === "end" || mode === "fight") { for (const id of swore.slice(0, 1)) { if (told(hm(id))) continue; const L = line(null, hm(id)); add("swore", 0, swore.length > 1 ? `${swore.length} lords swear to you` : `${b.hold[id].n} swears to you`, L, swore.length > 1 ? list(swore.slice(0, 4).map(hm)) : `${hm(id)} is yours to call on`, "x:" + id, L); }
    for (const id of L1.slice(0, 1)) { if (told(hm(id))) continue; const L = line(null, hm(id)); if (L) add("won", 0, `${hm(id)} is yours`, L, "", "me", L); } }
  // wars
  const on = Object.keys(b.war).filter(h => b.war[h] && !a.war[h] && !told(HN(h))), off = Object.keys(b.war).filter(h => !b.war[h] && a.war[h] && !told(HN(h)) && B.houseHoldings(s, h).length);
  if (on.length && mode !== "battle") { const L = line(/war|risen|rose|rebel/i, HN(on[0])); if (L || mode === "end") add("war", 3, on.length > 1 ? `War with ${on.length} houses` : `War with House ${HN(on[0])}`, L || `House ${HN(on[0])} is at war with you.`, on.length > 1 ? list(on.map(h => HN(h))) : "", on[0], L); }
  if (off.length && mode === "end") { const L = line(/peace|truce|war|swords|tired|terms/i, HN(off[0])); add("peace", 0, off.length > 1 ? "Peace" : `Peace with House ${HN(off[0])}`, L || "Nobody's coming over the hill this year.", off.length > 1 ? list(off.map(h => `House ${HN(h)}`)) : "", off[0], L); }
  // the named blades
  for (const x in b.blade) { const o = a.blade[x], n = b.blade[x], own = z => z === "you" || /^(pil|cap|kid):/.test(z || ""), nm = B.bladeName(x); if (o === undefined || o === n || !nm || told(nm)) continue;
    if (own(o) && !own(n)) { const L = line(null, nm); if (L || mode === "end") add("blade", 3, `${nm} is gone`, L || `${nm} isn't yours any more.`, "", null, L); } else if (!own(o) && n === "you" && mode !== "scene") { const L = line(null, nm); add("blade", 0, nm, L || `${nm} is yours.`, "In your hands", null, L); } }
  if (b.ep && b.ep !== a.ep && mode !== "scene") { const L = line(null, b.ep); add("name", 0, `They call you ${b.ep}`, L.replace(/^\[SYSTEM\] ?/, "") && `Nobody's sure who said it first. It's in the songs now, and you can't get it out.`, "", "me", L); }
  if (b.title < a.title && b.title >= 1 && !told(C.TITLES[b.title].name)) add("title", 4, `No longer ${C.TITLES[a.title].name}`, line(null, C.TITLES[a.title].name) || "It takes a day for the news to go round, and a week for the bowing to stop.", `You're ${C.TITLES[b.title].name === "King" ? "King" : C.TITLES[b.title].name} now`, "me", "");
  if (mode === "end" && out.length) s.stop = s.stop || "event";   // several seasons at once stop here
  for (const m of out.sort((x, y) => y.bad - x.bad).slice(0, 5)) put(s, m); return out;
};
const wrap = (n, mode, shown) => { const f = B[n]; if (!f) return; B[n] = function (s) { let a = null, was = s && s.pending; try { a = s && !s.dead && s.hero ? snap(s) : null; } catch (e) {} const before = s && s.sys ? s.sys.length : 0, r = f.apply(this, arguments); if (a) try { B.tidingsDiff(s, a, mode, shown ? shown(s, was, r) : ""); } catch (e) { if (typeof console !== "undefined") console.error("Tidings:", e); } return r; }; };
wrap("endTurn", "end", s => s.pending ? `${s.pending.title || ""} ${s.pending.text || ""}` : "");
wrap("choose", "scene", (s, p) => p ? `${p.result || ""} ${p.title || ""}` : ""); wrap("fightContinue", "fight", s => s.pending && s.pending.text || ""); wrap("battleContinue", "battle", s => s.pending && s.pending.text || "");
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
