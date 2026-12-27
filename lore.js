/* Bloodline v0.6.9: the realm's lore (Renzio's design). Tap a province for its great house: seat, words, the family
   now (ages and roles), the houses sworn to it, any starfall blade the realm knows of, rough strength, and a history
   that grows only on big moments (a seat changing hands, a war, a blade won or lost, a crown, a death, a marriage).
   Exact numbers need your spymaster, an ally or a marriage tie; a lord's secret leaning only shows when your spymaster digs.
   Loaded after starfall.js. */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C, X = BL._;
const { ri, chance, pick, clamp, fmt } = X;
root.BLLO = 1;
const HD = id => C.HOLDINGS[id], hm = id => HD(id).name.replace(/^the /, "The ");

C.HOUSE_PAST = {
  talbrook: ["The Talbrooks were ferrymen before they were lords. They charged both sides of the War of the Fords for crossings, and came out of it owning the river.", "They have never held starfall steel. A Talbrook once said a river needs no sword, and the family has been repeating it ever since, a little too often."],
  garrow: ["The Garrows have held Greyhelm under the Teeth since before there was a Thalmere. Their old songs talk about the dead coming down out of the north; their children are told it's only a song.", "Greyveil, their great northern sword, has never been carried south of the Wintermarch."],
  caddoc: ["Aldren Caddoc united the seven provinces three hundred years ago with a crown he had made from his enemies' helms. His line has held Kingsreach ever since.", "Crownfire is laid across every new king's knees at the crowning."],
  orrin: ["No army has ever forced the Needle. Two have tried; the Orrins built a wall out of the bones of the second.", "Highwatch goes to whoever holds the Needle, not to the eldest child, so it stays with the pass and not at Skyreach."],
  vael: ["The Vaels were old in the marshes when the Caddocs were cattle thieves. People say they marry their cousins and dream the future. Neither is quite true.", "Mourncall hummed at night. A Vael son took it into the Deep Halls of Wolfgap and never came back, and the Vaels have never said why he went."],
  aurel: ["The Aurels bought their lordship with grain in the Hungry Years and have been buying things ever since.", "Sunvale fights with the spear, not the sword. Zenith, a spear of starfall iron, hangs over the hall at Highsummer, and the Aurel spearmen march behind it."],
  skarde: ["The Skardes came over the sea as raiders and stayed as lords. They still raid, but now they call it tolls.", "The Skardes have no starfall steel and say the sea is sharper. Every Skarde lord has gone looking for some all the same."]
};

