/* Bloodline UI, the Realm and Chronicle tabs: holdings, keeps, houses and their lore, the Chronicle.
   v2.0.3: ui.js split by tab. These files share one scope with ui.js (plain scripts, no wrapper: their top-level names are
   visible to each other), hold only function declarations, and load before ui.js, which runs everything else. */
"use strict";
// v7.0.1: what an empty throne needs from you now: never "take Kingsreach" when you're standing in it, and the season they'll ask again when you've said not yet
function throneNext(s) {
  const K = s.crown, mine = BL.heldThrone(s), n = BL.acclaimers(s).length, need = BL.acclaimNeed(s, 4), wait = K.offerAt > s.turn ? BL.dateAt(s, K.offerAt) : "", yours = mine || K.wonWar || K.inherit;
  if (yours) return `${mine ? "Kingsreach is yours" : K.wonWar ? "You won the war for it" : "It's yours by marriage"}, ${wait ? `and you told them not yet. They'll bring you the crown again in ${wait}.` : K.offered ? "and the crown is being brought to you." : "and they'll bring you the crown next season."}${mine ? " Nobody else will be asked while you hold the city." : ""}`;
  const E = K.emp, who = E && E.w != null ? ` ${E.who.split(",")[0]} means to have it: the banners go up in ${BL.dateAt(s, E.w + BL.throneWait)}.` : "";
  return `${s.title >= 5 ? `Take Kingsreach, or win ${["no", "one", "two", "three", "four", "five", "six"][need] || need} great houses (now ${n})${wait && n >= need ? `: they'll ask you again in ${wait}.` : " and they'll offer it to you."}` : "A High Lord could take it."}${who}`;
}
function throneCard(s) {
  const K = s.crown; if (!K || s.title >= 6) return s.title >= 6 ? `<div class="card" data-lead="1" style="border-color:#6d5a2a"><h2>The throne</h2><p class="small muted" style="margin:0">You sit it. ${(() => { const n = Object.keys(C.HOUSES).filter(h => s.realm.houses[h] && BL.houseHoldings(s, h).length).length; return n ? `${n} great house${n === 1 ? " still holds" : "s still hold"} out against the crown: win ${n === 1 ? "it" : "them"} by war, or summon them to kneel from ${n === 1 ? "its" : "each"} house's page (Favour).` : "Every great house is sworn to you now, and every one of them is counting your mistakes."; })()}</p>${readyRow(s)}${lentRow(s)}${BL.wordRow ? BL.wordRow(s) : ""}</div>` : "";
  let t;
  if (K.succ) t = `War of succession. Claimants: ${Object.keys(K.succ.claims).map(c => `<b>${esc(K.succ.claims[c].name)}</b>${K.backing === c ? " (your side)" : ""}`).join(", ")}. About ${K.succ.left} season${K.succ.left === 1 ? "" : "s"} before it's decided.${K.backing === "you" ? ` ${BL.heldThrone(s) ? "You hold Kingsreach. To win now: " : "To win: hold Kingsreach with "}at least two great houses on your side (now ${BL.acclaimers(s).length}).` : ""}`;
  else if (K.vacant) t = `The throne stands empty. ${throneNext(s)}`;
  else t = `${esc(K.king.name)} reigns at Kingsreach. ${esc(BL.kingWeakLine(s))}${BL.royalMatch(s) && K.house === "caddoc" ? (K.heirDead ? " His son is dead: when he goes, the crown passes through your spouse to you." : ` You married into his house. If ${esc(K.heir)} dies before him, the crown passes to you.`) : ""} ${s.title >= 5 ? "As a High Lord you could march on Kingsreach itself." : "When he dies, the great houses will fight over the crown."}`;
  return `<div class="card" data-lead="1"><h2>The throne</h2><p class="small muted" style="margin:0">${t}</p>${herPage(s, temperRow(s))}${BL.crownWord(s, keyeRow(s), 1)}${BL.wordRow ? BL.wordRow(s) : ""}${K.succ && !K.backing ? `<div class="row">${Object.keys(K.succ.claims).map(c => `<button class="btn" data-a="back" data-c="${c}"><b>Declare for ${esc(K.succ.claims[c].name.split(",")[0])}</b></button>`).join("")}${s.title >= 5 || (K.claim && s.title >= 4) ? `<button class="btn" data-a="back" data-c="you"><b>Press your own claim</b></button>` : ""}</div>` : ""}</div>`;
}
// v3.5.1: what kind of King he is, and how the realm feels about him
function temperRow(s) {
  const T = BL.kingTemper && BL.kingTemper(s); if (!T) return "";
  const K = s.crown, M = C.KING_TEMPERS[T], dn = BL.realmDisc(s);
  return `<p class="small" style="margin:8px 0 0"><b>${esc(K.king.name)} ${esc(M.name)}.</b> <span class="muted">${esc(M.d)}</span></p>${buildsRow(s)}<p class="tiny dim" style="margin:4px 0 0">The realm: ${BL.discWord(dn)} (${dn})${K.rebel ? `. House ${esc(C.HOUSES[K.rebel.h].name)} has risen against him${K.rebel.side === "join" ? ", and you with them" : K.rebel.side === "lead" ? ", and you lead the rising" : K.rebel.side === "loyal" ? "; you stand by the King" : ""}` : dn >= 60 ? ". A great house could rise any season" : ""}.</p>`;
}
// v9.0.0: a king who's been told about the north, and what he's doing about it (ready.js)
function buildsRow(s) {
  const N = BL.kingBuilds(s), n = N && BL.readyNext(s), w = BL.tellWhy(s), q = pro => esc(pro.charAt(0).toUpperCase() + pro.slice(1));
  if (N) return `<p class="small" style="margin:8px 0 0">${esc(s.crown.king.name)} believes you about the north. Next spring: ${esc(n ? C.READY[n.k].t(n.id) : "nothing left to do")}.</p>`;
  return w && !/^Not again/.test(w) ? "" : `<button class="btn" data-a="tellking" style="margin-top:8px" ${w ? "disabled" : ""}><b>Tell ${/^Queen/.test(s.crown.king.name) ? "her" : "him"} about the north</b><span>${w ? esc(w) : `If ${/^Queen/.test(s.crown.king.name) ? "she listens, she" : "he listens, he"} builds for it every spring: ${chW(BL.tellOdds(s) * 100)}`}</span></button>`;
}
// v9.0.0: what only a crowned head can do. One order a season
function readyRow(s) { return !BL.nthOpen || !s.dark || s.title < 6 ? "" : `<button class="btn" data-a="sheet" data-s="ready" style="margin-top:8px"><b>Make the realm ready</b><span>The north is ${esc(BL.readyWord(s))}</span></button>`; }
function sheetReady(s) {
  const r = BL.readyAt(s), q = s.hero.sex === "f" ? "Queen" : "King", back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, got = [r.walls.length ? `New walls: ${r.walls.map(HNm).join(", ")}` : "", r.grain.length ? `Bread: ${r.grain.map(HNm).join(", ")}` : "", r.fires ? "The old fires are lit" : "", r.peace ? `The peace holds until ${BL.dateAt(s, s.rdy.p.u)}` : "", r.penny ? `The penny is paid until ${BL.dateAt(s, s.rdy.m + 12)}` : ""].filter(Boolean), cw = BL.candleWhy(s);
  return `<h2>Make the realm ready</h2><p class="small muted" style="margin:0 0 8px">Only a ${q} can order these. One a season.</p>${got.length ? `<p class="small" style="margin:0 0 8px">${got.map(esc).join(". ")}.</p>` : ""}
    ${Object.keys(C.READY).map(k => { const J = C.READY[k], c = BL.readyCost(s, k), K = J.pick ? BL.readyKeeps(s, k) : [], w = BL.readyGoWhy(s, k), on = V.rdy === k && J.pick && !w, price = c.gold ? `${fmt(c.gold)} gold` : c.food ? `${fmt(c.food)} food` : "", nm = esc(J.name.replace("King", q));
      return `<button class="btn${on ? " primary" : ""}" data-a="${J.pick ? "rdypick" : "rdygo"}" data-k="${k}" ${w ? "disabled" : ""}><b>${nm}${price ? ` · ${price}` : ""}</b><span>${esc(w || J.d)}</span></button>${on ? `<div class="row" style="margin-bottom:6px">${K.slice(0, 6).map(id => `<button class="btn center" data-a="rdygo" data-k="${k}" data-id="${id}"><b>${esc(HNm(id))}</b></button>`).join("")}</div>` : ""}`; }).join("")}
    ${s.origin ? `<button class="btn" data-a="candle" ${cw ? "disabled" : ""}><b>Call off the Grey Candle</b><span>${esc(cw || "No witchfinder for five years. The Church −20.")}</span></button>` : ""}${back}`;
}
// v8.0.0: an old king who'd say your name (underroad.js)
BL.wordRow = s => { if (!BL.wordShow || !BL.wordShow(s)) return ""; const w = BL.wordWhy(s); return `<button class="btn hollow" data-a="kingword" style="margin-top:8px" ${w ? "disabled" : ""}><b>Have a dead king name you</b><span>${esc(w || `${BL.wordMana(s)} mana, once in your life. The Church never forgives it.`)}</span></button>`; };
// v5.5.0: a crown the great houses lent, and what was sworn for it
function lentRow(s) {
  const L = BL.lentOn && BL.lentOn(s); if (!L) return ""; const V = BL.lentVotes(s), y = V.filter(v => v.yes).length, b = L.terms.filter(t => BL.termState(s, t) === "broke").length;
  return `<button class="btn" data-a="sheet" data-s="lent" style="margin-top:8px"><b>The crown is lent</b><span>${L.terms.length ? `${L.terms.length} promise${L.terms.length === 1 ? "" : "s"}${b ? `, ${b} broken` : ""} · ` : ""}${y} of ${V.length} great houses would confirm your heir today</span></button>`;
}
function sheetLent(s) {
  const back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, L = BL.lentOn(s); if (!L) return `<h2>The crown</h2><p class="small muted">It's yours, and nobody's asking for it back.</p>${back}`;
  const V = BL.lentVotes(s), y = V.filter(v => v.yes).length;
  return `<h2>The crown is lent</h2><p class="small muted" style="margin:0 0 8px">They lent it to you, not to your house. When you die, the great houses look at your heir and vote. Half of them is enough, and then it's yours to keep.</p>
    ${L.terms.map((t, i) => { const st = BL.termState(s, t), left = t.due ? t.due - s.turn : 0; return `<div class="co"><div class="top"><b>${esc(BL.termLine(s, t))}</b><span class="pill${st === "kept" ? " good" : st === "broke" ? " bad" : ""}">${st === "kept" ? "Kept" : st === "broke" ? "Broken" : t.due ? `${left} season${left === 1 ? "" : "s"}` : "So far"}</span></div><p class="small muted" style="margin:2px 0 0">Sworn to ${esc(t.who)}.${t.k === "watch" && t.paid ? ` ${fmt(t.paid)} gold so far; the Watch grows by 40 a year.` : ""}</p>${t.k === "keep" && !st ? `<button class="btn" data-a="lentgive" data-i="${i}" style="margin-top:6px"><b>Give it back now</b><span>House ${esc(C.HOUSES[t.h].name)} +15</span></button>` : ""}</div>`; }).join("")}
    <p class="small" style="margin:12px 0 4px"><b>If they voted today:</b> ${y} of ${V.length} say yes.</p>${V.map(v => `<p class="small" style="margin:2px 0"><b>${esc(C.HOUSES[v.h].name)}</b> <span class="${v.yes ? "muted" : ""}" ${v.yes ? "" : 'style="color:var(--warn)"'}>${v.yes ? "yes" : "no"}: ${esc(v.why)}</span></p>`).join("")}${back}`;
}
// v5.4.0: the other road: standing with this King, and the offices nobody can take by force
function kfRow(s) {
  if (!BL.kfOn || !BL.kfOn(s)) return ""; const p = BL.protector(s), n = BL.kfN(s), q = /^Queen /.test(s.crown.king.name) ? "Queen" : "King", held = Object.keys(C.KF_POSTS).filter(k => BL.kfHas(s, k));
  return `<button class="btn" data-a="sheet" data-s="kf" style="margin-top:8px"><b>${p ? "Lord Protector" : `Your standing with the ${q}: ${n}`}</b><span>${p ? `You hold the realm for ${esc(p.king)}` : held.length ? held.map(k => esc(C.KF_POSTS[k].name.replace("King", q))).join(", ") : "What it's made of, and what it opens"}</span></button>`;
}
function sheetKf(s) {
  const back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!BL.kfOn(s)) return `<h2>The King's friend</h2><p class="small muted">There's nobody on the throne to be a friend to.</p>${back}`;
  const q = /^Queen /.test(s.crown.king.name) ? "Queen" : "King", n = BL.kfN(s), p = BL.protector(s), L = BL.kfLines(s), Z = s.kf || {}, HL = BL.kfHas(s, "leave") ? BL.leaveList(s) : [], sh = BL.kfHas(s, "shield") ? s.realm.threats.filter(t => s.realm.hold[t.id]) : [], w = Z.writ && Z.writ.until > s.turn ? Z.writ : null;
  return `<h2>${p ? "Lord Protector" : `The ${q}'s friend`}</h2><p class="small muted" style="margin:0 0 6px">${p ? `You hold the realm for ${esc(p.king)} for ${p.until - s.turn} more season${p.until - s.turn === 1 ? "" : "s"}. Then the council comes for the crown.` : `${esc(s.crown.king.name)} ${n >= 80 ? "trusts you with things that keep them awake" : n >= 55 ? "asks where you are when you're not there" : n >= 30 ? "is glad when it's you" : n >= 10 ? "knows your face" : "couldn't pick you out of a crowd"} (${n} of 100). It's this ${q}'s standing with you, nobody else's: most of it goes when they do.`}</p>${p ? "" : bar(n, 100, "#c9a64a")}
    ${p ? "" : `<p class="tiny dim" style="margin:6px 0 0">Meet what's asked of you, send gifts, win pass contracts, keep quiet years, stand by the crown when others rise. Going to war without asking, and saying no, cost you.</p>`}
    ${L.length ? `<p class="tiny dim" style="margin:6px 0 0">Lately: ${L.slice(0, 4).map(esc).join("; ")}.</p>` : ""}
    ${Object.keys(C.KF_POSTS).map(k => { const P = C.KF_POSTS[k], h = BL.kfHas(s, k); return `<p class="small" style="margin:12px 0 2px"><b>${esc(P.name.replace("King", q))}</b> <span class="dim">${h ? "yours" : `at ${P.at}`}</span></p><p class="tiny dim" style="margin:0 0 4px">${esc(P.d.replace(/King(?!sreach)/g, q))}</p>${h && k === "leave" ? (w ? `<p class="small" style="margin:0 0 4px">War with House ${esc(C.HOUSES[w.h].name)} is lawful for ${w.until - s.turn} more season${w.until - s.turn === 1 ? "" : "s"}.</p>` : fold("kf-leave", "Name a house", HL.map(x => `<button class="btn" data-a="kfleave" data-h="${x.h}" ${x.why ? "disabled" : ""}><b>House ${esc(x.name)}</b>${x.why ? `<span>${esc(x.why)}</span>` : ""}</button>`).join(""))) : ""}${h && k === "shield" ? sh.map(t => { const y = BL.shieldWhy(s, t.id); return `<button class="btn" data-a="kfshield" data-id="${t.id}" ${y ? "disabled" : ""}><b>Lift the siege of ${esc(HNm(t.id))}</b>${y ? `<span>${esc(y)}</span>` : ""}</button>`; }).join("") : ""}`; }).join("")}${back}`;
}
// v3.4.0: the King's Eye, one line on the throne card; the page has the why
function keyeRow(s) {
  if (!BL.keyeOn || !BL.keyeOn(s) || !s.keye) return "";
  const K = s.keye, T = C.KEYE_TIERS[BL.keyeTier(s)], col = ["#7a9a6a", "#c9a64a", "#d08a3a", "#c0563f", "#9a2f2f"][BL.keyeTier(s)];
  return `<button class="btn" data-a="sheet" data-s="keye" style="margin-top:8px"><b>The King's eye: ${T.name}</b><span>${Math.round(K.v)} of 100. Why, and how to ease it</span></button>${bar(K.v, 100, col)}${kfRow(s)}`;
}
const herPage = (s, t) => BL.crownWord(s, t);   // v5.4.0: a Queen is a she
const sheetKeye = s => herPage(s, keyePage(s));
function keyePage(s) {
  const back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`;
  const k = BL.kingPower(s); if (!k || !s.keye) return `<h2>The King's eye</h2><p class="small muted">No King is watching you.</p>${back}`;
  const K = s.keye, ti = BL.keyeTier(s), T = C.KEYE_TIERS[ti], parts = BL.keyeParts(s), tgt = Math.round(BL.keyeTarget(s));
  const c = BL.keyeGiftCost(s), gave = s.turn - K.gift < 4;
  const fresh = s.flags && s.flags.lordAt != null && s.turn - s.flags.lordAt < 8, note = fresh ? "You're a new lord: he only watches for now." : k.weak ? "He's dying or at war: he can only watch." : "";
  return `<h2>The King's eye</h2><p class="small muted" style="margin:0 0 6px">${esc(k.name)} watches you: <b>${T.name}</b> (${Math.round(K.v)}). ${esc(T.d)}${note ? ` ${note}` : ""}</p>${bar(K.v, 100, "#c0563f")}
    ${(() => { const G = BL.kingGrounds(s), F = BL.kingFriends(s), hq = /^Queen /.test(k.name) ? "she" : "he";
      return `<p class="small" style="margin:10px 0 4px"><b>What ${hq} could say out loud</b></p>${G.length ? G.map(g => { const w = g.cost ? BL.settleWhy(s, g.id) : ""; return `<p class="small muted" style="margin:0 0 4px">${esc(g.t)}</p>${g.cost ? `<button class="btn" data-a="settle" data-id="${g.id}" ${w ? "disabled" : ""}><b>Settle it with House ${esc(C.HOUSES[g.h].name)} · ${fmt(g.cost)} gold</b><span>${w ? esc(w) : `${esc(HNm(g.id))} is yours by right, and they think better of you (+12).`}</span></button>` : ""}`; }).join("") : `<p class="small muted" style="margin:0 0 4px">Nothing. ${hq === "she" ? "She" : "He"} can dislike your army, but ${hq} can't read it out in front of people.</p>`}
      <p class="small" style="margin:10px 0 4px"><b>What ${hq} may do, and when</b></p>${BL.kingNext(s).map(x => `<p class="small muted" style="margin:0 0 4px">${esc(x)}</p>`).join("")}
      <p class="tiny dim" style="margin:6px 0 0">Would speak for you: ${F.for.length ? esc(F.for.join(", ")) : "nobody"}. Against: ${F.against.length ? esc(F.against.join(", ")) : "nobody"}. If you're ever summoned, it's them ${hq} looks at first.</p>`; })()}
    ${fold("keye-see", `<b>What he sees</b> <span class="dim small">heading for ${tgt}</span>`, `<dl class="kv">${parts.map(p => `<dt>${esc(p[0])}</dt><dd style="color:${p[1] > 0 ? "var(--bad)" : "var(--good)"}">${p[1] > 0 ? "+" : ""}${p[1]}</dd>`).join("")}</dl>
    <p class="tiny dim" style="margin:6px 0 0">Demands met: ${K.met || 0}. Refused: ${K.refused || 0}${(K.refused || 0) >= 2 ? " (refuse at Summoning and he summons you)" : ""}.${K.noMatch > s.turn ? " The great houses won't marry your blood for now." : ""}</p>
    ${K.log.length ? `<p class="tiny dim" style="margin:6px 0 0">Lately: ${K.log.slice(0, 3).map(l => esc(l[1])).join("; ")}.</p>` : ""}`)}
    ${BL.cause && BL.kingTemper && BL.kingTemper(s) ? (() => { const c = BL.cause(s), why = BL.makeCaseWhy(s);
      return fold("keye-cause", `<b>Your cause against him: ${c.word}</b> <span class="dim small">${c.n}</span>`, `<p class="tiny dim" style="margin:0 0 4px">If you rose against him, the realm would judge you by what it can see, not by your reasons. Righteous is 40, Arguable 10. Righteous: houses that like you may rise with you. Naked ambition: infamy, every house thinks less of you, lords who don't love you go over to the King.</p>
        <dl class="kv">${c.parts.map(p => `<dt>${esc(p[0])}</dt><dd style="color:${p[1] > 0 ? "var(--good)" : "var(--bad)"}">${p[1] > 0 ? "+" : ""}${p[1]}</dd>`).join("")}</dl>
        <button class="btn" data-a="makecase" ${why ? "disabled" : ""}><b>Spread word of his crimes · 150 gold</b><span>${why ? esc(why) : "Once a year: your agents make the case (+6, up to +18)."}</span></button>`); })() : ""}
    <p class="small" style="margin:10px 0 4px"><b>To ease him</b></p>
    <p class="tiny dim" style="margin:0 0 6px">Gifts and obedience raise the crown's opinion of you. A royal marriage counts for a lot. A quiet stretch cools what you've done.</p>
    <button class="btn" data-a="keyegift" ${gave || s.gold < c ? "disabled" : ""}><b>Send a gift to Kingsreach · ${fmt(c)} gold</b><span>${gave ? "Sent this year." : "Once a year: the crown thinks better of you (+10)."}</span></button>${back}`;
}
function lawsCard(s) {
  const L = s.realm.laws;
  return `<div class="card">${fold("laws", `<span class="grow" style="min-width:0"><b>Your laws</b><br><span class="small muted">${BL.lawsShown(s).map(k => { const o = C.LAWS[k].opts[L[k] || "asked"].name; return k === "dead" ? `Your dead: ${o.toLowerCase()}` : k === "tax" ? `${o} taxes` : k === "levy" ? `${o} levies` : k === "justice" ? `${o} justice` : k === "witch" ? `Witch trials ${o.toLowerCase()}` : o; }).join(" · ")}</span></span>`, BL.lawsShown(s).map(k => { const law = C.LAWS[k], lock = BL.lawLocked(s, k);
    return `<label class="lab">${esc(law.name)}${lock ? " · changed this year" : ""}</label><div class="seg">${Object.keys(law.opts).map(o => `<button data-a="law" data-k="${k}" data-v="${o}" class="${L[k] === o ? "on" : ""}" ${lock && L[k] !== o ? "disabled" : ""}>${esc(law.opts[o].name)}</button>`).join("")}</div><p class="tiny dim" style="margin:4px 0 0">${esc(law.opts[L[k] || "asked"].desc || "")}${(() => { const R = BL.reliefs(s, k); return R.length ? ` Let off it: ${R.map(id => `${esc(HNm(id))}${BL.reliefOf(s, id).custom ? " (custom)" : ""}`).join(", ")}.` : ""; })()}</p>`; }).join("") + `<p class="tiny dim">Taxes and levies apply to holdings you rule directly. Each law can change once a year.</p>`)}</div>`;
}
const lordCrest = (s, L, fallen) => { const b = !fallen && L && BL.lordArms ? BL.lordArms(L, s) : null; return b ? `<span class="lcrest">${bannerSVG(b, 18)}</span>` : ""; };   // v7.5.0: whose banner that is, so you know it on the field
/* v7.10.2 (Renzio): the lesser houses, one fold a region, yours first and open. The one list: "Houses here" on the map opens this, at that region */
const lhOpen = r => OPEN["lh-" + r.p] != null ? !!OPEN["lh-" + r.p] : r.own;
function lesserCard(s) {
  const R = BL.lesserHouses(s); if (!R.some(r => r.list.length)) return "";
  const flag = l => { const b = l === "you" ? s.house && s.house.sigil : C.HOUSES[l] && C.HOUSES[l].banner, n = l === "you" ? "you" : `House ${C.HOUSES[l] ? C.HOUSES[l].name : l}`; return b ? `<span role="img" aria-label="Sworn to ${esc(n)}">${bannerSVG(b, 17)}</span>` : `<span class="tiny">${l === "you" ? "You" : esc(n)}</span>`; };
  const mark = (war, need) => (need ? '<i class="lhm" role="img" aria-label="Needs you">!</i>' : "") + (war ? '<i class="lhm war" role="img" aria-label="At war with you">!</i>' : "");
  const row = x => `<button class="lhrow" data-a="keep" data-id="${x.id}"><span>${bannerSVG(x.arms, 22)}</span><span class="grow" style="min-width:0"><span class="lhn"><b>${esc(x.name)}</b>${mark(0, x.need)}</span><span class="lhk"><span>${esc(x.keep)}</span>${x.tag ? `<span class="pill ${x.tag.c}" data-tag="${x.tag.k}">${x.tag.t}</span>` : ""}</span></span><span class="lhm2"><span class="lhl">${fmt(x.men)}<svg class="lhsw" viewBox="0 0 24 24" role="img" aria-label="swords"><path d="${SEAT_ICON.marshal}"/></svg>${flag(x.liege)}</span>${s.title >= 4 ? pips(s, "l:" + x.id) : ""}</span></button>`;
  return `<div class="card" data-lesser="1" data-lead="1"><h2>The lesser houses</h2>${R.map(r => { const n = r.list.length, name = `<b class="grow">${esc(r.name.replace(/^the /, ""))}</b>`, say = `<span class="small muted" aria-label="${n} house${n === 1 ? "" : "s"}">${n || "none left"}</span>`;
    return n ? `<details class="fold row-fold" data-k="lh-${r.p}" ${lhOpen(r) ? "open" : ""}><summary>${name}${mark(r.war, r.need)}${say}</summary><div class="fold-body">${r.list.map(row).join("")}</div></details>` : `<div class="lhrow" style="cursor:default" data-none="${r.p}">${name}${say}</div>`; }).join("")}</div>`;
}
// a region opened, shut or asked for: what's on the page stays as it is and where it is, now and when you come back from somebody's keep
function lhSettle(p, top) {
  const at = () => document.querySelector(`main details[data-k="lh-${p}"]>summary`), was = top ? null : at() && at().getBoundingClientRect().top;
  if (top) V.cardOpen = Object.assign(V.cardOpen || {}, { "realm/houses/The lesser houses": 1 }); else { V.cardOpen = V.cardOpen || {}; for (const c of document.querySelectorAll("main .card[data-fold]")) if (!c.classList.contains("shut")) V.cardOpen[c.dataset.fold] = 1; }
  render(); const e = at(); if (e) window.scrollTo(0, Math.max(0, window.scrollY + e.getBoundingClientRect().top - (top ? stickyTop() + 8 : was)));
}
const stickyTop = () => { const h = document.querySelector(".hdr"); return h && /sticky|fixed/.test(getComputedStyle(h).position) ? h.offsetHeight : 0; };
function holdingRow(s, id) {
  const r = s.realm.hold[id], H = C.HOLDINGS[id], mine = r.liege === "you", T = BL.warTargets(s).includes(id);
  const liege = BL.isFallen(s,id) ? "Fallen" : mine ? (r.lord ? "Sworn to you" : "Yours") : `House ${C.HOUSES[r.liege].name}`;
  const lordTxt = BL.isFallen(s,id) ? "The Gloamed" : r.lord ? r.lord.name : mine ? "You" : C.HOUSES[r.liege].head;
  const D = !mine ? BL.defenders(s, id) : null;
  const acts = [];
  if (s.siege && s.siege.target === id) acts.push(`<p class="small" style="margin:4px 0;color:var(--bad)">Your army is besieging it: season ${s.siege.seasons + 1}.</p>`);
  if (s.title >= 4 && T && !(s.siege && s.siege.target === id)) acts.push(`<button class="btn" data-a="waropen" data-id="${id}"><b>March on ${esc(HNm(id))}</b><span>Takes your season. ~${fmt(D.field)} would ride out to meet you.</span></button>`);
  if (BL.canWin(s, id)) acts.push(winBtn(s, id));
  if (s.title >= 4 && T && BL.sworn(s).length) acts.push(`<button class="btn" data-a="sendopen" data-target="holding:${id}"><b>Send a lord against it</b></button>`);
  if (BL.nightOpen(s) && !mine && BL.nightTargets(s, "haunt").includes(id)) acts.push(`<button class="btn hollow" data-a="nightopen" data-id="${id}"><b>A night visit</b><span>Haunt, rob or terrorise ${esc(HNm(id))}${r.haunt ? ` (haunted ${r.haunt} of 3)` : ""}.</span></button>`);
  acts.unshift(`<button class="btn" data-a="keep" data-id="${id}"><b>Everything about ${esc(HNm(id))}</b><span>Distance, siege picture, and all you can do there</span></button>`);
  return fold("ho-" + id, `<span class="hrow" style="width:100%"><span class="grow"><b>${esc(HNm(id))}</b>${H.seat ? ' <span class="pill gold">Seat</span>' : ""}${r.trouble ? ' <span class="pill bad">Trouble</span>' : ""}${r.fled ? ' <span class="pill hollow">Lord fled</span>' : ""}</span><span class="small" style="color:${mine ? "var(--gold)" : "var(--soft)"}">${esc(liege)}</span></span>`,
    `<dl class="kv"><dt>Lord</dt><dd>${lordCrest(s, r.lord, BL.isFallen(s, id))}${esc(lordTxt)}</dd>${r.lord && !H.seat && !BL.isFallen(s, id) && s.title >= 4 ? `<dt>Bond</dt><dd>${bondBtn(s, "l:" + id)}</dd>` : ""}<dt>Kind</dt><dd>${esc(C.KIND_NAMES[H.kind])}, ${esc(C.TERRAIN[H.terrain].name.toLowerCase())}</dd><dt>Walls</dt><dd>${esc(C.WALLS[BL.wallsOf(s, id)].name)}</dd><dt>Levies</dt><dd>${fmt(r.levy)}</dd><dt>Wealth</dt><dd>${esc(C.RESOURCES[C.HOLDING_RES[id]].name)}</dd>${r.scar >= 0.05 ? `<dt>War scars</dt><dd>-${Math.round(r.scar * 100)}% yield</dd>` : ""}${BL.bladesAt(s, id).length ? `<dt>Starfall blade</dt><dd>${esc(BL.bladesAt(s, id).map(b => C.BLADES[b].name).join(", "))}</dd>` : ""}${H.q && H.q > 1 ? `<dt>Known for</dt><dd>its swordsmen</dd>` : ""}${mine && !r.lord ? `<dt>Rents</dt><dd>${fmt(BL.holdingGold(s, id))} gold a season</dd>` : ""}</dl>${id === "starcrest" ? `<p class="small muted" style="margin:4px 0">House Halloran's seat, where a star fell. Embertide waits for a worthy Starbearer.</p>` : ""}${acts.join("")}`, "row-fold");
}
// v1.8.20 (Renzio: "I keep closing this to look at the realm map"): a keep's own page, from the map or any list of targets:
// what it is, who holds it, how far from your seat, its siege picture, and everything you can do there
function keepDist(s, id) {
  const from = (BL.seatOf && BL.seatOf(s)) || BL.start(s).grant, A = C.HOLDINGS[from], B = C.HOLDINGS[id];
  if (!A || !B || from === id) return from === id ? "Your seat." : "";
  const d = Math.hypot(A.x - B.x, A.y - B.y), days = Math.max(1, Math.round(d / 14)), same = A.prov === B.prov;
  return `${days > 1 ? `${days} days'` : "A day's"} ride from ${HNm(from)}${same ? ", in the same province" : `, in ${C.PROVINCES[B.prov].name}`}.`;
}
function worldCards(s) {
  let h = "";
  const F = (BL.fallen ? BL.fallen(s) : []).filter(f => f.ppl.some(p => p.fate === "" || p.fate === "claimant" || p.fate === "ward" || p.fate === "hostage"));
  if (F.length) h += `<div class="card${F.some(f => f.ppl.some(p => p.fate === "")) ? " alert" : ""}" data-card="fallen"><h2>The fallen ${ibtn("i-fallen")}</h2>${itxt("i-fallen", "When you take a great house's seat and hold it or execute its head, the family inside is yours to decide. Kindness softens the house's old lords; harshness makes them fear you, and grows a grudge. A claimant at large may raise the old banners at the seat and take it back if nobody puts the rising down. Undecided for a year, they slip away.")}
    ${F.map(f => `<h3 class="sub" style="margin-top:8px">House ${esc(C.HOUSES[f.h].name)} <span class="small muted">· grudge ${f.grudge}${f.rising ? ` · <span style="color:var(--bad)">rising at ${esc(HNm(f.rising.id))}</span>` : ""}</span></h3>${f.ppl.map((p, i) => { const O = BL.fallenOpts(s, f, p);
      const role = p.role === "spouse" ? (p.sex === "f" ? "Lady of the house" : "Lord consort") : ROLE2[p.role] || p.role;
      const top = `<span class="grow"><b>${esc(p.name)}</b> <span class="small muted">${BL.ageNow(s, p.born)} · ${esc(role)}</span></span>${p.fate ? `<span class="pill ${p.fate === "claimant" ? "bad" : p.fate === "dead" ? "" : "good"}">${esc(BL.fateText(p))}</span>` : `<span class="pill gold">Undecided</span>`}`;
      const btns = O.map(o => `<button class="btn" data-a="fallen" data-h="${f.h}" data-i="${i}" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${esc(o.t)}</b><span>${esc(o.why || o.d)}</span></button>`).join("");
      return `<div data-fallen="${f.h}:${i}">${O.length ? fold(`fl-${f.h}-${i}`, `<span class="hrow" style="width:100%">${top}</span>`, btns, "row-fold") : `<div class="hrow small" style="margin:6px 0">${top}</div>`}</div>`; }).join("")}`).join("")}</div>`;
  const X2 = BL.risings ? BL.risings(s) : [];
  if (X2.length) h += `<div class="card" data-card="risings"><h2>Risings in the realm ${ibtn("i-risings")}</h2>${itxt("i-risings", "A great house's own lord has risen against it. Back him with gold or with one of your lords' levies: if he wins, he's your friend, and swears the day he can; if he loses, the house may trace it back to you. Or use the moment: while it lasts, the house's keeps are thinly held.")}
    ${X2.map(x => { const r = s.realm.hold[x.id], L = r && r.lord; if (!L) return ""; const odds = Math.round(BL.risingOdds(s, x) * 100), lid = BL.backLords(s).sort((a, b) => s.realm.hold[b].levy - s.realm.hold[a].levy)[0];
      return `<div class="co" data-rising="${x.id}"><div><b>${esc(L.name)}</b> <span class="pill ${odds >= 50 ? "good" : ""}">${CW(odds)} to win${pn(odds)}</span></div>
        <p class="small muted" style="margin:2px 0">Of ${esc(HNm(x.id))}, against House ${esc(C.HOUSES[x.house].name)}. Decided in ${x.left} season${x.left === 1 ? "" : "s"}. While it lasts, House ${esc(C.HOUSES[x.house].name)}'s keeps are thinly held: a quarter fewer in the field.</p>
        <div class="row"><button class="btn center" data-a="backrise" data-id="${x.id}" data-k="gold" ${x.gold ? "disabled" : ""}><b>${x.gold ? "Gold sent" : "Back with gold"}</b><span>${x.gold ? "+20% to win" : `${fmt(BL.backGoldCost(s, x))} gold · +20%`}</span></button><button class="btn center" data-a="backrise" data-id="${x.id}" data-k="men" ${x.men || !lid ? "disabled" : ""}><b>${x.men ? "Men sent" : "Back with men"}</b><span>${x.men ? esc(s.realm.hold[x.men] && s.realm.hold[x.men].lord ? s.realm.hold[x.men].lord.name : "your lord") : lid ? `${esc(s.realm.hold[lid].lord.name)}'s levies · +30%` : "No lord free (40+)"}</span></button></div>
        <button class="chip" data-a="keep" data-id="${x.id}" style="margin-top:4px">Details: ${esc(HNm(x.id))}</button></div>`; }).join("")}</div>`;
  return h;
}
// v7.9.2 (Renzio: "every way to win a lord, in one place"). The ways, odds and prices are win.js's, read from the actions themselves; each line opens that action with this lord picked
function winBtn(s, id) {
  const w = BL.winWays(s, id), n = w.ways.filter(x => !x.why).length, no = w.ways.find(x => x.why);
  return bit(() => `<button class="btn" data-a="winopen" data-id="${id}"><b>Win ${esc(w.who)} over</b><span>${esc(n ? `${n === 1 ? "One way" : `${cap1(NUM[n] || String(n))} ways`} open to you, and no siege.` : no ? no.why : "What would bring them round.")}</span></button>`);
}
// v7.9.2: what your agents could do to this keep, or to this house, on its own page. The same missions, the same way in; `at` says which targets belong here
function quietWork(s, key, at, skip = []) {
  if (!s.intr || s.title < 4 || !BL.operatives) return "";
  const L = Object.keys(C.MISSIONS).filter(k => !skip.includes(k) && (!BL.missionShown || BL.missionShown(s, k))).map(k => { const t = BL.missionTargets(s, k).find(t => at(t, k)); return t && { k, t, free: BL.operatives(s, k).length }; }).filter(Boolean);
  return L.length ? fold("quiet-" + key, `<b>Send an agent</b> <span class="pill">${L.length}</span>`, L.map(({ k, t, free }) => `<button class="btn" data-a="heldmis" data-t="${k}" data-k="${esc(t.key)}" ${free ? "" : "disabled"}><b>${esc(C.MISSIONS[k].name)}</b><span>${esc(free ? C.MISSIONS[k].desc : "Nobody's free to send.")}</span></button>`).join(""), "row-fold") : "";
}
// v8.3.0: what holds a high lord up (holds.js). Four lines, one of them open at a time: why, and what could be done. V.holdH, V.holdK
const HOLD_N = { gold: "Gold", lords: "Lords", family: "Family", favour: "The King's favour" }, HOLD_C = { strong: "good", shaken: "warn", gone: "bad" };
const holdsBtn = (s, h) => { const q = s.title >= 4 && BL.holdsUp(s, h); return q ? bit(() => `<button class="btn" data-a="holds" data-h="${h}"><b>What holds ${BL.houseHeadP(s, h) && BL.houseHeadP(s, h).sex === "f" ? "her" : "him"} up</b><span>${esc(q.plan ? BL.holdPlanLine(s, q.plan) : q.seenLess >= 6 ? "Not much." : q.seenLess >= 4 ? "Half of what there was. Go and see." : q.sure ? "Less than there was." : "Gold, lords, family, and the King.")}</span></button>`) : ""; };
const holdRow = (s, x, on, a, more) => `<div class="swc" data-hold="${x.k}"><button class="lhrow" data-a="${a}" data-k="${x.k}" aria-expanded="${on}"><span class="grow" style="min-width:0;flex:1"><span class="lhn"><b>${esc(x.name || HOLD_N[x.k])}</b></span><span class="lhk"><span>${esc(x.say)}</span></span></span>${x.word ? `<span class="pill ${HOLD_C[x.word]}">${cap1(x.word)}</span>` : ""}</button>${on ? `<div class="swb">${bit(more)}</div>` : ""}</div>`;
function sheetHolds(s) {
  const h = V.holdH, q = C.HOUSES[h] && BL.holdsUp(s, h), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; if (!q) return `<h2>House ${esc(C.HOUSES[h] ? C.HOUSES[h].name : "")}</h2><p class="small">Nobody's there to hold up any more.</p>${back}`;
  const hd = BL.houseHeadP(s, h), him = hd && hd.sex === "f" ? "her" : "him", why = BL.holdMoment(s, h), looks = BL.holdLooks(s, h), ready = looks && BL.holdReady(s, h);
  const b = (attr, t, d, w) => `<button class="btn" ${attr} ${w ? "disabled" : ""}><b>${esc(t)}</b><span>${esc(w || d)}</span></button>`;
  const more = x => { if (!x.seen) return b(`data-a="heldmis" data-t="spy" data-k="h:${h}"`, "Send somebody to look", "A spy, a friend under " + him + ", or family there would tell you.", s.intr ? "" : "You've nobody to send.");
    if (x.k === "lords") { const L = Object.keys(s.realm.hold).filter(id => BL.sowWays(s, id) && s.realm.hold[id].liege === h), w = L.length && BL.sowWhy(s, L[0]); return L.length ? L.slice(0, 5).map(id => b(`data-a="sowgo" data-id="${id}"`, `A word with ${s.realm.hold[id].lord.name}`, `Of ${HNm(id)}. ${(n => n == null ? "You can only guess." : n < 45 ? "Would rather not." : n < 65 ? "Comes when he's called.".replace("he's", s.realm.hold[id].lord.sex === "f" ? "she's" : "he's") : "Loyal.")(s.realm.hold[id].lord.opL)}`, BL.sowWhy(s, id))).join("") : `<p class="small muted" style="margin:4px 0">Nobody left to talk to.</p>`; }
    if (x.k === "family") return b(`data-a="lore" data-h="${h}" data-tab="people"`, "The family", "Who there is, and whose hand you could ask for.", "");
    if (x.mine) return `<p class="small muted" style="margin:4px 0">That's up to you.</p>`;
    const L = BL.holdPlans(s, h, x.k); return L.length ? L.map(o => b(`data-a="holdgo" data-k="${x.k}" data-w="${o.w}"`, o.name, o.say, o.why)).join("") : `<p class="small muted" style="margin:4px 0">Nothing to be done about it.</p>`; };
  return `<div class="hrow">${bannerSVG(C.HOUSES[h].banner, 30)}<div class="grow"><h2 style="margin:0">What holds ${him} up</h2><p class="small muted" style="margin:0">${esc(BL.houseHead(s, h) || "")}, of ${esc(C.PROVINCES[q.p].name.replace(/^The /, "the "))}</p></div></div>
    ${q.plan ? `<p class="small" style="margin:10px 0 4px">${esc(BL.holdPlanLine(s, q.plan))} <button class="chip" data-a="holdstop">Let it go</button></p>` : q.busy ? `<p class="small muted" style="margin:10px 0 4px">You've something going against House ${esc(C.HOUSES[q.busy.h].name)}.</p>` : ""}
    <div style="margin-top:8px">${q.L.map(x => holdRow(s, x, V.holdK === x.k, "holdk", () => more(x))).join("")}</div>
    ${ready ? `<button class="btn primary" data-a="holdend" data-h="${h}"><b>Go and see ${him}</b><span>${q.seenLess >= 6 ? `There's nothing much holding ${him} up.` : `Half of it's gone. ${him === "her" ? "She" : "He"} might hear you out.`} ${chW(BL.holdOdds(s, h) * 100)}, for the keys.</span></button>` : looks && why ? `<p class="small muted">${esc(why)}</p>` : `<p class="tiny dim" style="margin:8px 0 0">With half of it gone, ${him === "her" ? "she" : "he"} might hear you out. There's always war.</p>`}${back}`;
}
// the same four, under you
function holdsYouCard(s) { const L = BL.holdsYou(s); if (!L) return ""; const n = L.filter(x => x.w < 2), DO = { gold: "Put some by, or pay some off.", lords: "Go and see him. It needn't be about anything.", family: "Somebody to come after you.", favour: s.crown && s.crown.house === "you" ? "A hunt, a letter, a match." : "A present to Kingsreach goes a long way." };
  return bit(() => fold("holds-you", `<b>What holds you up</b> <span class="pill ${n.some(x => !x.w) ? "bad" : n.length ? "warn" : "good"}">${n.length ? n.some(x => !x.w) ? "Look" : "Shaken" : "Strong"}</span>`, L.map(x => `<div class="hrow small" style="margin:5px 0"><span class="grow"><b>${esc(x.name || HOLD_N[x.k])}</b><br><span class="muted">${esc(x.say)}.${x.w < 2 ? ` ${esc(DO[x.k])}` : ""}</span></span><span class="pill ${HOLD_C[x.word]}">${cap1(x.word)}</span></div>`).join(""), "row-fold")); }
// ask for somebody by name
function handRows(s, k) { const L = BL.houseFamily(s, k).map(p => BL.handWhy(s, k, p.name)).filter(Boolean); if (!L.length) return ""; return fold("hand-" + k, `<b>Ask for a hand</b> <span class="pill">${L.length}</span>`, L.slice(0, 6).map(a => `<button class="btn" data-a="handask" data-h="${k}" data-u="${esc(a.p.name)}" ${a.why ? "disabled" : ""}><b>${esc(a.p.name)}, ${BL.ageNow(s, a.p.born)}</b><span>${esc(a.why || (a.p.role === "heir" ? "Next in line here." : a.p.sex === "f" && BL.houseFamily(s, k).some(q => q.sex === "m" && !q.dead && /^(child|heir)$/.test(q.role)) ? "Her brothers still come first." : "They'll name a price."))}</span></button>`).join(""), "row-fold"); }
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
function sheetWin(s) {
  const id = V.winId, w = BL.winWays(s, id), back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, r = s.realm && s.realm.hold[id];
  if (!w) return `<h2>${esc(HNm(id))}</h2>${bit(() => `<p class="small">${r && r.liege === "you" ? `${esc(r.lord ? r.lord.name : HNm(id))} is yours.` : "There's nobody here to win over now."}</p>`)}${back}`;
  const top = w.head ? `${cap1(w.he)} is the head of House ${esc(C.HOUSES[w.h].name)}: nobody can turn ${w.him} against ${w.him}self.${w.any ? " This is what can work." : ""}` : `${w.feel ? esc(w.feel) : w.read ? `You don't know how loyal ${w.he} is.` : `How ${w.he} feels about House ${esc(C.HOUSES[w.h].name)}, you can only guess.`}${w.lean ? ` ${cap1(w.his)} heart is with House ${esc(C.HOUSES[w.lean].name)}.` : ""}`;
  return `<h2>Win ${esc(w.who)} over</h2>${bondBtn(s, w.lord ? "l:" + id : "h:" + w.h)}${bit(() => `<p class="small" style="margin:0 0 8px" data-feel="1">${top}${w.read ? ` ${bit(() => `<button class="chip" data-a="audread" data-id="${id}" ${w.read.ok ? "" : "disabled"}>Read ${w.him} first · ${w.read.mana} mana</button>`)}` : ""}</p>${w.then ? `<p class="small muted" style="margin:0 0 8px" data-then="1">${esc(w.then)}</p>` : ""}`)}
    ${w.ways.map(x => { const g = x.go || {}, on = !x.why && x.go; return bit(() => `<button class="btn${x.dark ? " hollow" : ""}" data-way="${x.k}" ${on ? `data-a="${g.a}" ${["id", "k", "h"].filter(k => g[k] != null).map(k => `data-${k}="${esc(String(g[k]))}"`).join(" ")}` : "disabled"}><b>${esc(x.name)}</b><span>${esc(x.why || x.say)}</span></button>`); }).join("")}
    ${(w.head || !w.any) && favourRows(s, w.h) ? bit(() => `<button class="btn" data-a="lore" data-h="${w.h}" data-tab="favour"><b>Warm House ${esc(C.HOUSES[w.h].name)} to you</b><span>Hunts, envoys, trade, a match.</span></button>`) : ""}${back}`;
}
/* v7.11.0 (allies.js): ask for swords. One page: everybody worth writing to, and one of them open at a time. V.sw = { foe, k (who's open), one (came from their own page), say } */
const swFoe = s => { const W = BL.atWar(s); return W.length === 1 ? W[0] : null; };
const swBtn = (s, k) => { const c = BL.swordCard(s, k, swFoe(s)); if (!c || c.no && !c.on) return ""; return bit(() => `<button class="btn" data-a="swords" data-k="${k}"><b>${c.on ? `Their men are with you: ${fmt(c.on.m)}` : "Ask for swords"}</b><span>${c.on ? `Under ${esc(c.lead.name)}.` : `Perhaps ${fmt(c.lo)} to ${fmt(c.hi)}. ${chW(c.p * 100)}.`}</span></button>`); };
function sheetSwords(s) {
  const Q = V.sw || {}, foe = Q.foe && C.HOUSES[Q.foe] ? Q.foe : null, back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, L = Q.one ? [BL.swordCard(s, Q.one, foe)].filter(Boolean) : BL.swordCards(s, foe).filter(c => c.liege !== foe && c.h !== foe);
  const led = c => c.lead ? `<dt>Led by</dt><dd>${esc(c.lead.name)}${c.lead.rel ? `, ${esc(c.lead.rel)}` : ""}${c.on && c.on.lead.hurt > s.turn ? ' <span class="pill">Wounded</span>' : ""}</dd>` : "";
  const open = c => {
    const w = c.want || {}, p = c.on, poor = w.k === "gold" && s.gold < w.g;
    if (p) return `<dl class="kv"><dt>With you</dt><dd>${fmt(p.m)}${p.lost ? ` of ${fmt(p.m0)}` : ""}, ${p.foe ? "for this war" : `for ${plural(Math.max(1, p.until - s.turn), "season")} more`}</dd>${led(c)}<dt>For</dt><dd>${esc(BL.swordWant(s, w))}</dd></dl><button class="btn" data-a="swhome" data-k="${c.k}"><b>Thank them, and send them home</b><span>${w.k === "spoils" && p.won ? "They'll want what you promised." : p.fights ? "It'll be remembered." : "They haven't fought yet."}</span></button>`;
    if (c.no) return `<p class="small" style="color:var(--warn);margin:4px 0">${esc(c.no)}</p>`;
    return `<dl class="kv"><dt>Might send</dt><dd>${fmt(c.lo)} to ${fmt(c.hi)}</dd>${led(c)}<dt>They'd want</dt><dd>${esc(BL.swordWant(s, w))}</dd></dl>${c.risk || c.dg ? `<p class="tiny dim" style="margin:4px 0">${esc(c.risk || "They've trouble at home.")}</p>` : ""}
      <button class="btn primary" data-a="swask" data-k="${c.k}" ${poor ? "disabled" : ""}><b>Ask ${c.h ? "them" : c.by.sex === "f" ? "her" : "him"}</b><span>${poor ? "Not enough gold." : chW(c.p * 100)}</span></button>${c.gold ? `<button class="btn" data-a="swask" data-k="${c.k}" data-how="gold" ${s.gold < c.gold ? "disabled" : ""}><b>Offer gold instead</b><span>${fmt(c.gold)}, now.</span></button>` : ""}`; };
  const row = c => { const on = Q.k === c.k, tag = c.on ? '<span class="pill good">With you</span>' : c.kin ? '<span class="pill">Family</span>' : "", mid = (c.lo + c.hi) / 2;
    return `<div class="swc" data-sw="${c.k}"><button class="lhrow" data-a="swpick" data-k="${c.k}" aria-expanded="${on}"><span>${bannerSVG(c.arms, 26)}</span><span class="grow" style="min-width:0"><span class="lhn"><b>${esc(c.name)}</b></span><span class="lhk"><span>${c.on ? `Under ${esc(c.lead.name)}` : c.no ? "Not now" : chW(c.p * 100)}</span>${tag}</span></span><span class="lhl">${c.on ? fmt(c.on.m) : c.no ? "" : `~${fmt(mid < 200 ? Math.round(mid / 10) * 10 : Math.round(mid / 50) * 50)}`}</span></button>${on ? `<div class="swb">${bit(() => open(c))}</div>` : ""}</div>`; };
  const one = Q.one && L[0];
  return `${one ? `<h2 class="swh"><span style="line-height:0;flex:none">${bannerSVG(one.arms, 30)}</span><span>${one.on ? "Swords with you" : "Ask for swords"}</span></h2>` : `<h2>Ask for swords</h2>`}
    <p class="small muted" style="margin:0 0 6px">${one ? `${esc(one.name)}. ` : ""}${one && (one.on || one.no) ? "" : foe ? `Against House ${esc(C.HOUSES[foe].name)}, until it's over.` : "To march with you for a year."}</p>${Q.say ? `<p class="small swsay" data-said="1">${esc(Q.say)}</p>` : ""}
    ${one ? open(one) : L.length ? `<div class="card">${more("swords", L.map(c => bit(() => row(c))), 7)}</div>` : Q.one ? "" : `<p class="small">Nobody who'd come. Friends are made in peace.</p>`}${back}`;
}
// v9.0.0: what a house has got against your dead, as far as anybody of yours there can tell (learned.js)
const andOf = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
const deadKnowRow = (s, k) => bit(() => { const A = BL.wk && BL.wk.about(s, k); return A && A.v ? `<p class="small" data-knows="${k}" style="margin:6px 0">${esc(A.t)}${A.got.length ? ` They've got ${esc(andOf(A.got.map(g => g.t)))}.` : ""} <span class="muted">It's ${esc(andOf(A.L.map(x => x.n)))} they know about.</span></p>` : ""; });
const bloodRow = (s, k) => bit(() => { const t = BL.bloodLine(s, k); return t ? `<p class="small" data-blood="1" style="margin:6px 0;color:var(--warn)">${esc(t)}.</p>` : ""; });   // v7.12.0
function sheetKeep(s) {
  const id = V.keepId, R = s.realm, r = R && R.hold[id], H = C.HOLDINGS[id]; const back = `<button class="btn center" data-a="keepback" style="margin-top:12px"><b>Back</b></button>`;
  if (!r || !H) return `<h2>Unknown</h2>${back}`;
  const fallen=BL.isFallen(s,id);
  const mine = r.liege === "you", L = r.lord, hs = C.HOUSES[r.liege], W = hs ? R.houses[r.liege] : null, T = BL.warTargets(s).includes(id), D = !mine ? BL.defenders(s, id) : null;
  const tr = BL.keepTrait ? BL.keepTrait(id) : null, TR = tr && C.KEEP_TRAITS ? C.KEEP_TRAITS[tr] : null, pl = C.PLACES[id];
  const desc = !fallen && !mine && pl && pl.desc && !/(Lady |Lord |King |Queen |Ser )/.test(pl.desc) ? pl.desc : `A ${C.KIND_NAMES[H.kind].toLowerCase()} in the ${C.TERRAIN[H.terrain].name.toLowerCase()}.`;
  const who = fallen ? "The Gloamed" : mine ? (L ? `${L.name}, sworn to you` : BL.seatOf && BL.seatOf(s) === id ? "You: your seat" : "You") : `${L ? L.name : hs.head}, for House ${hs.name}`;
  const acts = [sealLink(s,id)].filter(Boolean);
  const sieged = s.siege && s.siege.target === id;   // v3.0.2 (Renzio: "I marched on Thornwatch and won, why didn't it go on with a siege?" It had; this page didn't say)
  if (sieged) for (const A of BL.actions(s).filter(x => ["siege_starve", "siege_storm", "siege_night", "siege_crypt", "siege_lift"].includes(x.id))) acts.push(bit(() => `<button class="btn${/night|crypt/.test(A.id) ? " hollow" : ""}" data-a="act" data-id="${A.id}" ${A.ok ? "" : "disabled"}><b>${esc(A.name)}</b><span>${esc(A.ok ? A.desc : A.why || A.desc)}</span></button>`));
  const onIt = s.realm.campaigns.find(c => c.target.kind === "holding" && c.target.id === id), onL = onIt && s.realm.hold[onIt.lord] && s.realm.hold[onIt.lord].lord;   // v3.0.4
  if (s.title >= 4 && T && onL) acts.push(bit(() => `<p class="small" style="margin:4px 0;color:var(--ok)">${esc(onL.name)} is already marching on it for you.</p>`));
  else if (s.title >= 4 && T && !sieged && s.siege) acts.push(bit(() => `<button class="btn" disabled><b>March on ${esc(HNm(id))}</b><span>Your army is at the siege of ${esc(HNm(s.siege.target))}. Take it or lift it first, or send a lord.</span></button>`));
  else if (s.title >= 4 && T && !sieged) acts.push(bit(() => `<button class="btn" data-a="waropen" data-id="${id}"><b>March on ${esc(HNm(id))}</b><span>Takes your season. ~${fmt(D.field)} would ride out to meet you, then a siege.</span></button>`));
  if (s.title >= 4 && T && BL.sworn(s).length) acts.push(bit(() => `<button class="btn" data-a="sendopen" data-target="holding:${id}"><b>Send a lord against it</b><span>With their own levies. It isn't your season.</span></button>`));
  if (s.title >= 4 && L && !fallen) { const b = swBtn(s, "l:" + id); if (b) acts.push(b); }   // v7.11.0
  if (BL.canWin(s, id)) acts.push(winBtn(s, id));   // v7.9.2: every way to have him yours without a siege, on one page
  { const z = BL.hauntAt && BL.hauntAt(s, id); if (z) acts.push(bit(() => `<button class="btn hollow" data-a="hauntstop"><b>Call them home from ${esc(HNm(id))}</b><span>${esc(BL.hauntWhy(s, id))} ${chW(BL.hauntOdds(s, id, z.ease) * 100)}.</span></button>`)); }   // v9.0.0
  if (BL.nightOpen(s) && !mine && BL.nightTargets(s, "haunt").includes(id)) acts.push(bit(() => `<button class="btn hollow" data-a="nightopen" data-id="${id}"><b>A night visit</b><span>Haunt, rob or terrorise it${r.haunt ? ` (haunted ${r.haunt} of 3)` : ""}.</span></button>`));
  { const b = BL.bodyAt && BL.bodyAt(s, id); if (b) acts.push(bit(() => `<button class="btn hollow" data-a="grave" data-id="${b.ref}" ${b.need ? "disabled" : ""}><b>Question ${esc(b.name)}</b><span>${esc(b.need || `Dead, and still here. ${b.cost}.`)}</span></button>`)); }   // v8.0.0
  let bury = "";
  if (mine && s.origin && BL.buriedAt) { const b = BL.buriedAt(s, id), d = b && BL.buriedDoes(s, id), y = b ? Math.floor((s.turn - b.at) / 4) : 0;   // v8.0.0: a company under the road (underroad.js)
    if (d) acts.unshift(bit(() => `<button class="btn hollow" data-a="callbur" data-id="${id}" ${s.hero.mana < BL.callMana(s) ? "disabled" : ""}><b>Call up whoever's under the road</b><span>${BL.callMana(s)} mana, once. Costs them about ${fmt(d.lost)} men${d.broke ? ", and the rest go home" : ""}.</span></button>`));
    else if (b) acts.push(bit(() => `<button class="btn hollow" data-a="digup" data-id="${id}"><b>${b.n} of your dead lie under the road</b><span>${y ? `${y} year${y === 1 ? "" : "s"}. ` : ""}They'll get up when somebody besieges this place and you call. Tap to bring them home.</span></button>`));
    else if (!BL.buryWhy(s, id)) bury = bit(() => `<button class="btn hollow" data-a="bury" data-id="${id}"><b>Bury a company</b><span>${Math.min(C.BURIED.n, s.hollow.skeleton)} under the road</span></button>`); }
  { const c = BL.coldAt && BL.coldAt(s, id); if (c) { const P = c.z.sex === "f" ? "her" : "him"; acts.unshift(`<p class="small" style="margin:4px 0">${esc(`${c.z.n} died in ${BL.dateAt ? BL.dateAt(s, c.z.at) : "the night"}. ${BL.coldMood(s)}.`)}</p><div class="${c.z.k === "lord" && !mine ? "grid2 keep2" : ""}">${bit(() => `<button class="btn hollow" data-a="coldrest"><b>Let ${P} lie down</b><span>The heir has it.</span></button>`)}${bit(() => { const w = BL.signWhy(s); return w == null ? "" : `<button class="btn hollow" data-a="signgo" ${w ? "disabled" : ""}><b>Have ${P} sign it all to you</b><span>${esc(w || "Once in your life. The heir will come about it.")}</span></button>`; })}${c.z.k === "lord" && !mine ? bit(() => `<button class="btn hollow" data-a="coldover"><b>Have ${P} come over</b><span>${BL.oathNow(s, id) ? `${esc(HNm(id))} is yours. House ${esc(hs.name)} −15.` : `${c.z.sex === "f" ? "Her" : "His"} men are yours. Nobody hears.`}</span></button>`) : ""}</div>`); } }   // v8.0.0
  if (s.title >= 4 && L && BL.canAskWard) { const why = BL.canAskWard(s, id), W = BL.wardSource(s, id);   // v2.8.14 (Renzio): ask a house or a lord for a ward
    acts.push(bit(() => `<button class="btn" data-a="askward" data-id="${id}" ${why ? "disabled" : ""}><b>Ask for a ward</b><span>${esc(why || `A child of ${W.k ? `House ${C.HOUSES[W.k].name}` : L.sex === "f" ? "hers" : "his"} squires with you. ${BL.wardCost(s, id)} gold.`)}</span></button>`)); }
  if (mine && BL.deadGarOk && !BL.deadGarOk(s, id)) { const dg = r.dg || 0, sk = (s.hollow && s.hollow.skeleton) || 0; acts.push(`${bit(() => `<p class="small" style="margin:6px 0 2px">Your dead on its walls: <b>${dg}</b> of 100 <span class="dim">(each 25 holds a siege a season longer)</span></p>`)}<div class="row">${bit(() => `<button class="btn center hollow" data-a="deadgar" data-id="${id}" data-n="25" ${dg >= 100 || sk < 1 ? "disabled" : ""}><b>Send 25</b><span>${plural(sk, "skeleton")} free</span></button>`)}${bit(() => `<button class="btn center" data-a="deadgar" data-id="${id}" data-n="-25" ${dg ? "" : "disabled"}><b>Call 25 home</b></button>`)}</div>`); }   // v3.1.0
  { const th = mine && s.realm.threats.find(x => x.id === id); if (th) acts.push(bit(() => `<button class="btn" data-a="relieve" data-id="${id}" ${s.siege || th.rode === s.turn ? "disabled" : ""}><b>Ride to relieve it</b><span>${s.siege ? `Your army is at the siege of ${esc(HNm(s.siege.target))}.` : th.rode === s.turn ? "You rode for it this season already." : `House ${esc(C.HOUSES[th.house].name)}'s ${fmt(th.men)} are at the walls. Your army and your banners.`}</span></button>`)); }   // v3.0.4
  if (mine && L) { acts.push(bit(() => `<button class="btn" data-a="sendopen" data-lord="${id}"><b>Send ${esc(L.name.replace(/^(Lord|Lady) /, ""))} out</b><span>With ${L.sex === "f" ? "her" : "his"} own levies, against your enemies.</span></button>`));
    const gift = bit(() => `<button class="btn" data-a="gift" data-id="${id}" ${L.gift === s.turn ? "disabled" : ""}><b>Send a gift</b><span>${fmt(BL.giftCost(s, id))} gold</span></button>`), wed = !fallen && s.intr && !(s.intr.matched[id] > s.turn - 8) && s.gold >= BL.matchCost(s) && BL.arrangeTargets(s).length;   // v7.10.0 (Renzio): the match was only under Family
    acts.push(wed ? `<div class="grid2 keep2">${gift}${bit(() => `<button class="btn" data-a="arrangeopen" data-id="${id}"><b>Arrange a match</b><span>${BL.matchCost(s)} gold</span></button>`)}</div>` : gift);
    if (BL.unseatOpts) acts.push(bit(() => `<button class="btn" data-a="unseatopen" data-id="${id}"><b>Unseat or trade${bury ? "" : " seats"}</b><span>${BL.unseatCauses(s, id).length ? "You have cause" : "No cause yet"}</span></button>`)); }
  if (bury) { const at = a => acts.findIndex(x => x.startsWith("<button") && x.includes(`data-a="${a}"`)), w = at("unseatopen") < 0 ? at("askward") : at("unseatopen"); if (w < 0) acts.push(bury); else acts[w] = `<div class="grid2 keep2">${acts[w]}${bury}</div>`; }
  const coin = [];   // v5.2.0: what money can do between you, in one fold
  { const A = mine && L && !fallen && BL.aidOf(s, id); if (A) coin.push(bit(() => `<button class="btn" data-a="askaid" data-id="${id}" ${A.why ? "disabled" : ""}><b>Ask the aid of ${esc(HNm(id))}</b><span>${esc(A.why || `${fmt(A.gold)} gold, once in this lord's life. Opinion −6.`)}</span></button>`)); }
  if (!fallen && BL.friendGate(s, id)) acts.unshift(bit(() => `<button class="btn primary" data-a="opengate" data-id="${id}"><b>Send the key back</b><span>${esc(L.name)} owes you this keep. The gate will be open.</span></button>`));
  if (!fallen && L) { const key = "l:" + id, n = (s.debts ? s.debts.notes : []).find(n => n.key === key || n.keep === id), ask = !n && BL.borrowers(s).find(b => b.key === key), st = BL.stoneOk(s, id);
    if (n) coin.push(bit(() => `<button class="btn" data-a="debtopen" data-id="${n.id}"><b>${n.keep === id && n.key !== key ? `Pledged for ${esc(n.who)}'s debt` : `${esc(L.name)} owes you ${fmt(n.owed)} gold`}</b><span>Open the book of debts</span></button>`));
    else if (ask) coin.push(bit(() => `<button class="btn" data-a="debtask" data-k="${key}"><b>Lend ${L.sex === "f" ? "her" : "him"} gold</b><span>${esc(cap1(ask.why))}</span></button>`));
    if (st) coin.push(bit(() => `<button class="btn" data-a="stone" data-id="${id}" ${st.why ? "disabled" : ""}><b>Rebuild it as a gift · ${fmt(st.cost)} gold</b><span>${esc(st.why || (mine ? "Your name over the gate, and a lord who won't forget." : "Your name over their gate. If it ever comes to war, they'll be slow to die on that wall."))}</span></button>`)); }
  if (!mine && !fallen && s.title >= 4) { const cl = (s.debts ? s.debts.claims : []).find(c => c.id === id), t = !cl && !(s.debts && s.debts.claims.length) && !BL.claimWhy(s) && BL.claimTargets(s).find(c => c.id === id), bl = H.seat && C.HOUSES[r.liege] && C.HOUSES[r.liege].seat === id && BL.claimIn(s, r.liege);   // v7.10.0 (Renzio): what you've a claim to, on its own page
    if (bl) acts.unshift(bit(() => `<button class="btn" data-a="lore" data-h="${r.liege}" data-tab="line"><b>Your claim by blood</b><span>${esc(BL.claimSay(s, r.liege))}</span></button>`));
    if (cl) acts.push(bit(() => `<p class="small" style="margin:4px 0;color:var(--ok)">${esc(cl.name)} is gathering friends to take it, with your gold. ${cl.ripe > s.turn ? `About ${plural(cl.ripe - s.turn, "season")}.` : "Any day now."}</p>`));
    if (t) { const at = re => acts.findIndex(x => re.test(x) && !/ disabled/.test(x)), w = Math.max(at(/data-a="askward"/), at(/data-a="nightopen"/)), b = bit(() => `<button class="btn" data-a="claimopen" data-id="${id}"><b>Back ${esc(BL.given(t.name))}'s claim to it</b><span>${fmt(t.cost)} gold.</span></button>`); if (w < 0) acts.push(b); else acts[w] = `<div class="grid2 keep2">${acts[w]}${b}</div>`; } }
  if (!mine && !fallen) { const q = quietWork(s, "keep", t => t.key === "x:" + id, ["turn"]); if (q) acts.push(q); }
  const pair = [];
  if (mine && L && !fallen && s.court) { const pv = H.prov, w = BL.wardenOf(s, pv);   // v7.9.2: was only on his row at Court
    pair.push(w === id ? bit(() => `<button class="btn" data-a="unwarden" data-p="${pv}"><b>Warden of ${esc(C.PROVINCES[pv].name)}</b><span>Strip the title. Every lord takes note.</span></button>`) : bit(() => `<button class="btn" data-a="warden" data-id="${id}"><b>Make Warden</b><span>Of ${esc(C.PROVINCES[pv].name)}. +20 opinion.${w ? " The warden you have resents it." : ""}</span></button>`)); }
  if (mine && L && !fallen && !L.dominated && BL.mindRank(s) >= 0) pair.push(bit(() => `<button class="btn hollow" data-a="winmind" data-k="lord:${id}"><b>Use the Mind</b><span>${esc((L => L.length > 1 ? `${L[0]} to ${L[L.length - 1]}` : L[0])(C.MIND.slice(0, Math.min(4, BL.mindRank(s) + 1)).map(m => m.name)))}.</span></button>`));
  if (pair.length) acts.push(pair.length > 1 ? `<div class="grid2 keep2">${pair.join("")}</div>` : pair[0]);
  if (coin.length) acts.push(fold("coin-keep", `<b>Money between you</b> <span class="pill">${coin.length}</span>`, coin.join(""), "row-fold"));
  if (mine && !L && s.title >= 4) acts.push(bit(() => `<button class="btn" data-a="buildopen" data-id="${id}" data-from="keep"><b>Build</b><span>${BL.slotsUsed(s, id)} of ${BL.buildLimit(s,id)} slots used${BL.srcBuilding && BL.srcBuilding(id) && !BL.hasBuilt(s, id, BL.srcBuilding(id)) ? ` · its own: ${esc(C.BUILDINGS[BL.srcBuilding(id)].name.toLowerCase())}` : ""}</span></button>`));   // v1.8.30 (Renzio)
  if (mine && !L && BL.seatOf && BL.seatOf(s) !== id) acts.push(bit(() => `<button class="btn" data-a="moveseat" data-id="${id}"><b>Make it your seat</b><span>Your household moves here.</span></button>`));
  if (mine && !L && BL.grantables(s).includes(id)) acts.push(bit(() => `<button class="btn" data-a="grantopen" data-id="${id}"><b>Grant it</b><span>To a knight of yours, a Pillar, your kin.</span></button>`));
  if(mine){
    if(!fallen&&L?.service&&!L.service.honour&&L.service.battles&&!BL.inField(s,id))acts.unshift(bit(() => `<button class="btn" data-a="sheet" data-s="seal" data-shelf="Service" data-subject="${esc(HNm(id))}"><b>Decide the fate of the colours</b></button>`));
    if(!L&&(r.foundation?.kind==="granary"||r.hall&&!r.foundation&&id===BL.seatOf(s))&&!BL.isFallen(s,id))acts.unshift(bit(() => `<button class="btn" data-a="sheet" data-s="seal" data-shelf="Lands" data-subject="${esc(HNm(id))}"><b>${r.foundation?"Granary orders":"Endow the hall"}</b></button>`));
  }
  const relief=fallen&&BL.gloamActive(s)?BL.actions(s).find(x=>x.id==="gloam"):null;
  return `<h2>${esc(HNm(id))}${fallen?'<span class="pill bad">Fallen</span>':""}${H.seat ? ' <span class="pill gold">Province seat</span>' : ""}${r.trouble && !(C.TROUBLES[r.trouble.kind] || {}).name ? ' <span class="pill bad">Trouble</span>' : ""}</h2>${r.trouble && (C.TROUBLES[r.trouble.kind] || {}).name ? bit(() => `<p class="small" style="margin:0 0 6px;color:var(--bad)">${esc(C.TROUBLES[r.trouble.kind].name)}${r.trouble.men ? `, about ${fmt(r.trouble.men)}` : ""}${(n => n > 0 ? `, for ${plural(n, "season")}` : "")(s.turn - r.trouble.since)}.</p>`) : ""}<div class="view"${V.standAt === id ? ` data-stand="${id}"` : ""}>${V.standAt === id && window.BLA && BLA.stand(s, id) || woodcut(s,id)}<div class="viewbar">${window.BLA && BLA.on() ? bit(() => `<button class="chip" data-a="stand" data-id="${id}" aria-pressed="${V.standAt === id}">Stand here</button>`) : ""}${BL.marksAt(s, id).length ? bit(() => `<button class="chip" data-a="place" data-id="${id}">What happened here</button>`) : ""}</div></div>
    ${fallen?`${bit(() => `<p class="ledger-note">${mine?"Your land":"Land of House "+esc(hs.name)} before the fall. It gives no rents, food or levies while the Gloamed hold it.</p>`)}${relief?bit(() => `<button class="btn primary" data-a="gloamgo" data-o="${id}" ${relief.ok?"":"disabled"}><b>Plan the relief of ${esc(HNm(id))}</b><span>${relief.ok?"Review the northern front":esc(relief.why||"No forces available")}</span></button>`):""}`:""}
    ${r.hall?bit(() => `<p class="ledger-note">Great hall · ${esc(r.hall.name)} · ${esc(r.hall.date)}${r.foundation?`<br>${esc(r.foundation.name)} · ${esc(r.foundation.patron)} · ${esc(r.foundation.date)}${mine&&!L&&r.foundation.kind==="granary"?` · ${r.foundation.stock}/300 food`:""}`:""}</p>`):""}
    ${r.restoration?bit(() => `<p class="ledger-note">${r.restoration.method==="masons"?"Masons’ marks in the stone":"Roofs raised by the neighbours"} · ${esc(r.restoration.patron)} · ${esc(r.restoration.date)}</p>`):""}
    ${r.raised&&BL.raisedText(s,id)?bit(() => `<p class="ledger-note">${esc(BL.raisedText(s,id))}</p>`):""}
    ${r.northHouse?bit(() => `<p class="ledger-note">The street of the old keys · ${esc(r.northHouse.date)}</p>`):""}
    ${r.work?bit(() => `<p class="ledger-note">${esc(BL.workText(s,id))}</p>`):""}
    ${r.hall?.custom?bit(() => `<p class="ledger-note">${esc(C.HALL_CUSTOMS[r.hall.custom.k].name)} · kept since ${esc(r.hall.custom.first)}</p>`):""}
    ${r.stone?bit(() => `<p class="ledger-note">Over the gate: ${esc(r.stone.by)} rebuilt this place · ${esc(r.stone.date)}</p>`):""}
    ${L?.service?bit(() => `<p class="ledger-note">${esc(BL.lineText(L))}</p>`):""}
${bit(() => { const n = BL.hauntName(s, id); return n ? `<p class="small muted" data-haunt="1" style="margin:0 0 6px">${esc(n)}</p>` : ""; })}${/^A /.test(desc) ? "" : `    ${bit(() => `<p class="small muted" style="margin:0 0 6px">${esc(desc)}</p>`)}
`}    <dl class="kv">${kv(`Held by`, () => `${lordCrest(s, L, fallen)}${esc(who)}${W && L && !fallen && !H.seat && s.title >= 4 && !W.war && !(W.truce > s.turn) ? bit(() => ` <span data-hb="1" style="color:${BCOL[BL.bondOf(s, "h:" + r.liege).cls]}">(${esc(BL.bondOf(s, "h:" + r.liege).word.toLowerCase())})</span>`) : ""}${mine && L && !fallen ? `${L.tenure ? `<div class="tiny dim">${esc(BL.tenureLine(s, id))}${/sword|purse/.test(L.tenure.k) ? `. ${esc(C.TENURES[L.tenure.k].desc)}` : ""}</div>` : ""}${BL.quiet(s, L) ? `<div class="tiny dim">Gave you their word: no demands and no plots for ${L.held - s.turn} more season${L.held - s.turn > 1 ? "s" : ""}.</div>` : ""}` : ""}${r.refusedSeat && !mine && BL.provOwner(s, H.prov) === "you" ? `<div class="small muted" data-refused="1">Refused to swear to you when you took ${esc(HNm(C.PROVINCES[H.prov].seat))}. Easier to turn while you hold it (+20%).</div>` : ""}`)}${L && !fallen && !(H.seat && !mine) && s.title >= 4 ? kv(`Bond`, () => bondBtn(s, "l:" + id)) : ""}${W && !(L && !fallen && !H.seat && s.title >= 4 && !W.war && !(W.truce > s.turn)) ? kv(`House ${esc(hs.name)}`, () => `${W.war ? "At war with you" : `${W.truce > s.turn ? "Truce. " : ""}${bondBtn(s, "h:" + r.liege)}`}`) : ""}${kv(`Where`, () => `${/^A /.test(desc) ? `${esc(desc.slice(0, -1))}. ` : ""}${esc(keepDist(s, id) || C.PROVINCES[H.prov].name)}`)}${kv(`Levies`, () => `${fmt(r.levy)}${r.levy < H.levy ? ` of ${fmt(H.levy)}` : ""}`)}${mine ? townRow(s, id) : ""}${L && L.traits && L.traits.length ? kv(`Lord`, () => `${esc(L.traits.map(x => C.LORD_TRAITS[x] ? C.LORD_TRAITS[x].name : x).join(", "))}${BL.lordAge && BL.lordAge(s, L) != null ? ` · age ${BL.lordAge(s, L)}` : ""}${BL.buildText ? ` · ${esc(BL.buildText(L))}` : ""}${L.heirOf ? `<div class="small muted">Heir of ${esc(L.heirOf)}</div>` : ""}`) : ""}${BL.risingAt && BL.risingAt(s, id) ? kv(`Rising`, () => `Risen against House ${esc(C.HOUSES[r.liege] ? C.HOUSES[r.liege].name : r.liege)}`, ` style="color:var(--bad)"`) : ""}${BL.bladesAt(s, id).length ? kv(`Starfall blade`, () => `${esc(BL.bladesAt(s, id).map(b => C.BLADES[b].name).join(", "))}`) : ""}</dl>${fold("keep-land", `<b>The land</b> <span class="dim small">${esc(C.RESOURCES[C.HOLDING_RES[id]].name.toLowerCase())}${BL.prosOf ? `, prosperity ${Math.round(BL.prosOf(s, id))}` : ""}</span>`, `<dl class="kv">${kv(`Source`, () => `${srcPill(id)}${mine && !L ? ` · ${fmt(BL.holdingGold(s, id))} gold a season` : ""}${BL.srcText ? `<div class="small muted" data-src="${esc(BL.srcOf(id))}">${esc(BL.srcText(id))}${srcBuildTxt(s, id)}</div>` : ""}`)}${BL.prosOf ? prosRow(s, id, mine && !L) : ""}</dl>`, "row-fold")}
    ${mine && s.title >= 4 ? rentHtml(s, id) : ""}${sieged ? fold("keep-camp", `<b>Your siege</b> <span class="dim small">season ${s.siege.seasons + 1}, ${fmt(s.siege.gar)} inside</span>`, siegeCard(s), "row-fold") : ""}${((T, dl) => fold("keep-siege", `<b>${T}</b> <span class="dim small">${sieged ? esc(C.WALLS[BL.wallsOf(s, id)].name.toLowerCase()) : `~${plural(BL.holdout(s, id), "season")}${D ? `, ~${fmt(D.field + D.gar)} men` : ""}`}</span>`, dl, "row-fold"))(mine ? "If it were besieged" : sieged ? "The keep" : "If you besieged it", `<dl class="kv">${kv(`Walls`, () => `${esc(C.WALLS[BL.wallsOf(s, id)].name)}`)}${TR ? kv(`${esc(TR.name)}`, () => `${esc(TR.desc)}`, ` class="small"`) : ""}${sieged ? "" : kv(`Holds out`, () => `~${plural(BL.holdout(s, id), "season")}`)}${sieged ? "" : D ? kv(`Defenders`, () => `~${fmt(D.field)} in the field, ~${fmt(D.gar)} on the walls`) : L ? kv(`Defenders`, () => `${esc(L.name.replace(/^(Lord|Lady) /, ""))}'s own ~${fmt(Math.round(r.levy * 0.85))} men, ~${fmt(Math.max(40 * BL.wallsOf(s, id), Math.round(r.levy * 0.25)))} on the walls`) : kv(`Garrison`, () => `${fmt(r.gar || 0)} men${r.cast ? `, under ${esc(r.cast.name)}` : ""}`)}</dl>`)}
    ${fallen ? "" : bloodRow(s, id)}${fallen&&!sieged?"":acts.length ? `<h3 class="sub" style="margin-top:12px">What you can do</h3>${sieged && acts.length > 4 ? acts.slice(0, 4).join("") + fold("keep-more", `<b>Besides the siege</b> <span class="pill">${acts.length - 4}</span>`, acts.slice(4).join(""), "row-fold") : acts.join("")}` : `<p class="small muted" style="margin-top:10px">Nothing you can do here yet.</p>`}${back}`;
}
/* v7.0.0: a wild place, or what happened somewhere: the map's small stones, and the four places beyond the Teeth */
// v7.9.1: what it takes to raise one, and only for somebody who could
const raiseLine = (s, k) => { const c = C.CREATURES[k], r = BL.artRank(s), f = Math.max(0, BL.dominion(s) - BL.hollowUsed(s)), no = t => ` <b style="color:var(--warn)">(you have ${t})</b>`; return ` Raising it takes ${R2[c.rank]} rank necromancy${r < c.rank ? no(R2[Math.max(0, r)]) : ""} and ${c.dom} dominion${f < c.dom ? no(fmt(f)) : ""}.${r < c.rank || f < c.dom ? " Its bones will keep." : ""}`; };
const markRow = (s, m) => { const T = BL.markText(s, m), b = T.kept && s.battles.find(x => x.id === T.kept); return `<div class="co" data-mk="${m.k}"><div class="top"><b>${esc(T.t)}</b>${T.r ? `<span class="pill ${T.r === "won" ? "good" : "bad"}">${T.r === "won" ? "Won" : "Lost"}</span>` : ""}</div><p class="small" style="margin:2px 0 0">${T.L.map(esc).join(" ")}</p><p class="tiny dim" style="margin:3px 0 0">${esc(T.d)}</p>${b ? batRow(s, b).replace(/<summary([^>]*)>[\s\S]*?<\/summary>/, "<summary$1><b>See the battle again</b></summary>") : ""}</div>`; };
function sheetPlace(s) {
  const id = V.placeId, H = C.HOLDINGS[id], P = C.PLACES[id] || H, L = BL.marksAt(s, id), back = `<button class="btn center" data-a="${V.placeBack ? "sheet" : "close"}" ${V.placeBack ? `data-s="${V.placeBack}"` : ""} style="margin-top:12px"><b>Back</b></button>`; if (!P) return `<h2>Unknown</h2>${back}`;
  const beasts = H ? [] : Object.keys(C.CREATURES).filter(k => C.CREATURES[k].place === id && s.lairs && s.lairs[k]), GR = BL.graveAt(s, id);
  return `<h2>${esc(cap1(P.name.replace(/^the /, "The ")))}</h2>${H || !window.BLA ? "" : BLA.stand(s, id)}${H ? "" : `<p class="small muted" style="margin:0 0 8px">${esc(P.kind)}${P.prov ? ` · ${esc(C.PROVINCES[P.prov].short)}` : ""}. ${esc(P.desc)}</p>${beasts.map(k => `<p class="small" style="margin:0 0 6px">${esc(cap1(C.CREATURES[k].name))}: ${s.lairs[k] === 2 ? "slain" : "lairs here"}.</p>`).join("")}${beasts.some(k => s.lairs[k] !== 2) ? (a => a ? `<button class="btn" data-a="act" data-id="hunt" ${a.ok ? "" : "disabled"}><b>Hunt it</b><span>${esc(a.ok ? "Pick who rides with you." : a.why || "Not now.")}</span></button>` : "")(BL.actions(s).find(a => a.id === "hunt")) : ""}${GR.length ? `${GR.map(g => graveBtn({ ...g, where: "" })).join("")}` : ""}`}${L.length ? `<div class="card"><h2>What happened here</h2>${L.map(m => markRow(s, m)).join("")}</div>` : ""}${H ? `<button class="btn" data-a="keep" data-id="${id}"><b>Everything about ${esc(HNm(id))}</b></button>` : ""}${back}`;
}
function sheetWhich(s) { return `<h2>Which one?</h2>${String(V.which || "").split(",").map(x => { const [a, id] = x.split(":"), P = C.HOLDINGS[id] || C.PLACES[id]; return P ? `<button class="btn" data-a="${a}" data-id="${id}"><b>${esc(a === "place" && C.HOLDINGS[id] ? `What happened at ${HNm(id)}` : cap1(P.name.replace(/^the /, "The ")))}</b></button>` : ""; }).join("")}<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`; }
// v6.0.0: a family that used to be the royal house isn't described as if it still were
const houseDesc = (s, k) => C.HOUSES[k].crown && s.crown && s.crown.house && s.crown.house !== k ? "The old royal house. They still turn round when somebody says \"Your Grace\"." : C.HOUSES[k].desc;
/* v2.1.0 (2.0 plan, phase 2): a keep's rent as one visible sum: base x each named factor that isn't x1 */
function rentHtml(s, id) {
  const B = BL.rentBreak(s, id), r = s.realm.hold[id], rows = B.rows.filter(x => Math.abs(x.x - 1) > 0.005);
  const chip = x => x === 0 ? '<span class="pill bad">nothing</span>' : `<span class="pill ${x > 1 ? "good" : "bad"}">×${x.toFixed(2)}</span>`;
  const trib = r.lord ? BL.duesOf(s, id) : null;
  const head = trib == null ? `+${fmt(B.total)} gold a season` : `+${fmt(trib)} tribute`;
  return fold("rent-" + id, `<span class="hrow" style="width:100%"><span class="grow">Rents</span><b data-rent="${B.total}">${head}</b></span>`,
    `<dl class="kv"><dt>Base</dt><dd>${fmt(B.base)}</dd>${rows.map(x => `<dt>${esc(x.name)}</dt><dd>${chip(x.x)}</dd>`).join("")}<dt>Each season</dt><dd><b>${fmt(B.total)}</b>${trib != null ? `<br><span class="tiny dim">${trib ? `Its lord keeps it and pays you ${Math.round(BL.duesRate(s, id) * 100)}%: ${fmt(trib)}` : BL.tenureOf(s, id) === "sword" ? "Held by the sword: it pays in men, not gold" : "Its lord pays you nothing until their opinion of you reaches 25"}</span>` : ""}</dd></dl>`);
}
/* v2.2.1 (2.0 plan: "Rumours instead of hidden chances"): what people say, and how to follow it up (rumours.js) */
function rumoursCard(s) {
  const L = BL.rumours ? BL.rumours(s) : []; if (!L.length) return "";
  return `<div class="card" data-rumours="${L.length}"><h2>Rumours <span class="pill">${L.length}</span></h2>${more("rumours", L.map(r => `<div class="co"><p class="small" style="margin:0;font-style:italic">${esc(r.text)}</p><p class="tiny" style="margin:4px 0 0;color:${r.ready ? "var(--ok)" : "var(--soft)"}">${esc(r.how)}</p>${r.go ? `<button class="btn center" data-a="fargo" ${r.ready ? "" : "disabled"}><b>Go and see</b></button>` : ""}</div>`), 4)}</div>`;
}

// Only facts already visible to the ruler belong on the public map.
function atlasFacts(s,lens) {
  const rows=[];
  for(const [id,r] of Object.entries(s.realm.hold)) {
    const H=C.HOLDINGS[id], mine=r.liege==="you", parts=[];
    let score=0;
    if(lens==="front"){
      if(s.siege?.target===id){parts.push("Your siege");score+=6}
      if(s.realm.threats.some(t=>t.id===id)){parts.push("Under attack");score+=5}
      if(BL.isFallen(s,id)){parts.push("Fallen");score+=4}
      if(mine&&r.trouble){parts.push("Trouble");score+=3}
      if(!mine&&s.realm.houses[r.liege]?.war){parts.push("At war");score++}
    }else if(lens==="rent"&&mine){
      const total=BL.rentBreak(s,id).total;
      score=r.lord?BL.duesOf(s,id):total;
      parts.push(`${BL.isFallen(s,id)?"Fallen · ":""}${score} gold · ${r.lord?"tribute":"rent"} · ${C.RESOURCES[BL.srcOf(id)].name}`);
    }else if(lens==="line"){
      if(s.seals?.exile?.id===id)parts.push("Claim in exile");
      if(r.hall)parts.push("Hall of "+r.hall.name);
      if(r.foundation)parts.push(r.foundation.name);
      if(mine&&r.lord?.service)parts.push(r.lord.service.founder+"’s line");
      if(mine&&BL.charterLine(s,id))parts.push("Oath of "+r.lord.name);
      if(mine&&r.lord?.kin)parts.push("Your kin");
      if(r.northHouse)parts.push("Refuge of the Watch");
    }
    if(parts.length)rows.push({id,name:H.name,detail:parts.join(" · "),score});
  }
  return rows.sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
}
/* v7.8.0 (Renzio: "avoid stacked rows of tabs and filters, as on Realm"): one bar under the map: what it shows, how much of the realm is yours, nearer and further */
function mapBar(s,Z,z,lens,paint) {
  const N={...(paint?{land:"Land"}:{}),realm:"Houses",front:"Wars",rent:"Income",line:"Legacy"},i=Z.indexOf(z),step=(q,t,l)=>`<button class="chip mz" ${q?`data-a="atlas" data-z="${q}"`:"disabled"} aria-label="${l}">${t}</button>`;
  return `<div class="mapbar"><button class="chip" data-a="lensmenu" aria-expanded="${!!V.lensMenu}" aria-label="What the map shows: ${N[lens]}">${N[lens]} ▾</button><span class="grow small dim">${BL.regionsLed(s).length} of 8 regions</span>${step(Z[i-1],"−","Further away")}${step(Z[i+1],"+","Nearer")}</div>${V.lensMenu?`<div class="lenses">${Object.entries(N).map(([k,n])=>`<button data-a="lens" data-k="${k}" aria-pressed="${k===lens}">${n}</button>`).join("")}</div>`:""}`;
}
function lensPanel(rows,lens) {
  if(lens==="realm"||lens==="land")return "";
  const explanation=lens==="front"?"Active wars and warnings":lens==="rent"?"Rents before upkeep":"Oaths, family and foundations";
  return `<details class="insights" open><summary>${explanation} · ${rows.length}</summary>${rows.length?more("atlas-"+lens,rows.map(row=>`<button class="btn" data-a="keep" data-id="${row.id}"><b>${esc(row.name)}</b><span>${esc(row.detail)}</span></button>`),3):"No matching holdings yet."}</details>`;
}
function chronFilter(s){
  const entries=[["","All reigns"],...(s.dyn?.rulers||[]).map((r,i)=>[String(i+1),`${i+1} · ${r.name}`])];
  return `<div class="limits"><select aria-label="Filter by reign" id="regn">${entries.map(([v,n])=>`<option value="${v}" ${V.regn===v?"selected":""}>${esc(n)}</option>`).join("")}</select><select aria-label="Mention of house" id="mention"><option value="">All houses</option>${Object.values(C.HOUSES).map(h=>`<option ${V.mention===h.name?"selected":""}>${esc(h.name)}</option>`).join("")}</select></div>`;
}

function tabRealm(s) {
  const R = s.realm, sel = V.prov || (s.title >= 4 && BL.mineAll(s).length ? C.HOLDINGS[BL.mineAll(s)[0]].prov : BL.start(s).prov), P = C.PROVINCES[sel], own = BL.provOwner(s, sel);
  const lairName = k => C.CREATURES[k].name;
  const B = { north: "", trade: "", houses: "", news: "" };
  const paint=!!(window.BLA&&BLA.on()), Z=paint?BLA.ZOOMS:[1,1.6,2.4], z=Z.includes(V.atlas)?V.atlas:1, lens=V.lens&&(paint||V.lens!=="land")?V.lens:paint?"land":"realm", rows=atlasFacts(s,lens), lit=lens==="realm"||lens==="land"?null:new Set(rows.map(r=>r.id));   // v7.0.0: painted (atlas.js), or the drawn map
  let h = `<div class="card" style="padding:10px">${paint?BLA.html(s,sel,V.keepId,lens,lit,z,!!V.prov):`<div id="atlas" class="${z===1?"fit":""}"><div style="width:${z*100}%">${window.BLM.realm(s,sel,V.keepId,lit)}</div></div>`}
    ${mapBar(s,Z,z,lens,paint)}${lensPanel(rows,lens)}${lens!=="realm"?"":`<div class="legend">${Object.keys(C.HOUSES).filter(k => Object.values(s.realm.hold).some(r => r.liege === k)).map(k => `<span><i style="background:${C.HOUSES[k].color}"></i>${esc(C.HOUSES[k].name)}</span>`).join("")}<span><i style="background:${window.BLM.youColor(s)}"></i>You</span></div>`}
    ${fold("mapmarks", "What the marks mean", `${(L => L.length ? `<p class="small dim" style="margin:6px 0 0">Drawn on it now: ${esc(L.join(", "))}.</p>` : "")(window.BLM.signKey ? window.BLM.signKey(s) : [])}<p class="small dim" style="margin:6px 0 0">Tap a keep, or choose its province. ${paint?`Gold-rimmed shields are yours: a long pennant for your own, a small one for a sworn lord's. Red rims and crossed swords: at war with you. The largest castles are the great seats. ! is trouble, a red ring a siege. A small stone marks where something happened.${BL.gravesOf(s).some(g => g.at) ? " Pale ribs: a beast you could raise." : ""}`:"Gold rings: yours (solid) or a sworn lord's (dashed). A pennant marks a seat, ! is trouble, a red ring a siege, a gold diamond a gold mine."}</p>`)}</div>`;
  B.north += gloamCard(s) + wildsCard(s);
  const dispatch=BL.sealChoices(s).find(o=>/^(aid|ruin|tablet|road|approveRoad|revokeRoad|street|keys)/.test(o.key));
  if(dispatch&&B.north)B.north=`<button class="btn writ" data-a="sheet" data-s="seal" data-shelf="North" data-subject="${esc(dispatch.group)}">${waxOf(s)}<b>${esc(dispatch.group)}</b><span>Review dispatches</span></button>`+B.north; B.trade += tradeCard(s);
  if (s.title >= 4 && s.title < 6 && BL.homeProv(s)) { const p = BL.homeProv(s), N = BL.regionCount(s, p), A = BL.regionAsks(s); B.houses += `<div class="card"><button class="btn${A.length ? " primary" : ""}" data-a="sheet" data-s="region" style="margin:0"><b>${esc(C.PROVINCES[p].name.replace(/^the /, "The "))}: your neighbours</b><span>${A.length ? esc(A.map(a => a.line.replace(/([^.?!])$/, "$1.")).join(" ")) : `${N.with} of ${N.of} lords would say your name.`}</span></button></div>`; }   // v6.0.0
  h += `<div class="card"><h2 class="hh2"><span>${esc(P.name.replace(/^the /, "The "))}</span>${BL.lesserHouses(s).some(r => r.p === sel && r.list.length) ? `<button class="chip hh" data-a="houseshere" data-id="${sel}">Houses here</button>` : ""}</h2><p class="small muted" style="margin:0 0 6px">${own === "you" && BL.isFallen(s, P.seat) ? `Yours, with a hole in it. The Gloamed have its seat, ${esc(HNm(P.seat))}.` : own === "you" ? (L => L ? `Yours: its seat, ${esc(HNm(P.seat))}, is held by ${esc(L.name)}, who is sworn to you.` : `Yours: you hold its seat, ${esc(HNm(P.seat))}.`)((s.realm.hold[P.seat] || {}).lord) : `${BL.regionLead(s, sel) === "you" ? `You lead it${BL.seatOf(s) ? `, from ${esc(HNm(BL.seatOf(s)))}` : ""}. ${esc(HNm(P.seat))} is still House ${esc(C.HOUSES[own].name)}'s` : `Held by House ${esc(C.HOUSES[own].name)}`}${BL.crownHouse(s, own) && s.title < 5 && !s.crown.vacant ? ". The Crown's lands are beyond you until you are a High Lord, or the throne stands empty." : ""}.`}</p>
    ${C.HOUSES[own] ? `<button class="btn" data-a="lore" data-h="${own}"><b>House ${esc(C.HOUSES[own].name)}</b><span>Family, sworn houses, blades and history</span></button>` : ""}${Object.keys(R.hold).filter(id => C.HOLDINGS[id].prov === sel).map(id => holdingRow(s, id)).join("")}</div>`;
  B.houses += `<div class="card" data-lead="1"><h2>The great houses</h2>${Object.keys(C.HOUSES).map(k => { const H = C.HOUSES[k], W = R.houses[k], str = BL.houseMen(s, k), kn = BL.houseHoldings(s, k).length ? "" : BL.standText(s, k);
    const status = W.war ? '<span class="pill bad">At war with you</span>' : R.liege === k ? '<span class="pill gold">Your liege</span>' : BL.isAlly(s, k) && !kn ? '<span class="pill good">Your ally</span>' : W.truce > s.turn && !kn ? '<span class="pill">Truce</span>' : kn && BL.kneltKeeps(s, k).length ? `<span class="pill ${BL.houseSworn(s, k) ? "good" : ""}">${BL.houseSworn(s, k) ? "Sworn to you" : "Scattered"}</span>` : "";
    return fold("house-" + k, `<span class="hrow" style="width:100%">${bannerSVG(H.banner, 22)}<span class="grow"><b>${esc(H.name)}</b> ${status}${kn || s.title < 4 ? "" : `<br>${pips(s, "h:" + k, 1)}`}</span><span class="small muted">${BL.houseKeeps(s, k).length ? `${fmt(str)} swords` : "no lands"}</span></span>`,
      `<p class="small muted" style="margin:0 0 4px">${esc(houseDesc(s, k))}</p><dl class="kv"><dt>Head</dt><dd>${esc(BL.houseHead(s, k) || "Nobody left")}${BL.headHeld(s, k) ? `, in your cells. ${esc(H.head)} answers for the house` : ""}</dd><dt>Words</dt><dd>"${esc(H.words)}"</dd><dt>Swords</dt><dd>${fmt(str)} across ${(n => `${n} holding${n === 1 ? "" : "s"}`)(BL.houseKeeps(s, k).length)}${kn && str ? " <span class=\"small muted\">yours to call</span>" : ""}</dd>${BL.alliesOf && BL.alliesOf(s, k).length ? `<dt>Allies</dt><dd data-allies="${k}">${BL.alliesOf(s, k).map(a => `House ${esc(C.HOUSES[a].name)}`).join(", ")} <span class="small muted">by marriage: they fight as one</span></dd>` : ""}<dt>Bond</dt><dd>${bondBtn(s, "h:" + k)}</dd>${W.war ? `<dt>War-weariness</dt><dd>${Math.round(W.weary)}</dd>` : ""}</dl>${bloodRow(s, k)}${deadKnowRow(s, k)}<button class="btn" data-a="lore" data-h="${k}"><b>Their family and history</b></button>${BL.houseStand(s, k) === "free" && s.title >= 4 ? `<button class="btn" data-a="between" data-h="${k}"><b>You and them</b><span>${esc(W.war ? BL.warWhy(s, k).t : (P => P.off[0] || P.on[0])(BL.peaceWhy(s, k)))}</span></button>` : ""}${swBtn(s, "h:" + k)}
      ${W.war ? `<button class="btn" data-a="warsopen" data-h="${k}"><b>The war</b><span>${BL.warBook(s, k).aim ? `For ${esc(BL.aimText(BL.warBook(s, k).aim))}.` : "How it stands, what it's for, how you fight it."}</span></button><div class="row"><button class="btn" data-a="peace" data-h="${k}"><b>Sue for peace</b><span>${BL.whitePeace(s,k)?`White flag · ${fmt(BL.whitePeace(s,k).cost)} gold or other terms.`:`${fmt(BL.peaceCost(s,k))} gold or other terms.`}</span></button></div>${BL.canYield(s, k) ? "" : `<button class="btn" data-a="kneel" data-h="${k}"><b>Surrender: bend the knee</b><span>${esc(BL.yieldLine(s, k))}</span></button>`}` : ""}`, "row-fold"); }).join("")}</div>`;
  B.houses += lesserCard(s);
  B.houses = worldCards(s) + B.houses;   // v1.8.32: the fallen, and risings in the realm
  B.houses += BL.crownWord(s, legendsCard(s), 1);
  B.news += rumoursCard(s);   // v2.2.1: leads for hidden things, with how to follow them
  if (R.aiwars.length) B.news += `<div class="card"><h2>Their wars</h2>${R.aiwars.map(w => `<p class="small" style="margin:4px 0">House ${esc(C.HOUSES[w[0]].name)} against House ${esc(C.HOUSES[w[1]].name)}${BL.aiWhy(w) ? `, ${esc(BL.aiWhy(w))}` : ""}.</p>`).join("")}</div>`;   // v6.0.0
  if (R.news.length) B.news += `<div class="card">${fold("news", `<b>News of the realm</b> <span class="pill">${R.news.length}</span>`, R.news.map(t => `<p class="small" style="margin:4px 0">${esc(t)}</p>`).join(""))}</div>`;
  B.news += `<div class="card">${fold("local", `<b>Around ${esc(BL.home(s).town)}</b>`, `${Object.keys(C.PLACES).filter(k => !/^h:/.test(k) && !C.PLACES[k].wild && C.PLACES[k].prov === BL.start(s).prov).map(k => { const p = C.PLACES[k], T = C.TERRAIN[p.terrain]; return fold("pl-" + k, `<b>${esc(p.name.replace(/^the /, "The "))}</b> <span class="pill">${esc(T.name)}</span>`, `<p class="small muted" style="margin:0">${esc(p.desc)} ${esc(T.note)}</p>`, "row-fold"); }).join("")}
    ${Object.keys(C.DUNGEONS).filter(k => !C.DUNGEONS[k].hollow).map(k => fold("dg-" + k, `<b>${esc(C.DUNGEONS[k].name.replace(/^the /, "The "))}</b> <span class="pill">Tier ${C.DUNGEONS[k].tier}</span>`, `<p class="small muted" style="margin:0">${esc(C.DUNGEONS[k].desc)}</p>`, "row-fold")).join("")}
    ${Object.keys(C.CREATURES).filter(k => s.lairs[k] && !C.CREATURES[k].wild && !C.CREATURES[k].fossil).map(k => `<div class="co"><div class="top"><b>${esc(cap1(lairName(k)))}</b><span class="pill ${s.lairs[k] === 2 ? "good" : ""}">${s.lairs[k] === 2 ? "Slain" : "Known lair"}</span></div><div class="small muted">Near ${esc(C.PLACES[C.CREATURES[k].place].name)}.${s.origin ? raiseLine(s, k) : ""}</div></div>`).join("")}${(n => n ? `<p class="small muted" style="margin:6px 0 0">${n} more beast${n === 1 ? " is" : "s are"} only talked about so far.</p>` : "")(Object.keys(C.CREATURES).filter(k => !s.lairs[k] && !C.CREATURES[k].wild && !C.CREATURES[k].fossil).length)}`)}</div>`;
  return sections(s, "realm", [["map", "Map", h], ["houses", "Houses", B.houses], ["north", "The North", B.north], ["trade", "Trade", B.trade], ["news", "News", B.news]]);
}
// v5.3.0: who runs the town, who runs the yard, and what the people there owe you or were refused
function townRow(s, id) {
  const r = s.realm.hold[id], t = r.town, L = [];
  if (BL.reliefOf && BL.reliefOf(s, id)) L.push(["The law here", `${esc(BL.reliefText(s, id))}`]);
  if (r.reeve) L.push(["Reeve", `${esc(r.reeve.name)} <span class="small muted">${esc(r.reeve.was)}</span>`]);
  if (r.master) L.push(["The yard", `${esc(r.master.name)} <span class="small muted">${r.master.taught ? `${r.master.taught} officer${r.master.taught === 1 ? "" : "s"} taught` : "waiting for recruits"}</span>`]);
  if (r.ease > s.turn) L.push(["Relief", `No rents for ${r.ease - s.turn} more season${r.ease - s.turn === 1 ? "" : "s"}, by your word`]);
  if (t && (t.friend || t.no && !t.done)) L.push(["The town", t.friend ? `Remembers what you did for ${esc(t.name)}: holds a season longer in a siege` : `You had nothing for ${esc(t.name)}, ${esc(t.d.toLowerCase())}`]);
  return L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
}
// v8.2.0: a line each, and the rest on their own page, before you've a court as well as after
const legendLine = (s, l) => { const w = BL.wanted(s); return `<button class="pcard prow" data-a="legend" data-id="${l.id}"><span><b>${esc(l.name)}</b> <span class="small dim">${esc(l.epithet)}</span><br><span class="small muted">Sword ${C.RANKS[l.sword]} · ${BL.legendAge(s, l)} · ${esc(legendOath(s, l))}</span></span>${w && w.k === "l:" + l.id ? `<span class="pill gold">An eye on</span>` : `<span class="dim">›</span>`}</button>`; };
function legendsCard(s) {   // v3.2.9: one pool; win them from the Pillars' Legends tab
  if (!s.crown || !BL.legends) return ""; if (BL.poolSeed) BL.poolSeed(s); const L = BL.legends(s); if (!L.length) return "";
  const n = BL.legendCount ? BL.legendCount(s) : L.length, rank = l => l.at === "hero" ? 0 : l.at === "you" ? 1 : l.at === "king" ? 2 : 3;
  return `<div class="card"><h2>Legends of the realm <span class="pill">${n} counted</span> ${ibtn("leghelp")}</h2>${itxt("leghelp", "The realm always has at least seven living legends (your own squires and you don't count). They age, retire and die, and new ones rise within about a year: like the old Kingsguard, most from small houses, some hedge knights who owe no lord, a few from the great houses, and a few the King keeps in his Crownguard. Win one from your Pillars' Legends tab. Reach S rank with the sword and enough renown, and the realm will give you a name too.")}${L.slice().sort((a, b) => rank(a) - rank(b)).map(l => BL.wantWho(s, "l:" + l.id) ? legendLine(s, l) : legendRow(s, l, 0)).join("")}
    ${s.court ? `<button class="btn center" data-a="legtab"><b>Win one: the Pillars' Legends</b></button>` : ""}</div>`;
}
function loreCourt(s, k) {
  let h = "";
  const K = s.crown, royal = K && K.house === k && !K.vacant;
  if (royal && s.kc) { const W = BL.kingsWall(s);
    const KB = (BL.kingBook && BL.kingBook(s) || []).filter(p => p.to != null).slice(-8).reverse();
    h += `<h3 class="sub">The Crownguard</h3>${W.map(w => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(w.name)}</b> <span class="dim">· ${BL.ageNow(s, w.born)}</span></span><span class="muted">${w.lc ? "Lord Commander" : `Sword ${C.RANKS[w.sword]}`}</span></div>`).join("")}
      ${KB.length ? fold("kbook", `<b class="small">Their book: the last ${KB.length} gone</b>`, KB.map(p => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(p.name)}</b>${p.lc ? ' <span class="pill gold">Lord Commander</span>' : ""}</span><span class="muted">${p.from}–${p.to}${p.king ? ` · ${esc(p.king === "you" ? "your reign" : p.king)}` : ""}</span></div>`).join("")) : ""}
      <h3 class="sub">The King's council</h3>${Object.keys(C.KC_SEATS).map(c => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(s.kc.council[c].name)}</b> <span class="dim">· ${BL.ageNow(s, s.kc.council[c].born)}</span></span><span class="muted">${esc(cap1(C.KC_SEATS[c]))}</span></div>`).join("")}`; }
  const st = BL.houseStaff && BL.houseStaff(s, k);
  if (st) { const why = BL.canTurnSteward(s, k);
    h += `<h3 class="sub">Their people</h3>${Object.keys(C.HOUSE_STAFF).map(r => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(st[r].name)}</b> <span class="dim">· ${BL.ageNow(s, st[r].born)}</span></span><span class="muted">${esc(C.HOUSE_STAFF[r])}${r === "steward" && st.steward.yours ? " · yours" : ""}</span></div>`).join("")}
      ${st.steward.yours ? "" : `<button class="btn" data-a="turnsteward" data-h="${k}" ${why ? "disabled" : ""}><b>Buy their steward</b><span>${esc(why || "250 gold. Their books for good, and your agents find their doors open.")}</span></button>`}
      <p class="tiny dim" style="margin:2px 0 0">Their master-at-arms may ride out as their champion when you fight them.</p>`; }
  const L = (s.legends || []).filter(l => l.alive && (l.at === `h:${k}` || (royal && l.at === "king" && !(s.kc && l.id === s.kc.lc)) || (k === (s.realm.hold.starcrest && s.realm.hold.starcrest.liege) && l.at === "starcrest")));
  if (L.length) h += `<h3 class="sub">Their legends</h3>${L.map(l => legendRow(s, l, 0)).join("")}`;
  return h;
}
// v3.0.2 (Renzio: "the options that increase my bond with the houses inside the houses details page"): each one goes to the real deed
function favourRows(s, k) {
  const R = s.realm, W = R.houses[k], H = C.HOUSES[k]; if (!W || s.title < 4 || W.war || !BL.houseVoice(s, k)) return "";
  const acts = BL.actions(s), A = id => acts.find(x => x.id === id), out = [], why = a => a && !a.ok && a.why ? " " + esc(a.why) : "";
  const I = s.intr, D = s.dep;
  if (I && !I.spouse && (I.matches || []).some(m => m.house === k && !m.royal)) out.push(`<button class="btn" data-a="matchopen"><b>A marriage into House ${esc(H.name)}</b><span>Their opinion +30, an ally who comes when you call, and a dowry.</span></button>`);
  const kn = BL.houseSworn(s, k), hkey = kn ? "x:" + BL.headSits(s, k) : "h:" + k, hg = A("hunt_guest"), guest = hg && BL.huntGuests(s).find(g => g.key === hkey);
  if (hg) out.push(`<button class="btn" data-a="go" data-id="hunt_guest" data-o="${hkey}" ${hg.ok && guest ? "" : "disabled"}><b>Hunt with ${esc(BL.houseHead(s, k) || H.head)}</b><span>${fmt(BL.huntCost(s))} gold, this season's deed. Opinion +8.${!guest ? " They won't come while they think this little of you." : why(hg)}</span></button>`);
  if (I && BL.operatives) { const free = BL.operatives(s, "envoy").length; out.push(`<button class="btn" data-a="ldenvoy" data-h="${k}" ${free ? "" : "disabled"}><b>Send an envoy</b><span>${fmt(BL.missionCost(s, "envoy", "h:" + k))} gold. Gifts and good words: their opinion rises.${free ? "" : " No one free to send."}</span></button>`); }
  if (D && D.routes && D.routes[k]) out.push(`<p class="tiny dim" style="margin:2px 0 6px">A trade route runs to them: they like you a little more each season.</p>`);
  else if (D && BL.routeTargets(s).includes(k)) { const op = BL.routeOp(s, k), need = BL.routeNeed(s, k), c = BL.routeCost(s, k), full = Object.keys(D.routes).length >= BL.routeCap(s);
    out.push(`<button class="btn" data-a="openroute" data-h="${k}" ${op >= need && s.gold >= c && !full ? "" : "disabled"}><b>Open a trade route</b><span>${fmt(c)} gold. About ${fmt(BL.routeIncome(s, k))} a season, and they warm to you each season.${full ? ` All ${BL.routeCap(s)} of your routes are in use.` : op < need ? ` Needs opinion ${need}.` : ""}</span></button>`); }
  { const n = (s.debts ? s.debts.notes : []).find(n => n.h === k), ask = !n && BL.borrowers(s).find(b => b.p.h === k);   // v5.2.0
    if (n) out.unshift(`<button class="btn" data-a="debtopen" data-id="${n.id}"><b>They owe you ${fmt(n.owed)} gold</b><span>Open the book of debts</span></button>`);
    else if (ask) out.push(`<button class="btn" data-a="debtask" data-k="h:${k}"><b>Lend them gold</b><span>${esc(cap1(ask.why))}</span></button>`); }
  { const b = swBtn(s, "h:" + k); if (b) out.unshift(b); }   // v7.11.0
  const tn = A("tourney"); if (tn) out.push(`<button class="btn" data-a="act" data-id="tourney" ${tn.ok ? "" : "disabled"}><b>${esc(tn.name)}</b><span>${esc(tn.desc)}${why(tn)}</span></button>`);
  // v3.1.0: as King, summon them to bend the knee
  if (s.title >= 6 && s.crown && s.crown.house === "you" && BL.canSummonKneel && !kn) { const why = BL.canSummonKneel(s, k); out.unshift(`<button class="btn primary" data-a="kneelsum" data-h="${k}" ${why ? "disabled" : ""}><b>Summon them to bend the knee</b><span>${esc(why || `${chW(BL.kneelOdds(s, k) * 100)}. If they refuse they'll think less of you, and a proud house may march.`)}</span></button>`); }
  return out.length ? `<p class="small muted" style="margin:0 0 6px"><b>${esc(bwd(s, "h:" + k))}</b>. Each of these warms them.</p>${out.join("")}` : "";
}
/* v5.2.0: the book of debts. Who owes you, who's asking, matches, claims, and what became of the old ones */
const debtDue = (s, n) => n.war ? "Refused: at war" : n.due <= s.turn ? "Due now" : `Due in ${n.due - s.turn} season${n.due - s.turn === 1 ? "" : "s"}`;
function debtDoor(s) {
  const N = s.debts ? s.debts.notes : [], L = BL.borrowers(s);
  return `<h3 style="margin:10px 0 4px">Money and power</h3><button class="btn" data-a="debtopen"><b>The book of debts</b><span>${[N.length ? `${N.length} owe${N.length === 1 ? "s" : ""} you ${fmt(N.reduce((a, n) => a + n.owed, 0))} gold` : "", L.length ? `${L.length} would borrow` : ""].filter(Boolean).join(" · ") || "Nobody needs your gold today."}</span></button>`;
}
function debtRow(s, n) {
  const p = BL.debtor(s, n.key), odds = BL.debtOdds(s, n), at = n.sec === "keep" ? HNm(n.keep) : n.sec === "child" ? n.kid.name.split(" ")[0] : C.DEBT_SEC[n.sec].name.toLowerCase();
  return `<button class="btn" data-a="debtopen" data-id="${n.id}"><b>${esc(n.who)} · ${fmt(n.owed)} gold</b><span>${esc(debtDue(s, n))} · ${esc(p && p.war ? "At war with you" : BL.debtWord(odds))} · ${esc(at)}</span></button>`;
}
function debtSheet(s) {
  if (!s.realm || s.title < 4) return `<h2>The book of debts</h2><p class="small muted">Nobody borrows from a landless sword.</p>`;
  const K = s.debts || { notes: [], past: [], claims: [] }, L = BL.borrowers(s), M = BL.matchPairs(s), T = BL.claimTargets(s), mw = BL.matchWhy(s), room = BL.debtRoom(s);
  const owed = K.notes.map(n => debtRow(s, n)).join("") || `<p class="small muted">Nobody owes you anything. Gold in a chest makes no friends.</p>`;
  const lend = `<p class="small muted" style="margin:0 0 6px">${room > 0 ? `Room for ${room} more debt${room === 1 ? "" : "s"}.` : "The book is full. Settle a debt first."}</p>` + more("borrow", L.map(b => `<button class="btn" data-a="debtask" data-k="${b.key}"><b>${esc(b.p.name)} · ${fmt(b.ask)} gold</b><span>${esc(cap1(b.why))}. ${esc(b.p.of)}${b.p.mine ? ", sworn to you" : ""}</span></button>`), 5);
  const match = (mw ? `<p class="small muted">${mw}</p>` : "") + M.map(m => `<button class="btn" data-a="makematch" data-x="${m.a}" data-y="${m.b}" ${mw || s.gold < m.cost ? "disabled" : ""}><b>${esc(m.x.name)} and ${esc(m.y.name)}</b><span>${fmt(m.cost)} gold for both dowries. ${m.war ? "Ends the war between their houses. " : ""}They become allies, warm to you, and would fight as one.</span></button>`).join("");
  const cw = BL.claimWhy(s), claim = K.claims.map(c => `<p class="ledger-note">${esc(c.name)} is gathering friends near ${esc(HNm(c.id))}. ${c.ripe > s.turn ? `About ${c.ripe - s.turn} season${c.ripe - s.turn === 1 ? "" : "s"}.` : "Any day now."}</p>`).join("") + (K.claims.length ? "" : (cw ? `<p class="small muted">${cw}</p>` : "") + T.map(c => `<button class="btn" data-a="claimopen" data-id="${c.id}" ${cw ? "disabled" : ""}><b>${esc(c.name)}, for ${esc(HNm(c.id))}</b><span>${esc(cap1(c.rel))}. ${fmt(c.cost)} gold.</span></button>`).join(""));
  const past = K.past.map(p => `<p class="small" style="margin:6px 0"><b>${esc(p.who)}</b>, ${fmt(p.amt)} gold: ${esc({ paid: "paid in full", settled: "settled for less", forgiven: "forgiven", pledge: "took the pledge", kept: "kept the child", shamed: "shamed in the markets", voice: "gave their voice", peace: "torn up for peace", lost: "came to nothing" }[p.how] || p.how)} <span class="tiny dim">${esc(p.maker)} · ${esc(p.date)}</span></p>`).join("");
  const old = K.past.length ? fold("debts-past", `<b>Closed pages</b> <span class="pill">${K.past.length}</span>`, past) : "";
  return `<h2>The book of debts ${ibtn("i-debts")}</h2>${itxt("i-debts", "One debt each, four at a time, two years to pay. A house that owes you thinks twice before it fights you, unless it owes so much that war is cheaper. Debts pass to heirs, yours and theirs.")}
    ${ptabs("debts", [["owed", "Owed", owed + old, K.notes.length], ["lend", "Lend", L.length ? lend : "", L.length], ["match", "Matches", M.length ? match : "", M.length], ["claim", "Claims", claim, K.claims.length || T.length]], { first: K.notes.length ? "owed" : "lend" })}`;
}
function debtPage(s) {
  const back = `<button class="btn center" data-a="${V.debtBack ? "close" : "debtopen"}" style="margin-top:12px"><b>Back</b></button>`;
  if (V.debtKey) {
    const n = BL.debtNeed(s, V.debtKey); if (!n || !BL.borrowers(s).some(b => b.key === V.debtKey)) return `<h2>The moment has passed</h2><p class="small">They no longer need your gold.</p>${back}`;
    const why = BL.lendWhy(s, n), p = n.p;
    return `<h2>Lend to ${esc(p.name)}</h2><p class="small">${esc(p.of)} needs <b>${fmt(n.ask)} gold</b>: ${esc(n.why)}. ${bwd(s, n.key)}. Rents about ${fmt(Math.round(BL.debtRents(s, p) / 50) * 50)} a season.</p>
      <h3 class="sub">What will they put up?</h3>${why ? `<p class="small" style="color:var(--warn)">${esc(why)}</p>` : ""}${BL.debtSecs(s, n).map(o => `<button class="btn" data-a="lend" data-k="${n.key}" data-v="${o.k}" ${why ? "disabled" : ""}><b>${o.name} · ${fmt(o.owed)} back</b><span>${esc(o.desc)}</span></button>`).join("")}${back}`;
  }
  const n = (s.debts ? s.debts.notes : []).find(n => n.id === V.debtId); if (!n) return `<h2>Settled</h2><p class="small">This page has been torn out of the book.</p>${back}`;
  const p = BL.debtor(s, n.key), calls = BL.debtCalls(s, n);
  return `<h2>${esc(n.who)}</h2><p class="small muted" style="margin:0 0 6px">${esc(n.of)} · signed ${esc(n.date)}, for ${esc(n.why)}</p>
    <dl class="kv"><dt>Owes</dt><dd><b>${fmt(n.owed)} gold</b> · ${esc(debtDue(s, n))}</dd><dt>Will they pay?</dt><dd>${esc(p && p.war ? "Not while you're at war" : BL.debtWord(BL.debtOdds(s, n)))}</dd><dt>Put up</dt><dd>${esc(n.sec === "keep" ? HNm(n.keep) : n.sec === "child" ? `${n.kid.name}, ${BL.ageNow(s, n.kid.born)}` : C.DEBT_SEC[n.sec].name)}</dd>${n.maker !== s.hero.name ? `<dt>Lent by</dt><dd>${esc(n.maker)}</dd>` : ""}${n.heir ? `<dt>Inherited from</dt><dd>${esc(n.heir)}</dd>` : ""}</dl>
    ${BL.debtTempted(s, n) ? `<p class="small" style="color:var(--warn)">They dislike you, and owe enough that a war might look cheaper.</p>` : ""}
    <h3 class="sub">What a debt can buy</h3>${calls.map(o => `<button class="btn" data-a="debtcall" data-id="${n.id}" data-k="${o.k}" ${o.why ? "disabled" : ""}><b>${esc(o.name)}</b><span>${esc(o.why || o.desc)}</span></button>`).join("")}${back}`;
}
function claimPage(s) {
  const back = `<button class="btn center" data-a="${V.claimBack ? "close" : "debtopen"}" style="margin-top:12px"><b>Back</b></button>`, c = BL.claimTargets(s).find(x => x.id === V.claimId);
  if (!c || (s.debts && s.debts.claims.length)) return `<h2>The moment has passed</h2>${back}`;
  const r = s.realm.hold[c.id], h = r.liege;
  return `<h2>${esc(c.name)}</h2><p class="small">${esc(cap1(c.rel))}. ${c.sex === "f" ? "She" : "He"} wants ${esc(HNm(c.id))}, sworn to House ${esc(C.HOUSES[h].name)}, and needs ${fmt(c.cost)} gold for friends and horses. You'll know in three seasons.</p>
    ${Object.entries(C.CLAIM_TERMS).map(([k, t]) => `<button class="btn" data-a="backclaim" data-id="${c.id}" data-k="${k}" ${s.gold < c.cost ? "disabled" : ""}><b>${t.name}</b><span>${CW(Math.round(BL.claimOdds(s, c.id, k) * 100))}. ${t.desc}</span></button>`).join("")}
    <p class="small muted">If it fails, House ${esc(C.HOUSES[h].name)} may find your gold in it.</p>${back}`;
}
/* v7.10.0: a claim by blood (claim.js): the line, next first, and what can be done about whoever's in front */
const kinRow = (s, k, x, i) => { const rel = x.ours ? BL.lineWho(s, x) + (x.p && x.p.far && x.who !== "child" ? ", " + BL.relWords(s, k, x.p) : "") : x.p ? BL.houseRel(s, k, x.p) : "", b = `<b>${i == null ? "" : `<i class="dim" style="font-style:normal">${i + 1}</i>&ensp;`}${esc(x.name)} <i class="dim" style="font-style:normal;font-weight:400">· ${x.age}</i></b><span>${esc(cap1(i == null ? "Has the seat" : x.p && x.p.role === "heir" && !x.ours ? "The heir" : rel))}</span>`;
  return x.go ? `<button class="btn" data-a="claimkin" data-u="${BL.uid(x.p)}">${b}</button>` : `<div class="btn flat${x.ours ? " on" : ""}">${b}</div>`; };
function lineTab(s, k) {
  const r = BL.claimRec(s, k), c = BL.claimIn(s, k); if (r.got || r.friend || r.struck) return "";   if (!c) return "";
  const hd = BL.houseHeadP(s, k), L = c.line, shut = BL.claimShut(s, k), top = c.i === 0 && hd && !hd.dead && BL.claimMarks(s, k).includes(hd), after = L.slice(c.i + 1).filter(x => !x.ours);
  return `<p class="small" style="margin:4px 0 8px"><b>${esc(BL.claimSay(s, k))}</b> ${shut ? `<span style="color:var(--warn)">${esc(shut)}: today they'd pass you over.</span>` : ""}${r.n ? ` <span class="dim">${cap1(plural(r.n, "death").replace(/^1 /, "one ").replace(/^2 /, "two ").replace(/^3 /, "three "))} ha${r.n === 1 ? "s" : "ve"} helped you. People count.</span>` : ""}</p>
    ${top ? kinRow(s, k, { p: hd, name: hd.name, age: BL.ageNow(s, hd.born), go: 1 }) : ""}${more("line", L.slice(0, c.i + 1).map((x, i) => kinRow(s, k, { ...x, go: !x.ours && x.p }, i)), 6)}
    ${after.length ? `<p class="tiny dim" style="margin:4px 0 0">After you: ${esc(after.slice(0, 3).map(x => BL.given(x.name)).join(", "))}${after.length > 3 ? ` and ${after.length - 3} more` : ""}.</p>` : ""}`;
}
function sheetClaimKin(s) {
  const k = V.loreHouse, H = C.HOUSES[k], back = `<button class="btn center" data-a="close" style="margin-top:12px"><b>Back</b></button>`, c = H && s.realm && BL.claimIn(s, k), hd = c && BL.houseHeadP(s, k), u = +V.kinU, p = c && (hd && hd.uid === u ? hd : (c.line.find(x => x.p && x.p.uid === u) || {}).p), ahead = p && BL.claimAhead(s, k).some(x => x.p === p);
  if (!p || p.dead || !ahead && p !== hd) return `<h2>House ${esc(H ? H.name : "")}</h2><p class="small">They're not in your way any more.</p>${back}`;
  const a = BL.ageNow(s, p.born), n = nm1(p.name), she = p.sex === "f", he = she ? "she" : "he", him = she ? "her" : "him", his = she ? "her" : "his", i = c.line.findIndex(x => x.p === p), b = (attr, t, d, why, cls = "") => `<button class="btn ${cls}" ${attr} ${why ? "disabled" : ""}><b>${t}</b><span>${esc(why || d).replace("\n", "<br>")}</span></button>`; let h = "";
  if (a < 18) {
    const G = BL.guardWhy(s, k, p), M = BL.guardMatches(s, k, p);
    h += p.guard ? `<p class="small">You're ${his} guardian until ${he}'s eighteen. ${cap1(he)}'ll remember who was kind.</p>` : b(`data-a="kinguard" data-u="${u}"`, `Be ${his} guardian · 200 gold`, `Opinion +5. Grown, ${he}'ll hear you out more kindly.`, G);
    h += M.map(q => b(`data-a="kinpromise" data-u="${u}" data-k="${q.id}"`, `Promise ${him} ${esc(nm1(q.name))}`, "They marry when they're both eighteen.", BL.promiseWhy(s, k, p))).join("");
    if (p.promised) h += `<p class="small">${cap1(he)}'s promised already.</p>`;
  } else {
    if (ahead) { const q = p.ask; h += !q ? b(`data-a="kinask" data-u="${u}"`, `Ask ${him} to step aside`, "Most wouldn't hear of it. A no costs you 3 with the house.", BL.askWhy(s, k, p)) : q.k === "no" ? `<p class="small">${cap1(he)}'s been asked, and said no.</p>` : `<p class="small">${esc(BL.askSay(s, k, p))}</p>${b(`data-a="kinpay" data-u="${u}"`, q.k === "gold" ? `Pay ${him} · ${fmt(q.c)} gold` : q.k === "office" ? `Give ${him} a chair` : "Burn what you know", q.k === "gold" ? `${cap1(he)} gives up ${his} place for good.` : q.k === "office" ? `Your ${BL.chairOpen(s)[0] ? BL.seatName(s, BL.chairOpen(s)[0]).toLowerCase() : "council"}, for as long as ${he} has it.` : `One secret of House ${H.name}, gone.`, BL.askPayWhy(s, k, p), "primary")}`; }
    if (s.intr && s.title >= 4 && BL.claimMarks(s, k).includes(p)) { const key = `k:${k}:${u}`, N = BL.nightBest(s, "assassinate", key), pc = x => `${Math.round(x * 100)}%`, who = [N.living && "your people", N.shadow && "shadows", N.dead && "the dead"].filter(Boolean), dark = N.shadow || N.dead;   // v7.10.1: who can go, what it costs, quiet and loud
      h += b(`data-a="heldmis" data-t="assassinate" data-k="${key}"`, `Send someone in the night`, `${N.quiet ? `Quietly ${pc(N.quiet)}` : ""}${N.quiet && N.loud ? " · " : ""}${N.loud ? `Loudly ${pc(N.loud)}` : ""}${dark && BL.warded(s, key) ? " · blessed doors" : ""}\n${N.living ? `Your people: ${fmt(BL.missionCost(s, "assassinate", key))} gold. ` : ""}${dark ? `${cap1([N.shadow && "shadows", N.dead && "the dead"].filter(Boolean).join(" and "))}: mana.` : ""}`, N.n ? "" : "Nobody's free to send."); }
  }
  return `<div class="hrow">${bannerSVG(H.banner, 30)}<div class="grow"><h2 style="margin:0">${esc(p.name)}</h2><p class="small muted" style="margin:0">${a} · ${esc(p === hd ? `Head of House ${H.name}` : `${BL.houseRel(s, k, p)} of ${hd ? hd.name : `House ${H.name}`}`)}${p === hd ? "" : ` · ${BL.linePlace(i)}`}</p></div></div><div style="margin-top:10px">${h || `<p class="small muted">Nothing to be done but wait.</p>`}</div>${back}`;
}
function loreSheet(s) {
  const k = V.loreHouse, H = C.HOUSES[k], R = s.realm, W = R.houses[k]; if (!H) return "";
  const fam = (F => { const c = F.filter(p => p.role === "child").sort((a, b) => a.born - b.born); return F.map(p => p.role === "child" ? c.shift() : p); })(BL.houseFamily(s, k)), N = BL.houseNumbers(s, k), blades = BL.houseBlades(s, k), seatHeld = R.hold[H.seat] && R.hold[H.seat].liege;
  const kingName = k === "caddoc" && s.crown && s.crown.king && !s.crown.vacant && s.crown.house === "caddoc" ? s.crown.king.name : null;
  const famRows = fam.map(p => `<div class="hrow small" style="margin:3px 0"><span class="grow"><b>${esc(p.king && kingName ? kingName : p.name)}</b> <span class="dim">· ${BL.ageNow(s, p.born)}</span></span><span class="muted">${esc(p.king && kingName ? (/^Queen/.test(kingName) ? "The Queen" : "The King") : (p.role==="head"&&BL.ageNow(s, p.born)<16?"Head under regency":p.role==="child"?cap1(BL.greatRel(fam,fam.find(q=>q.role==="head"),p)):ROLE[p.role]) || "")}${p.kept && p.role !== "head" ? " · in your hall" : p.fate && BL.fateText ? ` · ${esc(BL.fateText(p))}` : ""}</span></div>`).join("");
  const sworn = BL.houseKeeps(s, k).filter(id => id !== H.seat && R.hold[id].lord).map(id => { const L = R.hold[id].lord, lean = BL.leanKnown(s, id);
    return `<div class="hrow small" style="margin:3px 0"><span class="grow">${esc(L.name)} <span class="dim">of ${esc(HNm(id))}</span></span>${lean ? `<span class="pill bad">Leans to ${esc(C.HOUSES[lean].name)}</span>` : ""}</div>`; }).join("");
  const past = BL.houseMem(s, k).slice().reverse().map(m => `<p class="small" style="margin:4px 0">${esc(m.by === s.hero.name ? "You" : BL.given(m.by))} ${esc(m.t)}. <span class="tiny dim">Year ${m.y}</span></p>`).join("") + (C.HOUSE_PAST[k] || []).map(t => `<p class="small" style="margin:4px 0">${esc(t)}</p>`).join("") + (W.hist || []).slice().reverse().map(e => `<p class="small" style="margin:4px 0">${esc(e.t)} <span class="tiny dim">${esc(e.d)}</span></p>`).join("");
  const spy = s.court && s.court.seats && s.court.seats.spymaster, fav = favourRows(s, k), quiet = BL.houseKeeps(s, k).length ? quietWork(s, "house", t => t.key === "h:" + k, ["envoy"]) : "";
  const line = !BL.crownHouse(s, k) && BL.houseStand(s, k) !== "gone" ? BL.houseLine(s, k) : [], tab = lineTab(s, k), nx = line[0], rec = BL.claimRec(s, k);   // v7.10.0
  const next = tab ? "" : rec.friend || rec.struck ? `<p class="small muted" style="margin:0 0 8px">${rec.friend ? "You let this seat go. They haven't forgotten." : "Your blood's been struck from their line."}</p>` : "";
  return `<div class="hrow">${bannerSVG(H.banner, 34)}<div class="grow"><h2 style="margin:0">House ${esc(H.name)}</h2><p class="small muted" style="margin:0">"${esc(H.words)}"</p></div></div>
    <p class="small muted" style="margin:8px 0">${esc(houseDesc(s, k))}</p>${next}
    ${ptabs("lore", [["house", tab ? "House" : "The house", `    <dl class="kv"><dt>Seat</dt><dd>${esc(HNm(H.seat))}${seatHeld && seatHeld !== k ? ` <span class="pill bad">held by ${seatHeld === "you" ? (R.hold[H.seat].lord ? `your ${esc(R.hold[H.seat].lord.name)}` : "you") : esc(C.HOUSES[seatHeld] ? C.HOUSES[seatHeld].name : seatHeld)}</span>` : ""}</dd>
      <dt>Sworn to</dt><dd>${BL.crownHouse(s, k) ? "The royal house" : BL.houseSworn(s, k) || (R.liege !== k && BL.houseStand(s, k) === "scattered") ? "You" : BL.houseStand(s, k) === "gone" ? "Nobody: they hold no land" : s.crown && s.crown.house === "you" ? (W.war ? "At war with you" : "Nobody: they haven't knelt") : W.war ? "At war with you" : "The Crown"}</dd>
      ${s.title >= 4 ? `<dt>Bond</dt><dd>${bondBtn(s, "h:" + k)}</dd>` : ""}
      <dt>Swords</dt><dd>${N.men}</dd><dt>Rents a season</dt><dd>${N.gold} gold</dd><dt>Harvest a season</dt><dd>${N.food} food</dd><dt>Lands</dt><dd>${N.lands} holding${N.lands === 1 ? "" : "s"}</dd></dl>
    <p class="tiny dim" style="margin:2px 0 6px">${N.known ? "Exact: you have eyes in their hall." : "A rough guess. Your spymaster, an alliance or a marriage would tell you more."}</p>
    ${spy ? `<button class="btn" data-a="dighouse" data-h="${k}" ${W.dug > s.turn - 4 || s.gold < 80 ? "disabled" : ""}><b>Have your spymaster dig</b><span>80 gold. Exact numbers, and which of their lords lean elsewhere.</span></button>` : ""}
    ${W.war && s.title >= 4 ? `<button class="btn" data-a="warsopen" data-h="${k}"><b>The war</b><span>How it stands, and how it could end.</span></button>` : ""}${holdsBtn(s, k)}${quiet}
    ${blades.length ? `<h3 class="sub">Starfall blades</h3>${blades.map(b => `<p class="small" style="margin:3px 0"><b>${esc(C.BLADES[b].name)}</b>, at ${esc(HNm(s.crown.blades[b].at))}. <span class="muted">${esc(C.BLADES[b].desc)}</span></p>`).join("")}` : ""}
    ${sworn ? `<h3 class="sub">Sworn houses</h3>${sworn}` : ""}
`], ...(tab ? [["line", "Line", tab]] : []), ...(fav ? [["favour", "Favour", fav]] : []), ["people", "People", `    <h3 class="sub">The family</h3><p class="tiny muted">A named heir stands. For an open succession, known sons’ lines come first by age, then daughters’ lines.</p>${nx ? `<p class="small" style="margin:0 0 6px">Next in line: <b>${esc(nx.name)}</b>.${tab ? ` ${esc(BL.claimSay(s, k))}` : ""}</p>` : ""}${famRows || '<p class="small dim">No one left.</p>'}${s.title >= 4 && BL.houseStand(s, k) === "free" ? handRows(s, k) : ""}
    ${loreCourt(s, k)}
`], ["past", tab ? "Past" : "History", past || '<p class="small dim">Nothing written.</p>']], { always: 1, first: "house" })}
    <button class="btn center" data-a="close" style="margin-top:14px"><b>Back</b></button>`;
}
/* v2.2.2 (2.0 plan: "A Codex collects the rules you've met"): one fold per rule, by topic (codex.js) */
function codexCard(s) {
  const P = BL.codex ? BL.codex(s) : []; if (!P.length) return "";
  return `<div class="card" data-codex="${P.length}"><h2>Codex <span class="pill">${P.length}</span></h2><p class="tiny dim" style="margin:0 0 6px">The rules you've met so far. More open as you go.</p>${(C.CODEX_TOPICS || []).map(([k, n]) => { const L = P.filter(p => p.topic === k); return L.length ? `<h3 class="sub">${esc(n)}</h3>${L.map(p => fold("cx-" + p.id, `<b>${esc(p.title)}</b>`, p.lines.map(x => `<p class="small" style="margin:4px 0">${esc(x)}</p>`).join(""))).join("")}` : ""; }).join("")}</div>`;
}
// v2.8.18: one battle, folded (the Chronicle and the Day/Night battles pop-up)
// v2.8.19 (Renzio: "it all says 0 v ... even though I definitely sent more than zero"): count the dead you sent, not just the living
const deadN = b => b.dead ? (b.dead.sk || 0) + (b.dead.gh || 0) + (b.dead.dk || 0) + (b.dead.be || 0) : 0;
const batSide = b => { const m = b.start.you || 0, d = b.start.dead || deadN(b); return m && d ? `${fmt(m)} + ${fmt(d)} dead` : d ? `${fmt(d)} dead` : fmt(m); };
function batRow(s, b) { return fold("bt-" + b.id, `<b>${esc(b.name)}</b> <span class="pill ${b.result === "won" ? "good" : b.result === "declined" ? "" : "bad"}">${esc(b.result)}</span> <span class="tiny dim">${batSide(b)} v ${fmt(b.start.them)}</span>`, `${window.BLS.can(b) ? window.BLS.box(b) : b.you && b.you[0] && b.you[0].m0 != null ? (b.rounds.length && b.start ? window.BLM.replay(b, s) + (SET.motion ? `<button class="btn center" data-a="replay" data-id="${esc(b.id)}" style="margin:0 0 6px"><b>Replay</b></button>` : "") : window.BLM.battle(b, s)) : ""}<p class="small muted" style="margin:0">${esc(b.date)} at ${esc(C.PLACES[b.place].name)} (${esc(C.TERRAIN[b.terrain].name.toLowerCase())}). Your ${esc(C.TACTICS[b.tYou].name.toLowerCase())} against their ${esc(C.TACTICS[b.tThem].name.toLowerCase())}.${b.summoned ? " The dead walked." : ""}</p>${b.rounds.length ? `<p class="tiny dim" style="margin:4px 0 0">${b.rounds.map(r => `Round ${r.r}: ${r.x > 0 ? "yours" : "theirs"} (${b.start.you ? `${fmt(r.menYou)} v ${fmt(r.menThem)}` : `${fmt(r.menThem)} of them left`})`).join(" · ")}</p>` : ""}`, "row-fold"); }
function tabChron(s) {
  const reign=s.dyn?.rulers?.[Number(V.regn)-1], next=s.dyn?.rulers?.[Number(V.regn)];
  const list=s.chronicle.slice().reverse().filter(e=>
    (!reign||(e.n>=reign.from && (!next||e.n<next.from))) &&
    (!V.mention||e.t.includes(V.mention)) &&
    (!V.chronQuery||(e.t+" "+e.d).toLowerCase().includes(V.chronQuery.toLowerCase())));
  const bat = s.battles.slice().reverse().slice(0, V.batN || 6);
  const who = esc(s.dyn && s.dyn.gen > 1 && s.house ? "House " + s.house.name : s.hero.name), line = e => `<p class="annal ${e.big ? "big" : ""}">${esc(e.t)}<small>${esc(e.d)} · age ${e.age}</small></p>`;
  const big = list.filter(e => e.big), fit = L => { let px = 0, k = 0; for (const e of L) { px += 34 + 23 * Math.ceil(e.t.length / 42); if (px > 860 && k > 4) break; k++; } return Math.min(12, k); }, n = V.chronN || 12, nb = V.chronN || fit(big), na = V.chronN || fit(list);   // v2.0.2: a screen's worth, then Show more. v7.0.0: by how long the lines are, not how many
  const P1 = `<div class="card chron"><h2>The great moments of ${who}</h2>${big.slice(0, nb).map(line).join("") || '<p class="small muted">Nothing worth a song yet.</p>'}${big.length > nb ? `<button class="btn center" data-a="chronmore"><b>Show more</b><span>${fmt(big.length - nb)} older</span></button>` : ""}</div>`;
  const P2 = `<div class="card chron"><h2>Everything, newest first</h2>${chronFilter(s)}<div class="row"><input class="grow" id="chfind" type="search" aria-label="Search Chronicle" value="${esc(V.chronQuery||"")}" placeholder="Name, place or year"><button class="btn" data-a="chfind">Search</button></div><p class="tiny">${list.length} records</p>${list.slice(0, na).map(line).join("")}${list.length > na ? `<button class="btn center" data-a="chronmore"><b>Show ${Math.min(30, list.length - na)} more</b><span>${fmt(list.length - na)} older entries</span></button>` : ""}</div>`;
  const P3 = `${bat.length ? `<div class="card chron"><h2>Battles</h2>${bat.map(b => batRow(s, b)).join("")}${s.battles.length > bat.length ? `<button class="btn center" data-a="batmore"><b>Show more</b><span>${fmt(s.battles.length - bat.length)} older</span></button>` : ""}</div>` : ""}`;
  return sections(s, "chron", [["chap", "Chapters", chapCard(s)], ["big", "Great moments", P1], ["all", "Everything", P2], ...(BL.houseBook && BL.houseBook(s).length ? [["book", "House book", bookCard(s)]] : []), ["battles", "Battles", P3], ["tree", "Family tree", treeCard(s)], ["codex", "Codex", codexCard(s)]]);
}
