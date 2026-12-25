/* v7.9.0 (Renzio, 27 Dec 2026): two swords, at sword rank S. A way of fighting, not a better one: it hits hardest of the one-handed ways and makes the
   most openings, and it's the easiest to hurt and the worst at stopping a heavy blow. A shield is still the safest, a greatsword still the heaviest single blow.
   State: hero.two = the turn you found out you could; hero.twoOn = you fight that way now; hero.off = the second blade's ref (armoury.js), and if that
   one can't be used any more, the best other blade you own steps in. Nothing here is saved for anybody who hasn't got there. */
(function (root) {
"use strict";
const B = root.BL || require("./engine.js"), X = B._, { C, chron } = X; root.BLTW = 1; const E = root.BLE || (typeof require !== "undefined" ? require("./events.js") : []);
C.TWO = { rank: 5, pow: 3.5, star: 3, take: 1.05, heavy: 0.54, feint: 1.3, cut: 1.7, deep: 2.8, through: 0.4 };   // tuned with tools/twosim.js against sword and shield and the greatsword
C.TECH.two = { name: "Both at once", cost: 2, rank: 5, desc: "One blade takes theirs, the other goes in. Deepest into a guard; a heavy blow still gets through." };
C.STAR_TECH.two = { name: "Star and steel", cost: 2, rank: 5, desc: "One blade takes theirs, the starfall one goes in. Deepest into a guard; a heavy blow still gets through." };
const oneHand = w => !!w && w.g >= 2 && (w.star ? !C.BLADES[w.blade].dagger && !C.BLADES[w.blade].two && !C.BLADES[w.blade].great : true) && /^(sword1|short)$/.test(w.k);
const all = s => (s.crown ? B.bladesAt(s, "you").map(b => "b:" + b) : []).concat(["own"], ((s.arm && s.arm.rack) || []).map(w => "r:" + w.id)).map(r => B.swordAt(s, r)).filter(Boolean);
const mineOne = s => all(s).filter(oneHand).sort((a, b) => b.g - a.g || (b.n ? 1 : 0) - (a.n ? 1 : 0));   // every one you could hold in one hand, whatever's in your hand now
// beside a starfall blade, your own best steel first
B.pairFor = s => { const me = B.inHand(s); return all(s).filter(w => w.ref !== me && oneHand(w)).sort((a, b) => (s.hero.blade ? (b.g === 3) - (a.g === 3) : 0) || b.g - a.g || (b.n ? 1 : 0) - (a.n ? 1 : 0)); };
B.twoWhy = s => (s.hero.two == null || B.swordRank(s) < C.TWO.rank ? "Not yet." : mineOne(s).length === 1 ? "Needs a second one-handed sword, master-forged or better." : !oneHand(B.swordAt(s, B.inHand(s))) ? "Needs a one-handed sword in your hand, master-forged or better." : !B.pairFor(s).length ? "Needs a second one-handed sword, master-forged or better." : "");
// the second blade, if you're really fighting with two
B.offHand = s => { const h = s.hero; if (!h.twoOn || h.two == null || B.minor(s) || B.swordRank(s) < C.TWO.rank || !oneHand(B.swordAt(s, B.inHand(s)))) return null; const L = B.pairFor(s); return L.find(w => w.ref === h.off) || L[0] || null; };
B.twoOn = s => !!B.offHand(s);
// with two swords the starfall one leads, whichever you picked up first
const lead = s => { const h = s.hero, o = B.offHand(s); if (o && o.star && !h.blade) { h.blade = o.blade; h.off = "own"; } };
const _cs = B.carrySword; B.carrySword = function (s, ref) { const o = B.offHand(s), was = B.inHand(s), r = _cs.apply(this, arguments); if (o && o.ref === ref) { s.hero.off = B.swordAt(s, was) ? was : null; } lead(s); return r; };
B.setTwo = function (s, on, ref) { if (!on) { delete s.hero.twoOn; delete s.hero.off; return ""; } const w = B.twoWhy(s); if (w) return w; if (ref && !B.pairFor(s).some(x => x.ref === ref)) return ""; s.hero.twoOn = 1; if (ref) s.hero.off = ref; lead(s); const o = B.offHand(s); return `${o.n || B.swordText(o)} in your other hand.`; };
const _so = B.shieldOn; B.shieldOn = s => !B.twoOn(s) && _so(s);
const _ss = B.setShield; B.setShield = function (s, on) { if (s.hero.twoOn) B.setTwo(s, 0); return s.hero.shield ? _ss.apply(this, arguments) : ""; };
const _sp = B.swordPow; B.swordPow = s => { const o = B.offHand(s); return _sp(s) + (o ? C.TWO.pow + (o.g - 2) * 0.5 + (o.star || s.hero.blade ? C.TWO.star : 0) : 0); };
// lose the one in your hand, and the other's still in the other
for (const [k, after] of [["lossCost", 1]]) { const f = B[k]; B[k] = function (s) { const o = B.offHand(s), was = [s.hero.blade, B.ownSword(s).sk, s.hero.weapon, s.hero.swordName].join(), r = f.apply(this, arguments); if (after && o && [s.hero.blade, B.ownSword(s).sk, s.hero.weapon, s.hero.swordName].join() !== was && B.swordAt(s, o.ref)) B.carrySword(s, o.ref); return r; }; }

/* ---------- the evening you find out ---------- */
const partner = s => B.household(s).filter(H => /^(wall|cap|lt):/.test(H.ref) && !B.absent(H.p) && (H.p.sword || 0) >= 2).sort((a, b) => (b.p.sword || 0) - (a.p.sword || 0) || (b.p[b.key] || 0) - (a.p[a.key] || 0))[0];
const learn = (s, on) => { s.hero.two = s.turn; if (on) B.setTwo(s, 1); chron(s, `${B.heroName(s)} fought with a sword in each hand, and nobody in the yard could stop it.`, true); };
E.push({ id: "two_swords", manual: 1, valid: s => s.hero.two == null && B.swordRank(s) >= C.TWO.rank && !B.minor(s), title: "The other hand",
  text: s => { const H = partner(s), n = H ? H.p.name.split(",")[0] : "the master-at-arms", f = H ? B.given(n) : "the old man", hand = B.swordAt(s, B.inHand(s)), w = oneHand(hand) ? hand : mineOne(s)[0] || hand; return `You're in the yard late, with ${n}, and you step back for a cup of water. ${X.cap(f)} doesn't. There's a second sword leaning on the wall by your left hand, and then it isn't leaning on the wall.\n\nIt's over in about a breath. ${w.n || "Your sword"} is at ${f}'s throat and the other one is somewhere lower down, being polite. The water's still falling off the cup.\n\n"Do that again," says a boy on the wall.`; },
  choices: [
    { t: "Do it again", hint: s => B.twoWhy({ ...s, hero: { ...s.hero, two: s.turn } }) ? mineOne(s).length < 2 ? "You can fight with two swords from now on, once you own a second." : "You can fight with two swords from now on, with a one-handed one in your hand." : "You fight with two swords now. More damage and better openings; easier to hurt.", go: s => { learn(s, 1); return "You do it until it's too dark to see the edges. By then there's a row of them on the wall, and nobody's sent the children to bed."; } },
    { t: "Hang it back on its hook", hint: "You've learned it. Keep fighting as you do.", go: s => { learn(s, 0); return "You hang it up and drink what's left of the water. It'll be there. So will your left hand."; } }] });
B._evmap = null;
const _rs = B.realmSeason; B.realmSeason = function (s) { const r = _rs.apply(this, arguments), h = s.hero; if (!s.dead && h.two == null && B.swordRank(s) >= C.TWO.rank && !B.minor(s) && !s.siege && mineOne(s).length && h.hp > B.maxHp(s) * 0.5 && !s.queue.includes("two_swords") && s.queue.length < 2) s.queue.push("two_swords"); return r; };

/* ---------- a second sword, if you've nothing else for that hand ---------- */
B.secondCost = s => B.heroGearCost("weapon", 1, s) + B.heroGearCost("weapon", 2, s);
B.needsSecond = s => s.hero.two != null && B.swordRank(s) >= C.TWO.rank && mineOne(s).length < 2;
B.buySecond = s => { const c = B.secondCost(s); if (!B.needsSecond(s) || s.gold < c) return ""; s.gold -= c; if (s.hero.blade && s.hero.weapon < 2) { s.hero.weapon = 2; delete s.hero.wk; delete s.hero.swordName; s.hero.got = s.turn; s.hero.sk = (s.turn * 7 + 11) % 97; } else { const A = s.arm || (s.arm = { n: 1, rack: [], out: [] }); A.rack.push({ id: A.n++, g: 2, k: "sword1", sk: (s.turn * 7 + 11) % 97, t: s.turn }); } return "A second sword, master-forged. It hangs well on the left."; };

/* ---------- a very few legends ---------- */
C.TWO_LEGENDS = ["the Quiet Blade", "Twice-Crowned", "Ashblade"];
B.legendTwo = l => { const a = l && l.arms; if (a && l.sword >= 5 && C.TWO_LEGENDS.includes(l.epithet) && /^(one-handed longsword|bastard sword|falchion)$/.test(a.kind)) a.two = 1; return l; };
const _at = B.armsText; B.armsText = a => a && a.two && !a.blade ? `${_at(a)}, one of a pair` : _at(a);
if (typeof module !== "undefined" && module.exports) module.exports = B;
})(typeof window !== "undefined" ? window : globalThis);
