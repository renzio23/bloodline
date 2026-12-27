/* Bloodline v2.2.1 (Bloodline 2.0, phase 3; plan: "Rumours instead of hidden chances").
   Hidden content used to sit behind a quiet roll (3% a season, 1 in 12 on a dig) with nothing on screen.
   Now each hidden thing shows a lead once you're near it: one line of what people say, and one line of how to follow it,
   with the real chance where there is one. A lead goes away when the thing is found.
   Pure data: BL.rumours(s) -> [{ id, text, how, ready }] ("ready": you can follow it now). The UI draws it (Realm tab). */
(function (root) {
const BL = root.BL || require("./engine.js");
const C = BL._.C;
root.BLRU = 1;
const has = f => { try { return f(); } catch (e) { return null; } };
const SV = s => s.sov || { st: {} };
const met = (s, id) => !!(SV(s).st && SV(s).st[id]);
const art = s => (BL.artRank ? BL.artRank(s) : -1);
const unfound = s => Object.values(C.WILDLANDS || {}).map(W => W.beast).filter(b => b && C.CREATURES[b] && !(s.lairs || {})[b]);
const pct = p => `${Math.round(p * 100)}%`;

const RUMOURS = [
  { id: "firstknight", lead: s => s.origin && art(s) >= 1 && !met(s, "firstknight"),
    text: "Your dead say something still stands guard at the bottom of the deep Hollow, older than the Hollow itself.",
    how: s => art(s) >= 2 ? ["Beat the deep Hollow's last guardian (Explore the Hollow, all the way down).", 1] : ["Too deep to face until your necromancy reaches C.", 0] },
  { id: "gravemother", lead: s => s.origin && SV(s).deep && !met(s, "gravemother"),
    text: "Past the bottom of the deep Hollow there's a warm place. The Hollow's hounds come from there.",
    how: s => art(s) >= 3 ? ["It finds you: 3% a season, now that you've seen the bottom.", 1] : ["It won't show itself until your necromancy reaches B.", 0] },
  { id: "ferrus", lead: s => s.origin && art(s) >= 2 && !met(s, "ferrus"),
    text: "Diggers in the Ashen Reach hear hammering under the ash, where no one works.",
    how: s => art(s) >= 3 ? ["Dig: about 1 in 12 a season.", 1] : ["Too faint to follow until your necromancy reaches B.", 0] },
  { id: "mind", lead: s => s.origin && s.hero.mind != null && s.hero.mind < 0 && (s.hero.lore || 0) >= 1,
    text: "Some nights you hear what people think when they smile at you. You put it down to lack of sleep.",
    how: s => { const p = BL.seekMindChance ? BL.seekMindChance(s) : 0; return p ? [`Seek lore: ${pct(p)} a season. Also: a chapel's loot, or someone close who has the old blood.`, 1] : ["Seek lore once your lore reaches 2. A chapel's loot, or someone close with the old blood, can open it too.", 0]; } },
  { id: "fire", lead: s => s.origin && s.hero.fire != null && s.hero.fire < 0 && s.title >= 1,
    text: "Shepherds talk of a ring of burnt stones in the Ashen Reach where nothing grows, and a tower on the Teeth whose stones ran like wax.",
    how: s => ["Clear the Ashen Reach in the Wilds until you find the ring, or send adventurers to the Glass Watchtower.", 1] },
  { id: "lairs", lead: s => s.title >= 2 && s.dark && unfound(s).length > 0,
    text: s => { const n = unfound(s).length; return `${n} great beast${n === 1 ? "" : "s"} still lair${n === 1 ? "s" : ""} somewhere in the Wilds, unfound.`; },
    how: s => ["Clear the Wilds: a cleared land sometimes shows where its beast lairs. Then it's a hunt.", 1] }
];

BL.rumours = function (s) {
  const out = [];
  const far = BL.farRumour && BL.farRumour(s); if (far) out.push(far);   // v8.2.0: a place worth the ride (places.js)
  if(s.seals?.thaw&&!s.seals.returnees)out.push({id:"missingstreet",text:"Someone in the quarry above Wolfgap is cutting house keys.",how:"Home → Seal · read the mason’s letter",ready:!!BL.seatOf(s)});
  else if(s.seals?.proof&&!s.seals.thaw)out.push({id:"tally",text:"The notches on the Wolfgap stone are uneven. A mason asks for a roll of the winter dead.",how:"Compare the marks after the next victory over the Gloam.",ready:false});
  for (const R of RUMOURS) {
    if (!has(() => R.lead(s))) continue;
    const how = has(() => R.how(s)) || ["", 0];
    out.push({ id: R.id, text: typeof R.text === "function" ? has(() => R.text(s)) || "" : R.text, how: how[0], ready: !!how[1] });
  }
  return out;
};

if (typeof module !== "undefined" && module.exports) module.exports = BL;
})(typeof window !== "undefined" ? window : globalThis);
