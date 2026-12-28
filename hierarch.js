/* v5.4.0: the Hierarch is a person (Renzio, 22 Dec: "where the Church stands"; the plan: someone who wants something, says so, can be
   bargained with, dies, and is replaced by someone different).
   Six kinds of priest. Each wants something you really have: gold for a tower, a hungry town let off its rents, the witch trials back,
   a relative on your council, a look at your books, an end to a war. Say yes and the Church is warmer, and owes you one favour, which
   you call in when you choose: a word to a great house, a word to the witchfinders, a sermon, or the crown on your head whatever the
   priests think of you. When one dies there's a vote, and you may lean on it.
   s.hier = { name, sex, age, k, since, at, ask, owes, crown, made, gave [], vow {until}, past [{name,k,from,to}], vote [3] }. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, clamp, say, chron, fmt, chance, pick, ri, cap } = X;
const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []), ev = o => { o.manual = 1; E.push(o); };
const he = p => p.sex === "f" ? "she" : "he", his = p => p.sex === "f" ? "her" : "his", him = p => p.sex === "f" ? "her" : "him", hm = id => C.HOLDINGS[id] ? C.HOLDINGS[id].name.replace(/^the /, "The ") : "", HN = h => C.HOUSES[h].name;
const list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
const church = (s, n) => { if (s.crown) s.crown.church.op = clamp(s.crown.church.op + n, -100, 100), s.crown.church.gift += n * 0.4; }, open = s => !!(s.crown && s.crown.revealed), fav = (s, n) => { if (s.pop) s.pop.fav = clamp(s.pop.fav + n, 0, 100); };
const poorest = s => B.direct(s).filter(id => !B.isFallen(s, id) && !(s.realm.hold[id].ease > s.turn)).sort((a, b) => B.prosOf(s, a) - B.prosOf(s, b))[0], worst = s => B.atWar(s).filter(h => B.houseHoldings(s, h).length).sort((a, b) => B.houseStrength(s, b) - B.houseStrength(s, a))[0];
const tower = s => Math.round(clamp(300 + s.title * 100 + s.gold * 0.06, 400, 6000) / 50) * 50, empty = s => Object.keys(C.SEATS).filter(k => s.title >= C.SEATS[k].from && s.court && !s.court.seats[k])[0];

C.HIER = {
  builder: { is: "a builder", known: "Counts everything in stone.", wants: "wants a tower that can be seen from the sea",
    ask: s => ({ t: `Give ${him(H(s))} the tower`, hint: `${fmt(tower(s))} gold.`, req: s.gold < tower(s) ? `Needs ${fmt(tower(s))} gold.` : null, go: s2 => { s2.gold -= tower(s2); return `${cap(he(H(s2)))} shows you the drawing again. There's a very small figure at the bottom, for scale, and it's wearing your colours.`; } }),
    say: s => `"It will take sixty years," ${he(H(s))} says. "I've told the masons I'll be there for the end of it, and they were very polite."` },
  mother: { is: "a village priest who never stopped", known: "Eats what the kitchens eat.", wants: "wants the poor fed by the people who could",
    ask: s => { const id = poorest(s); return id ? { t: `No rents from ${hm(id)} for a year`, hint: `${hm(id)} recovers faster. You go without about ${fmt(B.holdingGold(s, id))} gold a season.`, go: s2 => { const r = s2.realm.hold[id]; r.ease = Math.max(r.ease || 0, s2.turn + 4); return `${cap(he(H(s2)))} asks for it in writing, and then can't find anywhere to put it, because ${he(H(s2))}'s given away ${his(H(s2))} satchel.`; } } : null; },
    say: s => { const id = poorest(s); return `"I walked here through ${hm(id)}," ${he(H(s))} says. "They gave me supper. I'd like you to know what it was." ${cap(he(H(s)))} puts it on your table. It's a turnip.`; } },
  hunter: { is: "a hunter of witches", known: "Has never once raised a voice.", wants: "wants the Grey Candle free to do its work",
    ask: s => s.realm.laws.witch === "banned" ? { t: "Let the witch trials be held again", hint: `The law changes. The hunters ride where they like.${s.origin ? " They'd ride here." : ""}`, req: B.lawLocked(s, "witch") ? "Laws can't change more than once a year." : null, go: s2 => { B.setLaw(s2, "witch", "allowed"); return `"Thank you," ${he(H(s2))} says, and writes something down, and it's longer than thank you.`; } }
      : { t: "Give the Grey Candle a house in your town", hint: `Your people don't care for it (favour −5).${s.origin ? " Suspicion +6." : ""}`, go: s2 => { fav(s2, -5); if (s2.origin) s2.suspicion = clamp(s2.suspicion + 6, 0, 100); return `They take the narrow house by the well. The candles in it are grey. People start using the other well.`; } },
    say: s => `"I don't enjoy it," ${he(H(s))} says. "People think I must. I had a sister who could find water." ${cap(he(H(s)))} doesn't say anything else about the sister.` },
  courtier: { is: "a lord's second child", known: "Knows everybody's mother.", wants: "wants the family looked after",
    ask: s => { const k = empty(s), c = 300 + s.title * 100; return k ? { t: `Make ${his(H(s))} niece your ${B.seatName(s, k).toLowerCase()}`, hint: `The chair's empty. She's fair at it (skill 5), and writes home.`, go: s2 => { const n = B.unlike(s2, `${pick(s2, C.NAMES.f)} ${pick(s2, C.MINOR_SURNAMES)}`, "f"); s2.court.seats[k] = { id: s2.court.next++, name: n, sex: "f", age: ri(s2, 24, 34), skill: 5, traits: ["zealous"], known: ["zealous"], op: 60, src: "the Hierarch's niece", auth: "ask", since: s2.turn, stolen: 0, audited: -99, seat: k }; return `${n} arrives with one trunk and a very good memory. She's better than you'd hoped. She writes home on Fridays.`; } }
      : { t: `Find ${his(H(s))} nephew a living`, hint: `${fmt(c)} gold.`, req: s.gold < c ? `Needs ${fmt(c)} gold.` : null, go: s2 => { s2.gold -= c; return `The nephew is given a chapel, two farms and a horse. He names the horse after you. You choose to take it well.`; } }; },
    say: s => `"We needn't call it anything," ${he(H(s))} says. "My mother always said that if you have to call it something, you've done it wrong."` },
  scholar: { is: "a scholar", known: "Reads at table.", wants: "wants to see what's on your shelves",
    ask: s => (s.books || []).length ? { t: "Give the run of your library", hint: `${cap(he(H(s)))} reads everything.${s.origin ? " Everything (suspicion +5)." : " It costs you nothing but candles."}`, go: s2 => { if (s2.origin) s2.suspicion = clamp(s2.suspicion + 5, 0, 100); return `${cap(he(H(s2)))} stays four days, and corrects two dates in pencil. On the last page of one book ${he(H(s2))}'s written, very small, "I wouldn't leave this one out."`; } } : { t: "Buy the Church a book it can't afford", hint: "400 gold.", req: s.gold < 400 ? "Needs 400 gold." : null, go: s2 => { s2.gold -= 400; return `${cap(he(H(s2)))} holds it for the whole of supper, and eats with the other hand.`; } },
    say: s => `"I was told you were frightening," ${he(H(s))} says, looking past you at the shelves. "Is that the Livy with the bad map?"` },
  peace: { is: "a maker of peace", known: "Has buried four brothers.", wants: "wants the fighting to stop",
    ask: s => { const h = worst(s); if (h) { const c = Math.round(B.peaceCost(s, h) / 2); return { t: `Make peace with House ${HN(h)}`, hint: `${fmt(c)} gold: the Church pays the other half. Three years' truce.`, req: s.gold < c ? `Needs ${fmt(c)} gold.` : null, go: s2 => { s2.gold -= c; s2.gold += B.peaceCost(s2, h); B.suePeace(s2, h); return `${cap(he(H(s2)))} rides out with it ${his(H(s2))}self, without a guard, on a donkey. Nobody shoots. "People don't," ${he(H(s2))} says, "at a donkey."`; } }; }
      return { t: "Swear you'll start no war for two years", hint: "If you do, the Church takes it very badly (−35).", go: s2 => { s2.hier.vow = { until: s2.turn + 8 }; return `${cap(he(H(s2)))} has you say it twice. The second time ${he(H(s2))} listens with ${his(H(s2))} eyes shut.`; } }; },
    say: s => { const h = worst(s); return h ? `"I've been to see House ${HN(h)}," ${he(H(s))} says. "They've got a wall with names on it, too. It's about the same size as yours."` : `"There isn't a war," ${he(H(s))} says. "I came while there wasn't one. It's much too late to come when there is."`; } }
};
const KINDS = Object.keys(C.HIER);
function H(s) { return s.hier || (s.hier = { name: "Anselm", sex: "m", age: 61, k: "builder", since: s.turn, at: s.turn, owes: 0, gave: [], past: [] }); }
B.hier = s => s.hier || { name: "Anselm", sex: "m", age: 61, k: "builder", since: 0, owes: 0, gave: [], past: [] };
B.hierarch = s => `Hierarch ${B.hier(s).name}`; B.hierHe = s => he(B.hier(s)); B.hierHis = s => his(B.hier(s)); B.hierHim = s => him(B.hier(s));
B.hierCrown = s => (s.title >= 6 ? "" : "It won't crown anyone it distrusts (below 0). ") + "Suspicion, infamy and banning witch trials sour it; gifts sweeten it.";
B.hierLine = s => { const h = B.hier(s), W = C.HIER[h.k]; return `${B.hierarch(s)}, ${h.age}: ${W.is}. ${W.known}`; };

/* ================= what they want ================= */
ev({ id: "hier_wants", wait: 1, valid: s => s.title >= 4 && !!s.crown && !open(s) && !!C.HIER[H(s).k].ask(s), title: s => `${B.hierarch(s)} would like a word`,
  text: s => { const h = H(s), W = C.HIER[h.k], g = h.gave.length; return `${B.voice(s, "hier_wants", [`${cap(he(h))} comes with one clerk and no trumpet.`, `${cap(he(h))} is early, and has been talking to your cook.`, `${cap(he(h))} has walked the last mile, and lets you notice.`])} ${W.say(s)}\n\n${h.made === 1 ? `You both know who put ${him(h)} on that chair. ${cap(he(h))} doesn't mention it, twice.` : g ? `"You were good about it the last time," ${he(h)} says. "I've told people. I hope that was all right."` : `${B.hierarch(s)} is ${W.is}, and ${W.wants}.`} ${h.owes ? `The Church owes you ${h.owes === 1 ? "a favour" : "two favours"} already, and ${he(h)} knows it to the hour.` : ""}`.trim(); },
  choices: s => { const h = H(s), A = C.HIER[h.k].ask(s); if (!A) return [{ t: "Another time", go: () => "" }]; const c = 60 + s.title * 20; return [
    { t: A.t, hint: `${A.hint} The Church thinks better of you (+15), and owes you a favour.`, req: () => A.req || null, go: s2 => { const n = H(s2), t = A.go(s2); church(s2, 15); n.owes = Math.min(2, (n.owes || 0) + 1); n.gave.push(s2.turn); if (n.gave.length > 6) n.gave.shift(); n.at = s2.turn; return t; } },
    { t: "A smaller thing, for a smaller thanks", hint: `${fmt(c)} gold. The Church thinks a little better of you (+4).`, req: s2 => s2.gold < c ? `Needs ${fmt(c)} gold.` : null, go: s2 => { if (s2.gold < c) return ""; s2.gold -= c; church(s2, 4); H(s2).at = s2.turn; return `${cap(he(h))} looks at it for exactly as long as it deserves, and thanks you for exactly as long as that.`; } },
    { t: "No", hint: "The Church minds (−8).", go: s2 => { church(s2, -8); H(s2).at = s2.turn; return `"No," ${he(h)} says, and tries it again, more quietly, to see how you'd said it. "Well. I'll pray about it. I'd do that anyway."`; } }]; } });

/* ================= a favour, called in ================= */
B.hierFavours = function (s) {
  const h = B.hier(s), no = open(s) ? "Not any more." : !h.owes ? "They owe you nothing yet." : "", L = [], foe = s.realm ? B.voices(s).filter(x => !s.realm.houses[x].war && s.realm.houses[x].op < 60).sort((a, b) => s.realm.houses[a].op - s.realm.houses[b].op)[0] : null;
  if (foe) L.push({ k: "word", name: `Speak to House ${HN(foe)} for me`, desc: `Their opinion of you rises by 20.`, why: no });
  if (s.origin && !open(s)) L.push({ k: "clear", name: "Tell the Grey Candle there's nothing here", desc: `Suspicion −15.`, why: no || (s.suspicion < 1 ? "Nobody's looking." : "") });
  L.push({ k: "preach", name: "Preach for me", desc: "Your people's favour rises by 8.", why: no });
  if (s.title < 6) L.push({ k: "crown", name: "Crown me, when the day comes", desc: "Whatever the Church thinks of you by then. Not if the whispers are too loud (suspicion 60).", why: no || (h.crown ? "Already promised." : "") });
  return L;
};
B.hierCall = function (s, k) {
  const o = B.hierFavours(s).find(x => x.k === k), h = H(s); if (!o) return ""; if (o.why) return o.why; h.owes--;
  if (k === "word") { const x = /House (\w+)/.exec(o.name)[1], id = Object.keys(C.HOUSES).find(y => HN(y) === x), W = s.realm.houses[id]; W.op = clamp(W.op + 20, -100, 100); return `${B.hierarch(s)} has supper with House ${x}. ${["You're mentioned over the cheese, and kindly.", "Your name comes up between the fish and the grace, and is left lying there for them to look at.", "Nothing's said about you until the horses are brought round. Then it's said twice."][(s.turn + x.length) % 3]}`; }
  if (k === "clear") { s.suspicion = clamp(s.suspicion - 15, 0, 100); return `A letter goes to Greyhallow, under the Hierarch's own seal. ${cap(he(h))} doesn't ask you whether it's true. ${cap(he(h))} looks at you for a moment, not asking.`; }
  if (k === "preach") { fav(s, 8); return `The sermon is about a good shepherd. By the end of it everybody's looking at you, including two sheep.`; }
  h.crown = 1; return `"When it comes to it," ${he(h)} says, "I'll be standing there with oil on my hands, and I'll have to put them somewhere."`;
};
// the promise is the Hierarch's own: it dies with them
B.hierWillCrown = s => !!(s.hier && s.hier.crown && !open(s));

/* ================= when one dies ================= */
const cand = (s, ks) => { const sex = chance(s, 0.4) ? "f" : "m", used = [B.hier(s).name].concat(H(s).past.map(p => p.name)), N = C.NAMES[sex].filter(n => !used.includes(n)); return { name: pick(s, N.length ? N : C.NAMES[sex]), sex, age: ri(s, 48, 63), k: ks.splice(ri(s, 0, ks.length - 1), 1)[0] }; };
B.hierPush = s => open(s) ? 0 : clamp(0.6 + B.churchOp(s) / 80 + (s.title >= 6 ? 0.7 : 0) + (s.realm.hold.kingsreach && s.realm.hold.kingsreach.liege === "you" ? 0.7 : 0), 0.3, 2.6);
const odds = (s, i) => { const V = H(s).vote, w = V.map((v, j) => 1 + (j === i ? B.hierPush(s) : 0)), t = w.reduce((a, b) => a + b, 0); return Math.round(w[i] / t * 100); };
const seatIt = function (s, i, back) {
  const h = H(s), V = h.vote, c = V[i], old = h; s.hier = Object.assign({ since: s.turn, at: s.turn - 6, owes: 0, gave: [], past: old.past.concat([{ name: old.name, k: old.k, from: old.since, to: s.turn }]).slice(-8) }, c);
  if (back != null) { if (back === i) { s.hier.made = 1; s.hier.owes = 1; church(s, 10); } else church(s, -5); }
  chron(s, `Hierarch ${old.name} died at Kingsreach. The bells were rung for Hierarch ${c.name}.`, true);
  return `${back === i ? "The smoke goes up on the third day." : "The smoke goes up on the fifth day, and it takes a while for anyone to believe it."} Hierarch ${c.name}, ${C.HIER[c.k].is}. ${C.HIER[c.k].known} ${back == null ? "" : back === i ? `${cap(he(c))} knows whose friends stayed up all night. The Church owes you a favour.` : `${cap(he(c))} knows who you'd rather have had.`}`.trim();
};
ev({ id: "conclave", valid: s => !!(s.hier && s.hier.vote && s.crown && !open(s) && s.title >= 4), title: s => `Hierarch ${H(s).name} is dead`,
  text: s => { const h = H(s), g = h.gave.length; return `${h.k === "builder" ? "They stop the cranes for a day. Nobody remembers it so quiet." : h.k === "mother" ? "There's nothing to leave anyone. They've looked. There's a spoon." : h.k === "hunter" ? "All over the realm people are very careful not to look pleased." : h.k === "courtier" ? "There are eleven cousins at the funeral, and all of them have brought other cousins." : h.k === "scholar" ? `They found ${him(h)} at the table, with a finger still in the page.` : `Both sides came to the burying, and stood on both sides of it.`} ${h.crown ? `${cap(his(h))} promise about the crown is buried too.` : g ? `${cap(he(h))} had good things to say about you, and no longer can.` : ""}\n\nNow the old priests lock themselves in to choose. There are three names. ${h.vote.map(c => `${c.name}, ${c.age}, ${C.HIER[c.k].is}, who ${C.HIER[c.k].wants}`).join(". ")}.`; },
  choices: s => { const c = 200 + s.title * 100; return H(s).vote.map((v, i) => ({ t: `Lean on them for ${v.name}`, hint: `${fmt(c)} gold. ${odds(s, i)}% that ${he(v)} wins, and then the Church owes you a favour. If not, it minds (−5).`, req: s2 => s2.gold < c ? `Needs ${fmt(c)} gold.` : null, go: s2 => { if (s2.gold < c) return ""; s2.gold -= c; const p = odds(s2, i) / 100, r = chance(s2, p) ? i : [0, 1, 2].filter(j => j !== i)[chance(s2, 0.5) ? 0 : 1]; return seatIt(s2, r, i); } }))
    .concat([{ t: "Leave them to it", hint: "Any of the three. The priests notice who didn't write (+4).", go: s2 => { church(s2, 4); return seatIt(s2, ri(s2, 0, 2), null); } }]); } });

const _odw = B.onDeclareWar; B.onDeclareWar = function (s, h) { const out = _odw ? _odw.apply(this, arguments) : undefined, n = s.hier; if (n && n.vow && n.vow.until > s.turn && !open(s)) { delete n.vow; church(s, -35); say(s, `You swore to ${B.hierarch(s)} there'd be no war. ${cap(he(n))} hears about it at prayers, and doesn't finish them.`); } return out; };
B.hierSeason = function (s) {
  const h = H(s); if (h.vow && h.vow.until <= s.turn) { delete h.vow; church(s, 10); say(s, `Two years, and you started no war. ${B.hierarch(s)} writes to say so. It's the shortest letter you've ever had from a priest.`); }
  if (s.season === 0) h.age++;
  if (h.vote && !s.queue.includes("conclave") && !s.queue.some(q => /^conclave/.test(q)) && (open(s) || s.title < 4)) { say(s, seatIt(s, ri(s, 0, 2), null)); return; }
  if (!h.vote && chance(s, h.age > 60 ? (h.age - 59) * 0.0045 : 0.001)) { const ks = KINDS.filter(k => k !== h.k); h.vote = [cand(s, ks), cand(s, ks), cand(s, ks)]; for (let i = 1; i < 3; i++) for (let j = 0; j < i; j++) if (h.vote[i].name === h.vote[j].name) h.vote[i].name = pick(s, C.NAMES[h.vote[i].sex].filter(n => !h.vote.some(v => v.name === n)));
    if (s.title >= 4 && !open(s)) s.queue.push("conclave"); else say(s, seatIt(s, ri(s, 0, 2), null)); return; }
  if (B.doorFree(s) && s.title >= 4 && !open(s) && !h.vote && s.turn - h.at >= 14 && (h.owes || 0) < 2 && chance(s, 0.12) && C.HIER[h.k].ask(s) && !s.queue.some(q => /^hier_/.test(q))) { h.at = s.turn; B.doorTake(s); s.queue.push("hier_wants"); }
};
const _rs = B.realmSeason; B.realmSeason = function (s) { _rs.apply(this, arguments); if (!s.dead && s.crown && s.realm) B.hierSeason(s); };
const _mig = B.migrate; B.migrate = function (s) { if (_mig) _mig.apply(this, arguments); if (s.crown && s.hero) H(s); };
B._evmap = null;
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
