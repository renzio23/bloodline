/* Bloodline v0.3a: the court. Your council and how far you trust it, the approval list, audits, the secret
   magic adviser, the Pillars, holding court, prisoners, granting land and titles, Night March and Wraith Host.
   Extends the engine like realm.js and crown.js do. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, rf, chance, pick, clamp, fmt, has, gain, say, sys, chron, cap } = X;
root.BLCT = 1;
const HD = id => C.HOLDINGS[id];
const hm = id => HD(id).name.replace(/^the /, "The ");
const he = p => p.sex === "f" ? "she" : "he", him = p => p.sex === "f" ? "her" : "him", his = p => p.sex === "f" ? "her" : "his";

/* ================= data ================= */
C.SEATS = {
  hand: { name: "Right Hand", desc: "Speaks with your voice. Every other seat works a little better, and your lords feel heard.", from: 6 },
  treasurer: { name: "Treasurer", lordName: "Steward", desc: "Rents, tolls and the books. More gold from your own lands, if honest.", from: 4 },
  marshal: { name: "Marshal", lordName: "Master-at-arms", desc: "Recruits and garrisons. Deals with trouble in your lands if you let him.", from: 4 },
  spymaster: { name: "Spymaster", desc: "Hidden traits, plotting lords, and what people whisper about you.", from: 4 },
  justice: { name: "High Justice", desc: "Judges the small cases so you don't have to. Fewer outlaws.", from: 5 },
  scholar: { name: "Court Scholar", desc: "Books and letters. War books take half the time; your generalship grows.", from: 6 }
};
C.AUTH = { ask: { name: "Ask me", desc: "Everything comes to you." }, limits: { name: "Within limits", desc: "Acts alone on small things (up to 10% of your gold); asks about the rest." }, full: { name: "Full trust", desc: "Acts alone on everything except what's always yours." } };
C.COUNCIL_TRAITS = {
  honest: { name: "Honest", desc: "Keeps clean books." },
  sharp: { name: "Sharp", desc: "Better at the work than most." },
  discreet: { name: "Discreet", desc: "Secrets are safe with them." },
  loyal: { name: "Loyal", desc: "Slow to turn against you." },
  greedy: { name: "Greedy", desc: "Skims from what passes through their hands.", hidden: 1 },
  ambitious: { name: "Ambitious", desc: "Wants more than the seat. Dangerous if unhappy.", hidden: 1 },
  zealous: { name: "Zealous", desc: "The Church comes first. Would report a witch.", hidden: 1 },
  lazy: { name: "Lazy", desc: "Does less than the seat needs.", hidden: 1 }
};
C.COUNCIL_SOURCES = ["a knight's younger brother", "a scholar from Kingsreach", "a merchant's son with a head for numbers", "a knight too old to ride", "a priest's clerk", "a widow who ran her husband's lands", "a former steward of House Talbrook", "a reformed smuggler"];
C.CONSCIENCE = { honourable: { name: "Honourable", desc: "Keeps oaths and hates crimes." }, pragmatic: { name: "Pragmatic", desc: "Weighs what is useful." }, ruthless: { name: "Ruthless", desc: "Does what's needed and sleeps well." } };
C.FLAWS = { none: { name: "No flaw found" }, greedy: { name: "Greedy", desc: "Can be bought." }, zealot: { name: "Zealot", desc: "The Church would hear of a witch." }, bitter: { name: "Bitter", desc: "Leaves if neglected." } };
C.WALL_TIERS = [[0, "Stranger"], [25, "Trusted"], [50, "Friend"], [80, "Sworn brother"]];
C.WALL_SOURCES = ["champion of the Harrowgate tourney", "a younger son of House Garrow", "a knight of House Aurel", "a hedge knight with no lord", "a reformed outlaw", "a Halloran cousin from Starcrest", "a knight who once fought against you"];
C.NIGHT_MARCH_MANA = 15; C.WRAITH_MANA = 25; C.WRAITH_SIEGE_MANA = 30;

/* ================= state ================= */
function initCourt(s) {
  if (!s.realm) return;
  const K = s.court = s.court || {};
  K.seats = K.seats || {}; K.cands = K.cands || {}; K.asks = K.asks || []; K.wall = K.wall || []; K.wallC = K.wallC || []; K.roll = K.roll || [];
  K.prisoners = K.prisoners || []; K.wardens = K.wardens || {}; K.next = K.next || 1; K.log = K.log || [];
}
const _ic = BL.initCrown;
BL.initCrown = function (s) { if (_ic) _ic(s); initCourt(s); };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); initCourt(s); kinFix(s); if (s.court) delete s.court.sworeAt; };   // v7.0.0 (Renzio): there's no counting oaths by the season any more
// old saves: knights from a house get the house's name. (24 Dec 2026, Renzio: never anybody he knows. Only strangers still asking; a cousin of a house can have another name)
function kinFix(s) {
  const K = s.court; if (!K) return;
  for (const w of [...(K.wall || []), ...(K.wallC || [])]) {
    w.src = kinSrc(w.src, w.sex); const fam = kinName(w.src); if (!fam || w.capId || K.wall.includes(w) || BL.waits && BL.waits(w)) continue;
    const parts = w.name.split(" "); if (parts[parts.length - 1] === fam || parts.length < 3 || (s.chronicle || []).some(c => c && String(c.t || c).includes(BL.bareName(w.name)))) continue;
    BL.rename(w, parts.slice(0, -1).concat(fam).join(" "));
  }
}
BL.seatsFor = s => s.title < 4 ? [] : Object.keys(C.SEATS).filter(k => s.title >= C.SEATS[k].from);
BL.seatName = (s, k) => (s.title < 6 && C.SEATS[k].lordName) || C.SEATS[k].name;
BL.wallSeats = s => s.title >= 6 ? 7 : s.title >= 5 ? 3 : s.title >= 4 ? 1 : 0;   // v3.0.5 (Renzio: "not easy as pie before I'm King"): Lord 1, High Lord 3, King 7 (was 3/3/7)
BL.wallTier = b => C.WALL_TIERS.filter(t => b >= t[0]).pop()[1];
BL.wallById = (s, id) => s.court && s.court.wall.find(w => w.id === id);
const nid = s => s.court.next++;
const wageOf = (s, c) => c.companion ? 0 : Math.round((10 + c.skill * 6) * (s.title >= 6 ? 2 : 1));
BL.councilWages = s => s.court ? Object.values(s.court.seats).filter(Boolean).reduce((a, c) => a + wageOf(s, c), 0) : 0;
const work = (s, c) => c ? (c.skill + (c.traits.includes("sharp") ? 2 : 0) - (c.traits.includes("lazy") ? 3 : 0)) * (s.court.seats.hand && s.court.seats.hand !== c ? 1.1 : 1) : 0;
BL.seatWork = (s, k) => s.court && s.court.seats[k] ? Math.max(0, work(s, s.court.seats[k])) : 0;
const knownTraits = c => c.traits.filter(t => !C.COUNCIL_TRAITS[t].hidden || c.known.includes(t));