const HEAD0 = {}; for (const k in C.HOUSES) HEAD0[k] = C.HOUSES[k].head;
/* ---------- families: made once, from the game's own dice, and they age and die ---------- */
function person(s, house, role, age, sex) {
  sex = sex || (chance(s, 0.5) ? "f" : "m");
  return { name: BL.unlike(s, `${pick(s, C.NAMES[sex])} ${C.HOUSES[house].name}`, sex), sex, born: BL.bornIn(s, age), role, die: ri(s, 55, 80) };
}
function initLore(s) {
  const R = s.realm; if (!R) return;
  for (const k in C.HOUSES) {
    const W = R.houses[k]; if (!W || W.fam) continue;
    const H = C.HOUSES[k], h0 = HEAD0[k], hs = /^Lady /.test(h0) ? "f" : "m", age = ri(s, 38, 58);
    const head = { name: h0.replace(/^(Lord|Lady|King|Queen) /, ""), sex: hs, born: BL.bornIn(s, age), role: "head", die: ri(s, 64, 82) };
    W.fam = [head, person(s, k, "spouse", age - ri(s, 0, 8), hs === "f" ? "m" : "f"), person(s, k, "heir", ri(s, 12, age - 18)), person(s, k, "child", ri(s, 6, 16))];
    head.id=1; W.kinSeq=1;
    for(const child of W.fam.slice(2)){child.id=++W.kinSeq;child.parent=head.id}
    { const sp = W.fam[1], kid = Math.min(W.fam[2].born, W.fam[3].born); if (sp.born > kid - 18) sp.born = kid - 18; }   // v7.11.0: a mother at 13 (Emmeline Garrow). New lives only: nobody you know gets older
    W.fam[2].die = Math.max(W.fam[2].die, age + 10); W.hist = W.hist || [];
    if (k !== "caddoc") {
      W.fam[2].role="child";
      BL.nextKin(W.fam).role="heir";
    }
    if (k === "caddoc") { W.fam[2].name = `${C.KING.heir.replace(/^Prince /, "")} Caddoc`; W.fam[2].sex = C.KING.heirSex || "m"; W.fam[0].king = C.KING.name; }
  }
  if (!R.lean) { R.lean = {}; for (const id in R.hold) { const r = R.hold[id], h = HD(id); if (!h.seat && r.lord && C.HOUSES[r.liege] && chance(s, 0.15)) R.lean[id] = pick(s, Object.keys(C.HOUSES).filter(x => x !== r.liege)); } }
  if (!R.snap) R.snap = snapshot(s);
}
BL.initLore = initLore;
const ageOf = (s, p) => BL.ageNow(s, p.born);
BL.houseFamily = (s, k) => { initLore(s); return (s.realm.houses[k].fam || []).filter(p => !p.dead && p.role !== "away"); };   // v7.10.0: "away" is whoever married into your house. They live with you (claim.js)
function hist(s, k, t) { const W = s.realm.houses[k]; if (!W) return; W.hist = W.hist || []; W.hist.push({ t, d: BL.date(s) }); if (W.hist.length > 30) W.hist.shift(); }
BL.houseHist = hist;
// the realm's head of house: the content table follows the living family
function teachHeads(s) {
  if (!s.realm) return;
  for (const k in C.HOUSES) { const F = s.realm.houses[k] && s.realm.houses[k].fam; if (!F) continue; const h = F.find(p => p.role === "head" && !p.dead), K = s.crown;
    if (k === "caddoc" && (!K || K.house === k && s.title < 6)) { if (K && K.king) C.HOUSES[k].head = !K.vacant && !K.succ ? K.king.name : h && BL.castDown && BL.castDown(s) && BL.bareName(h.name) === BL.bareName(K.king.name) ? BL.uncrowned(K.king.name) : K.heir && !K.heirDead && !(h && !h.king && h.name.split(" ")[0] !== K.heir.split(" ")[1]) ? K.heir : h && !h.king ? `${h.sex === "f" ? "Lady" : "Lord"} ${h.name}` : C.HOUSES[k].head; continue; }   // v6.0.0: the old royal house has a head like any other once the crown has gone (a king cast down went on signing letters as king)
    if (h) C.HOUSES[k].head = `${h.sex === "f" ? "Lady" : "Lord"} ${h.name}`; }
  if (BL.speaker) for (const k in C.HOUSES) if (BL.headHeld(s, k)) { const q = BL.speaker(s, k); if (q && !BL.houseHeadIs(s, k, q)) C.HOUSES[k].head = q.steward ? q.name : `${q.sex === "f" ? "Lady" : "Lord"} ${q.name}`; }   // v7.0.0: you hold the head, so somebody else answers for the house
}
BL.uncrowned = n => String(n).replace(/^King /, "Lord ").replace(/^Queen /, "Lady ");
BL.houseHeadIs = (s, k, q) => BL.houseHeadP(s, k) === q;
BL.teachHeads = teachHeads;
// the royal family follows the Crown: the old king's death, a murdered heir, a new king of the blood
function syncRoyals(s) {
  const K = s.crown, F = s.realm.houses.caddoc && s.realm.houses.caddoc.fam; if (!K || !F) return;
  const head = F.find(p => p.role === "head" && !p.dead), heir = F.find(p => p.role === "heir" && !p.dead);
  if (K.heirDead && heir && !F.some(p=>p.mourned)) { heir.dead = 1; heir.mourned = 1; hist(s, "caddoc", `${heir.name}, the king's heir, was murdered.`); }
  const kingNow = K.house === "caddoc" && !K.vacant && !K.succ ? K.king.name : null;
  if (head && head.king && head.king !== kingNow && BL.castDown && BL.castDown(s) && K.king.name === head.king) { hist(s, "caddoc", `${head.king} lost the crown.`); delete head.king; head.die = Math.max(ageOf(s, head) + 1, ageOf(s, head) + Math.ceil((K.king.dies - s.turn) / 4)); }   // v7.0.1: driven out isn't dead. He's a lord again, and lives as long as he would have
  if (head && head.king && head.king !== kingNow) { head.dead = 1; hist(s, "caddoc", `${head.king} died.`);
    if (kingNow) { const n = F.find(p => !p.dead && kingNow.includes(p.name.split(" ")[0])) || person(s, "caddoc", "head", ri(s, 20, 40)); if (!F.includes(n)) F.push(n); n.role = "head"; n.king = kingNow; n.die = 999; hist(s, "caddoc", `${kingNow} was crowned.`); }
    else { const n = F.find(p => !p.dead && (p.role === "heir" || p.role === "child")); if (n) { n.role = "head"; n.die = Math.max(n.die, BL.ageNow(s, n.born) + 15); } } }
  if (head && head.king) head.die = 999;
}
// Prefer established designations. Only follow descent when an explicit link exists.
BL.nextKin = (F, head) => F.some(p => p.ceded && !p.dead) && kinNext(F.map(p => p.ceded && !p.dead ? { ...p, role: "ceded" } : p), head) || kinNext(F, head);   // v7.10.0: whoever gave up their place comes after everybody who didn't
const kinNext = function(F,head=F.find(p=>p.role==="head"&&!p.dead)) {
  const named=F.find(p=>p.role==="heir"&&!p.dead);
  if(named)return named;
  const visit=(parent,seen)=>{
    const children=F.filter(p=>(p.role==="child"||p.role==="heir") && p.parent===parent && !seen.has(p))
      .sort((a,b)=>(a.gave||0)-(b.gave||0)||(a.far||0)-(b.far||0)||(a.sex==="f")-(b.sex==="f")||a.born-b.born);   // v7.10.0: a niece comes after the children of the house
    for(const p of children){
      if(!p.dead)return p;
      seen.add(p);
      const kin=p.id!=null && visit(p.id,seen);
      if(kin)return kin;
    }
  };
  const seen=new Set();
  // Look down the line first, then out through the known branches of the family.
  for(let p=head;p?.id!=null&&!seen.has(p);p=F.find(x=>x.id===p.parent)){
    seen.add(p);
    const direct=visit(p.id,seen);
    if(direct)return direct;
    if(p.parent==null)break;
  }
  return visit(undefined,seen) || F.filter(p=>/^(child|heir)$/.test(p.role) && !p.dead && !seen.has(p) && p!==head).sort((a,b)=>(a.far||0)-(b.far||0)||(a.sex==="f")-(b.sex==="f")||a.born-b.born)[0];   // v8.1.0: whoever's left, before anybody's made up
};
// v7.10.0: who's named heir once somebody dies. Nobody, while the next in line lives in your hall: her place is hers without a title
BL.nameKinHeir = function (s, k) { const F = s.realm.houses[k].fam, L = BL.houseLine && BL.claimIn(s, k) ? BL.houseLine(s, k)[0] : null; if (L && L.ours) return null; const n = BL.nextKin(F); if (n) n.role = "heir"; return n; };
// v7.0.0: you beheaded the lord and hold the children, and the house still has walls: somebody answers for it. The dead went on signing its letters
function fillHead(s, k) {
    const F = ((s.realm.houses[k] || {}).fam) || [];
    if (F.length && !F.some(p => !p.dead && p.role === "head") && !(k === "caddoc" && s.crown && s.crown.house === k && !s.crown.vacant) && BL.houseHoldings(s, k).length) {
      const f = (s.realm.fallen || []).find(f => f.h === k), last = F.filter(p => p.dead && p.role === "head").pop(), due = BL.claimIn && BL.claimIn(s, k) && BL.claimDue(s, k, last), held = p => p.fate || p.kept || f && f.ppl.some(q => q.name === p.name && q.born === p.born), q = F.find(p => !p.dead && !held(p) && /heir|child|elder/.test(p.role) && ageOf(s, p) >= 16), n = q || person(s, k, "head", ri(s, 25, 45));
      if (!q) { n.name = BL.unlike(s, `${pick(s, C.NAMES[n.sex])} ${C.HOUSES[k].name}`, n.sex); F.push(n); } n.role = "head"; hist(s, k, `${q ? "" : "A cousin, "}${n.name}${q ? "" : ","} took the seat.`); if (BL.news) BL.news(s, `${q ? "" : "A cousin, "}${n.name}${q ? "" : ","} answers for House ${C.HOUSES[k].name} now.`); teachHeads(s); if (due) BL.claimComes(s, k, due, last || n); }
}
BL.fillHead = fillHead;
// a child on a family's own page: numbered, so the line can follow them
function addKin(s, k, parent, role, age) {
  const W = s.realm.houses[k], F = W.fam, child = person(s, k, role, age);
  if (parent.id != null) { W.kinSeq = Math.max(W.kinSeq || 0, ...F.map(p => Number(p.id) || 0)) + 1; child.parent = parent.id; child.id = W.kinSeq; }
  F.push(child);
}
BL.addKin = addKin;
// somebody of a great house is dead, however it happened: who has the chair now, and who's next
function famDies(s, k, p, how) {
  const W = s.realm.houses[k], F = W.fam, kin = !!(BL.claimIn && BL.claimIn(s, k)), due = kin && p.role === "head" && BL.claimDue(s, k, p);   // v7.10.0: somebody of yours has a place in this line (asked while there's still a head: a house without one is scattered)
  p.dead = 1; hist(s, k, how || `${p.name} died, aged ${ageOf(s, p)}.`);
  if (p.role === "head") {
    if (!due && BL.houseInherits && BL.houseInherits(s, k, p)) { teachHeads(s); if (!BL.houseHoldings(s, k).length) return; }
    const heir = BL.nextKin(F.filter(q => !q.moved), p);
    if (heir) { heir.role = "head"; hist(s, k, `${heir.name} became head of House ${C.HOUSES[k].name}.`); const sp = F.find(x => x.role === "spouse" && !x.dead); if (sp) sp.role = "widow";
      const a = ageOf(s, heir); if (a > 22 && !heir.kept && !heir.ours) { F.push(person(s, k, "spouse", a - ri(s, -4, 6), heir.sex === "f" ? "m" : "f")); }
      const rest = BL.nameKinHeir(s, k); if (!rest && a >= 18 && !F.some(q => q.ours && !q.ceded)) addKin(s, k, heir, "heir", Math.max(1, a - ri(s, 20, 28))); }   // v8.1.0: never, while anybody of yours has a place there (lines.js)
    else { const n = person(s, k, "head", ri(s, 25, 45)); n.name = BL.unlike(s, `${pick(s, C.NAMES[n.sex])} ${C.HOUSES[k].name}`, n.sex); if (F.some(q => q.ours)) { n.far = 1; W.kinSeq = Math.max(W.kinSeq || 0, ...F.map(p => Number(p.id) || 0)) + 1; n.id = W.kinSeq; } F.push(n); hist(s, k, `A cousin, ${n.name}, took the seat.`); }
    teachHeads(s); if (due) BL.claimComes(s, k, due, p);
  } else if (p.role === "heir") BL.nameKinHeir(s, k);
}
BL.famDies = famDies;
function familySeason(s) {
  syncRoyals(s); teachHeads(s);
  for (const k in C.HOUSES) {
    const W = s.realm.houses[k], F = W && W.fam; if (!F) continue;
    for (const p of F.slice()) {
      if (p.dead || p.role === "away" || ageOf(s, p) < p.die || p.king || (p.role==="head" && s.crown?.house===k && !s.crown.vacant && s.title<6)) continue;
      if (s.season !== 2 || !chance(s, 0.5)) continue;
      BL.famDies(s, k, p);
    }
    fillHead(s, k);
    // a new child now and then for a head young enough
    const head = F.find(p => p.role === "head" && !p.dead), kin = !!(BL.claimIn && BL.claimIn(s, k));
    if (head && !head.cold && ageOf(s, head) >= 16 && ageOf(s, head) < 45 && s.season === 1 && F.filter(p => !p.dead && (p.role === "child" || p.role === "heir")).length < 3 && chance(s, 0.12)) { addKin(s, k, head, F.some(p => !p.dead && p.role === "heir") || kin && BL.claimIn(s, k).i === 0 ? "child" : "heir", 0); if (kin && !F.some(p => !p.dead && p.role === "heir")) BL.nameKinHeir(s, k); }
    if (F.length > 14) W.fam = F.filter(p => !p.dead || p.ours || F.slice(-10).includes(p) && p.role==="head" ||
      p.id!=null && F.some(q=>(!q.dead||q.ours)&&q.parent===p.id));
  }
}

