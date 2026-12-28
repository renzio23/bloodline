/* v8.2.0 (Renzio's plan, part A5): the four openings. Five chances, one for each rank that's worth something: nobody, Captain, Warlord, Lord, High Lord.
   That they come is certain. What they are isn't, and how they end is up to you. They're put together out of parts (openparts.js): somebody who gives you a chance,
   a trouble that runs all the way through, who your overlord really is, what sort of King it is, and which house needs help on the day when the north does.
   They cost no action. They arrive in the middle of whatever you were doing. When somebody you know is in danger there's always a way to get them out, and it costs
   something; with powers it costs less, and somebody might see.
   At Lord you're in the room when the King has to choose between the north and somewhere else. Either way somebody pays, and it's written down who.
   Old saves keep the past they've got: only the King's choice comes to them, since it needs nobody that you'd have to have met.
   s.opn = { r, tr, p { k, n, sx, a (age then), at, lost, gone }, ov { k, n, id, know }, by (who it began with), did { 1..5: { c, n, y } }, t { rank: turn }, last, w (what you were doing), nb,
   dl { h, kind, n, y, d, king, km, north, said, sent, hold, lost, by, told }, old } */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, cap, chron, say, clamp, fmt, chance, gain } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const O = C.OPENING, hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, pickH = (L, t) => L[(hash(t) >>> 3) % L.length], arg = (s, i = 0) => (s.evArg || [])[i], hm = id => C.HOLDINGS[id].name.replace(/^the /, "The "), HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h;
const P = f => f ? ["she", "her", "her", "She"] : ["he", "him", "his", "He"], gen = s => s.dyn && s.dyn.rulers ? s.dyn.rulers.length - 1 : 0;
const NEED = { 1: 0, 2: 2, 3: 3, 4: 4, 5: 5 }, Z = s => s.opn || {}, parts = s => O[Z(s).r] || null, trouble = s => (parts(s) || { tr: {} }).tr[Z(s).tr] || null;