/* ---------- people ---------- */
function newCouncillor(s, seat) {
  const sex = chance(s, 0.35) ? "f" : "m", T = Object.keys(C.COUNCIL_TRAITS), traits = [];
  const n = chance(s, 0.5) ? 1 : 2; while (traits.length < n) { const t = pick(s, T); if (!traits.includes(t) && !(t === "honest" && traits.includes("greedy")) && !(t === "greedy" && traits.includes("honest"))) traits.push(t); }
  const skill = clamp(ri(s, 2, 7) + (s.title >= 6 ? 1 : 0), 1, 10);
  return { id: nid(s), name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${pick(s, C.MINOR_SURNAMES)}`, sex), sex, age: ri(s, 26, 58), skill, traits, known: [], op: ri(s, 45, 65), src: pick(s, C.COUNCIL_SOURCES), auth: "ask", since: s.turn, stolen: 0, audited: -99, seat };
}
/* v1.3.8 (Renzio): "if he's a younger son of House Garrow, why isn't he a Garrow?" Family carries the family name. */
const KIN_SRC = /^a younger (son|daughter) of House (\w+)$|^a (\w+) cousin from /;
const kinName = src => { const m = KIN_SRC.exec(src || ""); return m ? (m[2] || m[3]) : null; };
const kinSrc = (src, sex) => String(src).replace(/younger (son|daughter)/, sex === "f" ? "younger daughter" : "younger son");
function newWallsworn(s, o = {}) {
  const sex = o.sex || (chance(s, 0.25) ? "f" : "m"), src = kinSrc(o.src || pick(s, C.WALL_SOURCES), sex);
  return { id: nid(s), name: o.name || BL.unlike(s, `${sex === "f" ? "Dame" : "Ser"} ${pick(s, C.NAMES[sex])} ${kinName(src) || pick(s, C.MINOR_SURNAMES)}`, sex), sex, age: o.age || ri(s, 20, 38), sword: o.sword != null ? o.sword : ri(s, 3, 4), skill: o.skill || ri(s, 2, 6),
    con: o.con || pick(s, ["honourable", "honourable", "pragmatic", "pragmatic", "ruthless"]), flaw: o.flaw || (chance(s, 0.35) ? pick(s, ["greedy", "zealot", "bitter"]) : "none"),
    conKnown: 0, flawKnown: 0, bond: o.bond != null ? o.bond : ri(s, 8, 22), knows: 0, since: s.turn, src, capId: o.capId || null, battles: 0 };
}
/* v7.0.0 (Renzio, 24 Dec 2026: "people promised a place vanish in Spring"): the year brings new strangers to court, and only strangers. Anybody who
   said yes to you, or was put forward for a chair or an oath, waits until you seat them (BL.swear, BL.appoint), send them away (BL.sendAway), or
   they come and tell you they're going (waitSeason). A stranger is known by where the game drew them from; everybody else has a reason to be here */
const PROMISED = ["vow", "legend", "poolId", "kin", "sibId", "back", "squire", "champ", "fromLord", "ownId", "capId", "ward"], KINFORM = src => String(src || "").replace("younger daughter", "younger son");
BL.waits = w => !!w && (PROMISED.some(k => w[k] != null && w[k] !== 0) || !(C.WALL_SOURCES.includes(KINFORM(w.src)) || C.COUNCIL_SOURCES.includes(w.src) || w.src === "a sworn lord's younger brother"));
// one of your own, whatever they were when they put themselves forward: a veteran, a lieutenant, a captain
const isOwn = (w, p) => p.id != null && (w.capId === p.id || w.ownId === p.id) || p.uid != null && w.uid === p.uid;
function refreshCands(s, force) {
  const K = s.court;   // (put on the list one at a time, so that each can see who's there already)
  for (const k of BL.seatsFor(s)) if (force || !K.cands[k] || !K.cands[k].length || s.season === 0) { K.cands[k] = (K.cands[k] || []).filter(BL.waits); for (let i = 0; i < 3; i++) K.cands[k].push(newCouncillor(s, k)); }
  if (BL.wallSeats(s) && (force || !K.wallC.length || s.season === 0)) {
    K.wallC = K.wallC.filter(BL.waits); let own = 0;
    for (const co of s.companies) if (co.captain && co.captain.sword >= 3 && !K.wall.some(w => isOwn(w, co.captain))) { own++; if (!K.wallC.some(w => isOwn(w, co.captain))) K.wallC.push(newWallsworn(s, { name: co.captain.name, sex: co.captain.sex, age: co.captain.age, sword: co.captain.sword, skill: co.captain.skill, bond: co.captain.bond, src: `captain of ${co.name}`, capId: co.captain.id })); }
    for (; own < 4; own++) K.wallC.push(newWallsworn(s));
  }
}
// a year of waiting: they're a year older, and if they've a reason to go they give it, and it's written down
function waitSeason(s) {
  const K = s.court, bye = (w, why) => { say(s, `${w.name} won't wait at court any longer: ${why}.`); chron(s, `${w.name}, who was waiting at court, went away: ${why}.`); }, H = w => w.sex === "f" ? "she" : "he";
  K.wallC = K.wallC.filter(w => { if (!BL.waits(w) || w.capId != null || w.ownId > 0) return true;
    if (w.sibId != null && BL.sibById) { const x = BL.sibById(s, w.sibId) || BL.kidById && BL.kidById(s, w.sibId); if (x) { if (!x.alive) { bye(w, x.exiled ? "sent abroad" : "dead"); return false; } if (x.out || x.landed) { bye(w, x.landed ? "there's land to look after now" : "married, and gone to live there"); return false; } w.age = BL.kidAge(s, x); return true; } }
    if (w.fromLord) { const r = s.realm && s.realm.hold[w.fromLord], L = r && r.lord; if (!L || r.liege !== "you" || w.fam && L.house && w.fam !== L.house) { bye(w, `${H(w)} came for a family that doesn't answer to you any more`); return false; } }
    if (w.age != null) { w.age++; if (w.age >= 62 && chance(s, 0.25)) { bye(w, `${H(w)}'s ${w.age}, and too old for the oath`); unlegend(s, w, 1); return false; } }
    return true; });
  for (const k in K.cands) K.cands[k] = (K.cands[k] || []).filter(c => { if (!BL.waits(c)) return true; if (c.age == null) return true; c.age++; if (c.age >= 72 && chance(s, 0.25)) { bye(c, `${H(c)}'s ${c.age}, and too old to start`); return false; } return true; });
}
const unlegend = (s, w, old) => { const l = w.poolId != null && (s.legends || []).find(l => l.id === w.poolId); if (!l) return; l.at = "free"; l.wallId = null; l.askT = s.turn; if (old) l.retired = 1; };
// or you can tell them not to wait
BL.sendAway = function (s, id, seat) {
  const K = s.court, L = seat ? K.cands[seat] || [] : K.wallC, w = L.find(x => x.id === +id); if (!w || w.capId != null || w.ownId > 0 || !BL.waits(w)) return "They're not waiting for you.";
  if (seat) K.cands[seat] = L.filter(x => x !== w); else K.wallC = L.filter(x => x !== w); unlegend(s, w); const x = w.sibId != null && BL.sibById && BL.sibById(s, w.sibId); if (x) delete x.knighted;
  chron(s, `Told ${w.name} not to wait for ${seat ? `the ${BL.seatName(s, seat)}'s chair` : "a seat among the Pillars"}.`); return `You tell ${w.name} not to wait. ${w.sex === "f" ? "She" : "He"} thanks you for saying so, and goes.`;
};
BL.refreshCourt = s => { initCourt(s); refreshCands(s, true); if (BL.tidy) BL.tidy(s); };
// v1.3.8: a captain who reaches B with the sword shows up among the candidates straight away, not next spring
// v3.2.5: a candidate who is your captain is read from the captain (sword, command, age), never a stale copy
const capLive = (s, w) => { if (!w || !w.capId) return; const co = s.companies.find(c => c.captain && c.captain.id === w.capId); if (!co) return; const k = co.captain; if (k.sword != null) w.sword = k.sword; if (k.skill != null) w.skill = k.skill; if (k.age) w.age = k.age; if (k.name) w.name = k.name; BL.carry(k, w); };
BL.capLive = capLive;
BL.wallCapSync = s => { const K = s.court; if (!K || !BL.wallSeats(s)) return; for (const w of K.wallC) capLive(s, w);
  for (const co of s.companies) if (co.captain && co.captain.sword >= 3 && !K.wall.concat(K.wallC).some(w => isOwn(w, co.captain)))
    K.wallC.push(newWallsworn(s, { name: co.captain.name, sex: co.captain.sex, age: co.captain.age, sword: co.captain.sword, skill: co.captain.skill, bond: co.captain.bond, src: `captain of ${co.name}`, capId: co.captain.id })); };
/* v1.3.8 (Renzio): your own captains can take a council seat. Command makes a marshal; other seats get less from a soldier
   (a scout makes a fair spymaster). Their bond with you becomes their opinion. The company gets a new captain. */
BL.captainSeatSkill = (s, cap, seat) => clamp(seat === "marshal" ? cap.skill : seat === "spymaster" ? Math.round(cap.skill * 0.6) + ((cap.traits || []).includes("scout") ? 2 : 0) : Math.round(cap.skill * 0.5) + 1, 1, 10);
BL.captainCands = (s, seat) => s.companies.filter(co => co.captain && co.men > 0 && co.captain.skill).map(co => ({ co, cap: co.captain, skill: BL.captainSeatSkill(s, co.captain, seat), op: clamp(Math.round(35 + (co.captain.bond || 0) * 0.5), 0, 100) }));

/* ---------- appointing ---------- */
BL.appoint = function (s, seat, cid) {
  const K = s.court; if (!BL.seatsFor(s).includes(seat)) return "No such seat.";
  if (K.seats[seat]) return "Dismiss whoever holds it first.";
  let c;
  if (cid === "companion") {
    const P = s.companion; if (!P || !P.alive) return "Your companion is gone.";
    if (Object.values(K.seats).some(x => x && x.companion)) return `${P.name} already sits on your council.`;
    c = { id: nid(s), companion: 1, name: P.name, sex: P.sex || (/Brother|Envoy/.test(P.name) ? "m" : "f"), skill: clamp(3 + Math.floor(P.bond / 25), 1, 8), traits: ["discreet", "loyal"], known: [], op: P.bond, auth: "ask", since: s.turn, stolen: 0, audited: -99, seat, knows: 1 };
  } else if (String(cid).startsWith("cap:")) {
    const X = BL.captainCands(s, seat).find(x => String(x.cap.id) === String(cid).slice(4)); if (!X) return "That captain isn't with you now.";
    const t = (X.cap.traits || []), traits = ["loyal", "greedy"].filter(x => t.includes(x));
    c = { id: nid(s), name: X.cap.name, sex: X.cap.sex, age: X.cap.age, skill: X.skill, traits, known: traits.filter(x => x === "loyal" || (X.cap.known || []).includes(x)), op: X.op, src: `captain of ${X.co.name}`, auth: "ask", since: s.turn, stolen: 0, audited: -99, seat, fromCap: 1, sword: X.cap.sword, battles: X.cap.battles || 0, capWas: X.cap }; BL.carry(X.cap, c);
    X.co.captain = BL.newCaptain(s, { traits: 1, bond: 25 });
  } else {
    const L = K.cands[seat] || []; c = L.find(x => x.id === +cid); if (!c) return "They're no longer at court.";
    K.cands[seat] = L.filter(x => x !== c);
  }
  c.seat = seat; c.since = s.turn; K.seats[seat] = c;
  if (c.fromCap) return `${c.name} hands ${(s.companies.find(co => c.src.endsWith(co.name)) || {}).name || "the company"} to a sergeant and takes the ${BL.seatName(s, seat)}'s seat.`;
  return c.companion ? `${c.name} takes the ${BL.seatName(s, seat)}'s seat. To the court it's a post like any other. To you it's a teacher at your side.` : `${c.name} is your new ${BL.seatName(s, seat)}.`;
};
BL.dismiss = function (s, seat, jail) {
  const K = s.court, c = K.seats[seat]; if (!c) return "";
  K.seats[seat] = null;
  let t = `${c.name} leaves the ${BL.seatName(s, seat)}'s seat.`;
  const at = c.uid != null && s.realm ? BL.sworn(s).find(h => s.realm.hold[h].lord.uid === c.uid) : null;   // you gave them a keep, too
  if (jail) { BL.addPrisoner(s, { name: c.name, sex: c.sex, kind: "councillor", val: Math.round(c.stolen * 0.5) + 40 }, c); if (at) { s.realm.hold[at].lord = null; s.realm.hold[at].gar = Math.max(s.realm.hold[at].gar || 0, 80); } t = `${c.name} goes from your council to your cells.${at ? ` ${hm(at)} is yours to rule.` : ""}`; }
  else if (at) t += ` ${cap(he(c))} goes home to ${hm(at)}.`;
  else if (c.knows && !c.companion && !c.traits.includes("discreet") && c.op < 50) t += ` ${cap(he(c))} knows what you are, and leaves angry. ${gain(s, { suspicion: 15 })}.`;
  if (c.companion) t += " Your companion stays close, off the books."; else chron(s, `${c.name} ${jail ? "went from your council to your cells" : `left the ${BL.seatName(s, seat)}'s seat, at your word`}.`);
  if (c.capWas && !jail && !at) { const k = c.capWas; delete k.blade; k.bond = clamp(Math.round(c.op) - 10, 0, 100); if (c.age) k.age = c.age; k.name = c.name; BL.carry(c, k); BL.toStandouts(s, k); t += ` ${cap(he(c))} led men for you before that. You'll find ${c.sex === "f" ? "her" : "him"} among the veterans, on the Army tab.`; }   // v7.0.0: a captain who sat on your council isn't gone when the chair is
  return t;
};
BL.setAuth = function (s, seat, a) { const c = s.court.seats[seat]; if (c && C.AUTH[a]) c.auth = a; return ""; };
BL.auditCost = s => s.title >= 6 ? 150 : 60;
BL.audit = function (s, seat) {
  const c = s.court.seats[seat]; if (!c) return "";
  if (s.turn - c.audited < 4) return "You audited them this year already.";
  const cost = BL.auditCost(s); if (s.gold < cost) return `An audit costs ${cost} gold.`;
  s.gold -= cost; c.audited = s.turn;
  const found = [];
  for (const t of c.traits) if (C.COUNCIL_TRAITS[t].hidden && !c.known.includes(t) && (t === "greedy" || t === "lazy" ? chance(s, 0.85) : chance(s, 0.45))) { c.known.push(t); found.push(t); }
  let txt = `Your clerks went through ${c.name}'s work (-${cost} gold).`;
  if (c.traits.includes("greedy") && c.stolen > 0 && c.known.includes("greedy")) { const back = Math.round(c.stolen * 0.5); s.gold += back; txt += ` ${cap(he(c))} has been skimming: about ${fmt(c.stolen)} gold gone. You claw back ${fmt(back)}.`; c.stolen = 0; c.caught = 1; c.op -= 10; }
  if (found.includes("lazy")) txt += ` ${cap(he(c))} does half the work the seat needs.`;
  if (found.includes("ambitious")) txt += ` ${cap(he(c))} has been writing to your lords about ${his(c)} own future.`;
  if (found.includes("zealous")) txt += ` ${cap(he(c))} writes to the Hierarch every week.`;
  if (!found.length && !c.caught) { txt += " The books are clean."; c.op += 3; }
  return txt;
};
BL.candTraits = c => knownTraits(c);
BL.rewardCost = s => s.title >= 6 ? 200 : 100;
BL.reward = function (s, seat) {
  const c = s.court.seats[seat]; if (!c) return "";
  if (c.rewarded > s.turn - 4) return "You rewarded them this year.";
  const cost = BL.rewardCost(s); if (s.gold < cost) return `A fitting reward costs ${cost} gold.`;
  s.gold -= cost; c.rewarded = s.turn; c.op = clamp(c.op + (c.traits.includes("greedy") ? 14 : 10), 0, 100);
  return `${c.name} accepts a gift of ${fmt(cost)} gold and a place at your table.`;
};

/* ---------- the approval list ---------- */
const always = new Set(["arrest"]);
function limitOf(s) { return Math.max(100, Math.round(s.gold * 0.1)); }
function ask(s, seat, o) {
  const K = s.court, c = K.seats[seat]; if (!c || K.asks.some(a => a.kind === o.kind && a.key === o.key)) return;
  const a = Object.assign({ id: nid(s), seat, who: c.name, until: s.turn + 2, cost: 0 }, o);
  const can = !always.has(a.def) && (c.auth === "full" || (c.auth === "limits" && a.cost <= limitOf(s)));
  if (can) { const t = ASK[a.kind](s, a, a.def); K.log.unshift(`${BL.seatName(s, seat)} ${c.name}: ${t}`); say(s, `Your ${BL.seatName(s, seat).toLowerCase()} acted: ${t}`); }
  else K.asks.push(a);
}
const ASK = {
  levy(s, a, k) {
    if (k !== "yes") return "No special levy this season.";
    const c = s.court.seats.treasurer, g = a.gold;
    let take = g; if (c && c.traits.includes("greedy")) { const sk = Math.round(g * 0.25); c.stolen += sk; take -= sk; }
    s.gold += take; for (const id of BL.sworn(s)) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op - 3, 0, 100);
    for (const id of BL.direct(s)) s.realm.hold[id].scar = clamp((s.realm.hold[id].scar || 0) + 0.03, 0, 0.6);
    return `A special levy: +${fmt(take)} gold. Your lords grumble.`;
  },
  trouble(s, a, k) {
    const r = s.realm.hold[a.key]; if (!r || !r.trouble) return "The trouble had already ended.";
    if (k !== "yes") return `The trouble at ${hm(a.key)} is left to you.`;
    const w = BL.seatWork(s, "marshal");
    if (chance(s, clamp(0.35 + w * 0.06, 0.3, 0.9))) { BL.clearTrouble(s, a.key, "by your marshal's men"); return `The garrison of ${hm(a.key)} put an end to the trouble.`; }
    r.gar = Math.round(r.gar * 0.8); return `The garrison of ${hm(a.key)} went out and came back bloodied. The trouble goes on.`;
  },
  garrison(s, a, k) {
    if (k !== "yes") return "No new men for the garrison.";
    if (s.gold < a.cost) return "There wasn't the gold.";
    s.gold -= a.cost; const r = s.realm.hold[a.key]; r.gar += 150; return `${hm(a.key)}'s garrison grows by 150 (-${fmt(a.cost)} gold).`;
  },
  plot(s, a, k) {
    const r = s.realm.hold[a.key]; if (!r || !r.lord || r.liege !== "you") return "The plot came to nothing.";
    const L = r.lord;
    if (k === "gift") { if (s.gold < a.cost) return "There wasn't the gold."; s.gold -= a.cost; L.op = clamp(L.op + 15, 0, 100); return `${L.name} accepts your gift and stops answering other houses' letters.`; }
    if (k === "arrest") {
      BL.addPrisoner(s, { name: L.name, sex: L.sex, kind: "lord", house: null, val: Math.round(HD(a.key).levy * 0.4), from: a.key }, L); for (const k in s.court.seats) if (L.uid != null && s.court.seats[k] && s.court.seats[k].uid === L.uid) s.court.seats[k] = null;
      r.lord = null; r.gar = Math.max(r.gar, 80); for (const id of BL.sworn(s)) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op - 5, 0, 100);
      return `${L.name} is taken in the night and goes to your cells. ${hm(a.key)} is yours to rule. Your other lords are uneasy.`;
    }
    L.watched = s.turn + 4; return `Your spymaster keeps watching ${L.name}.`;
  },
  favour(s, a, k) {
    const r = s.realm.hold[a.key]; if (!r || !r.lord) return "";
    if (k !== "yes") { r.lord.op = clamp(r.lord.op - 4, 0, 100); return `${r.lord.name} is refused, and takes it badly.`; }
    if (s.gold < a.cost) return "There wasn't the gold.";
    s.gold -= a.cost; r.lord.op = clamp(r.lord.op + 12, 0, 100); return `${r.lord.name} gets ${fmt(a.cost)} gold for ${his(r.lord)} harvest and remembers it.`;
  },
  book(s, a, k) {
    if (k !== "yes") return "The scholar's copy goes elsewhere.";
    if (s.gold < a.cost) return "There wasn't the gold."; if (s.books.includes(a.key)) return "";
    s.gold -= a.cost; s.books.push(a.key); s.market.books = s.market.books.filter(b => b !== a.key); return `A copy of ${C.BOOKS[a.key].name} for your library (-${fmt(a.cost)} gold).`;
  }
};
BL.answerAsk = function (s, id, k) {
  const K = s.court, a = K.asks.find(x => x.id === id); if (!a) return "";
  K.asks = K.asks.filter(x => x !== a);
  const t = ASK[a.kind](s, a, k); if (t) K.log.unshift(t); return t;
};
function makeAsks(s) {
  const K = s.court, R = s.realm;
  K.asks = K.asks.filter(a => a.until > s.turn);
  if (K.seats.treasurer && chance(s, 0.25)) {
    const g = Math.round(BL.direct(s).reduce((a, id) => a + BL.holdingGold(s, id), 0) * 0.35); const c = K.seats.treasurer;
    if (g >= 60) ask(s, "treasurer", { kind: "levy", key: "levy", title: "A special levy", text: `${c.name} proposes a special levy on your own lands: about ${fmt(g)} gold now. Your lords will grumble and the villages will feel it.`, gold: g, cost: 0, opts: [["yes", "Raise it"], ["no", "Not now"]], def: c.traits.includes("greedy") || s.gold < BL.councilWages(s) * 3 ? "yes" : "no" });
  }
  if (K.seats.marshal) {
    for (const id of BL.troubles(s)) if (!R.hold[id].lord) { const t = R.hold[id].trouble; ask(s, "marshal", { kind: "trouble", key: id, title: `Trouble at ${hm(id)}`, text: `${C.TROUBLES[t.kind].name} at ${hm(id)}. Your ${BL.seatName(s, "marshal").toLowerCase()} can send its garrison out against them.`, opts: [["yes", "Send the garrison"], ["no", "Leave it to me"]], def: "yes" }); break; }
    for (const th of R.threats) { const r = R.hold[th.id]; if (r && r.liege === "you" && !r.lord && r.gar < 300) { ask(s, "marshal", { kind: "garrison", key: th.id, title: `${hm(th.id)} is besieged`, text: `House ${C.HOUSES[th.house].name} besieges ${hm(th.id)}. Smuggle in 150 more men?`, cost: 300, opts: [["yes", "Send 150 men (300 gold)"], ["no", "No"]], def: s.gold >= 900 ? "yes" : "no" }); break; } }
  }
  if (K.seats.spymaster) {
    const w = BL.seatWork(s, "spymaster");
    const sus = BL.sworn(s).filter(id => R.hold[id].lord.op < 30 && !(R.hold[id].lord.watched > s.turn) && !R.hold[id].lord.head);
    if (sus.length && chance(s, clamp(0.2 + w * 0.06, 0.2, 0.75))) { const id = sus[0], L = R.hold[id].lord; ask(s, "spymaster", { kind: "plot", key: id, title: `${L.name} is plotting`, text: `${L.name} of ${hm(id)} has been writing to other houses and counting ${his(L)} spears. Opinion of you: ${Math.round(L.op)}.`, cost: 200, opts: [["gift", `Win ${him(L)} back (200 gold)`], ["arrest", `Arrest ${him(L)}`], ["watch", "Keep watching"]], def: s.gold >= 600 ? "gift" : "watch" }); }
  }
  if (K.seats.hand && chance(s, 0.3)) {
    const ids = BL.sworn(s).filter(id => R.hold[id].lord.op < 55); if (ids.length) { const id = pick(s, ids), L = R.hold[id].lord; ask(s, "hand", { kind: "favour", key: id, title: `${L.name} asks for help`, text: `A poor harvest at ${hm(id)}. ${L.name} asks for 150 gold.`, cost: 150, opts: [["yes", "Give it"], ["no", "Refuse"]], def: s.gold >= 800 ? "yes" : "no" }); }
  }
  if (K.seats.scholar && chance(s, 0.2)) {
    const left = Object.keys(C.BOOKS).filter(b => !s.books.includes(b)); if (left.length) { const b = pick(s, left), cost = Math.round(C.BOOKS[b].price * 0.7); ask(s, "scholar", { kind: "book", key: b, title: "A copy for sale", text: `A travelling scholar offers a copy of ${C.BOOKS[b].name} for ${fmt(cost)} gold.`, cost, opts: [["yes", `Buy it (${fmt(cost)} gold)`], ["no", "No"]], def: s.gold >= cost * 4 ? "yes" : "no" }); }
  }
}

/* ---------- prisoners ---------- */
BL.addPrisoner = function (s, o, p) { initCourt(s); s.court.prisoners.push(BL.goes(s, p, Object.assign({ id: nid(s), since: s.turn, house: null, val: 50, kind: "knight" }, o))); };   // p: whoever they were until now
BL.judge = function (s, id, how) {
  const K = s.court, p = K.prisoners.find(x => x.id === id); if (!p) return "";
  K.prisoners = K.prisoners.filter(x => x !== p);
  const W = p.house && s.realm.houses[p.house];
  // A reciprocal exchange grants neither the ransom nor a favour for mercy.
  if (how === "exchange") return `${p.name} walks free under the flag of truce.`;
  if (how === "ransom") { if (W) W.op += 5; return `${p.name} is ransomed home. ${gain(s, { gold: p.val })}.`; }
  if (how === "release") { if (W) W.op += 12; for (const k of BL.sworn(s)) s.realm.hold[k].lord.op = clamp(s.realm.hold[k].lord.op + 1, 0, 100); return `${p.name} walks free. ${gain(s, { renown: p.kind === "head" ? 8 : 3 })}.`; }
  if (how === "execute") {
    const big = p.kind === "head" || p.kind === "lord";
    if (W) W.op -= p.kind === "head" ? 40 : 20;
    if (big) for (const k of BL.sworn(s)) { const L = s.realm.hold[k].lord; if (!L.traits.includes("cruel")) L.op = clamp(L.op - (p.kind === "head" ? 6 : 3), 0, 100); }
    chron(s, `Executed ${p.name}.`, p.kind === "head");
    return `${p.name} dies on the block. ${gain(s, { infamy: p.kind === "head" ? 12 : big ? 5 : 1, renown: big ? 2 : 0 })}.`;
  }
  return "";
};

/* ---------- the Pillars ---------- */
BL.swear = function (s, cid) {
  const K = s.court; if (K.wall.length >= BL.wallSeats(s)) return "Every seat among the Pillars is taken.";
  const w = K.wallC.find(x => x.id === +cid); if (!w) return "They're gone.";
  capLive(s, w); K.wallC = K.wallC.filter(x => x !== w);
  if (w.capId) { const co = s.companies.find(c => c.captain && c.captain.id === w.capId); if (co) co.captain = BL.newCaptain(s, { traits: 1, bond: 25 }); }
  w.since = s.turn; K.wall.push(w); K.roll.push(w.name); BL.bookSync(s);
  if (s.title >= 6 && !K.wall.some(x => x.keeper)) w.keeper = 1;
  chron(s, `${w.name} swore to the Pillars.`);
  return `${w.name} kneels and swears to the Pillars, for life.${w.capId ? " A new captain takes the company." : ""}`;
};
BL.vetWall = function (s, cid, how) {
  const w = s.court.wallC.find(x => x.id === +cid) || BL.wallById(s, +cid); if (!w) return "";
  if (how === "spy") {
    const sp = s.court.seats.spymaster; if (!sp) return "You have no spymaster.";
    if (w.spied) return "Your spymaster has looked already.";
    w.spied = 1; const p = clamp(0.4 + BL.seatWork(s, "spymaster") * 0.06, 0.4, 0.95);
    w.conKnown = 1; if (chance(s, p)) w.flawKnown = 1;
    (w.found = w.found || []).push({ by: "Spymaster", t: `${C.CONSCIENCE[w.con].name.toLowerCase()}${w.flawKnown ? `; ${w.flaw === "none" ? "no flaw" : C.FLAWS[w.flaw].name.toLowerCase()}` : "; flaw not found"}` });
    return `${sp.name} looked into ${w.name}: ${C.CONSCIENCE[w.con].name.toLowerCase()}${w.flawKnown ? `, ${w.flaw === "none" ? "and no flaw worth knowing" : `and ${C.FLAWS[w.flaw].name.toLowerCase()}`}` : ", but nothing more"}.`;
  }
  if (s.gold < 40) return "Asking around costs 40 gold.";
  if (w.asked) return "You've asked already.";
  s.gold -= 40; w.asked = 1; w.conKnown = 1; if (chance(s, 0.4)) w.flawKnown = 1;
  (w.found = w.found || []).push({ by: "People say", t: `${C.CONSCIENCE[w.con].name.toLowerCase()}${w.flawKnown ? `; ${w.flaw === "none" ? "nothing worse" : C.FLAWS[w.flaw].name.toLowerCase()}` : ""}` });
  return `Old comrades talk about ${w.name}: ${C.CONSCIENCE[w.con].name.toLowerCase()}${w.flawKnown ? `, ${w.flaw === "none" ? "nothing worse" : C.FLAWS[w.flaw].name.toLowerCase()}` : ""} (-40 gold).`;
};
BL.wallGift = function (s, id) {
  const w = BL.wallById(s, +id); if (!w || BL.absent(w)) return "";
  if (w.gift > s.turn - 4) return "You gave them something this year.";
  if (s.gold < 60) return "A fitting gift costs 60 gold.";
  s.gold -= 60; w.gift = s.turn; w.bond = clamp(w.bond + (w.flaw === "greedy" ? 10 : 6), 0, 100); return `${w.name} accepts a fine horse and harness (-60 gold).`;
};
BL.makeKeeper = function (s, id) { for (const w of s.court.wall) w.keeper = w.id === +id ? 1 : 0; const w = BL.wallById(s, +id); return w ? `${w.name} is the First Pillar.` : ""; };
BL.release = function (s, id) {
  const K = s.court, w = BL.wallById(s, +id); if (!w || BL.postOf(s,w)==="away") return "";
  K.wall = K.wall.filter(x => x !== w);
  BL.arrangePosts(s);
  chron(s, `Released ${w.name} from the Pillars.`);
  let t = `You release ${w.name} from vows meant to last a lifetime. ${gain(s, { renown: -3 })}.`;
  if (w.knows && w.bond < 50 && w.con !== "ruthless") t += ` ${cap(he(w))} knows what you are. ${gain(s, { suspicion: 20 })}.`;
  return t;
};
BL.wallFall = function (s, w, where) { s.court.wall = s.court.wall.filter(x => x !== w); chron(s, `${w.name} of the Pillars fell ${where}.`, true); };
function wallSees(s, why) {
  const K = s.court; if (!K || (s.crown && s.crown.revealed)) return;
  for (const w of K.wall) if (!w.knows && !BL.absent(w) && !s.queue.includes("wall_secret:" + w.id)) { w.knows = 1; s.queue.push("wall_secret:" + w.id); w.sawWhy = why; }
}
BL.wallSees = wallSees;
/* ---------- v1.3.2 (Renzio): the Book of Pillars ----------
   A page for every knight who ever swore to your Pillars, kept for as long as your line lasts: where they came from,
   when they swore, the battles they rode in, what the chronicle says of them, and how it ended. */
const BOOK_DEEDS = 48, BOOK_PAGE = 8;   // a great knight fills more than one page (8 deeds a page, up to 6 pages)
BL.BOOK_PAGE = BOOK_PAGE;
function bookPage(s, w, old) {
  return { id: w.id, name: w.name, sex: w.sex, src: w.src || "", sworn: old ? null : BL.date(s), swornYear: old ? null : s.year, age: w.age || null, ruler: s.hero.name, deeds: [], battles: 0, first: null, end: null, black: 0, old: old ? 1 : 0 };
}
/* v8.2.1 (Renzio's Ser Bastian Halloran: he left over what was done, and his page said he'd broken his oath): how somebody left is written down as they go,
   and never guessed from the words in the season's report */
const LEFT = { disgust: "Couldn't stomach what you'd done, and left the Pillars.", secret: "Learned what you are, and left the Pillars.", neglect: "Was never once asked for counsel, and left the Pillars.", released: "Asked to be released, and you said yes." }, BROKE = "Broke the oath and left the Pillars.";
BL.wallLeaves = function (s, w, why) {
  const K = s.court; if (!K || !K.wall.includes(w)) return; const p = BL.bookSync(s).find(x => x.id === w.id && !x.end);
  if (p) { p.inf = s.infamy; p.end = { d: BL.date(s), t: LEFT[why], died: 0 }; }
  K.wall = K.wall.filter(x => x !== w); BL.arrangePosts && BL.arrangePosts(s);
};
// pages written before that: only what the save itself still knows. Whoever nothing speaks for stays as they are
function mendPage(s, p) {
  p.mend = 1; if (!p.black || !p.end || p.end.t !== BROKE) return;
  const r = ((s.dep && s.dep.rivals) || []).find(r => r.from === "wall" && r.name === p.name), n = p.snap || {}, g = r ? Math.round(r.grudge * 100) / 100 : null, bitter = n.flaw === "bitter";
  const could = (!p.snap || n.con === "honourable") && (p.inf == null || p.inf >= 20);   // the kind who can't stomach things, and there was something to stomach
  const why = (s.chronicle || []).some(c => c && c.t && c.t.includes(p.name) && /after learning what you are/.test(c.t)) ? "secret"
    : could && g === 45 ? "disgust"   // what somebody who watched you ask forgiveness, and didn't believe it, always left with
    : r && r.knows ? "secret" : bitter && (g == null || g >= 55) ? "neglect" : could && ([5, 25, 65, 85].includes(g) || !r && p.snap) ? "disgust" : bitter ? "neglect" : "";   // (bought off or sent from the gate since, it moves by twenty)
  if (!why) return; p.black = 0; p.end.t = LEFT[why]; if (p.inf == null) p.inf = s.infamy;
}
BL.bookSync = function (s) {
  const K = s.court; if (!K) return [];
  if (!K.book) {   // old saves: today's Pillars get pages; earlier names get a line
    K.book = [];
    const cur = K.wall.map(w => w.name);
    for (const n of (K.roll || [])) if (!cur.includes(n) && !K.book.some(p => p.name === n)) K.book.push(Object.assign(bookPage(s, { id: null, name: n }, 1), { end: { t: "Sworn before the Book was kept." } }));
    for (const w of K.wall) { const p = bookPage(s, w, w.since == null); if (w.since != null) { p.swornYear = s.year - Math.floor((s.turn - w.since) / 4); p.sworn = `year ${p.swornYear}`; } K.book.push(p); }
  }
  const B = K.book, chronFor = (name, from) => (s.chronicle || []).filter((c, i) => i >= from && typeof c === "object" && c.t && c.t.includes(name) && !/swore to (the|your) Pillars/.test(c.t));
  for (const w of K.wall) {
    let p = B.find(x => x.id === w.id && !x.end);
    if (!p) { p = bookPage(s, w); p.ci = (s.chronicle || []).length; B.push(p); }
    p.name = w.name; p.battles = w.battles || 0; p.snap = { sword: w.sword, skill: w.skill, con: w.con, flaw: w.flaw, sex: w.sex, born: BL.bornIn(s, w.age || 25), kit: BL.carry(w, {}) };   // v3.0.8: to bring them back; v7.0.0: and what they carried
    if (w.keeper && !p.first) p.first = BL.date(s);
    for (const d of (w.deeds || [])) if (!p.deeds.includes(d)) p.deeds.push(d);
    w.deeds = [];
    for (const c of chronFor(w.name, p.ci || 0)) { const t = `${c.d}: ${c.t}`; if (!p.deeds.includes(t)) p.deeds.push(t); }
    p.ci = (s.chronicle || []).length;
    if (p.deeds.length > BOOK_DEEDS) p.deeds = p.deeds.slice(-BOOK_DEEDS);
  }
  for (const p of B) if (p.end && !p.mend) mendPage(s, p);
  for (const p of B) if (!p.end && p.id != null && !K.wall.some(w => w.id === p.id)) {
    const lines = (s.chronicle || []).slice(p.ci || 0).filter(c => typeof c === "object" && c.t && c.t.includes(p.name)).map(c => c.t).concat((s.report || []).filter(t => typeof t === "string" && t.includes(p.name)));
    const last = lines[lines.length - 1] || "";
    p.black = 0; p.mend = 1;
    const died = /fell|died|dead|killed|slain/i.test(last); p.inf = s.infamy;
    p.end = { d: BL.date(s), t: died ? last.replace(/^.*?(fell|died)/, (m, v) => `${v[0].toUpperCase()}${v.slice(1)}`) : /release/i.test(last) ? "Released from the vows." : /vows or no vows/.test(last) ? LEFT.neglect : /learning what you are|what you've been doing|leaves your service|goes with your leave|throws the purse/i.test(last) ? (/learning what you are|leaves your service|throws the purse/.test(last) ? LEFT.secret : /goes with your leave/.test(last) ? "Couldn't stomach what you'd done; you let them go." : LEFT.disgust) : last ? `Left the Pillars: ${last.replace(/\s*[+-]\d.*$/, "").slice(0, 140)}` : "Left the Pillars.", died: died ? 1 : 0 };
  }
  return B;
};
// a deed worth writing down, kept on the knight until the Book is next opened
BL.bookDeed = (s, w, t) => { if (w) (w.deeds = w.deeds || []).push(`${BL.date(s)}: ${t}`); };

/* ---------- land and titles ---------- */
// v5.1.1: in an enemy cell or out on a mission. Nobody hands them anything, or takes land from there.
BL.absent = p => !!(p && (p.held || p.away || p.gone || p.taken === 1));   // v7.8.0: and taken, after a lost fight (costs.js)
BL.grantables = s => {
  const safe = BL.direct(s).filter(id => !BL.isFallen(s,id));
  return safe.length > 1 ? safe.filter(id => id !== "kingsreach") : [];
};
BL.grantees = function (s) {
  const out = [];
  for (const co of s.companies) if (co.captain) out.push({ id: "cap:" + co.id, name: co.captain.name, desc: `Captain of ${co.name}, command ${co.captain.skill}. The company gets a new captain.` });
  for (const k in s.court.seats) { const c = s.court.seats[k]; if (c && !c.companion) out.push({ id: "cou:" + k, name: c.name, desc: `Your ${BL.seatName(s, k)}. Keeps the seat.` }); }
  out.push({ id: "knight", name: "A knight of your household", desc: "Someone loyal, with no great talent." });
  return out;
};
BL.grantLand = function (s, hid, who) {
  const r = s.realm.hold[hid]; if (!BL.grantables(s).includes(hid)) return "You can't grant that.";
  let p = null, src = "";
  if (who.startsWith("cap:")) { const co = s.companies.find(c => c.id === +who.slice(4)); if (!co) return ""; p = co.captain; src = "captain"; co.captain = BL.newCaptain(s, { traits: 1, bond: 25 }); }
  else if (who.startsWith("cou:")) { p = s.court.seats[who.slice(4)]; if (!p) return ""; p.op = clamp(p.op + 20, 0, 100); p.landed = hid; src = "councillor"; }
  else p = { name: BL.unlike(s, `Ser ${pick(s, C.NAMES.m)} ${pick(s, C.MINOR_SURNAMES)}`, "m"), sex: "m", skill: ri(s, 2, 4) };
  const sex = p.sex || "m", nm = p.name.replace(/^(Ser|Dame) /, "");
  r.lord = { name: `${sex === "f" ? "Lady" : "Lord"} ${nm}`, sex, traits: src === "captain" && p.traits && p.traits.includes("loyal") ? ["loyal"] : (chance(s, 0.5) ? ["loyal"] : []), gen: clamp(Math.round((p.skill || 3) * 0.7), 1, 7), op: 82, opL: 0, house: nm.split(" ").slice(-1)[0], banner: null, granted: 1 };
  if (src) { BL.landed(p, BL.carry(p, r.lord)); r.lord.sword = p.sword; if (p.age) { r.lord.born = BL.bornIn(s, p.age); r.lord.die = Math.max(p.age + 6, 56 + (p.age * 7 + nm.length * 5) % 26); } }   // v7.0.0: the same person, the same years
  r.cast = null;
  for (const id of BL.sworn(s)) if (id !== hid) { const L = s.realm.hold[id].lord; if (L.traits.includes("proud")) L.op = clamp(L.op - 3, 0, 100); }
  chron(s, `Granted ${hm(hid)} to ${r.lord.name}.`, true);
  return `${r.lord.name} kneels as lord of ${hm(hid)}. You lose its rents but gain a lord who owes you everything.`;
};
BL.wardenOf = (s, prov) => s.court && s.court.wardens[prov];
BL.makeWarden = function (s, hid) {
  const r = s.realm.hold[hid]; if (!r || r.liege !== "you" || !r.lord) return "";
  const prov = HD(hid).prov; const old = s.court.wardens[prov];
  if (old && s.realm.hold[old] && s.realm.hold[old].lord) s.realm.hold[old].lord.op = clamp(s.realm.hold[old].lord.op - 30, 0, 100);
  s.court.wardens[prov] = hid; r.lord.op = clamp(r.lord.op + 20, 0, 100);
  return `${r.lord.name} is Warden of ${C.PROVINCES[prov].name}${old ? `. ${s.realm.hold[old].lord ? s.realm.hold[old].lord.name : "The old warden"} won't forget being passed over` : ""}. Wardens deal with trouble in their province themselves.`;
};
BL.revokeWarden = function (s, prov) {
  const id = s.court.wardens[prov]; if (!id) return ""; delete s.court.wardens[prov];
  const L = s.realm.hold[id] && s.realm.hold[id].lord; if (L) L.op = clamp(L.op - 35, 0, 100);
  for (const k of BL.sworn(s)) s.realm.hold[k].lord.op = clamp(s.realm.hold[k].lord.op - 3, 0, 100);
  return `${L ? L.name : "The warden"} is stripped of the wardenship. Every lord takes note.`;
};

/* ---------- the arts: Night March (B) and Wraith Host (A) ---------- */
BL.canNightMarch = s => !!s.origin && BL.artRank(s) >= 3 && s.hero.mana >= (BL.mCost ? BL.mCost(s, "necro", 3, C.NIGHT_MARCH_MANA) : C.NIGHT_MARCH_MANA);
const WM = s => BL.mCost ? BL.mCost(s, "necro", 4, C.WRAITH_MANA) : C.WRAITH_MANA, WSM = s => BL.mCost ? BL.mCost(s, "necro", 4, C.WRAITH_SIEGE_MANA) : C.WRAITH_SIEGE_MANA, WP = s => BL.mPow ? BL.mPow(s, "necro", 4) : 1;   // v1.8.4: mastery
BL.canWraiths = s => !!s.origin && BL.artRank(s) >= 4;
const _rc = BL.roundChoices;
BL.roundChoices = function (s) {
  const A = _rc(s), b = s.pending;
  if (b && b.type === "battle" && !b.led && !b.wraiths && BL.canWraiths(s)) A.unshift({ id: "wraiths", name: "Loose the Wraith Host", desc: `${WM(s)} mana. Cold shapes in the fog break their nerve and show you their formation. Doesn't use the round.${s.crown && s.crown.revealed ? "" : " Some will talk."}`, ok: s.hero.mana >= WM(s) });
  return A;
};
const _br = BL.battleRound;
BL.battleRound = function (s, choice, arg) {
  const b = s.pending;
  if (choice === "wraiths") {
    if (!b || b.type !== "battle" || b.wraiths || !BL.canWraiths(s) || s.hero.mana < WM(s)) return;
    s.hero.mana -= WM(s); b.wraiths = 1; b.known = 1; b.morale.them -= Math.round(30 * WP(s)); b.mom = (b.mom || 0) + 0.4;
    b.log.push(`A grey fog rolls over their line, and the Wraith Host walks in it. Men scream at shapes that aren't there. Their ${C.TACTICS[b.tThem].name.toLowerCase()} falls apart at the edges.`);
    if (!(s.crown && s.crown.revealed)) b.log.push(gain(s, { suspicion: 7 }) + ".");
    X.addNecro(s, 6); wallSees(s, "the Wraith Host");
    return;
  }
  return _br(s, choice, arg);
};
const _sa = BL.siegeActions;
BL.siegeActions = function (s) {
  const A = _sa(s);
  if (BL.canWraiths(s)) A.splice(2, 0, { id: "siege_wraiths", name: "Send the wraiths into the walls", desc: `${WSM(s)} mana. A season of nights nobody inside sleeps through. They'll hold a season less, and some will desert.`, ok: s.hero.mana >= WSM(s), why: `Needs ${WSM(s)} mana.`, plan: false });
  return A;
};
X.TRACK.BOTH.siege_wraiths = 1;
X.ACT.siege_wraiths = function (s) {
  const S2 = s.siege; if (!S2) return;
  s.hero.mana -= WSM(s); BL.siegeTake(s, S2, 1); S2.gar = Math.round(S2.gar * (1 - 0.12 * WP(s))); S2.mor = Math.max(0, (S2.mor != null ? S2.mor : 60) - Math.round(12 * WP(s))); X.addNecro(s, 8);
  say(s, `For a whole season the wraiths walked the walls of ${hm(S2.target)}. Men threw themselves from the battlements. ${s.crown && s.crown.revealed ? "" : gain(s, { suspicion: 6 }) + "."}`.trim());
  wallSees(s, "the wraiths on the walls");
  X.ACT.siege_starve(s);
};
// Night March also makes the rider harder to trace
const _ad = BL.afterDay;
BL.afterDay = function (s, dayId) {
  const before = s.night ? s.night.trail : 0;
  if (_ad) _ad(s, dayId);
  if (s.night && s.origin && BL.artRank(s) >= 3 && s.night.trail > before) s.night.trail = Math.round((before + (s.night.trail - before) * 0.8) * 10) / 10;
};

/* ---------- holding court ---------- */
X.ACT.hold_court = function (s) {
  const pool = ["court_land", "court_thief", "court_widow", "court_deserter", "court_tithe", "court_duel", "court_merchant"];
  if (s.origin) pool.push("court_witch", "court_witch");
  // v2.7.5 (Renzio: fewer repeats): cases you judged in the last year wait their turn while there are others
  const fresh = pool.filter(x => !(s.evAt && s.evAt[x] != null && s.turn - s.evAt[x] < 4)); if (new Set(fresh).size >= 2) pool.splice(0, pool.length, ...fresh);
  const a = pick(s, pool); let b = pick(s, pool.filter(x => x !== a));
  for (const id of BL.sworn(s)) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op + 1, 0, 100);
  say(s, `You held court at ${s.title >= 6 ? "Kingsreach" : "your hall"}. Lords and commoners came with their troubles.`);
  X.openEvent(s, b); X.openEvent(s, a);
};
const _ext = BL.extActions;
BL.extActions = function (s, add) {
  if (_ext) _ext(s, add);
  if (s.title >= 4) add("hold_court", "Hold court", "Judge two cases in your hall. Your lords like to be heard, and it's a fine alibi.");
};

/* ---------- hooks into the rest ---------- */
BL.rentFactor("treasurer", "Your treasurer", s => {
  const c = s.court && s.court.seats.treasurer;
  return c ? 1 + Math.min(0.25, BL.seatWork(s, "treasurer") * 0.025) - (c.traits.includes("greedy") ? 0.06 : 0) : 1;
});
const _pm = BL.poolMult;
BL.poolMult = s => (_pm ? _pm(s) : 1) * (s.court && s.court.seats.marshal ? 1 + Math.min(0.3, BL.seatWork(s, "marshal") * 0.03) : 1);
const _om = BL.outlawMult;
BL.outlawMult = s => (_om ? _om(s) : 1) * (s.court && s.court.seats.justice ? 1 - Math.min(0.4, BL.seatWork(s, "justice") * 0.04) : 1);
BL.scholarHelps = s => !!(s.court && s.court.seats.scholar && BL.seatWork(s, "scholar") >= 3);
const _obs = BL.onBattleStart;
BL.onBattleStart = function (s, b) {
  if (_obs) _obs(s, b);
  const K = s.court; if (!K || b.led || !K.wall.length) return;
  const bonus = Math.min(20, K.wall.length * 4) + (K.wall.some(w => w.keeper) ? 4 : 0);
  b.morale.you += bonus; if (b.hollowHost) return;   // v7.0.0: nothing living follows you down there
  b.wallsworn = K.wall.map(w => w.id);
  b.log.push(`The Pillars ride at your side: ${K.wall.map(w => w.name).join(", ")}.`);
};
const _obe = BL.onBattleEnd;
BL.onBattleEnd = function (s, b) {
  if (_obe) _obe(s, b);
  const K = s.court; if (!K || !b.wallsworn) return;
  for (const id of b.wallsworn) { const w = BL.wallById(s, id); if (!w) continue; w.battles++; w.bond = clamp(w.bond + (b.result === "won" ? 3 : 1), 0, 100);
    if (b.big || b.start.them >= 4000 || (b.result === "won" && b.start.them > b.start.you * 1.25 && b.start.them >= 500)) BL.bookDeed(s, w, `${b.result === "won" ? "Rode to victory" : "Fought and lost"} at ${C.PLACES[b.place].name}, ${BL.fmt(b.start.you)} against ${BL.fmt(b.start.them)}.`);
    if (b.result !== "won" && b.result !== "declined" && chance(s, 0.04 * BL.swordGuard(w))) { say(s, `${w.name} of the Pillars fell covering your retreat.`); BL.wallFall(s, w, `at ${C.PLACES[b.place].name}`); } }
  if (b.summoned) wallSees(s, "the dead in battle");
};
// the dead over the walls at night: your guards are there
const _sn = X.ACT.siege_night;
if (_sn) X.ACT.siege_night = function (s, o) { wallSees(s, "the dead going over the walls"); return _sn(s, o); };

/* ---------- each season ---------- */
BL.courtSeason = function (s) {
  if (s.title < 4) return;
  initCourt(s); const K = s.court, R = s.realm;
  if (s.season === 0) waitSeason(s); if (!Object.keys(K.cands).length || s.season === 0) refreshCands(s);
  for (const k in K.seats) if (K.seats[k] && !BL.seatsFor(s).includes(k)) { const c = K.seats[k]; if (c.companion) K.seats[k] = null; else say(s, `You've no ${BL.seatName(s, k)}'s chair to offer any more. ${BL.dismiss(s, k)}`); }
  // companion gone?
  for (const k in K.seats) { const c = K.seats[k]; if (c && c.companion && !(s.companion && s.companion.alive)) K.seats[k] = null; }
  // wages
  const w = BL.councilWages(s);
  if (w > 0) {
    if (s.gold >= w) { s.gold -= w; say(s, `Your council's wages: -${fmt(w)} gold.`); }
    else { s.gold = 0; for (const c of Object.values(K.seats)) if (c) c.op -= 8; say(s, "You couldn't pay your council in full. They noticed."); }
  }
  for (const k in K.seats) {
    const c = K.seats[k]; if (!c) continue;
    c.op = clamp(c.op + (c.traits.includes("ambitious") && !c.landed ? -0.5 : 0.5) + (c.traits.includes("loyal") ? 0.5 : 0), 0, 100);
    if (c.traits.includes("greedy") && k === "treasurer") c.stolen += Math.round(BL.direct(s).reduce((a, id) => a + BL.holdingGold(s, id), 0) * 0.06);
    // the spymaster reads people
    if (k === "spymaster") {
      const sw = BL.seatWork(s, "spymaster");
      const others = Object.values(K.seats).filter(x => x && x !== c);
      for (const o of others) for (const t of o.traits) if (C.COUNCIL_TRAITS[t].hidden && !o.known.includes(t) && chance(s, sw * 0.02)) { o.known.push(t); K.log.unshift(`${c.name} found out ${o.name} is ${C.COUNCIL_TRAITS[t].name.toLowerCase()}.`); }
      if (c.knows) s.suspicion = clamp(s.suspicion - 2, 0, 100);
      else if (s.suspicion >= 40 && !BL.absent(c) && !s.queue.includes("spy_knows") && chance(s, sw * 0.012)) s.queue.push("spy_knows");
    }
    // an unhappy ambitious councillor schemes; you're warned first
    if (c.traits.includes("ambitious") && c.op < 30 && !c.companion) {
      if (!c.warned) { c.warned = 1; say(s, `Rumour at court: ${c.name} has been dining with your lords a great deal.`); }
      else if (chance(s, 0.25)) {
        const stole = Math.round(s.gold * 0.1); s.gold -= stole; K.seats[k] = null;
        const id = BL.sworn(s).sort((a, b) => R.hold[a].lord.op - R.hold[b].lord.op)[0]; if (id) R.hold[id].lord.op = clamp(R.hold[id].lord.op - 15, 0, 100);
        say(s, `${c.name} has fled your court with ${fmt(stole)} gold${id ? `, and ${R.hold[id].lord.name} took ${his(c)} side` : ""}.`); chron(s, `${c.name} betrayed the council.`, true);
      }
    }
    // the High Justice keeps the small courts
    if (k === "justice" && !BL.did(s, "hold_court") && chance(s, 0.5)) gain(s, { renown: 1 });
    if (k === "scholar") gain(s, { gen: Math.round(BL.seatWork(s, "scholar") * 2) });
    if (k === "hand") for (const id of BL.sworn(s)) { const L = R.hold[id].lord; if (L.op < 55) L.op = clamp(L.op + 0.5, 0, 100); }
  }
  // the secret adviser
  const adv = Object.values(K.seats).find(c => c && c.companion);
  if (adv) {
    s.suspicion = clamp(s.suspicion - 2, 0, 100);
    if (BL.did(s, "train_art")) X.addNecro(s, Math.round(8 + adv.skill * 2));
    if (s.season === 3 && s.hero.lore < 5) say(s, `${adv.name}'s lessons, hidden among the ${BL.seatName(s, adv.seat).toLowerCase()}'s papers: ${gain(s, { lore: 1 })}.`);
  }
  // wardens settle trouble in their provinces
  for (const prov in K.wardens) {
    const id = K.wardens[prov], r = R.hold[id];
    if (!r || r.liege !== "you" || !r.lord) { delete K.wardens[prov]; continue; }
    for (const t of BL.troubles(s)) if (HD(t).prov === prov && R.hold[t].lord && chance(s, 0.4)) BL.clearTrouble(s, t, `by ${r.lord.name}, Warden of ${C.PROVINCES[prov].name}`);
  }
  // the Pillars
  for (const wl of K.wall.slice()) {
    wl.bond = clamp(wl.bond + 1 + (wl.flaw === "bitter" && wl.bond < 30 ? -2 : 0), 0, 100);
    if (wl.flaw === "bitter" && wl.bond < 15 && s.turn - wl.since > 8 && chance(s, 0.2)) { BL.wallLeaves(s, wl, "neglect"); say(s, `${wl.name} of the Pillars has gone, vows or no vows. ${cap(he(wl))} said you never once asked ${his(wl)} counsel.`); }
  }
  if (s.title >= 6 && K.wall.length && !K.wall.some(x => x.keeper)) K.wall[0].keeper = 1;
  BL.bookSync(s);
  // prisoners: a house's head in your cells keeps the house quiet
  for (const p of K.prisoners) if (p.house && s.realm.houses[p.house]) { const W = s.realm.houses[p.house]; if (p.kind === "head") { W.truce = Math.max(W.truce || 0, s.turn + 2); } W.op -= 1; }
  makeAsks(s);
  K.log = K.log.slice(0, 12);
};

// v2.8.9 (Renzio: "I should also have the option to tell them about my powers in their details page"): the same terms as when they see
BL.tellPillarOdds = (s, w) => w.bond >= 50 && w.flaw !== "zealot" ? 1 : clamp(0.25 + w.bond / 100 + s.hero.stats.presence * 0.02 + (w.con === "ruthless" ? 0.25 : w.con === "pragmatic" ? 0.1 : -0.05) - (w.flaw === "zealot" ? 0.35 : 0), 0.05, 0.95);
BL.tellPillar = function (s, id) {
  const w = BL.wallById(s, id); if (!w || !s.origin || w.knows) return "";
  const p = BL.tellPillarOdds(s, w); w.knows = 1;
  if (p >= 1) { w.bond = clamp(w.bond + 8, 0, 100); chron(s, `Told ${w.name} the truth.`); return `You tell ${w.name} the whole of it. ${cap(he(w))} listens, and swears again, to you and your secret. +8 bond.`; }
  if (chance(s, p)) { w.bond = clamp(w.bond + 10, 0, 100); chron(s, `Told ${w.name} the truth.`); return `It takes all night. In the end ${w.name} kneels again. "Then I guard that too." +10 bond.`; }
  BL.wallLeaves(s, w, "secret"); church(s, -10); chron(s, `${w.name} left your Pillars after learning what you are.`, true);
  return `${w.name} hears you out, then leaves your service before dawn. By the next new moon the Hierarch knows. ${gain(s, { suspicion: 25 })}.`;
};

/* ================= events ================= */
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
const ev = o => { o.manual = 1; E.push(o); };
const cw = s => BL.wallById(s, +s.evArg[0]);
const church = (s, n) => { if (s.crown) s.crown.church.gift += n; };
ev({ id: "wall_secret", valid: (s) => !!cw(s), title: s => `${cw(s).name} saw`,
  text: s => { const w = cw(s); const H = he(w), Hc = cap(H), saw = w.sawWhy || "the dead walk"; return `${w.bond >= 50 ? BL.voice(s, "wall_secret", [   // v6.0.0: four of them can see it on one day, and they don't all say it the same way
    `${w.name} saw ${saw}. ${Hc} finds you alone that night. "I swore to you, not to the Church," ${H} says.`,
    `${w.name} saw ${saw}. ${Hc} waits until the others are asleep. "I thought it was the fog," ${H} says. "Then the fog picked up an axe. You'd better tell me."`,
    `${w.name} has cleaned the same sword three times since. ${Hc} saw ${saw}. "I'm not asking to be let go," ${H} says. "I'm asking what I'm standing next to."`,
    `"One of them held the door for me," says ${w.name}, who saw ${saw}. ${Hc} doesn't seem to know whether that's better or worse. ${Hc} has come to you first.`]) : BL.voice(s, "wall_secret", [
    `${w.name} saw ${saw}. ${Hc} has barely spoken since. The Pillars swore to guard you, not to keep a witch's secrets.`,
    `${w.name} saw ${saw}, and has asked to stand the outside watch. Then the one after that. It's the one with the wind.`,
    `${w.name} saw ${saw}. ${Hc}'s been to chapel four times this week, and never used to know where it was.`,
    `${w.name} saw ${saw}. At supper ${H} moves ${w.sex === "f" ? "her" : "his"} chair, not very far, and then looks up and sees that you've seen.`])} (${BL.wallTier(w.bond)}, ${w.conKnown ? C.CONSCIENCE[w.con].name.toLowerCase() : "conscience unknown"}.)`; },
  choices: s => { const w = cw(s); return w.bond >= 50 && w.flaw !== "zealot" ? [{ t: "Tell them everything", go(s2, h) { w.bond = clamp(w.bond + 8, 0, 100); return `You tell ${w.name} the whole of it. ${cap(he(w))} listens, and swears again, to you and your secret.`; } }] : [
    { t: "Talk to them, honestly", hint: "Presence and your bond.", go(s2, h) { const p = clamp(0.25 + w.bond / 100 + s2.hero.stats.presence * 0.02 + (w.con === "ruthless" ? 0.25 : w.con === "pragmatic" ? 0.1 : -0.05) - (w.flaw === "zealot" ? 0.35 : 0), 0.05, 0.95);
      if (h.chance(s2, p)) { w.bond = clamp(w.bond + 10, 0, 100); return `It takes all night. In the end ${w.name} kneels again. "Then I guard that too."`; }
      BL.wallLeaves(s2, w, "secret"); church(s2, -10); return `${w.name} hears you out, then leaves your service before dawn. By the next new moon the Hierarch knows. ${h.gain(s2, { suspicion: 25 })}.`; } },
    { t: "Pay for silence", hint: "300 gold. Works on the greedy and the practical.", req: s2 => s2.gold < 300 ? "Not enough gold." : null, go(s2, h) { s2.gold -= 300;
      if (w.flaw === "greedy" || w.con !== "honourable" ? h.chance(s2, 0.85) : h.chance(s2, 0.3)) { w.bond = clamp(w.bond - 5, 0, 100); return `${w.name} takes the gold and says nothing. It sits between you now.`; }
      BL.wallLeaves(s2, w, "secret"); return `${w.name} throws the purse at your feet and leaves. ${h.gain(s2, { suspicion: 20 })}.`; } },
    { t: "Make sure they never speak", hint: "Your guard, murdered. The Hollow takes them.", go(s2, h) { s2.court.wall = s2.court.wall.filter(x => x !== w);
      s2.hollow.deathknight = (s2.hollow.deathknight || 0) + 1; s2.hollow.dkNames = s2.hollow.dkNames || []; s2.hollow.dkNames.push(w.name); BL.dkWas(s2, w.name, { k: "wall", sex: w.sex, y: s2.year });
      for (const o of s2.court.wall) o.bond = clamp(o.bond - 6, 0, 100);
      return `${w.name} doesn't come back from the night watch. Three days later ${he(w)} stands in the Hollow among your death knights, and doesn't remember why. ${h.gain(s2, { infamy: 8, suspicion: 5 })}.`; } }]; } });
ev({ id: "spy_knows", valid: s => !!s.court.seats.spymaster && !s.court.seats.spymaster.knows && !BL.absent(s.court.seats.spymaster), title: "Your spymaster knows",
  text: s => { const c = s.court.seats.spymaster; return `${c.name} closes the door. "The rumours about you. I've been tracing them, as is my job. They lead back here, and they're true." ${cap(he(c))} waits.`; },
  choices: s => { const c = s.court.seats.spymaster; return [
    { t: "Make them part of it", hint: "A gamble. Discreet and loyal spymasters keep it; a zealous one goes to the Church, and others may leave.", go(s2, h) { const ok = c.traits.includes("discreet") || c.traits.includes("loyal") || c.op >= 60 ? h.chance(s2, 0.85) : h.chance(s2, 0.45); if (c.traits.includes("zealous")) { s2.court.seats.spymaster = null; church(s2, -15); chron(s2, `${c.name}, your spymaster, left you for the Hierarch.`); return `${c.name} goes straight to the Hierarch. ${h.gain(s2, { suspicion: 30 })}.`; }
      if (ok) { c.knows = 1; c.op = clamp(c.op + 10, 0, 100); return `${c.name} nods slowly. From now on the reports about you get lost.`; }
      s2.court.seats.spymaster = null; chron(s2, `${c.name}, your spymaster, resigned and rode for Kingsreach.`); return `${c.name} resigns that night and rides for Kingsreach. ${h.gain(s2, { suspicion: 20 })}.`; } },
    { t: "Dismiss them, with a purse", hint: "400 gold. A purse doesn't always close a mouth.", req: s2 => s2.gold < 400 ? "Not enough gold." : null, go(s2, h) { s2.gold -= 400; s2.court.seats.spymaster = null; chron(s2, `${c.name}, your spymaster, left with a purse.`); return h.chance(s2, 0.7) ? `${c.name} takes the purse and retires to the coast.` : `${c.name} takes the purse, and talks anyway. ${h.gain(s2, { suspicion: 15 })}.`; } },
    { t: "Silence them for good", go(s2, h) { s2.court.seats.spymaster = null; chron(s2, `${c.name}, your spymaster, drowned in the moat.`); return `Your spymaster drowns in the moat. An accident, everyone agrees. ${h.gain(s2, { infamy: 6 })}.`; } }]; } });
// court cases
const lordsOp = (s, n) => { for (const id of BL.sworn(s)) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op + n, 0, 100); };
ev({ id: "court_land", title: "A field with two owners", text: "Two families claim the same field by the river. Both have witnesses; both witnesses are lying.",
  choices: [{ t: "Split it down the middle", go: (s, h) => `Neither family is happy, which means it was fair. ${h.gain(s, { renown: 1 })}.` },
    { t: "Favour the family your lord vouches for", go: (s, h) => { lordsOp(s, 2); return "Your lords see you back their people."; } },
    { t: "Take the field for yourself", go: (s, h) => `Your steward adds it to your rolls. ${h.gain(s, { gold: 40, renown: -1 })}.` }] });
ev({ id: "court_thief", title: "Bread from the granary", text: "A boy of twelve stole bread from your own granary in a hungry winter. His mother is on her knees.",
  choices: [{ t: "Let him go, and feed the family", go: (s, h) => `${h.gain(s, { renown: 2, gold: -5 })}. The story goes round the villages.` },
    { t: "A day in the stocks", go: (s, h) => "Justice is done, and nobody remembers it." },
    { t: "The law is the law: his hand", go: (s, h) => { lordsOp(s, 1); return `${h.gain(s, { infamy: 2 })}. Nobody steals from you again this year.`; } }] });
ev({ id: "court_widow", title: "A widow's son", text: "A knight's widow says her husband's brother is stealing her son's inheritance. The brother is a friend of one of your lords.",
  choices: [{ t: "Protect the boy's inheritance", go: (s, h) => { const id = BL.sworn(s)[0]; if (id) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op - 5, 0, 100); return `${h.gain(s, { renown: 3 })}.${id ? ` ${s.realm.hold[id].lord.name} is displeased.` : ""}`; } },
    { t: "Side with the brother", go: (s, h) => { lordsOp(s, 2); return "The brother keeps the land, and your lords keep their friend."; } }] });
ev({ id: "court_deserter", title: "A deserter", text: "One of your own soldiers ran from the line in your last fight. He says his wife was dying. She was.",
  choices: [{ t: "Pardon him", go: (s, h) => `${h.gain(s, { renown: 1 })}. Some of your sergeants grumble.` },
    { t: "Flog him and send him back", go: () => "He goes back to the ranks with a scarred back." },
    { t: "Hang him in front of the companies", go: (s, h) => `${h.gain(s, { infamy: 2 })}. No one else runs this year.` }] });
ev({ id: "court_tithe", title: "The Church's tithe", text: "A priest from Kingsreach says your lands owe the Church three years of tithes. He has the ledgers.",
  choices: [{ t: "Pay it (150 gold)", req: s => s.gold < 150 ? "Not enough gold." : null, go: (s, h) => { s.gold -= 150; church(s, 8); return "The priest blesses your hall on his way out."; } },
    { t: "Pay half and argue the rest", req: s => s.gold < 75 ? "Not enough gold." : null, go: (s, h) => { s.gold -= 75; church(s, 2); return "He leaves with half, and a grudge."; } },
    { t: "Throw out the ledgers", go: (s, h) => { church(s, -8); return `${h.gain(s, { renown: 1 })}. Your villages cheer; the Hierarch doesn't.`; } }] });
ev({ id: "court_duel", title: "Trial by combat", text: "Two knights accuse each other of murder and demand trial by combat before you.",
  choices: [{ t: "Allow it", go: (s, h) => `One of them dies on your floor. The court talks of nothing else. ${h.gain(s, { renown: 1 })}.` },
    { t: "Forbid it and judge yourself", hint: "One of them did it, and it's a hanging matter.", go: (s, h) => { lordsOp(s, -1); return "You hang the one whose story falls apart. The old lords mutter about tradition."; } },
    { t: "Fight the winner yourself", go: (s, h) => { h.fight(s, "knight", 1, "The winner wipes his blade and faces you.", "court_duel"); return ""; } }],
  after: (s, h, r) => r === "won" ? `You put the winner on the floor beside the loser. ${h.gain(s, { renown: 6 })}.` : `You yield before the whole court. It will be a long time before they forget. ${h.gain(s, { renown: -2 })}.` });
ev({ id: "court_merchant", title: "Tolls on the road", text: "Merchants complain your toll-keepers charge them twice. The toll-keepers say the merchants lie.",
  choices: [{ t: "Side with the merchants", go: (s, h) => `Trade picks up on your roads. ${h.gain(s, { gold: s.title >= 6 ? 600 : s.title >= 5 ? 200 : 60, renown: 1 })}.` },
    { t: "Side with your toll-keepers", go: (s, h) => `${h.gain(s, { gold: 60 })}. The merchants take the long road next year.` }] });
ev({ id: "court_witch", title: "The hedge-witch", text: "Villagers drag in an old woman. They say she raised a dead dog. The dog is here, and very dead. She looks at you a long moment, as if she knows something.",
  choices: [{ t: "Free her: there's no proof", go: (s, h) => { church(s, -6); return `The villagers mutter. A priest writes it down. ${h.gain(s, { suspicion: 4 })}.`; } },
    { t: "Give her to the Church", go: (s, h) => { church(s, 8); if (s.companion && s.companion.alive) s.companion.bond = clamp(s.companion.bond - 5, 0, 100); return `She doesn't look back at you as they take her. ${h.gain(s, { infamy: 1 })}.`; } },
    { t: "Take her into your household, quietly", hint: "She knows things.", go: (s, h) => `She works in your kitchens now, and talks at night. ${h.gain(s, { lore: 1, suspicion: 6 })}.` }] });


/* ---------- v0.6.6: the Lantern Watch of Kingsreach (Renzio asked) ----------
   A King's city watch. Its Lord Commander answers to the High Justice, and crime reports come to you through the Justice's asks.
   Crime 0-100 rises each season; the watch's men, its commander and the Justice push it down. */
C.WATCH = { name: "the Lantern Watch", head: "Lord Commander of the Lantern Watch", short: "Watch",
  gangs: ["the Tallow Men", "the Knives of the Low Quay", "the Grey Hands", "the Rook's Nest", "the Bell Street crew", "the Nine Fingers", "the Mudlark boys", "the Saltgate smugglers"],
  cmdFrom: ["a sergeant of the old watch", "a knight from the Kingsreach garrison", "a reformed thief-taker", "a sworn lord's bastard", "a veteran of your companies", "a magistrate's son"] };
BL.watchOn = s => !!(s.court && s.title >= 6 && s.realm && s.realm.hold.kingsreach && s.realm.hold.kingsreach.liege === "you");
function newWatchCmd(s) { const sex = chance(s, 0.25) ? "f" : "m"; return { name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${pick(s, C.MINOR_SURNAMES)}`, sex), sex, skill: ri(s, 3, 7), op: ri(s, 50, 65), honest: chance(s, 0.75) ? 1 : 0, src: pick(s, C.WATCH.cmdFrom), since: s.turn }; }
function initWatch(s) { const K = s.court; if (!K.watch) K.watch = { cmd: newWatchCmd(s), men: 400, crime: 45, log: [] }; return K.watch; }
BL.watch = s => BL.watchOn(s) ? initWatch(s) : null;
BL.watchWages = s => { const W = s.court && s.court.watch; return BL.watchOn(s) && W ? Math.round(W.men * 0.5 + (W.cmd ? 20 + W.cmd.skill * 8 : 0)) : 0; };
BL.watchPower = s => { const W = s.court.watch; return W.men / 150 + (W.cmd ? W.cmd.skill * (W.cmd.honest ? 1 : 0.6) : 0) + BL.seatWork(s, "justice") * 0.5; };
BL.crimeTier = c => c >= 75 ? "lawless" : c >= 55 ? "rife" : c >= 35 ? "common" : c >= 15 ? "kept down" : "quiet";
BL.watchMen = function (s, d) {
  const W = BL.watch(s); if (!W) return "";
  if (d > 0) { if (s.gold < 200) return "Not enough gold."; s.gold -= 200; W.men += 100; return "100 more lanterns on the streets (-200 gold)."; }
  if (W.men <= 100) return "The watch can't get smaller."; W.men -= 100; return "100 watchmen let go.";
};
/* v7.0.0 (Renzio: "it hides whether they're honest"): three people want the lantern, and they're the same three all year, however often you look.
   No dice: who they are comes from the year. What you hear of their honesty is what your Justice or your spymaster can swear to, or talk, or nothing;
   and talk is sometimes wrong. */
BL.watchCands = function (s) {
  const K = s.court, W = K && K.watch; if (!W || !BL.watchOn(s)) return []; const had = W.had && W.had.y === s.year ? W.had.n : [], out = [], eyes = Math.max(BL.seatWork(s, "justice"), BL.seatWork(s, "spymaster")), who = BL.seatWork(s, "justice") >= BL.seatWork(s, "spymaster") ? "justice" : "spymaster";
  for (let i = 0; i < 3; i++) {
    let h = Math.imul((s.seed ^ Math.imul(s.year * 3 + i + 1, 2654435761)) >>> 0, 1597334677) >>> 0; const r = () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, of = L => L[Math.floor(r() * L.length)];
    const sex = r() < 0.25 ? "f" : "m", skill = 3 + Math.floor(r() * 5), op = 50 + Math.floor(r() * 16), honest = r() < 0.75 ? 1 : 0, src = of(C.WATCH.cmdFrom.filter(x => !out.some(o => o.src === x) && !(sex === "f" && /bastard|son$/.test(x)))), sure = r() < eyes / 14, z = r(), he1 = sex === "f" ? "she" : "he", his1 = sex === "f" ? "her" : "his";
    let name = `${of(C.NAMES[sex])} ${of(C.MINOR_SURNAMES)}`; if (!had.includes(name)) name = BL.unlike(s, name, sex, had.concat(W.cmd ? W.cmd.name : [], out.map(o => o.name)));
    const by = sure && K.seats[who] ? K.seats[who].name : "", says = by ? (honest ? `Honest. ${by} looked into it, and would swear to it.` : `Takes money. ${by} has seen the ledger.`) : z < 0.35 ? `Nobody can say if ${he1}'s honest. You'd be guessing.` : honest !== (z < 0.45 ? 1 : 0) ? `Said to be honest. That's talk: nobody's checked.` : `There's talk of a house bigger than ${his1} wage. Nobody's proved it.`;
    out.push({ name, sex, skill, op, honest, src, says, sure: by ? 1 : 0, by });
  }
  return out.filter(o => !had.includes(o.name));
};
BL.watchHire = function (s, name) {
  const W = BL.watch(s); if (!W) return ""; const c = BL.watchCands(s).find(x => x.name === name); if (!c) return "They're not asking for it any more."; if (s.gold < 100) return "Not enough gold.";
  s.gold -= 100; const old = W.cmd; if (!W.had || W.had.y !== s.year) W.had = { y: s.year, n: [] }; W.had.n.push(c.name); W.cmd = { name: c.name, sex: c.sex, skill: c.skill, op: c.op, honest: c.honest, src: c.src, since: s.turn, word: c.says, ...(c.sure ? { sure: 1, ...(c.honest ? {} : { known: 1 }) } : {}) };
  chron(s, `${old ? `Relieved ${old.name}, and gave` : "Gave"} the Lantern Watch to ${c.name}.`); return `${old ? `${old.name} is relieved. ` : ""}${c.name}, ${c.src}, takes the lantern (-100 gold).`;
};
// what you know of the one you have: never what you haven't been told
BL.watchWord = c => !c ? "" : c.known ? "Takes bribes" : c.word || `Nobody's caught ${c.sex === "f" ? "her" : "him"} at anything. Nobody's looked.`;
function watchSeason(s) {
  // v7.0.0: the Watch goes with the city. It used to leave you without a word, commander and all
  const Q = s.court && s.court.watch, on = BL.watchOn(s), lost = s.realm && s.realm.hold.kingsreach && s.realm.hold.kingsreach.liege !== "you";
  if (Q && Q.cmd && !on && !Q.away) { Q.away = 1; const w = lost ? `The Lantern Watch stays with Kingsreach, and ${Q.cmd.name} with it.` : `The Lantern Watch answers to the crown, and ${Q.cmd.name} with it.`; say(s, w); chron(s, w); }
  else if (Q && Q.away && on) { delete Q.away; if (Q.cmd) { const w = `The Lantern Watch is yours again. ${Q.cmd.name} hands you the keys.`; say(s, w); chron(s, w); } }
  const W = BL.watch(s); if (!W) return; const K = s.court;
  const w = BL.watchWages(s);
  if (s.gold >= w) s.gold -= w; else { s.gold = 0; if (W.cmd) W.cmd.op -= 6; W.men = Math.max(100, Math.round(W.men * 0.9)); say(s, "The Lantern Watch went unpaid. Some watchmen didn't come back."); }
  const pw = BL.watchPower(s);
  W.target = clamp(72 - pw * 5, 5, 90); W.crime = clamp(W.crime + (W.target - W.crime) * 0.25 + rf(s, -4, 5), 0, 100);
  if (W.cmd) { W.cmd.op = clamp(W.cmd.op + 0.5, 0, 100); if (!W.cmd.honest && chance(s, 0.04)) { W.cmd.known = 1; W.log.unshift(`${W.cmd.name} has been taking money from ${pick(s, C.WATCH.gangs)}.`); } }
  if (W.crime >= 75 && chance(s, 0.25)) { const g = Math.round(BL.holdingGold(s, "kingsreach") * 0.5); s.gold = Math.max(0, s.gold - g); gain(s, { renown: -3 }); say(s, `Riots in Kingsreach. The Lantern Watch couldn't hold the streets (-${fmt(g)} gold).`); }
  else if (W.crime < 20 && chance(s, 0.2)) gain(s, { renown: 1 });
  // the report, through the High Justice
  const J = K.seats.justice, line = `${C.WATCH.short}: crime ${BL.crimeTier(W.crime)} in Kingsreach (${Math.round(W.crime)}).`;
  W.log.unshift(line); W.log = W.log.slice(0, 6);
  if (!J) return;
  const gang = pick(s, C.WATCH.gangs), cmd = W.cmd ? W.cmd.name : "the watch";
  if (W.crime >= 35 && chance(s, 0.3)) ask(s, "justice", { kind: "crime", key: gang, def: "raid", title: `${cap(gang)}`, text: `${cmd} of the Lantern Watch reports ${gang} running ${pick(s, ["the docks", "the dice-houses", "the night markets", "the tanneries", "the river gate"])}. ${J.name} wants your word.`, gang, cost: 0, opts: [["raid", "Raid them"], ["take", "Take a cut"], ["leave", "Leave it"]] });
  else if (s.origin && (BL.did(s, "train_art") || BL.did(s, "dig")) && chance(s, 0.25)) ask(s, "justice", { kind: "graves", key: "graves", def: J.knows ? "close" : "look", title: "Empty graves", text: `${cmd} reports graves dug up in the Old Yard, and the bodies gone. ${J.name} asks whether the watch should look into it.`, cost: 0, opts: [["close", "Close the case"], ["hang", "Hang a gravedigger"], ["look", "Let them look"]] });
  else if (W.crime >= 50 && chance(s, 0.2)) ask(s, "justice", { kind: "watchmen", key: "watchmen", def: "yes", title: "More watchmen", text: `${cmd} says the Lantern Watch is stretched thin: 100 more men would cost 200 gold.`, cost: 200, opts: [["yes", "Pay for them"], ["no", "Not now"]] });
}
Object.assign(ASK, {
  crime(s, a, k) {
    const W = BL.watch(s); if (!W) return "";
    if (k === "take") { W.crime = clamp(W.crime + 6, 0, 100); const g = Math.round(BL.holdingGold(s, "kingsreach") * 0.3 + 40); return `${cap(a.gang)} pay for quiet: ${gain(s, { gold: g, infamy: 2 })}.`; }
    if (k !== "raid") { W.crime = clamp(W.crime + 4, 0, 100); return `${cap(a.gang)} are left alone, and grow.`; }
    const p = clamp(0.4 + BL.watchPower(s) * 0.04, 0.35, 0.9);
    if (chance(s, p)) { W.crime = clamp(W.crime - 14, 0, 100); BL.addPrisoner && chance(s, 0.4) && BL.addPrisoner(s, { name: `the head of ${a.gang}`, sex: "m", kind: "boss", house: null, val: 30 }); return `The Lantern Watch broke ${a.gang}. ${gain(s, { renown: 2 })}.`; }
    W.men = Math.max(100, W.men - 30); return `The raid on ${a.gang} went wrong: 30 watchmen lost, and the gang moved on.`;
  },
  graves(s, a, k) {
    if (k === "close") { const J = s.court.seats.justice; if (J && !J.knows) { J.op = clamp(J.op - 4, 0, 100); s.suspicion = clamp(s.suspicion + 2, 0, 100); return "The case is closed. Your High Justice wonders why."; } return "The case is closed, quietly."; }
    if (k === "hang") { s.suspicion = clamp(s.suspicion - 4, 0, 100); return `A gravedigger hangs for it. ${gain(s, { infamy: 3 })}. The talk dies down.`; }
    if (chance(s, 0.35)) { s.suspicion = clamp(s.suspicion + 8, 0, 100); return "The watch looked, and found more than it should have. Suspicion rises."; }
    return "The watch looked and found nothing worth the name.";
  },
  watchmen(s, a, k) { return k === "yes" ? BL.watchMen(s, 1) : "The watch makes do."; }
});
const _cs = BL.courtSeason;
BL.courtSeason = function (s) { _cs(s); if (s.court) watchSeason(s); };

BL._evmap = null;   // rebuild the event map with the court's events
/* ================= v3.0.8 (Renzio: "should I be able to talk Pillars who deserted back into the Pillars?" Yes, by kind) =================
   (v8.2.1: and nobody is taken for a deserter over the words in a report. Neglected: like the released, without the head start.)
   Released, or gone because they couldn't stomach what you did: seek them out (150 gold, a Presence roll, once a year each); the
   disgusted only once your infamy is 10 lower than when they left. Deserters (broke the oath) never: an oathbreaker can't stand
   among the Pillars. Those who learned your secret: only through the Mind (Memories, B), which takes the knowing with it.
   Those given lands or dead: no. Back, they're a willing candidate again (a seat and the oath as usual). */
BL.pillarWhy = p => !p || !p.end ? "" : p.end.died ? "dead" : p.black ? "desert" : /Released|Asked to be released/.test(p.end.t) ? "released" : /Given lands/.test(p.end.t) ? "land" : /Learned what you are/.test(p.end.t) ? "secret" : /stomach/.test(p.end.t) ? "disgust" : /asked for counsel/.test(p.end.t) ? "neglect" : p.end.t === "Sworn before the Book was kept." ? "old" : "left";
// the legend a page is about: by their number, or on an old page by the name
const legendOf = (s, p) => { const u = p.snap && p.snap.kit && p.snap.kit.uid, L = (s.legends || []).filter(l => l.at !== "hero"); return u != null && L.find(l => l.uid === u) || L.find(l => (l.at === "free" || l.at === "gone") && String(p.name).split(",")[0] === l.name) || null; };
BL.pillarBack = function (s, id) {   // what stands in the way, or ""
  const K = s.court, p = K && (K.book || []).find(x => x.id === +id); if (!p || !p.end) return "No one by that name.";
  const why = BL.pillarWhy(p);
  if (p.back || (K.wallC || []).some(w => w.id === p.id) || K.wall.some(w => w.id === p.id)) return "They came back to you already.";
  const kit = p.snap && p.snap.kit, now = kit && kit.uid != null ? BL.placesOf(s, kit.uid)[0] : null, L = legendOf(s, p);
  if (now) return now.k === "prisoner" ? "They're in your cells." : now.k === "lord" ? "They hold land of their own now." : "They came back to you already.";
  if (L && L.alive && !["free", "you"].includes(L.at)) return `They serve ${BL.legendServes(s, L)} now. Ask from the legends' page.`;
  // v3.3.1 (Renzio: "I can still seek out Orrin though he's dead"): a death worded some other way, or one of your risen dead now
  if (why !== "dead" && (BL.fallenLegends && BL.fallenLegends(s).some(c => String(c.name).split(",")[0] === String(p.name).split(",")[0]) || (s.chronicle || []).filter(c => c && typeof c === "object" && c.t && c.t.includes(String(p.name).split(",")[0]) && /\b(fell|died|dead|killed|slain|executed|burned|rose as|raised)\b/i.test(c.t) && !/came back/i.test(c.t)).slice(-1).some(c => !/was not dead/i.test(c.t)))) return "Dead.";   // (one who was found alive afterwards isn't)
  if (why === "dead") return "Dead."; if (why === "land") return "They hold land of their own now."; if (why === "old") return "No one remembers where they went.";
  if (why === "desert") return "An oathbreaker can't stand among the Pillars again.";
  if (p.backT && s.turn - p.backT < 4) return "You tried this year. Give it time.";
  if (why === "secret") return BL.mindRank(s) >= 2 ? (s.hero.mana < 20 ? "The Mind needs 20 mana for this." : "") : "They know what you are. Only the Mind (Memories) could bring them back.";
  if (why === "disgust" && s.infamy > (p.inf || 0) - 10) return `They won't serve a lord who hasn't changed (infamy ${Math.round(s.infamy)}; ${Math.round(p.inf || 0)} when they left: it must fall by 10).`;
  if (s.gold < 150) return "Finding them and making amends costs 150 gold.";
  return "";
};
/* Somebody who was yours comes back as who they were: the same number, name, years, rank, weapon and record. A legend is that legend again. They're sworn in
   if there's a seat, and wait at court if there isn't */
BL.comesBack = function (s, p, to, id) {
  const K = s.court, age = p.born != null ? BL.ageNow(s, p.born) : 35, sir = p.sex === "f" ? "Dame " : "Ser "; if (/^(Lord|Lady) /.test(p.name)) p = { ...p, name: p.name.replace(/^(Lord|Lady) /, to === "wall" || to === "page" || /^(Ser|Dame) /.test(p.nk || "") ? sir : "") };   // the keep went, and the title with it
  if (to === "seat") { const S = BL.seatsFor(s), seat = S.includes(p.seat) ? p.seat : S[0], c = BL.carry(p, Object.assign(newCouncillor(s, seat), { name: p.name, sex: p.sex, age, op: 45, src: "returned to you", back: 1, ...(p.skill ? { skill: p.skill } : {}), ...(p.traits ? { traits: p.traits.slice() } : {}) })); K.cands[seat] = [c].concat(K.cands[seat] || []); return `${p.sex === "f" ? "She" : "He"}'ll wait at court for the ${BL.seatName(s, seat)}'s chair until you say.`; }
  if (to === "officer") { const k = BL.carry(p, Object.assign(BL.newCaptain(s, { bond: 45 }), { name: p.name, sex: p.sex, age, skill: p.skill, battles: p.battles || 0, ...(p.sword != null ? { sword: p.sword } : {}), ...(p.traits ? { traits: p.traits.slice() } : {}) })); BL.toStandouts(s, k); return `You'll find ${p.sex === "f" ? "her" : "him"} among the veterans, on the Army tab.`; }
  const w = { id: id != null ? id : nid(s), name: p.name, sex: p.sex || "m", age, sword: p.sword || (to === "page" ? 3 : 4), skill: p.skill || (to === "page" ? 4 : 5), con: p.con || "honourable", flaw: p.flaw || "none", conKnown: 1, flawKnown: 1, bond: to === "page" ? 45 : 55, knows: to === "page" ? 0 : p.knows || 0, since: s.turn, src: to === "page" ? "once of your Pillars, come back" : "returned to you", back: 1, battles: p.battles || 0 };
  if (p.nk || p.uid != null) BL.carry(p, w); K.wallC = K.wallC || []; K.wallC.unshift(w);
  const l = w.uid != null && (s.legends || []).find(l => l.uid === w.uid && l.at !== "hero"); if (l) { l.alive = 1; w.poolId = w.legend = l.id; delete l.retired; l.at = "you"; l.wallId = w.id; BL.legendKit(s, l, w); }
  return to === "page" ? w : BL.joinNow(s, w);
};
BL.pillarSeek = function (s, id) {
  const K = s.court, p = K && (K.book || []).find(x => x.id === +id), no = BL.pillarBack(s, id); if (no) return no;
  const why = BL.pillarWhy(p), sn = p.snap || {}; p.backT = s.turn;
  if (why === "secret") { s.hero.mana -= 20; if (BL.addMind) BL.addMind(s, 10); }
  else { s.gold -= 150; if (!chance(s, clamp(0.3 + s.hero.stats.presence * 0.025 + (why === "released" ? 0.2 : 0), 0.15, 0.85))) return `You find ${p.name}, and talk long into the night. ${p.sex === "f" ? "She" : "He"} isn't ready. Try again in a year.`; }
  const l = legendOf(s, p), lk = l && !(sn.kit && sn.kit.uid != null) ? { ...Object.fromEntries(["sword", "skill", "con", "flaw", "sex", "born"].filter(k => l[k] != null).map(k => [k, l[k]])), ...BL.carry(l, {}) } : {};
  const w = BL.comesBack(s, { ...lk, ...sn, ...(sn.kit || {}), ...(lk.uid != null ? { uid: lk.uid } : {}), born: sn.born || lk.born || s.year - 30, name: p.name, sex: sn.sex || lk.sex || p.sex || "m", battles: p.battles || 0 }, "page", p.id); p.back = 1;   // the old page stays in the Book; sworn again, they get a new one
  const R = s.dep && s.dep.rivals && s.dep.rivals.find(r => !r.done && r.name === p.name); if (R) R.done = 1;
  chron(s, `${p.name} came back to your service.`, true);
  return why === "secret" ? `You walk through ${p.name}'s memories and take the knowing out of them. ${p.sex === "f" ? "She" : "He"} remembers serving you, and nothing else. ${BL.joinNow(s, w)}` : `${p.name} hears you out, and takes your hand. ${BL.joinNow(s, w)}`;
};

/* ================= v3.1.0 (Renzio: "Wardens of the realm") =================
   As King, name a Warden for each quarter of the realm: the North (Kessmoor, the Wintermarch), the West (the Riverholds, the
   Saltreach), the South (Sunvale, Duskmere), the East (the Greyspine). A sworn lord with land there. The honour: +25 opinion;
   the other lords of that quarter feel passed over (-8). The duty: each season he puts down trouble anywhere in his quarter
   (like a province warden) and rides himself to break a siege of your keeps there. Stripping him of it: -35, and the realm notes it. */
C.REALM_QUARTERS = { north: { name: "the North", provs: ["kess", "winter"] }, west: { name: "the West", provs: ["river", "salt"] }, south: { name: "the South", provs: ["sun", "dusk"] }, east: { name: "the East", provs: ["spine"] } };
const isKing = s => s.title >= 6 && s.crown && s.crown.house === "you";
BL.greatWarden = (s, q) => s.court && s.court.great && s.court.great[q];
BL.greatCands = (s, q) => BL.sworn(s).filter(id => C.REALM_QUARTERS[q].provs.includes(HD(id).prov)).sort((a, b) => (s.realm.hold[b].levy || 0) - (s.realm.hold[a].levy || 0));
BL.makeGreatWarden = function (s, q, hid) {
  if (!isKing(s)) return "Only a King names the Wardens of the realm.";
  const Q = C.REALM_QUARTERS[q], r = s.realm.hold[hid]; if (!Q || !r || r.liege !== "you" || !r.lord || !Q.provs.includes(HD(hid).prov)) return "";
  const K = s.court; K.great = K.great || {}; const old = K.great[q];
  if (old === hid) return "";
  if (old && s.realm.hold[old] && s.realm.hold[old].lord) s.realm.hold[old].lord.op = clamp(s.realm.hold[old].lord.op - 30, 0, 100);
  K.great[q] = hid; r.lord.op = clamp(r.lord.op + 25, 0, 100);
  for (const id of BL.greatCands(s, q)) if (id !== hid && id !== old) s.realm.hold[id].lord.op = clamp(s.realm.hold[id].lord.op - 8, 0, 100);
  chron(s, `Named ${r.lord.name} Warden of ${Q.name}.`, true);
  return `${r.lord.name} kneels and rises Warden of ${Q.name}. ${Q.name.replace(/^the /, "The ")}'s trouble and its sieges are ${r.lord.sex === "f" ? "hers" : "his"} to answer now. The other lords there feel passed over (-8)${old ? `, and ${s.realm.hold[old] && s.realm.hold[old].lord ? s.realm.hold[old].lord.name : "the old Warden"} won't forget it` : ""}.`;
};
BL.revokeGreatWarden = function (s, q) {
  const K = s.court, id = K && K.great && K.great[q]; if (!id) return ""; delete K.great[q];
  const L = s.realm.hold[id] && s.realm.hold[id].lord; if (L) L.op = clamp(L.op - 35, 0, 100);
  for (const k of BL.sworn(s)) s.realm.hold[k].lord.op = clamp(s.realm.hold[k].lord.op - 2, 0, 100);
  return `${L ? L.name : "The Warden"} is stripped of ${C.REALM_QUARTERS[q].name}. Every lord takes note.`;
};
function greatSeason(s) {
  const K = s.court, R = s.realm; if (!K || !K.great || !R) return;
  for (const q of Object.keys(K.great)) {
    const id = K.great[q], r = R.hold[id], Q = C.REALM_QUARTERS[q];
    if (!r || r.liege !== "you" || !r.lord || !isKing(s)) { delete K.great[q]; continue; }
    for (const t of BL.troubles(s)) if (Q.provs.includes(HD(t).prov) && R.hold[t].lord && chance(s, 0.4)) { BL.clearTrouble(s, t, `by ${r.lord.name}, Warden of ${Q.name}`); if (BL.yearWarden) BL.yearWarden(s, id, "clr", r.lord.name, Q.name); }
    if (BL.inField && BL.inField(s, id)) continue;
    const th = R.threats.find(t => Q.provs.includes(HD(t.id).prov) && t.id !== id && !R.campaigns.some(c => c.target.kind === "threat" && c.target.id === t.id));
    if (th && BL.sendCampaign) { const m = BL.sendCampaign(s, { lord: id, target: { kind: "threat", id: th.id }, orders: "careful" }); if (R.campaigns.some(c => c.lord === id)) { say(s, `${r.lord.name}, Warden of ${Q.name}, rides to break the siege of ${C.HOLDINGS[th.id].name}.`); if (BL.yearWarden) BL.yearWarden(s, id, "rode", r.lord.name, Q.name); } }
  }
}
const _rsG = BL.realmSeason;
BL.realmSeason = function (s) { _rsG(s); greatSeason(s); };

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