/* ---------- history grows on big moments ---------- */
// (25 Dec 2026) who you're married to: your heir's wife can have the number your own wife had, and hers is another wedding. Old saves have the number alone
const wedKey = p => [p.id, p.since, BL.bareName ? BL.bareName(p.name).split(" ")[0] : p.name].join(":");
function snapshot(s) {
  const R = s.realm, o = { hold: {}, blades: {}, war: {}, king: s.crown ? s.crown.house : null, spouse: s.intr && s.intr.spouse ? wedKey(s.intr.spouse) : null };
  for (const id in R.hold) o.hold[id] = R.hold[id].liege;
  if (s.crown) for (const b in s.crown.blades) if (!(C.BLADES[b] && C.BLADES[b].forged)) o.blades[b] = s.crown.blades[b].at;
  for (const k in R.houses) o.war[k] = R.houses[k].war ? 1 : 0;
  return o;
}
const who = (s, h) => h === "you" ? `House ${s.house ? s.house.name : BL.heroName(s)}` : C.HOUSES[h] ? `House ${C.HOUSES[h].name}` : "outlaws";
const ownerOf = (s, at) => at === "you" ? "you" : s.realm.hold[at] ? s.realm.hold[at].liege : null;
function historySeason(s) {
  const R = s.realm, o = R.snap, n = snapshot(s); if (!o) { R.snap = n; return; }
  for (const id in n.hold) { const a = o.hold[id], b = n.hold[id]; if (a === b || !a) continue;
    if (HD(id).seat || HD(id).kind === "castle") { const t = `${hm(id)} passed from ${who(s, a)} to ${who(s, b)}.`; if (C.HOUSES[a]) hist(s, a, t); if (C.HOUSES[b]) hist(s, b, t); } }
  for (const b in n.blades) { const a = o.blades[b], c = n.blades[b]; if (a === c || a == null) continue;
    const from = ownerOf(s, a), to = ownerOf(s, c), nm = C.BLADES[b] ? C.BLADES[b].name : b;
    if (C.HOUSES[from] && from !== to) hist(s, from, to ? `Lost ${nm} to ${who(s, to)}.` : `Lost ${nm}. Nobody knows where it went.`);
    if (C.HOUSES[to] && from !== to) hist(s, to, `Won ${nm}${from ? ` from ${who(s, from)}` : ""}.`); }
  for (const k in n.war) if (n.war[k] && !o.war[k]) hist(s, k, `Went to war with ${who(s, "you")}.`);
  if (n.king && n.king !== o.king && C.HOUSES[n.king]) { hist(s, n.king, `Took the crown of Thalmere.`); if (C.HOUSES[o.king]) hist(s, o.king, "Lost the crown."); }
  if (n.spouse && n.spouse !== o.spouse && !(typeof o.spouse === "number" && o.spouse === s.intr.spouse.id) && s.intr.spouse.house) hist(s, s.intr.spouse.house, `${s.intr.spouse.name} married ${BL.heroName(s)}.`);
  R.snap = n;
}

