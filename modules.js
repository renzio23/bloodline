/* v2.8.0 (code cleanup): the game's rule modules, in load order, after content.js, events.js and engine.js.
   index.html loads them in this order (then the interface files), sw.js caches them, and in node engine.js requires them
   from this list (it used to be a chain: each file required the next at its end). tools/modcheck.js, run by the gate,
   checks that index.html, sw.js and this list agree. A new rule module: add it here, to index.html and to sw.js. */
(function (root) {
const L = [
  "realm.js", "crown.js", "court.js", "intrigue.js", "dynasty.js", "darkness.js", "depth.js", "tales.js",
  "trials.js", "household.js", "starfall.js", "lore.js", "unburied.js", "legends.js", "forge.js", "army.js",
  "fealty.js", "siege.js", "bonds.js", "legion.js", "sovereigns.js", "arms.js", "guards.js", "seats.js",
  "builds.js", "ops.js", "sources.js", "world.js", "prosper.js", "shadows.js", "chapters.js", "witch.js",
  "envoy.js", "story.js", "duel.js", "verdict.js", "arise.js", "threat.js", "costs.js", "deadbook.js",
  "heir.js", "deadvoice.js", "grudges.js", "rule.js", "yard.js", "kingeye.js", "hboard.js", "charters.js", "lineage.js", "estates.js", "debts.js", "works.js", "kept.js", "service.js", "wars.js", "towns.js", "command.js", "council.js", "life.js", "accounts.js", "hierarch.js", "royal.js", "locals.js", "kin.js", "echoes.js", "cases.js", "retold.js", "rites.js", "lent.js", "north.js", "shade.js", "steel.js", "home.js", "standing.js", "region.js", "cause.js", "traces.js", "grants.js", "reign.js", "lists.js", "hearth.js", "pledge.js", "family.js", "marks.js", "keepsake.js", "lasting.js", "moments.js", "field.js", "people.js", "legarms.js", "chairs.js", "armoury.js", "twoswords.js", "looks.js", "graves.js", "bedside.js", "win.js", "lesser.js", "claim.js", "claimtales.js", "tidings.js", "lines.js", "friends.js", "zeal.js", "mourners.js", "nightwork.js", "silver.js", "risen.js", "bodies.js", "coldlord.js", "underroad.js", "known.js", "afterdeath.js", "allies.js", "feuds.js", "sparks.js", "first.js", "remember.js", "circle.js", "idle.js", "openparts.js", "openmore.js", "openings.js", "wanted.js", "places.js", "learned.js", "beasts.js", "whose.js", "liege.js", "houses.js", "holds.js", "noticed.js", "seen.js", "answers.js", "gifts.js", "lesson.js", "signed.js", "haunt.js", "lastname.js", "kings.js", "ready.js", "twoletters.js", "years.js", "doors.js", "opened.js", "songs.js", "ruling.js", "alone.js", "nightwords.js", "onehand.js", "geo.js", "nightmap.js", "chests.js", "showy.js", "warden.js", "nobodys.js", "shelves.js", "oddjobs.js"
];
root.BL_MODULES = L;
if (typeof module !== "undefined" && module.exports) module.exports = L;
})(typeof window !== "undefined" ? window : globalThis);
