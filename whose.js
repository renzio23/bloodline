/* v8.3.0 (Renzio's plan, part B2): whose is it? Four different questions, one answer each, the same everywhere:
     B.regionLead(s, p)   who leads this region      "you", a house, or "" when it's fallen
     B.capitalOf(s, p)    who holds its capital      (B.provOwner is the same thing under its old name)
     B.liegeOf(s, id)     who this lord is sworn to
     B.warLead(s, p)      who commands in war        { who, own: 1 when the great house still leads its own lords in its own wars }
   You can lead a region from your own keep: the old family keeps its castle and its rents, and the lords send for you (region.js). The capital's still the richest prize.
   Friends swear when you lead because the lords themselves said so, or because most of it is yours. Not when a great house or its family named you:
   that house was promised its lords. A house that loses lords this way minds.
   Nobody's lord changes because the game was updated: a region you led already asks first, once, and waits as long as you like.
   s.wh = { ask: [regions that would swear if you said so], t } . Optional. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, say } = X, E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const hold = (s, id) => s.realm.hold[id], HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^The /, "the "), HN = h => C.HOUSES[h] ? C.HOUSES[h].name : h, PN = p => C.PROVINCES[p].name.replace(/^The /, "the ");
const list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1], COST = 8, MOST = 20;

/* ---------- the four answers ---------- */
B.capitalOf = (s, p) => B.provOwner(s, p);
B.liegeOf = (s, id) => (hold(s, id) || {}).liege || "";
B.regionLead = (s, p) => { const n = s.title >= 4 && B.regionOf(s), h = B.capitalOf(s, p); return h === "you" || n && n.p === p ? "you" : C.HOUSES[h] && !B.isFallen(s, C.PROVINCES[p].seat) ? h : ""; };
B.warLead = (s, p) => { const n = B.regionOf(s), l = B.regionLead(s, p), h = B.capitalOf(s, p); return { who: l, own: l === "you" && h !== "you" && !!C.HOUSES[h] && !B.regionOath(s, p) ? 1 : 0 }; };
// why the lords of a region would swear to you, though its capital isn't yours: "lords" they named you, "most" it's mostly yours already
B.regionOath = function (s, p) {
  if (s.title < 5 || B.capitalOf(s, p) === "you") return ""; const n = B.regionOf(s), here = n && n.p === p; if (here && (n.by === "house" || n.by === "kin")) return ""; if (here && n.by === "lords") return "lords";
  const Y = B.regionYours(s, p); return here && n.by === "sword" || Y.of >= 3 && Y.n >= Y.need ? "most" : ""; };
const asks = (s, p) => !s.wh || (s.wh.ask || []).includes(p), there = (s, p) => B.friendsOf(s).filter(id => HD(id).prov === p && C.PROVINCES[p].seat !== id && !(B.friendOf(s, id) || {}).host);

// how many regions look to you: by their capital, or by their word
B.regionsLed = s => !s.realm ? [] : Object.keys(C.PROVINCES).filter(p => B.regionLead(s, p) === "you");

/* ---------- friends ---------- */
const _on = B.oathNow; B.oathNow = function (s, id) { const w = _on.apply(this, arguments); if (w || !hold(s, id)) return w; const p = HD(id).prov; return C.PROVINCES[p].seat !== id && B.regionOath(s, p) && !asks(s, p) ? "named" : w; };
const _ow = B.oathWhen; B.oathWhen = function (s, id) { const t = _ow.apply(this, arguments), P = C.PROVINCES[HD(id).prov], n = s.title >= 4 && B.regionOf(s); return P.seat === id || n && n.p === HD(id).prov && /house|kin/.test(n.by) ? t : t.replace(`you hold ${hm(P.seat)}`, `you hold ${hm(P.seat)}, or lead ${P.short} by its lords' word`); };
// what it costs you with the houses they leave: said before, and the same after
B.oathCost = (s, ids) => { const c = {}; for (const id of ids) { const h = B.liegeOf(s, id); if (C.HOUSES[h]) c[h] = Math.min(MOST, (c[h] || 0) + COST); } return c; };
const costLine = c => list(Object.keys(c).map(h => `House ${HN(h)} (−${c[h]})`));
const _rn = B.regionNamers; B.regionNamers = function (s, p) { const L = _rn.apply(this, arguments), F = s.realm && there(s, p); if (F && F.length) for (const n of L) if (n.k === "lords" || n.k === "sword") n.after = `${n.after} ${F.length === 1 ? "Your friend here swears" : `Your ${F.length} friends here swear`} to you, and ${costLine(B.oathCost(s, F)) || "nobody"} will mind that too.`; return L; };