/* ---------- what you can see: rough numbers, unless you have eyes in their hall ---------- */
BL.houseIncome = (s, k) => BL.houseKeeps(s, k).reduce((a, id) => a + (BL.holdingGold ? BL.holdingGold(s, id) : HD(id).gold || 0), 0);
BL.houseFood = (s, k) => BL.houseKeeps(s, k).reduce((a, id) => a + (BL.holdingFood ? BL.holdingFood(s, id) : 0), 0);
BL.houseKnown = (s, k) => { const W = s.realm.houses[k]; return !!(W && (W.dug > s.turn - 8 || W.op >= 60 || (s.intr && s.intr.spouse && s.intr.spouse.house === k))); };
const rough = n => { if (n < 100) return "a handful"; const lo = Math.round(n * 0.8 / 500) * 500, hi = Math.round(n * 1.25 / 500) * 500; return `${fmt(Math.max(lo, 100))} to ${fmt(Math.max(hi, 500))}`; };
BL.houseNumbers = (s, k) => { const m = BL.houseMen(s, k), g = BL.houseIncome(s, k), ok = BL.houseKnown(s, k);
  const f = BL.houseFood(s, k); return { known: ok, men: ok ? fmt(m) : rough(m), gold: ok ? fmt(g) : rough(g), food: ok ? fmt(f) : rough(f), lands: BL.houseKeeps(s, k).length }; };
