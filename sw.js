/* Offline support: cache the app shell, serve it when there is no network.
   Bump VERSION whenever you change any file so phones pick up the update. */
const VERSION = "bl-9.1.0";
const SHELL = ["./", "index.html", "content.js", "events.js", "engine.js", "realm.js", "crown.js", "court.js", "intrigue.js", "dynasty.js", "darkness.js", "depth.js", "tales.js", "trials.js", "household.js", "starfall.js", "lore.js", "unburied.js", "legends.js", "forge.js", "army.js", "fealty.js", "siege.js", "bonds.js", "legion.js", "sovereigns.js", "arms.js", "guards.js", "seats.js", "builds.js", "ops.js", "sources.js", "world.js", "prosper.js", "shadows.js", "chapters.js", "witch.js", "envoy.js", "story.js", "duel.js", "verdict.js", "arise.js", "threat.js", "costs.js", "deadbook.js", "heir.js", "deadvoice.js", "grudges.js", "rule.js", "yard.js", "kingeye.js", "hboard.js", "charters.js", "lineage.js", "estates.js", "debts.js", "works.js", "kept.js", "service.js", "wars.js", "towns.js", "command.js", "council.js", "life.js", "accounts.js", "hierarch.js", "royal.js", "locals.js", "kin.js", "echoes.js", "cases.js", "retold.js", "rites.js", "lent.js", "north.js", "shade.js", "steel.js", "home.js", "standing.js", "region.js", "cause.js", "traces.js", "grants.js", "reign.js", "lists.js", "hearth.js", "pledge.js", "family.js", "marks.js", "keepsake.js", "lasting.js", "moments.js", "field.js", "people.js", "legarms.js", "chairs.js", "armoury.js", "twoswords.js", "looks.js", "graves.js", "bedside.js", "win.js", "lesser.js", "claim.js", "claimtales.js", "tidings.js", "lines.js", "friends.js", "zeal.js", "mourners.js", "nightwork.js", "silver.js", "risen.js", "bodies.js", "coldlord.js", "underroad.js", "known.js", "afterdeath.js", "allies.js", "feuds.js", "sparks.js", "first.js", "remember.js", "circle.js", "idle.js", "openparts.js", "openmore.js", "openings.js", "wanted.js", "places.js", "learned.js", "beasts.js", "whose.js", "liege.js", "houses.js", "holds.js", "noticed.js", "seen.js", "answers.js", "gifts.js", "lesson.js", "signed.js", "haunt.js", "lastname.js", "kings.js", "ready.js", "twoletters.js", "years.js", "doors.js", "opened.js", "songs.js", "ruling.js", "alone.js", "nightwords.js", "onehand.js", "nightmap.js", "chests.js", "showy.js", "warden.js", "nobodys.js", "shelves.js", "oddjobs.js", "agenda.js", "rumours.js", "codex.js", "guide.js", "digest.js", "preview.js", "facts.js", "paint.js", "painter.js", "art-arms.js", "art-smith.js", "art-legends.js", "art-steel.js", "art-armour.js", "geo.js", "art-keeps.js", "atlas.js", "art-seats.js", "art-land.js", "art-ground.js", "film.js", "art-table.js", "art-map.js", "art-war.js", "art-powers.js", "art-rooms.js", "art-rites.js", "map.js", "stage.js", "ui-home.js", "ui-arms.js", "ui-hero.js", "ui-army.js", "ui-court.js", "ui-family.js", "ui-rites.js", "ui-realm.js", "ui-fight.js", "ui-sheets.js", "ui-hollow.js", "ui-night.js", "ui.js", "manifest.webmanifest",
  "icons/icon-maskable-512.png", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  // Network first so updates show up, cache as the offline fallback.
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      if (res.ok || res.type === "opaque") caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(m => m || caches.match("index.html")))
  );
});