/* ---------- a region you led before there was a rule for it ---------- */
const swearNow = (s, p) => { s.wh.ask = (s.wh.ask || []).filter(x => x !== p); B.friendsSeason(s); };
B.oathAsk = (s, p) => !!(s.wh && (s.wh.ask || []).includes(p) && B.regionOath(s, p) && there(s, p).length);
B.oathAskLine = (s, p) => { const F = there(s, p), c = costLine(B.oathCost(s, F)); return `${list(F.map(id => hold(s, id).lord.name))}.${c ? ` ${c} will mind.` : ""}`; };
B.oathSay = (s, p) => { if (!B.oathAsk(s, p)) return "Nobody's waiting to."; const F = there(s, p), n = F.length; swearNow(s, p); return `${n === 1 ? "One lord swears" : `${n} lords swear`} to you.`; };
ev({ id: "wh_oath", valid: s => { const p = (s.evArg || [])[0]; return !!C.PROVINCES[p] && B.oathAsk(s, p); }, title: "There's a way of doing it",
  text: s => { const p = s.evArg[0], F = there(s, p), L = hold(s, F[0]).lord; return `${L.name} has been reading an old law. It took ${L.sex === "f" ? "her" : "him"} most of a winter. It says that if the lords of a region choose who speaks for them, they can swear to whoever that is, and nobody has to own the castle.\n\n"It's been there the whole time," ${L.sex === "f" ? "she" : "he"} says. "It's on the back of something about eels." ${F.length === 1 ? "There's only the one of you to do it with." : `${L.sex === "f" ? "She's" : "He's"} told the others. There are ${F.length} of them, and they've all bought hats.`}`; },
  choices: s => { const p = s.evArg[0], F = there(s, p), c = costLine(B.oathCost(s, F)); return [
    { t: "\"Then let's do it\"", hint: `${list(F.map(id => hold(s, id).lord.name))} ${F.length === 1 ? "swears" : "swear"} to you.${c ? ` ${c} will mind.` : ""}`, go: s2 => { swearNow(s2, p); return ""; } },
    { t: "\"Keep your lord, and the hat\"", hint: `Nothing changes. They're your friends either way, and you can say yes later (Realm, ${C.PROVINCES[p].short}).`, go: () => `"It was a lot of eels to get through," ${hold(s, F[0]).lord.sex === "f" ? "she" : "he"} says. ${hold(s, F[0]).lord.sex === "f" ? "She" : "He"} isn't cross. The hat gets worn to church.` }]; } });
const _rs = B.realmSeason; B.realmSeason = function (s) {
  const old = s.realm && s.hero && !s.wh; if (old) s.wh = { ask: s.title >= 5 ? Object.keys(C.PROVINCES).filter(p => B.regionOath(s, p)) : [] };
  const r = _rs.apply(this, arguments); if (s.wh && s.wh.ask && s.wh.ask.length && !s.dead) { s.wh.ask = s.wh.ask.filter(p => B.regionOath(s, p)); const p = s.wh.ask.find(p => B.oathAsk(s, p)); if (p && s.wh.t == null && (!B.doorFree || B.doorFree(s))) { s.wh.t = s.turn; if (B.doorTake) B.doorTake(s); s.queue.push("wh_oath:" + p); } } return r; };

/* ---------- what the page says: four lines ---------- */
B.regionFour = function (s, p) {
  const P = C.PROVINCES[p], l = B.regionLead(s, p), h = B.capitalOf(s, p), n = B.regionOf(s), w = B.warLead(s, p), here = n && n.p === p, L = B.regionLords(s, p), mine = L.filter(id => B.liegeOf(s, id) === "you").length, sl = (hold(s, P.seat) || {}).lord, fallen = B.isFallen(s, P.seat), home = B.seatOf(s);
  const by = here ? { crown: `by ${n.who}'s writ`, house: `by ${n.who}'s leave`, sword: "because most of it's yours", kin: "because the family asked", north: "by the word of everyone who came back", lords: "by the word of its lords" }[n.by] : "";
  return [["Leads it", l === "you" ? `You${by && h !== "you" ? `, ${by}` : ""}${home && HD(home).prov === p ? `, from ${hm(home)}` : ""}` : l ? `House ${HN(l)}` : "Nobody"],
    ["Its capital", `${hm(P.seat).replace(/^the /, "The ")}: ${fallen ? "the Gloam has it" : h === "you" ? sl ? `${sl.name}, sworn to you` : "yours" : C.HOUSES[h] ? `House ${HN(h)}` : "nobody's"}`],
    ["Its lords", L.length ? `${mine} of ${L.length} sworn to you` : "None left"],
    ["In war", l === "you" ? w.own ? `They ride with you when it's attacked. House ${HN(h)}'s own wars are its own.` : h === "you" ? "Yours to call." : "They ride with you when it's attacked." : l ? `They ride with House ${HN(l)}.` : "Everybody for themselves."]]; };
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