// your spymaster digs into a house: exact numbers for two years, and the lords who lean elsewhere
BL.digHouse = function (s, k) {
  const K = s.court, W = s.realm.houses[k]; if (!K || !K.seats.spymaster) return "You have no spymaster.";
  if (W.dug > s.turn - 4) return "Your spymaster looked into them this year.";
  if (s.gold < 80) return "It costs 80 gold."; s.gold -= 80; W.dug = s.turn;
  const lean = Object.keys(s.realm.lean || {}).filter(id => s.realm.hold[id].liege === k);
  return `Your spymaster's people spend a season in ${who(s, k)}'s halls.${lean.length ? ` ${lean.map(id => `${s.realm.hold[id].lord.name} of ${hm(id)} is ${C.HOUSES[k].name}'s ${s.realm.hold[id].lord.sex === "f" ? "woman" : "man"} in name only: ${s.realm.hold[id].lord.sex === "f" ? "her" : "his"} heart is with House ${C.HOUSES[s.realm.lean[id]].name}`).join(". ")}.` : " Every one of their sworn lords seems true to them."}`;
};
BL.leanKnown = (s, id) => { const r = s.realm.hold[id], W = r && s.realm.houses[r.liege]; return s.realm.lean && s.realm.lean[id] && W && W.dug != null ? s.realm.lean[id] : null; };
// the realm knows of a blade only if a house holds it openly; blades you forged in secret never show
BL.houseBlades = (s, k) => s.crown ? Object.keys(s.crown.blades).filter(b => !(C.BLADES[b] && C.BLADES[b].forged) && BL.houseKeeps(s, k).includes(s.crown.blades[b].at)) : [];

const _ir = BL.initRealm;
BL.initRealm = function (s) { for (const k in HEAD0) C.HOUSES[k].head = HEAD0[k]; const r = _ir.apply(this, arguments); initLore(s); return r; };
const _mig = BL.migrate;
BL.migrate = function (s) { if (_mig) _mig(s); for (const k in HEAD0) C.HOUSES[k].head = HEAD0[k]; if (s.realm) { initLore(s); teachHeads(s); } };
const _rs = BL.realmSeason;
BL.realmSeason = function (s) { if (_rs) _rs(s); if (!s.realm) return; initLore(s); familySeason(s); historySeason(s); };

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