/* ================= who's in it ================= */
// v9.0.0 (O5): the troubles this phone has had in this region, oldest first (the interface keeps the list; the rules never do). The ones it hasn't come first
B.openSeen = {}; const freshTr = (r, L) => { const S = (B.openSeen || {})[r] || [], last = t => S.lastIndexOf(t), m = Math.min(...L.map(last)); return L.filter(t => last(t) === m); };
const _ng = B.newGame; B.newGame = function () {
  const s = _ng.apply(this, arguments), r = s.start || "kess", R = O[r]; if (!R) return s; const sd = `${s.seed || 0}|${s.hero.name}|`, tr = pickH(freshTr(r, Object.keys(R.tr)), sd + "tr"), pk = pickH(Object.keys(R.ppl), sd + "ppl"), ok = pickH(Object.keys(R.lords), sd + "lord"), q = R.ppl[pk], id = B.start(s).patron, L = s.realm && s.realm.hold[id] && s.realm.hold[id].lord;
  s.opn = { r, tr, p: { k: pk, n: q.n, sx: q.sx, a: q.a }, ov: L ? { k: ok, n: L.name, id, know: 0 } : null, by: 0, did: {}, t: {}, last: s.turn, nb: 0 }; return s;
};
const lordIs = s => { const o = Z(s).ov, r = o && s.realm && s.realm.hold[o.id]; return r && r.lord && r.lord.name === o.n ? r.lord : null; }, atWar = (s, h) => !!(C.HOUSES[h] && s.realm && s.realm.houses[h] && s.realm.houses[h].war);
const lordNow = s => { const L = lordIs(s); return L && !atWar(s, s.realm.hold[Z(s).ov.id].liege) ? L : null; };   // he doesn't write to somebody he's at war with
B.openFriend = s => { const z = Z(s), p = z.p; return p && z.did[1] && !p.lost && !p.gone ? { name: p.n, sex: p.sx, what: O[z.r].ppl[p.k].what, age: p.a + Math.floor((s.turn - p.at) / 4) } : null; };
B.overlord = s => { const o = Z(s).ov, L = lordIs(s); return o && L ? { id: o.id, name: o.n, lord: L, know: o.know, k: o.k, want: o.know > 2 ? O[Z(s).r].lords[o.k].want : "" } : null; };
// what sort of King he is, when it comes to it. The same King's always the same sort
const MAN = ["help", "refuse", "right"]; B.kingManner = s => { const K = s.crown && s.crown.king; return K ? MAN[(hash(`${K.name}|${s.seed || 0}`) >>> 2) % 3] : "refuse"; };
const young = (s, h) => { const p = B.houseHeadP(s, h); return !!(p && p.born != null && B.ageNow(s, p.born) < 16); };
const kingOn = s => { const K = s.crown; return !!(K && K.king && !K.vacant && K.house !== "you" && s.title < 6 && !atWar(s, K.house) && !young(s, K.house)); };   // a grown King, who isn't at war with you
const WV = { fight: "It's two days since the fighting, and you've still got somebody's blood down one sleeve.", contracts: "You're on the way back from the job, with your pay in your boot.", train_sword: "You've been at the posts since it got light, and you can't quite close your right hand.", pit: "Your nose has stopped bleeding, more or less.", study: "You've been reading, and everything's got a pale edge to it.", train_art: "You've been up all night, and it's not a thing that you can explain to people.", train_mind: "You've had other people's thoughts in your head all week.", train_fire: "Your eyebrows are growing back.", labour: "You've been carrying things all season for people who don't know your name.", hunt: "You've come in from the wilds with mud to the knee.", wilds: "You've come in from the wilds with mud to the knee.", delve: "You've been under the ground so long that the daylight makes you sneeze.", rest: "You've done nothing at all, all season, and you've been enjoying it.", lists: "You've still got a dent in you from the lists.", tourney: "They're still taking the stands down." };
const weave = s => WV[Z(s).w] || "";
function cast(s) {
  const z = Z(s), R = parts(s), q = z.p && R ? R.ppl[z.p.k] : null, p = P(q && q.sx === "f"), L = lordNow(s), ol = z.ov && R && L ? R.lords[z.ov.k] : null, op = P(L && L.sex === "f"), H = B.home(s), K = s.crown && s.crown.king, kq = K && /^Queen /.test(K.name), kp = P(kq), F = B.theFirst && B.theFirst(s), al = !!(z.p && !z.p.lost && !z.p.gone);
  const c = { H, p: q ? B.given(q.n) : "", P: q ? q.n : "", what: q ? q.what : "", he: p[0], him: p[1], his: p[2], He: p[3], al, lost: !!(z.p && z.p.lost), o: L ? H.patronShort.replace(/^(Lord|Lady) .* (\S+)$/, "$1 $2") : "", oh: op[0], om: op[1], os: op[2], OH: op[3], k: K ? K.name.split(" ").slice(0, 2).join(" ") : "the King", kh: kp[0], km: kp[1], ks: kp[2], KH: kp[3], sire: kq ? "ma'am" : "sire", f: F && B.firstGiven ? B.firstGiven(F) : "", grave: !!s.origin, you: gen(s) === (z.by || 0) };
  c.by = c.you ? "you" : s.dyn && s.dyn.rulers[z.by || 0] ? B.given(s.dyn.rulers[z.by || 0].name) : "you"; c.note = t => c.o ? `\n\n${c.o} has sent you a note. "${t}"` : "";
  const line = (o, k) => { const v = o && o[k]; return typeof v === "function" ? v(c) : v || ""; }; c.ov = line(ol, 2); c.ov4 = line(ol, 4); c.ov5 = line(ol, 5); c.p1 = line(q, 1); c.p3 = line(q, 3); c.p4 = al ? line(q, 4) : ""; c.why = (T3 => T3 && T3.why && z.did[1] && c.you ? val((T3.why || {})[z.did[1].c], c) || "" : "")((trouble(s) || {})[3]); c.p5 = al ? line(q, 5) : line(q, "gone"); return c;
}
B.openCast = cast;
const val = (f, c) => typeof f === "function" ? f(c) : f, clean = t => t.replace(/ +/g, " ").replace(/ +\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

// the King's by name the first time he's spoken of, so nobody takes him for the overlord
const named = c => { let n = 0; const o = { ...c }; for (const k of ["kh", "KH"]) Object.defineProperty(o, k, { get: () => n++ ? c[k] : c.k }); return o; };

/* ================= what a choice costs, said and done the same way ================= */
const LAB = { g: n => `${n > 0 ? "+" : "−"}${fmt(Math.abs(n))} gold`, r: n => `+${n} renown`, inf: n => `+${n} infamy`, hp: n => `−${-n} health`, m: n => `${-n} of your men won't come back`, sus: () => "Somebody will have seen your hands", op: (n, c) => c.o ? `${c.o} ${n < 0 ? "won't like it" : "will be pleased"}` : "" };
const hints = (fx, c, h) => [h].concat(Object.keys(fx || {}).map(k => LAB[k] ? LAB[k](fx[k], c) : "")).filter(Boolean).map(t => t.replace(/\.$/, "")).join(". ") + (h || Object.keys(fx || {}).length ? "." : "");
function pay(s, fx, c) {
  const g = {}; if (fx.g > 0) g.gold = fx.g; else if (fx.g) s.gold = Math.max(0, s.gold + fx.g); if (fx.r) g.renown = fx.r; if (fx.inf) g.infamy = fx.inf; if (fx.sus) g.suspicion = fx.sus; if (fx.hp) s.hero.hp = Math.max(1, s.hero.hp + fx.hp);
  if (fx.op && lordNow(s)) { const L = lordNow(s); L.op = clamp((L.op == null ? 40 : L.op) + fx.op, 0, 100); } if (fx.m) { let n = -fx.m; for (const x of s.companies.slice().sort((a, b) => b.men - a.men)) { const d = Math.min(n, Math.max(0, x.men - 1)); x.men -= d; n -= d; if (n <= 0) break; } } const t = Object.keys(g).length ? gain(s, g) : ""; return t ? `\n\n${t}.` : "";
}
const done = (s, k, c, x) => { const z = s.opn; z.did[k] = { c, n: s.turn, y: s.year, ...(x || {}) }; z.last = s.turn; };
const ready = (s, k) => !!trouble(s) && !Z(s).did[k] && (k < 2 || !!Z(s).did[k - 1] || k === 5 && Z(s).did[3]);

/* ================= the five ================= */
ev({ id: "op_1", wait: 1, valid: s => ready(s, 1) && s.title <= 2, title: s => trouble(s)[1].title, text: s => clean(`${weave(s)} ${trouble(s)[1].t(cast(s))}`),
  choices: s => { const c = cast(s), T = trouble(s)[1]; return T.ch.map(x => { const fx = val(x.fx, c); return { t: val(x.t, c), hint: hints(fx, c, x.h), go: s2 => { const z = s2.opn; z.p.at = s2.turn; z.by = gen(s2); done(s2, 1, x.k); chron(s2, `Met ${c.P}, ${c.what}, at ${c.H.town}, and was given a chance.`, true); return x.r(c) + pay(s2, fx, c); } }; }); } });
ev({ id: "op_2", wait: 1, valid: s => ready(s, 2) && kingOn(s) && s.title >= 2, title: s => trouble(s)[2].title, text: s => clean(`${weave(s)} ${trouble(s)[2].t(cast(s))}`),
  choices: s => { const c = cast(s), T = trouble(s)[2]; return T.ch.map(x => { const fx = val(x.fx, c); return { t: val(x.t, c), hint: hints(fx, c, x.h), go: s2 => { const m = B.kingManner(s2), z = s2.opn; done(s2, 2, x.k, { king: s2.crown.king.name, m }); if (z.ov && lordNow(s2)) z.ov.know = Math.max(z.ov.know, 1); chron(s2, `Met ${s2.crown.king.name}, and was asked a question.`, true); return `${x.r(c)}\n\n${T.king[m](named(c))}${pay(s2, fx, c)}`; } }; }); } });
const FRONT = { r: 4, op: -10 }, bill = s => clamp(Math.round(s.gold * 0.15 / 10) * 10, 60, 400), SEEN = 0.2, MANA = 10;
const ARTS = { dead: { t: c => c.f ? `Ask ${c.f}` : "Send some of the dead", on: s => B.artRank(s) >= 0 && (B.hollowCount(s) >= 3 || !!(B.theFirst && B.theFirst(s))) }, mind: { t: () => "Go in by the Mind", on: s => B.mindRank && B.mindRank(s) >= 0 }, fire: { t: () => "Use Fire", on: s => B.fireRank && B.fireRank(s) >= 0 } };
ev({ id: "op_3", wait: 1, valid: s => ready(s, 3) && s.title >= 3 && s.title < 6 && !Z(s).p.gone, title: s => val(trouble(s)[3].title, cast(s)), text: s => clean(`${weave(s)} ${trouble(s)[3].t(cast(s))}`),
  choices: s => {
    const c = cast(s), T = trouble(s)[3], g = bill(s), fx = T.front.fx || FRONT, out = [], save = (s2, how) => { done(s2, 3, how); chron(s2, `Got ${c.P} out${how === "front" ? ", in front of everybody" : how === "coin" ? ", and paid for it" : ", and nobody can say how"}.`, true); };
    out.push({ t: val(T.front.t, c), hint: hints(fx, c), go: s2 => { save(s2, "front"); return T.front.r(c) + pay(s2, fx, c); } });
    out.push({ t: val(T.coin.t, c), hint: `${fmt(g)} gold.`, req: s2 => s2.gold < g ? "Not enough gold." : null, go: s2 => { save(s2, "coin"); return T.coin.r(c) + pay(s2, { g: -g }, c); } });
    const shown = s.crown && s.crown.revealed; for (const k of Object.keys(ARTS).filter(k => s.origin && ARTS[k].on(s)).slice(0, 2)) out.push({ t: ARTS[k].t(c), hint: `${MANA} mana. Quicker, and nobody pays.${shown ? "" : " 1 in 5 that somebody sees."}`, req: s2 => s2.hero.mana < MANA ? `Needs ${MANA} mana.` : null, go: s2 => { s2.hero.mana -= MANA; save(s2, k); const seen = !shown && chance(s2, SEEN); s2.opn.did[3].seen = seen ? 1 : 0; return `${T[k](c)}${seen ? `\n\n${T.seen}${pay(s2, { sus: 5 }, c)}` : ""}`; } });
    out.push({ t: `Leave ${c.him}`, hint: hints({ op: 5 }, c, `${c.p} won't be coming back`), go: s2 => { done(s2, 3, "leave"); s2.opn.p.lost = Math.max(1, s2.turn); chron(s2, `Didn't go for ${c.P}, who died of it.`, true); return T.leave(c) + pay(s2, { op: 5 }, c); } }); return out; } });

/* ---------- the King's choice ---------- */
const NEEDS = { raid: "There are sixty longships in the river mouth, and they've stopped pretending to be passing.", bread: "The harvest's gone black in the barns, and they've started hanging the bakers.", fever: "There's a fever in three towns, and there's nobody left who's strong enough to shut the gates.", flood: "The banks have gone, and there are eleven villages sitting on their own roofs." };
const PAID = { raid: "\"They came up the river on the Sunday,\" she says. \"We'd rung for help on the Tuesday before. We went on ringing.\"", bread: "\"There wasn't anybody to stand at the barns,\" she says. \"They all went in the one night. After that there wasn't any bread, not for anybody.\"", fever: "\"There was nobody to keep people in their houses,\" she says. \"There was nobody to dig. It went through us like a wet summer.\"", flood: "\"We could see people on the church,\" she says. \"For four days, we could. We hadn't got a boat.\"" };
const lands = (s, h) => B.houseHoldings(s, h).filter(id => s.realm.hold[id].liege !== "you"), needs = s => { const L = Object.keys(C.HOUSES).filter(h => !["garrow", "caddoc"].includes(h) && h !== s.crown.house && !(B.start(s).house === h && Z(s).r) && lands(s, h).length); return L.length ? L : Object.keys(C.HOUSES).filter(h => h !== "garrow" && h !== s.crown.house && lands(s, h).length); };
const setDl = s => { const L = needs(s); if (!L.length) return false; const h = pickH(L, `h${s.seed || 0}${s.turn}`), K = Object.keys(NEEDS).filter(k => !(k === "raid" && ["skarde", "orrin"].includes(h)) && !(k === "flood" && h === "orrin")); s.opn.dl = { h, kind: pickH(K, `k${s.seed || 0}${s.turn}`) }; return true; };
const sum = s => clamp(Math.round(s.gold * 0.1 / 10) * 10, 50, 300);
ev({ id: "op_4", wait: 1, valid: s => s.opn && !Z(s).did[4] && Z(s).dl && kingOn(s) && s.title >= 4 && lands(s, Z(s).dl.h).length > 0, title: "Two letters",
  text: s => { const c = cast(s), z = Z(s), D = z.dl, T = trouble(s), old = !z.did[1]; return clean(`${old || !T ? "You've been sent for to Kingsreach. It's about a tax, and it takes ten minutes." : `${T[4]} ${c.p4} ${c.ov4}`}\n\nThen they put you in a room over the river gate, with a window that doesn't shut, and ${c.k} is in it. There are two letters on the table. One's from Wolfgap. They used to have four hundred men up there, and they've got forty, and there's something that they'd like to tell somebody about. The other one's from House ${HN(D.h)}. ${NEEDS[D.kind]}\n\n"I've got three thousand who aren't doing anything," ${c.kh} says. "I've tried it in halves. It isn't any good in halves." ${c.KH} coughs, and looks at the handkerchief, and puts it away. "Go on," ${c.kh} says. "You're a lord. Which?"`); },
  choices: s => {
    const c = cast(s), D = Z(s).dl, g = sum(s), go = (said, x) => s2 => {
      const z = s2.opn, d = z.dl, m = B.kingManner(s2), p = clamp({ help: 0.4, refuse: 0.35, right: 0.55 }[m] + (said === "north" ? 0.3 : said === "house" ? -0.3 : 0), 0.05, 0.95), north = chance(s2, p); if (x) s2.gold -= g; done(s2, 4, said);
      Object.assign(d, { n: s2.turn, y: s2.year, d: B.date(s2), king: s2.crown.king.name, km: m, north: north ? 1 : 0, said, sent: x ? 1 : 0, by: s2.hero.name }); if (z.ov && lordNow(s2)) z.ov.know = Math.max(z.ov.know, 2); if (B.believe && north) B.believe(s2, "garrow", 1, `${s2.crown.king.name} sent men to Wolfgap`);
      chron(s2, `Was in the room when ${s2.crown.king.name} sent three thousand men to ${north ? `the north, and none to House ${HN(d.h)}` : `House ${HN(d.h)}, and none to the north`}.`, true); const agree = said === "north" && north || said === "house" && !north;
      return `${said === "yours" ? `"Yes," ${c.kh} says. "I thought you'd say that. I'd have said it."` : agree ? `${c.KH} thinks about it. "Yes," ${c.kh} says.` : `${c.KH} thinks about it for so long that a candle goes out. "No," ${c.kh} says. "But I'm glad that somebody said it."`}\n\n${north ? `${c.KH} signs the one for Wolfgap. ${c.KH} keeps hold of the other. "They'll think that I never read it," ${c.kh} says.` : `${c.KH} signs the one for House ${HN(d.h)}. "They're nearer," ${c.kh} says. "It isn't a good reason. It's only the reason." The one from Wolfgap goes in ${c.ks} coat, and not in the tray.`}${x ? `\n\nYou write a third letter, on the stairs, to your own steward, with ${fmt(g)} gold on it. It's for whoever isn't getting the three thousand.` : ""}`; };
    return [{ t: "\"The north\"", hint: "They might listen. They might not.", go: go("north") }, { t: `"House ${HN(D.h)}"`, hint: "They might listen. They might not.", go: go("house") }, { t: "\"It's yours to say\"", hint: "It is.", go: go("yours") }, { t: "Send something yourself, to the other one", hint: `${fmt(g)} gold. It won't be enough. It'll be something.`, req: s2 => s2.gold < g ? "Not enough gold." : null, go: go("yours", 1) }]; } });
const PAYAT = 4, loser = s => { const d = Z(s).dl, L = d.north ? lands(s, d.h) : lands(s, "garrow").filter(id => C.HOLDINGS[id].prov === "winter"), M = L.filter(id => !C.HOLDINGS[id].seat); return M.length || L.length ? pickH(M.length ? M : L, `p${d.n}`) : null; };
ev({ id: "op_paid", wait: 1, valid: s => { const d = Z(s).dl; return !!(d && d.n != null && !d.told); }, title: "Who paid",
  text: s => { const d = Z(s).dl, id = loser(s), her = s.hero.name === d.by; return clean(`There's a woman at the gate, from ${id ? hm(id) : d.north ? `House ${HN(d.h)}'s country` : "the north"}. She's walked. She doesn't want anything, she says. She only wants to talk to somebody who ${her ? "was in the room" : "knows what happened in that room"}.\n\n${d.north ? PAID[d.kind] : "\"There were forty of them at Wolfgap,\" she says. \"My husband was the one who counted. Something came down in the night, and in the morning he counted nine. They held it. He'd want me to say that they held it.\""}${d.sent ? "\n\nWhat you'd sent got there on the Wednesday. She says that it would have been worse. She says so twice." : ""}\n\n"Did the ${/^Queen/.test(d.king) ? "Queen" : "King"} get the letter?" she says.`); },
  choices: s => { const d = Z(s).dl, end = (s2, told) => { const x = s2.opn.dl, id = loser(s2); x.told = told; x.tn = s2.turn; if (id) { const r = s2.realm.hold[id], n = Math.round((r.levy || 0) * (x.sent ? 0.06 : 0.12)); r.levy = Math.max(0, (r.levy || 0) - n); x.hold = id; x.lost = n; } chron(s2, `Heard what it cost${id ? ` ${hm(id)}` : ""} when ${x.king} sent the three thousand the other way${x.lost ? `: about ${fmt(x.lost)} people` : ""}.`, true); };
    return [{ t: "\"Yes\"", hint: "It's the truth.", go: s2 => { end(s2, "truth"); return `You tell her that there were two letters. You tell her what was in the other one. She listens to all of it. "Well," she says, at last, "somebody had to be the other one." She thanks you. It's the worst part.`; } }, { t: "\"It never came\"", hint: "It would be easier to carry.", go: s2 => { end(s2, "lie"); return `You can see it go out of her: all that ringing, or walking, or waiting. It was only the post. She sleeps for eleven hours in the room over the stables. You don't.`; } }, { t: "Give her somewhere to live", hint: "30 gold.", req: s2 => s2.gold < 30 ? "Not enough gold." : null, go: s2 => { s2.gold -= 30; end(s2, "home"); return `She says that she didn't come for that. She stays, though. It's a small house, with a door on the south side. She never asks you again, and every time that you ride past it you know that she hasn't.`; } }]; } });

/* ---------- it's yours to say ---------- */
ev({ id: "op_5", wait: 1, valid: s => ready(s, 5) && s.title === 5, title: s => trouble(s)[5].title, text: s => { const c = cast(s); return clean(`${trouble(s)[5].t(c)}${c.ov5 ? `\n\n${c.ov5}` : ""}`); },
  choices: s => { const c = cast(s), T = trouble(s)[5]; return T.ch.map(x => { const fx = val(x.fx, c); return { t: val(x.t, c), hint: hints(fx, c, x.h), req: s2 => fx.g < 0 && s2.gold < -fx.g ? "Not enough gold." : null, go: s2 => { const z = s2.opn; done(s2, 5, x.k); if (z.ov && lordNow(s2)) z.ov.know = 3; chron(s2, val(x.e, c), true); return x.r(c) + pay(s2, fx, c); } }; }); } });

/* ================= where they show ================= */
// somebody who once gave you a chance is somebody you'd miss (home, hearth.js)
const _cc = B.circle; if (_cc) B.circle = function (s) { const L = _cc.apply(this, arguments), f = B.openFriend(s); if (!f || !L.length || L.some(p => p.name === f.name)) return L; const z = Z(s), p = { w: 44, name: f.name, who: cap(f.what), bond: z.did[3] ? "Close" : "Friendly", want: "", now: "", ref: "op" }, i = L.findIndex(x => (x.w || 0) < 44), M = L.slice(); M.splice(i < 0 ? M.length : i, 0, p); if (M.length > 12) M.splice(M[M.length - 1] === p ? M.length - 2 : M.length - 1, 1); return M; };
// and what you've found out about your overlord is on his own page (ui-realm.js)
B.overlordLine = (s, id) => { const o = B.overlord(s); return o && o.id === id && o.know > 2 ? `${o.lord.sex === "f" ? "She" : "He"} wants, more than anything, ${o.want}.` : ""; };

/* ================= when ================= */
const _act = B.act; B.act = function (s, id) { const r = _act.apply(this, arguments); if (s && s.opn && s.opn.did && !s.opn.did[5] && r && id) s.opn.w = WV[id] ? id : ""; return r; };
B.openDue = function (s) {   // which one's next, and since when. 0: none
  const z = Z(s); if (!s.opn || s.dead || s.title > 5) return null; const at = k => z.t[NEED[k]] == null ? null : Math.max(z.t[NEED[k]], z.last);
  if (z.dl && z.dl.n != null && !z.dl.told && s.turn - z.dl.n >= PAYAT) return { k: "paid", n: z.dl.n + PAYAT };
  if (!z.old && !z.miss) for (const k of [1, 2, 3]) if (!z.did[k]) { if (k === 3 && z.p.gone) continue; const t = at(k); return t != null && s.title >= NEED[k] && s.turn - t >= (k === 1 ? 2 : 1) && (k !== 2 || kingOn(s)) ? { k, n: t } : null; }
  if (!z.did[4]) { const t = at(4); return t != null && s.title >= 4 && kingOn(s) && s.turn - t >= (z.old ? 6 : 3) ? { k: 4, n: t } : null; }
  if (!z.old && !z.miss && !z.did[5]) { const t = at(5); return t != null && s.title === 5 && s.turn - t >= 2 ? { k: 5, n: t } : null; } return null; };
const _rs = B.realmSeason; B.realmSeason = function (s) {
  const r = _rs ? _rs.apply(this, arguments) : undefined; if (!s.realm || !s.hero || s.dead) return r;
  if (!s.opn) s.opn = { old: 1, did: {}, t: {}, last: s.turn, nb: s.battles.length }; const z = s.opn; for (let k = 0; k <= Math.min(5, s.title); k++) if (z.t[k] == null) z.t[k] = s.turn;
  if (s.battles.length > (z.nb || 0) && s.battles.length) z.w = "fight"; z.nb = s.battles.length;
  if (!z.old && !z.did[1] && !z.miss && s.title > 2) z.miss = 1;   // you were never nobody: there's no story to finish, only the King's
  if (z.p && z.did[1] && !z.p.lost && !z.p.gone) { const a = z.p.a + Math.floor((s.turn - z.p.at) / 4); if (a > 74 && (s.turn - z.p.at) % 4 === 0 && hash(z.p.n + s.turn + (s.seed || 0)) % 100 < (a - 72) * 4) { z.p.gone = s.turn; chron(s, `${z.p.n}, ${O[z.r].ppl[z.p.k].what}, died at ${a}, in bed.`); say(s, `${z.p.n} has died, at ${a}, in bed. ${O[z.r].ppl[z.p.k].gone}`); } }
  const d = B.openDue(s); if (!d) return r; if (s.queue.some(q => /^op_/.test(q))) return r; if (d.k === 4 && (!z.dl || !lands(s, z.dl.h).length) && !setDl(s)) return r;
  if ((!B.doorFree || B.doorFree(s)) || s.turn - d.n >= (z.old ? 12 : 3)) { if (B.doorTake) B.doorTake(s); s.queue.push(`op_${d.k}`); } return r;
};
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
