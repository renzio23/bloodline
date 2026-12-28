/* Headless player for fuzzing and balance sims.
   node tools/play.js fuzz 200        random play, looks for crashes and stuck states
   node tools/play.js sim 500         a sensible bot, reports how far lives get */
const path = require("path");
const C = require(path.join(__dirname, "../content.js"));
require(path.join(__dirname, "../events.js"));
const BL = require(path.join(__dirname, "../engine.js"));

function rand(n) { return Math.floor(Math.random() * n); }
function pickR(a) { return a[rand(a.length)]; }

function fightMove(s, smart) {
      const p = s.pending;
      const M = BL.fightMoves(s).filter(m => m.ok && m.id !== "yield" && (!smart || m.id !== "flee" || s.hero.hp < BL.maxHp(s) * 0.25));
      let m = pickR(M).id;
      if (smart) {
        const shown = /guard|waits|defensive|watching|hunkers|coils|crouches behind|paces|beats its wings/i.test(p.tell) ? "guard" : /heavy|crush|winds|high|rears|rises|lifts|arches|glow|spring|everything/i.test(p.tell) ? "heavy" : "attack";
        m = shown === "guard" ? "feint" : shown === "heavy" ? "parry" : "parry";
        if (p.foe.hp < BL.swordPow(s) * 1.1 && shown !== "guard") m = "strike";
        if (s.hero.mana >= 6 && BL.artRank(s) >= 1 && !p.ctx.witnesses && Math.random() < 0.4) m = "spell";
        if (M.find(x => x.id === "summon") && !p.ctx.witnesses) m = "summon";
        if (/reels/.test(p.tell)) m = "strike";   // v2.4.0: momentum techniques
        const T = M.filter(x => x.tech && x.ok); if (T.find(x => x.id === "t_finish")) m = "t_finish"; else if (T.find(x => x.id !== "t_read" && x.id !== "t_finish") && Math.random() < 0.7) m = T.find(x => x.id !== "t_read" && x.id !== "t_finish").id;
        if (s.hero.hp < BL.maxHp(s) * 0.2 && p.ctx.flee) m = "flee";
      }
      BL.fight(s, m);
}
// Resolve whatever is pending. smart=true plays sensibly.
function resolvePending(s, smart) {
  let guard = 0; const seen = {};
  while (s.pending && !s.dead && guard++ < 400) {
    const p = s.pending; { const k = p.type + ":" + (p.id || p.phase || ""); seen[k] = (seen[k] || 0) + 1; }
    if (p.type === "event") {
      if (p.result != null) { BL.eventContinue(s); continue; }
      const ok = p.choices.filter(c => c.ok);
      if (!ok.length) { BL.choose(s, p.choices[0].i); BL.eventContinue(s); continue; }
      let c = pickR(ok);
      if (smart) {
        // avoid obviously ruinous choices: prefer the first "safe" one for suspicion events
        if (p.id === "trial") c = ok.find(x => /Open/.test(x.t)) || ok.find(x => /Cut/.test(x.t)) || c;
        if (p.id === "vane_war" && process.env.LAND) c = ok.find(x => /Not yet/.test(x.t)) || c; else if (p.id === "vane_war") c = ok.find(x => /Redford/.test(x.t)) || c;
        if (p.id === "sov_rise") c = ok.find(x => /^Raise/.test(x.t)) || ok.find(x => /Not yet/.test(x.t)) || c;   // v1.8.13
        if (p.id === "sov_found") c = ok.find(x => /Face/.test(x.t)) || ok.find(x => /Not yet/.test(x.t)) || c;
        if (p.id === "accused") c = ok.find(x => /Flee/.test(x.t)) || c;
        if (p.id === "inquisitor") c = ok.find(x => /Donate/.test(x.t)) || ok.find(x => /Leave/.test(x.t)) || c;
        if (p.id === "pact_price") c = ok.find(x => /captain/.test(x.t)) || c;
        if (p.id === "witch_dying") c = ok[0];
        if (p.id === "ty_open") c = (BL.swordRank(s) >= 3 && (!process.env.ALLROUNDS && ok.find(x => /never mind the early rounds|wait for the last two/.test(x.t)) || ok.find(x => /^(Ride|Go in|Fight)$/.test(x.t)))) || ok.find(x => /^Put /.test(x.t)) || ok[ok.length - 1]; if (p.id === "ty_bout") c = ok.find(x => /on to the last two/.test(x.t)) || ok.find(x => /over with/.test(x.t)) || c;
        if (p.id === "king_dies" || p.id === "throne_claimed") { const S = s.crown.succ, best = S ? Object.keys(S.claims).sort((a, b) => BL.houseStrength(s, S.claims[b].house) - BL.houseStrength(s, S.claims[a].house))[0] : null, top = best ? BL.houseStrength(s, S.claims[best].house) : 0;
          const D = BL.defenders(s, "kingsreach"), canKR = BL.armyPower(s) + BL.musterTotal(s) * 0.8 > D.field * 0.55 * 0.9 * D.q * 1.35;
          c = ((BL.yourStrength(s) >= top * 0.75 || canKR) && ok.find(x => /own claim/.test(x.t))) || (best && ok.find(x => x.t.includes(S.claims[best].name))) || ok[0]; }
        if (p.id === "sn_army" && smart) c = ok.find(x => !/Kneel/.test(x.t)) || c;   // v9.0.0
        if (p.id === "coronation") c = ok.find(x => /Hierarch/.test(x.t)) || ok.find(x => /yourself/.test(x.t)) || c;
        if (p.id === "acclamation" || p.id === "kneel_offer") c = ok[0];
        if (p.id === "royal_inherit") c = ok[0];
        if (p.id === "gloam_council") c = ok[0]; if (p.id === "gc_lead") c = ok[0]; if (p.id === "gc_heir") c = ok[0]; if (p.id === "gc_rider") c = ok[0];
        if (p.id === "faction_ultimatum") c = ok.find(x => /secret/.test(x.t)) || (BL.factionPower(s, BL.factionById(s, p.arg[0]) || { members: [] }) > 0.9 ? ok[0] : ok.find(x => /Arrest/.test(x.t))) || c;
        if (p.id === "bank_default") c = ok[0];
        if (p.id === "witch_meet") c = ok.find(x => /ally/.test(x.t)) || c;
        if (p.id === "gloam_assault" && process.env.NORIDE) c = ok.find(x => !/Ride|Burn/.test(x.t)) || c; else if (p.id === "gloam_assault") { const sc = BL.yourStrength(s) + BL.gloamAllies(s).units.reduce((a, u) => a + u.men, 0) * 0.8; c = (BL.men(s) > 0 && sc > s.dark.host * 0.33 ? ok.find(x => /Ride/.test(x.t)) : null) || ok.find(x => /Burn/.test(x.t)) || ok.find(x => /dead/.test(x.t) && BL.hollowPower(s) > s.dark.host * 0.25) || ok.find(x => /Trust/.test(x.t)) || c; }
        if (p.id === "gloam_doors") { const L = p.arg.filter(id => !BL.isFallen(s, id) && s.realm.hold[id].liege === "you"), o = id => BL.doorOdds(s, id, null, L.length) - (BL.doorLove(s, id) ? 0.3 : 0), w = L.slice().sort((a, b) => o(a) - o(b))[0]; c = ok[L.indexOf(w)] || c; }   // v9.0.0: go where it's weakest, or where somebody lives
        if (p.id === "gloam_who") { const H = BL.doorHands(s).map((h, i) => [BL.doorOdds(s, p.arg[0], h, +p.arg[1] || 2), i]).sort((a, b) => b[0] - a[0])[0]; c = H && ok[H[1]] || c; }
        if (/^(kq_day|dl_again|rl_beds|rl_back|rl_queue|rl_quiet|rl_plot|rl_king|bk_open|lg_end)$/.test(p.id)) c = ok[(s.turn * 7 + s.year) % ok.length]; if (p.id === "kq_next" || p.id === "rd_list") c = ok[0];   // v9.0.0: every answer gets tried
        if (p.id === "yb_stir") c = ok[0]; if (p.id === "yb_see") c = ok[0]; if (p.id === "yb_leave") c = ok[s.turn % 3] || c;
        if (p.id === "gloam_reveal") c = ok.find(x => /rumour/.test(x.t)) || c;
        if (p.id === "thr_face") { const th = BL.threat(s); c = (th && th.odds >= +(process.env.THR || 65) ? ok.find(x => x.t === "Fight") : null) || ok.find(x => /^Pay/.test(x.t)) || ok.find(x => x.t === "Not yet") || c; }
        if (p.id === "claim_seat") c = ok[0]; if (p.id === "claim_proof") c = ok.find(x => /blood price/.test(x.t)) || ok[0]; if (p.id === "claim_rival") c = ok.find(x => /^Buy/.test(x.t)) || c;   // v7.10.0
        { const G = process.env.GREED, g = { nm_in: () => BL.nightCur(s) && BL.quietOdds(s, BL.nightCur(s)) > 0.55 ? ok[0] : ok[1], nm_yard: () => ok[0], nm_stay: () => ok[0], nm_tent: () => ok[0], ch_gold: () => G === "1" ? ok[0] : G === "0" ? ok.find(x => /^Give it back/.test(x.t)) || ok.find(x => /^Put it where/.test(x.t)) : null, ch_asks: () => G === "1" ? ok[ok.length - 1] : G === "0" ? ok[0] : null, ch_hid: () => ok[0], ch_tomb: () => ok[0] }[p.id]; if (g) c = g() || c; }   // v9.1.0: the night
        if (p.id === "oh_gate") c = ok.find(x => /^(Take it|Fight the)/.test(x.t)) || c; if (p.id === "oh_bed") c = ok.find(x => /^Go down/.test(x.t)) || c; if (p.id === "oh_hold") c = ok[0]; if (p.id === "al_down") c = ok[0]; if (p.id === "al_cell") c = ok.find(x => /^Get word/.test(x.t)) || ok.find(x => /^Pay/.test(x.t)) || c;   // v9.1.0
        if (p.id === "fire_found" || p.id === "saviour_crown" || p.id === "gloam_comes") c = ok[0];
      }
      BL.choose(s, c.i);
    } else if (p.type === "fight") {
      if (p.over) { BL.fightContinue(s); continue; }
      fightMove(s, smart);
    } else if (p.type === "dungeon") {
      const ch = BL.dungeonChoices(s).filter(c => c.ok);
      let c = pickR(ch);
      if (smart) {
        const hpOk = s.hero.hp > BL.maxHp(s) * 0.55;
        c = ch.find(x => x.id === "raisebones") || ch.find(x => x.id === "pray" && s.hero.hp < BL.maxHp(s) * 0.8) || ch.find(x => x.id === "rest") || ch.find(x => ["host", "take", "read", "speak", "pick", "disarm", "fight"].includes(x.id)) || (hpOk ? ch.find(x => x.id === "deeper") : null) || ch.find(x => x.id === "leave") || c;
      }
      BL.dungeon(s, c.id);
    } else if (p.type === "battle") {
      if (p.phase === "setup") {
        const T = BL.tacticOptions(s).filter(t => t.ok);
        const pref = ["spearhead", "gravetide", "bonewall", "hammer", "feigned", "pass", "shieldwall", "line"];
        const t = smart ? pref.map(x => T.find(y => y.id === x)).find(Boolean) : pickR(T);
        BL.battleSetup(s, "tactic", t.id);
        if (BL.lineOpen && BL.lineOpen(s) && Math.random() < (smart ? 0.3 : 0.6)) { const r = pickR(["van", "res", "same"]), L = r === "same" ? [] : BL.lineRows(s, r).filter(x => !x.why); if (r === "same") BL.sameLine(s); else if (L.length) BL.setLine(s, r, pickR(L).id); }   // v5.3.1
        if (smart || Math.random() < 0.5) BL.battleSetup(s, "scout");
        if (!smart && Math.random() < 0.05) BL.battleSetup(s, "withdraw"); else BL.battleSetup(s, "begin");
      } else if (p.phase === "done") BL.battleContinue(s);
      else {
        const ch = BL.roundChoices(s).filter(c => c.ok);
        let c = pickR(ch).id;
        if (smart) {
          const ids = ch.map(x => x.id);
          if (p.round === 1) c = ids.includes("loose") ? "loose" : p.att === "them" ? "hold" : "advance";
          if (p.round === 2) c = ids.includes("pursue_feint") ? (p.known && p.tThem === "feigned" ? "hold_line" : "pursue_feint") : ids.includes("feign") ? "feign" : ids.includes("duel") && BL.swordRank(s) >= 3 ? "duel" : "reserve";
          if (p.round === 3) c = ids.includes("pursue") ? "pursue" : "press";
          if (ids.includes("summon") && p.mom < -1.5 && BL.hollowPower(s) > 50 && s.suspicion < 40) c = "summon";
          if (ids.includes("arise") && !process.env.NOPOW && (p.mom < 0 || p.morale.you < p.morale.them) && (s.crown && s.crown.revealed || s.suspicion < 45)) c = "arise"; else if (ids.includes("laststand") && !process.env.NOPOW && p.mom < -1) c = "laststand";   // v8.0.0
          if (process.env.BEAST && ids.includes("summon") && !p.summoned && s.suspicion < 60) { const G = s.hollow.creatures.map((q, i) => [i, BL._.C.CREATURES[q.key] && BL._.C.CREATURES[q.key].power || 0, q]).filter(q => q[1] >= 40 && !(q[2].hurt > s.turn)).sort((x, y) => y[1] - x[1]).map(q => q[0]); for (let n = Math.min(3, G.length); n; n--) { const e = BL.clampSummon(s, { creatures: G.slice(0, n) }, "battle"); if (BL.summonCount(e) && BL.summonCost(s, e, "battle") <= s.hero.mana) { BL.battleRound(s, "summon", e); global.BEASTS = (global.BEASTS || 0) + 1; c = null; break; } } if (!c) continue; }   // v8.2.1: BEAST=1: every battle, whatever great beasts it can afford
          if (ids.includes("summon") && !p.summoned && p.alone && p.with && p.with.w === "all") c = "summon";   // v9.1.0
          if (ids.includes("summon") && p.hollowHost && !p.summonSel) c = "summon";   // v1.6.8: free in the Hollow
        }
        // v9.0.0: whoever's running, and showing them. A careful player keeps the secret when they can and shows it when it's that or lose
        if (smart && p.phase === "rw") { const none = ch.find(x => x.id === "wnone"), open = s.crown && s.crown.revealed; c = !open && none && BL.walkOdds(s, p) >= 0.5 ? "wnone" : "wrun"; }
        else if (smart && p.phase !== "rv" && ch.some(x => x.id === "unveil") && !process.env.NOSHOW && (p.gloam || p.mom < -1.5) && Math.random() < 0.35) c = "unveil";
        if (!ch.some(x => x.id === c)) c = pickR(ch).id;
        BL.battleRound(s, c);
      }
    } else if (p.type === "raise") {
      const I = BL.raiseInfo(s), B = BL.bindInfo ? BL.bindInfo(s).filter(x => !x.why) : [];
      if (B.length && Math.random() < 0.45) BL.bindDead(s, pickR(B).k);   // v1.8.12: bind a company, a giant or a wight
      else if (I.dk) BL.raise(s, "dk");
      else if (I.maxGh > I.maxSk / 3 && I.r >= 1) BL.raise(s, "ghoul");
      else if (I.maxSk > 0 && (!smart || I.risk < 8 || s.suspicion < 30)) BL.raise(s, "skeleton");
      else BL.raise(s, "leave");
    } else if (p.type === "trophy") {
      const ch = BL.trophyChoices(s).filter(c => c.ok); BL.trophy(s, (ch.find(c => c.id === "raise") || ch[0]).id);
    } else if (p.type === "house") {
      BL.houseDone(s, "Bot", "We hold.", null);
    } else if (p.type === "fall") {
      const ch = BL.fallChoices(s).filter(c => !c.no), r0 = Math.random();   // v3.0.3: not a greyed oath   // SEATFALL=1 (worldsim): a great seat is often held or its head executed, so the family is taken
      const sf = process.env.SEATFALL && ch.some(c => c.id === "kneel") ? (r0 < 0.5 ? "hold" : r0 < 0.65 ? "execute" : "kneel") : null;
      BL.fallChoose(s, smart ? (sf || (ch.find(c => c.id === "oath" || c.id === "kneel") || ch[0]).id) : pickR(ch).id);
    } else if (p.type === "mask") {
      BL.maskDone(s, "the Grey Rider");
    } else { console.log("unknown pending", p.type); break; }
  }
  if (guard >= 400) throw new Error("stuck pending " + (s.pending && s.pending.type) + " " + JSON.stringify(Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 5)) + " " + JSON.stringify(s.pending).slice(0, 300));
}

function botRecruit(s, keepMult) {
  if (!BL.canRecruit(s)) return;
  const keep = Math.max(30, BL.wages(s) * keepMult + 40);
  for (const t of ["cavalry", "archers", "infantry"]) {
    const u = C.UNITS[t]; const budget = Math.max(0, s.gold - keep);
    const share = t === "infantry" ? 1 : t === "archers" ? 0.2 : 0.25;
    const n = Math.min(Math.floor(budget * share / u.hire), s.pool[t]);
    if (n > 0) { const co = s.companies.find(c => c.type === t && c.men < 400); BL.recruit(s, t, n, co ? co.id : null); }
  }
}
// v9.1.0: the realm at night. NIGHT=never stays in; NIGHT=always rides to anything it can win, for as long as there are actions; otherwise the one free ride, most seasons.
// GREED=1 keeps every coin, GREED=0 gives it all back, unset does a bit of each
function botNight(s, smart) {
  const N = process.env.NIGHT; if (N === "never") return; const old = !BL.nightLights; if (old) { if (!BL.nightOpen || !BL.nightOpen(s)) return; const D = BL.nightDeeds(s).filter(d => d.ok); if (!D.length || smart && N !== "always" && (s.night.trail > 45 || s.night.fatigue >= 2 || Math.random() < 0.4)) return; const d = smart ? D.find(x => x.id === (s.night.last === "bandits" ? "official" : "bandits")) || D[0] : pickR(D), T = BL.nightTargets(s, d.id); if (d.target && !T.length) return; BL.setNight(s, d.id, d.target ? pickR(T) : null); return; }
  if (BL.maskCan && BL.maskCan(s) && !s.pending && Math.random() < 0.3) { BL.maskMake(s); return; }
  if (BL.nightNotes && !s.pending && s.flow === "act") { if (BL.nightNotes(s) && Math.random() < 0.5) { BL._.openEvent(s, "wd_tree"); return; } if (BL.maskGot(s).length > 1 && Math.random() < 0.4 && !process.env.NOFIX) { BL._.openEvent(s, "wd_leads"); return; } if (BL.maskErrand(s) && Math.random() < 0.06) { BL._.openEvent(s, "wd_errand"); return; } }
  // v9.1.0: a castle, now and then, and the chest with the wax on it. NOCASTLE=1 leaves both alone; CASTLE=1 does it whenever it can
  if (BL.ncOn && !process.env.NOCASTLE && !s.pending && !s.dead && s.flow === "act" && !BL.minor(s) && s.realm) {
    if (BL.sealTheirs(s) && BL.shelfHere(s) && Math.random() < 0.4) { BL._.openEvent(s, "sl_open"); return; } if (BL.shelfHere(s) && s.origin && s.gold > 4000 && Math.random() < 0.02) { BL._.openEvent(s, "sl_seal:" + Math.floor(s.gold * 0.1)); return; }
    if (s.nc && s.nc.day == null && Math.random() < 0.25) { BL._.openEvent(s, "nc_mine"); const c = s.pending && Math.random() < 0.5 && s.pending.choices.find(c => /^Throw/.test(c.t) && c.ok); if (c) BL.choose(s, c.i); return; }
    if (!s.nc && BL.nightOpen(s) && Math.random() < (process.env.CASTLE ? 0.5 : N === "always" ? 0.07 : 0.02)) { BL.nightDress(s, "mask"); const W = BL.comeWays(s).map(w => w.k); BL.comeSet(s, ["all", "order"].find(k => W.includes(k)) || "none"); const T = BL.nightTargets(s, "haunt").filter(id => !BL.ncWhy(s, id)), id = smart ? T.filter(id => BL.ncAsk(s, id) > 0.35).sort((a, b) => BL.defenders(s, a).gar - BL.defenders(s, b).gar)[0] : T.length && pickR(T); if (id && !BL.nightCall(s, id, "take")) { s.__cas = (s.__cas || 0) + 1; return; } }
  }
  for (let n = 0; n < (N === "always" ? 4 : 2) && !s.pending && !s.dead && s.flow === "act" && !BL.minor(s); n++) {
    const W = BL.comeWays(s).map(w => w.k), hurt = s.hero.hp < BL.maxHp(s) * 0.55 || (s.hero.wounds || 0) >= 2; BL.comeSet(s, ["all", "order", "one"].find(k => W.includes(k)) || "none");
    const L = BL.nightLights(s).map(l => ({ l, p: BL.nightPage(s, l.id) })).filter(x => x.p && !x.p.why && (N === "always" || !x.p.cost) && (!smart || !hurt && !x.p.dead && (!x.p.danger || /couldn't stop/.test(x.p.danger) || x.l.k === "lair" && s.hero.sword > 900 || x.l.k === "reeve" && BL.quietOdds(s, x.l) > 0.5 || Math.random() < 0.15))); if (!L.length) return;
    const b = smart ? L.sort((a, b) => (b.l.g || 0) - (a.l.g || 0))[0] : pickR(L); if (BL.nightRide(s, b.l.id, { as: b.p.mask && Math.random() < 0.7 ? BL.doubles && BL.doubles(s).length && !BL.doubleWhy(s, b.l) && Math.random() < 0.3 ? "double" : "mask" : "me", ...(b.p.quick && Math.random() < 0.8 ? { quick: 1 } : {}) })) return; if (s.pending) resolvePending(s, smart); }
}
function botCourt(s, smart) {
  const K = s.court; if (!K || s.title < 4) return;
  if (!Object.keys(K.cands).length) BL.refreshCourt(s);
  for (const k of BL.seatsFor(s)) if (!K.seats[k]) {
    if (k === "scholar" && s.companion && s.companion.alive && !Object.values(K.seats).some(c => c && c.companion)) { BL.appoint(s, k, "companion"); continue; }
    if (BL.kinChairs && !process.env.NOKIN && Math.random() < 0.4) { const P = BL.kinChairs(s).flatMap(r => r.houses.flatMap(h => h.ppl.map(p => ({ ...p, m: h.minds })))), q = smart ? P.sort((a, b) => b.skill - b.m / 2 - a.skill + a.m / 2)[0] : P.length && pickR(P); if (q && (s.gold > 300 || !smart)) { const t = BL.appoint(s, k, q.id); if (!K.seats[k]) throw new Error("kin chair " + t); BL.setAuth(s, k, smart ? "limits" : pickR(["ask", "limits", "full"])); continue; } }   // v7.6.0: one of a noble family
    const c = (K.cands[k] || []).slice().sort((a, b) => b.skill - a.skill)[0]; if (c && (s.gold > 300 || !smart)) { BL.appoint(s, k, c.id); BL.setAuth(s, k, smart ? "limits" : pickR(["ask", "limits", "full"])); }
  }
  for (const k in K.seats) { const c = K.seats[k]; if (!c) continue; if (s.turn - c.audited >= 4 && s.gold > 600 && Math.random() < 0.3) BL.audit(s, k); if (c.caught && smart) BL.dismiss(s, k, true); else if (!smart && c.rel && Math.random() < 0.05) BL.dismiss(s, k, Math.random() < 0.3); else if (smart && c.op < 40 && s.gold > 500) BL.reward(s, k); }
  for (const a of K.asks.slice()) BL.answerAsk(s, a.id, smart ? a.def : pickR(a.opts)[0]);
  // v7.0.0: as many oaths as there are seats and gold for, and only the willing (a candidate who won't swear yet stays a candidate)
  for (const w of K.wallC.slice()) { if (K.wall.length >= BL.wallSeats(s)) break; if (K.seats.spymaster) BL.vetWall(s, w.id, "spy"); if (smart && w.flawKnown && w.flaw === "zealot") { K.wallC = K.wallC.filter(x => x !== w); continue; } if (BL.wallWilling && BL.wallWilling(s, w)) continue; BL.swear(s, w.id); }
  for (const w of K.wall) if (s.gold > 800 && Math.random() < 0.3) BL.wallGift(s, w.id);
  for (const p of K.prisoners.slice()) if (s.turn - p.since > 2 || !smart) BL.judge(s, p.id, smart ? "ransom" : pickR(["ransom", "release", "execute"]));
  if (BL.grantables(s).length > 2 && Math.random() < 0.05) { const g = BL.grantees(s); BL.grantLand(s, BL.grantables(s).slice(-1)[0], pickR(g).id, pickR(Object.keys(C.TENURES || { custom: 1 }))); }
  const sw = BL.sworn(s); if (sw.length && Math.random() < 0.05) { const id = pickR(sw); if (!K.wardens[C.HOLDINGS[id].prov]) BL.makeWarden(s, id); }
}
function botIntrigue(s, smart) {
  // v3.2.0: the proving ground now and then (a bout, a tourney once a year)
  if (BL.yardFighters && !process.env.NOYARD && Math.random() < 0.15) { const F = BL.yardFighters(s).filter(f => !f.why && !f.fought);
    if (F.length >= 2) { const a = pickR(F), b = pickR(F.filter(f => f !== a)); const r = BL.yardBout(s, a.ref, b.ref); if (r && !r.err && /undefined|NaN/.test(JSON.stringify(r))) throw new Error("yard text " + JSON.stringify(r).slice(0, 200)); }
    { const F3 = F.filter(f => !f.you); if (F3.length >= 3 && Math.random() < 0.3 && !BL.yardTourneyWhy(s, F3.slice(0, 8).map(f => f.ref))) { const T = BL.yardTourney(s, F3.slice(0, 8).map(f => f.ref)); if (T.err) throw new Error("tourney " + T.err); } } }
  const I = s.intr; if (!I || process.env.NOINTR) return;
  if (s.title >= 4) {
    if (!I.spouse && I.matches.length && (Math.random() < (smart ? 0.25 : 0.5))) {
      const ok = I.matches.map(m => [m, BL.matchInfo(s, m)]).filter(([m, x]) => x.ok && x.price <= s.gold * (smart ? 0.4 : 1));
      const best = ok.slice().sort((a, b) => (b[0].house ? BL.houseStrength(s, b[0].house) : 0) - (a[0].house ? BL.houseStrength(s, a[0].house) : 0))[0];
      const pickM = smart ? (ok.find(([m]) => m.royal) || (process.env.ROYAL && s.turn < 140 ? null : best)) : pickR(ok);
      if (pickM) BL.marry(s, pickM[0].id);
    }
    if (I.spouse && Math.random() < 0.1) BL.setSpouseFocus(s, pickR(["household", "court", "shadows"]));
    if (I.spouse && s.gold > 800 && Math.random() < 0.2) BL.spouseGift(s);
    while (I.agents.length < BL.agentCap(s) && I.recruits.length && s.gold > (smart ? 600 : 0)) BL.hireAgent(s, I.recruits.sort((a, b) => b.skill - a.skill)[0].id);
    if (!smart && I.agents.length && Math.random() < 0.03) BL.dismissAgent(s, pickR(I.agents).id);
    if (!I.guard && I.agents.length > 1 && BL.atWar(s).length) { const g = I.agents.find(a => a.kind === "blade" && !a.away && !a.planted); if (g) BL.setGuard(s, "ag:" + g.id); }
    for (const type of Object.keys(C.MISSIONS)) {
      if (Math.random() < (smart ? 0.5 : 0.7)) continue;
      const ops = BL.operatives(s, type); if (!ops.length) continue;
      let T = BL.missionTargets(s, type); if (!T.length) continue;
      if (smart) {
        if (type === "assassinate" && !(BL.royalMatch(s) && T.find(t => t.key === "heir"))) continue;
        if (type === "assassinate") T = T.filter(t => t.key === "heir");
        if (type === "envoy") T = T.filter(t => s.realm.houses[t.house].op < 30 && !s.realm.houses[t.house].war).sort((a, b) => process.env.ROYAL ? (b.house === "caddoc") - (a.house === "caddoc") : 0);
        if (type === "plant") T = T.filter(t => t.key === "church" || BL.atWar(s).includes(t.house)).concat(T.filter(t => t.key === "church"));
        if (type === "turn") T = T.filter(t => BL.missionOdds(s, type, ops[0].ref, t.key) > 0.4);
        if (!T.length) continue;
      }
      const o = smart ? ops.sort((a, b) => (b.kind === C.MISSIONS[type].kind) - (a.kind === C.MISSIONS[type].kind) || b.skill - a.skill)[0] : pickR(ops);
      if (smart && o.ref.startsWith("cou:") && Math.random() < 0.7) continue;
      const tk = (smart ? T[0] : pickR(T)).key;
      if (smart && BL.missionCost(s, type, tk) * 4 > s.gold) continue;
      if ((type === "storm" || type === "rescue") && smart && Math.random() < 0.5) continue;
      const ES = BL.escorts ? BL.escorts(s, type, o.ref) : [];   // v1.8.22: sometimes a Pillar rides with them
      BL.sendMission(s, type, o.ref, tk, ES.length && Math.random() < (smart ? 0.3 : 0.4) ? pickR(ES).id : undefined);
      if (!smart && BL.setShadowMode && Math.random() < 0.1) BL.setShadowMode(s, pickR(["command", "free"]));   // v1.8.40: the Envoy's free hand
    }
    for (const c of (s.held || []).slice()) if (BL.ransomCost && s.gold > BL.ransomCost(s, c) * (smart ? 3 : 1.2) && Math.random() < 0.3) BL.ransom(s, c.id);   // v1.8.23
    for (const h in I.secrets) if (I.secrets[h] > 0 && (s.realm.houses[h].war || !smart) && Math.random() < 0.5) BL.useSecret(s, h);
    if (!smart && Object.keys(I.net).length && Math.random() < 0.05) BL.recallAgent(s, pickR(Object.keys(I.net)));
    const sw = BL.sworn(s); if (sw.length && s.gold > (smart ? 1200 : 100) && Math.random() < 0.08) BL.arrangeMatch(s, pickR(sw), pickR(BL.arrangeTargets(s).length ? BL.arrangeTargets(s) : ["aurel"]));
  }
  if (I.advs.length && Math.random() < (smart ? 0.25 : 0.4)) {
    const a = pickR(I.advs.filter(x => !x.busy)); const T = BL.advTargets(s).filter(t => !I.jobs.some(j => j.key === t.key));
    if (a && T.length) { const t = smart ? T.map(t => [t, BL.advOdds(s, a, t.key)]).sort((x, y) => y[1] - x[1])[0][0] : pickR(T); if (!smart || (BL.advOdds(s, a, t.key) > 0.45 && s.gold > a.fee * 3)) BL.hireAdv(s, a.id, t.key); }
  }
  // v1.8.6: spar, ask a lord for a sword, go after a legend
  if (BL.sparPartners && Math.random() < 0.4) { const P = BL.sparPartners(s); if (P.length) s.sparWith = pickR(P).ref; }
  if (s.court && BL.wallSeats(s) > s.court.wall.length && Math.random() < 0.05) { const L = BL.sworn(s); if (L.length) BL.lordSwordAsk(s, pickR(L)); }
  // v1.8.19: now and then unseat a bitter lord, or trade seats with a friendly one, and grant the keep
  if (BL.unseat && s.realm && !s.pending && Math.random() < 0.02) { const L = BL.sworn(s); if (L.length >= 2) { const id = pickR(L), o = BL.unseatOpts(s, id).filter(x => !x.why);
    if (!BL.swapOk(s, id) && Math.random() < 0.3) BL.swapSeat(s, id); else if (o.length && s.realm.hold[id].lord.op < 35) { BL.unseat(s, id, pickR(o).k); if (!s.realm.hold[id].lord && BL.grantables(s).includes(id)) { const G = BL.grantees(s); if (G.length) BL.grantLand(s, id, pickR(G).id); } } } }
  if (s.court && BL.legendKnights && BL.wallSeats(s) > s.court.wall.length && Math.random() < 0.04 && !s.pending) { const G = BL.legendKnights(s).filter(l => l.st.status !== "yours"); if (G.length) { const l = pickR(G); if (Math.random() < 0.5) BL.legendAsk(s, l.id); else BL.legendDuel(s, l.id); } }
  if (BL.mindRank(s) >= 0 && s.hero.mana >= 12 && Math.random() < (smart ? 0.3 : 0.5)) {
    const T = BL.mindTargets(s).filter(t => t.powers.length); if (T.length) { const G = smart ? T.filter(t => t.dom && !t.dom.today && (t.dom.ready ? s.hero.mana >= BL.domCost(s) && BL.mindRank(s) >= 3 : true)).sort((a, b) => b.dom.n - a.dom.n) : []; const t = G.length && Math.random() < 0.85 ? G[0] : pickR(T); const pw = smart ? (t.dom ? (t.dom.ready ? 3 : t.dom.next) : t.powers[t.powers.length - 1]) : pickR(t.powers); BL.useMind(s, t.key, pw); }
    // v1.8.3: now and then let a puppet go, or forget
    const P = BL.puppets ? BL.puppets(s) : []; if (P.length && Math.random() < 0.05) { const r = Math.random(); BL.releasePuppet(s, pickR(P), r < 0.4 ? "gentle" : "let", r < 0.2 ? "keep" : r < 0.3 ? "ward" : r < 0.4 ? "rent" : null); }
    if (P.length && Math.random() < 0.2) BL.warmPuppet(s, pickR(P));
    if (BL.canForget && !BL.canForget(s) && s.suspicion > 50) BL.forget(s);
  }
}
function botDark(s, smart) {
  const D = s.dark; if (!D || process.env.NODARK) return;
  if (smart && s.origin && D.pressure > 30 && s.hollow.skeleton > 60 && D.watch < 150) BL.postWatch(s, Math.min(50, s.hollow.skeleton - 40));
  if (!smart && Math.random() < 0.05 && s.hollow.skeleton) BL.postWatch(s, Math.random() < 0.7 ? 10 : -10);
  for (let i = D.bones.length - 1; i >= 0; i--) BL.raiseFossil(s, i);
  // v0.7.5: court a legend now and then, turn a steward
  if (BL.legends && s.crown && s.court && Math.random() < 0.05) { const l = BL.legends(s).find(x => BL.canCourtLegend(s, x) === "" && BL.courtLegendOdds(s, x) > 0); if (l) BL.courtLegend(s, l.id); }
  if (BL.turnSteward && s.realm && Math.random() < 0.03) { const k = pickR(Object.keys(C.HOUSES)); if (BL.canTurnSteward(s, k) === "") BL.turnSteward(s, k); }
  if (BL.squires && s.squires) for (const q of BL.squires(s)) if (!q.knight) { const w = s.court && s.court.wall.length ? pickR(s.court.wall) : null; BL.assignSquire(s, q.id, w ? w.id : "you"); }
  // v0.7.0: the Unburied: a marshal, and patrols in the deep Hollow
  if (s.origin && BL.ub) { const H = BL.ub(s); BL.syncDK(s); if (!BL.marshal(s) && H.dkNames.length) BL.setMarshal(s, H.dkNames[0]); if (H.patrol < 40 && (H.skeleton || 0) > 120 && Math.random() < 0.2) BL.postPatrol(s, 30); if (!smart && Math.random() < 0.03 && H.patrol) BL.postPatrol(s, -10); }
  if (s.origin && !process.env.NOPOW && s.realm && s.flow === "act" && !s.pending) {   // v8.0.0: bury a company, sit with a body, talk to whoever ruled before, a dead king's word
    if (BL.tellable && !process.env.NOSHOW && Math.random() < 0.08) { const L = BL.tellable(s).filter(t => !smart || t.read.ok); if (L.length) BL.tellOne(s, pickR(L).ref); }   // v9.0.0: tell people, one at a time
    if (BL.askUnveil && !process.env.NOSHOW && !s.pending && s.title >= 5 && Math.random() < (smart ? 0.004 : 0.01)) BL.askUnveil(s);
    if (BL.nameArmy && !BL.armyNamed(s) && BL.hollowCount(s) > 100 && Math.random() < 0.05) BL.nameArmy(s, pickR(C.ARMY_IDEAS)); if (BL.setArrival && Math.random() < 0.05) BL.setArrival(s, pickR(Object.keys(C.ARRIVE)));
    if (s.pending) return; if (BL.bury && (s.hollow.skeleton || 0) > 150 && Math.random() < 0.06) { const id = BL.mineAll(s).find(i => !BL.buryWhy(s, i)); if (id) BL.bury(s, id); }
    if (BL.bodiesOf && Math.random() < 0.3) { const b = pickR(BL.bodiesOf(s)); if (b) BL.openGrave(s, b.ref); }
    if (!s.pending && BL.elderWhy && BL.lichElder(s) && !BL.elderWhy(s) && Math.random() < 0.3) BL._.openEvent(s, "ad_talk");
    if (!s.pending && BL.wordShow && BL.wordShow(s) && !BL.wordWhy(s) && Math.random() < 0.05) BL._.openEvent(s, "kw_hall");
    if (s.pending) resolvePending(s, smart); if (s.pending || s.dead || s.flow !== "act") return;
  }
  if (BL.gloamActive(s) && BL.fireRank(s) >= 3 && D.fallen.length && s.hero.mana >= BL.fireCost(s, 3)) BL.pyre(s, D.fallen[0]);
}
function botDarkAction(s, has) {
  const D = s.dark; if (!D || process.env.NODARK) return null;
  if (has("gloam") && !process.env.NORIDE) { const mine = BL.yourStrength(s) + BL.gloamAllies(s).units.reduce((a, u) => a + u.men, 0) * 0.8; if (mine > D.host * 0.28 && Math.random() < 0.6) return ["gloam", mine > D.host * 1.15 && BL.gcAllWhy && !BL.gcAllWhy(s) ? { all: 1 } : {}]; }
  if (has("train_fire") && Math.random() < 0.1) return ["train_fire"];
  if (has("hollowcall") && s.hero.mana >= 30 && Math.random() < 0.3) return ["hollowcall"];   // v3.1.2: the first iron, when the bot chooses
  if (has("hollowiron") && BL.canSeekIron(s) === "" && Math.random() < 0.08) return ["hollowiron"];
  if (has("hollowexplore") && Math.random() < 0.05) return ["hollowexplore"];
  if (has("raisesmith") && BL.canRaiseSmith(s) === "" && Math.random() < 0.3) return ["raisesmith"];
  if (has("dig") && D.bones.length === 0 && Math.random() < 0.12) return ["dig", { dead: s.origin && s.hero.mana > 40 && s.hollow.skeleton > 0 }];
  if (has("wilds") && s.hero.hp > BL.maxHp(s) * 0.8 && (D.pressure > 35 || !D.ring) && Math.random() < 0.1) return ["wilds", { land: !D.ring ? "ashreach" : pickR(Object.keys(C.WILDLANDS)) }];
  return null;
}
// v1.8.32: the living world: decide a fallen house's family, back a rising now and then
function botWorld(s, smart) {
  if (!BL.fallen || !s.realm || process.env.NOWORLD) return;
  for (const f of BL.fallen(s)) f.ppl.forEach((p, i) => { if (p.fate !== "" && !(p.fate === "claimant" && Math.random() < 0.05)) return; const O = BL.fallenOpts(s, f, p).filter(o => !o.why); if (!O.length || Math.random() < 0.4) return;
    const o = smart ? (O.find(x => x.k === (p.role === "heir" ? pickR(["ward", "ward", "marry", "free", "free", "kill"]) : p.role === "spouse" ? pickR(["lord", "lord", "holy", "free"]) : pickR(["foster", "foster", "free"]))) || O[0]) : pickR(O); BL.fallenDo(s, f.h, i, o.k); });
  for (const x of BL.risings(s).slice()) if (Math.random() < (smart ? 0.15 : 0.3)) BL.backRising(s, x.id, Math.random() < 0.5 ? "gold" : "men");
}
function botDepth(s, smart) {
  botWorld(s, smart);
  const D = s.dep; if (!D || process.env.NODEPTH || s.title < 4) return;
  if (Math.random() < 0.1) { const T = BL.routeTargets(s).filter(h => BL.routeOp(s, h) >= BL.routeNeed(s, h)); if (T.length && s.gold > BL.routeCost(s, T[0]) * (smart ? 2 : 1)) BL.openRoute(s, T[0]); }
  if (Math.random() < 0.05) { const T = BL.guildTowns(s).filter(id => !D.guilds[id]); if (T.length) { const g = smart ? "merchants" : pickR(Object.keys(C.GUILDS)); if (s.gold > 600 && s.gold > BL.guildCost(s, T[0], g)) BL.charter(s, T[0], g); } }
  if (!process.env.NOCOIN && BL.borrowers) botCoin(s, smart);
  botWars(s, smart); botLegacy(s, smart);
  for (const e of BL.lordSecrets(s)) { const L = s.realm.hold[e.hold].lord; if (L && (L.op < 30 || D.factions.some(F => F.members.includes(e.hold)))) BL.useSecret2(s, e.id, smart ? "silence" : pickR(["silence", "gold"])); }
  { const W = BL.knownWitches(s).filter(w => w.status === "free"); if (W.length && Math.random() < 0.08) BL.seekWitch(s, W[0].id); }
  if (!smart && Math.random() < 0.03 && BL.loanMax(s) > 200) BL.borrow(s, Math.round(BL.loanMax(s) / 2));
  for (const l of D.loans.slice()) if (s.gold > l.owed * 2) BL.repay(s, l.id);
  for (const e of BL.favoursOwed(s)) if (Math.random() < 0.2) { const o = BL.callOptions(s, e); if (o.length) BL.callFavour(s, e.id, smart ? (o.find(x => x.id === "peace") || o.find(x => x.id === "gold") || o[0]).id : pickR(o).id); }
}
// v5.2.0: lends, calls, forgives, builds and gives keeps away on terms, like someone who likes having people owe them
function botCoin(s, smart) {
  const chest = s.gold - BL.wages(s) * 2 - 600;
  if (BL.debtRoom(s) > 0 && Math.random() < (smart ? 0.25 : 0.15)) { const L = BL.borrowers(s).filter(n => n.ask < chest); if (L.length) { const n = pickR(L), o = BL.debtSecs(s, n); BL.lend(s, n.key, (smart ? o[o.length - 1] : pickR(o)).k); } }
  for (const n of (s.debts ? s.debts.notes : []).slice()) if (Math.random() < 0.06) { const o = BL.debtCalls(s, n).filter(x => !x.why && (smart ? x.k !== "demand" : 1)); if (o.length) BL.debtCall(s, n.id, pickR(o).k); }
  if (Math.random() < 0.05) { const m = BL.matchPairs(s)[0]; if (m && m.cost < chest) BL.makeMatch(s, m.a, m.b); }
  if (Math.random() < 0.04) { const c = BL.claimTargets(s)[0]; if (c && c.cost < chest) BL.backClaim(s, c.id, pickR(["kneel", "friend"])); }
  for (const id of Object.keys(s.realm.hold)) { if (BL.friendGate(s, id) && Math.random() < 0.5) BL.openGate(s, id); else if (Math.random() < 0.004) { const o = BL.stoneOk(s, id); if (o && o.cost < chest) BL.raiseStone(s, id); } }
  for (const id of BL.sworn(s)) { const A = BL.aidOf(s, id); if (A && !A.why && s.gold < BL.wages(s) && Math.random() < 0.3) BL.askAid(s, id); }
  for (const id of BL.direct(s)) { const r = s.realm.hold[id]; const o = BL.workOpts(s, id).filter(x => !x.why && x.part * 3 < chest); if (o.length && Math.random() < 0.15) BL.startWork(s, id, pickR(o).k); if (r.hall && (!r.hall.custom || r.hall.custom.maker !== s.hero.name)) BL.hallCustom(s, id, pickR(Object.keys(C.HALL_CUSTOMS))); }
}
// v5.3.0: say what each war is for, and fight it one of three ways
function botWars(s, smart) {
  if (s.title < 4 || !s.realm || !BL.warAims || s.dead) return;
  for (const h of BL.atWar(s)) {
    if (!BL.warBook(s, h).aim && !BL.warAimWhy(s, h) && Math.random() < 0.3) { const A = BL.warAims(s, h); if (A.length) { const a = smart ? A.find(a => a.id) || A[0] : pickR(A); BL.setWarAim(s, h, a.k, a.id); } }
    if (Math.random() < (smart ? 0.1 : 0.2)) BL.warHow(s, h, smart ? (s.gold > BL.warPressCost(s, h) * 10 ? "press" : BL.houseStrength(s, h) > BL.yourStrength(s) * 1.5 ? "back" : "hold") : pickR(["hold", "press", "back"]));
  }
}
// v5.5.0: before it comes, promises on a lent crown, the dead at a child's door, a blade in the ground
function botLegacy(s, smart) {
  if (!s.realm || !BL.nthOpen || s.dead || s.title < 4 || process.env.NOLEG) return;
  if (BL.nthOpen(s) && Math.random() < (smart ? 0.15 : 0.1)) { const k = pickR(Object.keys(C.NTH)); if (!BL.nthWhy(s, k) && s.gold > C.NTH[k].gold * 3) BL.nthStart(s, k, pickR(BL.nthWho(s)).id, C.NTH[k].pick ? pickR(BL.nthKeeps(s)) : null); }
  if (s.nth && s.nth.shut && Math.random() < 0.05) BL.nthDig(s);
  if (BL.lentOn(s) && s.lent.terms) s.lent.terms.forEach((x, i) => { if (Math.random() < (smart ? 0.12 : 0.05)) BL.lentGive(s, i); });
  if (s.origin && s.dyn && !BL.doorDead(s) && Math.random() < 0.04) { const k = BL.heir(s), u = BL.doorDeadPick(s)[0]; if (k && u && !k.ward) BL.setDoor(s, k.id, u.name); } else if (!smart && Math.random() < 0.01 && BL.doorDead(s)) BL.setDoor(s, BL.doorDead(s).k.id, "");
  for (const b in (s.steel && s.steel.grave) || {}) if (Math.random() < (BL.gloamActive(s) ? 0.2 : 0.02) && !BL.canUnbury(s, b)) BL.unbury(s, b);
}
function botDepthAction(s, has) {
  const D = s.dep; if (!D || process.env.NODEPTH) return null;
  if (has("root_cult") && D.cult.str >= 25 && Math.random() < 0.4) return ["root_cult"];
  if (has("feast") && (D.factions.length || BL.sworn(s).some(id => s.realm.hold[id].lord.op < 40)) && s.turn - (D.last.feast || -99) >= 4 && s.gold > BL.feastCost(s) * 3 && Math.random() < 0.3) return ["feast"];
  if (has("hunt_guest") && Math.random() < 0.04) { const low = BL.sworn(s).sort((a, b) => s.realm.hold[a].lord.op - s.realm.hold[b].lord.op)[0]; if (low) return ["hunt_guest", { guest: "x:" + low }]; }
  if (has("tourney") && s.turn - (D.last.tourney || -99) >= 12 && s.gold > BL.tourneyCost(s) * 4 && Math.random() < 0.15) return ["tourney"];
  return null;
}
// v6.0.0: the province. The smart bot answers well when it can afford to, and asks to be named; the fuzz answers anything
// v6.0.0: LAND=family|wed|village|ask|debt|lists|any plays one road to land without the war; the fuzz tries anything. DARK=1 answers with the dead or the Mind when it can, DARK=0 never
const LANDPICK = {
  land_gate: [/roof/], land_family: [/something to say/, /Mend it/, /winter/, /^Ask him$/, /Ask about/, /put in a word/, /Walk the walls/, /Leave/], land_brother: [/He told me/],
  land_books: [/Look at/, /clerk who/, /kitchen/, /Sit up/, /Leave/], land_books2: [/everything/], land_ford: [/dead in/, /drink/, /Ride with/, /Leave/], land_ford2: [/my men/], land_boy: [/Watch/, /Dine/, /Pay/, /Leave/],
  ty_open: [/never mind the early rounds|wait for the last two/, /^(Ride|Go in|Fight)$/], ty_bout: [/killed/, /on to the last two/, /over with/], ty_pass: [/./], ty_melee: [/^Listen/, /Back to back/, /edge/, /play out/], ty_end: [/Say what/, /^Go/], land_boon: [/^"[A-Z]/], land_beast: [/doesn't tire/, /Take the company/, /Go up alone/, /Leave/], land_beast2: [/head/],
  land_debt: [/partner/, /Look at/, /Buy/, /Leave/], land_debt2: [/Offer/], land_note: [/fire/], land_threat: [/who else/, /apart/, /company/, /paper/, /Stand/], land_petition: [/Make up/, /Leave/], land_plea: [/wet keep/, /Alric/, /Leave/] };
const DARKPICK = /^Ask him$|clerk who|dead in|doesn't tire|partner|who else|killed here|^Look at|^Watch|a little apart/;
// v6.0.0: a crowned head sends for somebody most seasons
function botWord(s, smart) { if (!BL.reignWords || s.pending || s.flow !== "act" || s.dead || BL.reignWhy(s)) return; const W = BL.reignWords(s); if (!W.length || Math.random() < 0.2) return; BL.reignGo(s, pickR(W).k); resolvePending(s, smart); }
// v6.0.0: the lists, when there are any: a good sword rides, a lord goes along, the fuzz tries everything
function botLists(s, smart) { if (!BL.listsOn || s.pending || s.flow !== "act" || s.dead) return; const c = BL.listsOn(s); if (!c || c.why || BL.slotsLeft(s) < 1) return; if (smart && (c.kind === "own" ? s.gold < BL.listsCost(s, c) * 4 : BL.swordRank(s) < 3 && s.title < 4 || Math.random() < 0.7)) return; if (!smart && Math.random() < 0.6) return; if (BL.act(s, c.kind === "own" ? "tourney" : "lists")) resolvePending(s, smart); }
// v8.2.0: down in the Hollow: asks somebody to get up, has an evening there about a third of the time, and tries whatever it can do for nothing (NOBELOW=1: never)
// v8.2.0: one life you follow, and places people talk about (NOFAR=1 turns both off)
function botFar(s, smart) { if (!BL.farGo || process.env.NOFAR || s.pending || s.flow !== "act" || s.dead || !s.realm) return; if (!BL.wanted(s) && BL.legends && Math.random() < 0.1) { const L = BL.legends(s).map(l => "l:" + l.id).concat(Object.keys(C.HOUSES).map(h => "g:" + h)).filter(k => !BL.wantWhy(s, k)); if (L.length) BL.wantSet(s, pickR(L)); } if (BL.farNow(s) && !BL.farWhy(s) && Math.random() < 0.5) { BL.farGo(s); if (s.pending) resolvePending(s, smart); } if (s.pending || s.dead || s.flow !== "act") return; const G = s.want && s.want.end || []; if (G.length && Math.random() < 0.1) { if (BL.openGrave(s, "w:" + pickR(G).i)) resolvePending(s, smart); } }
function botBelow(s, smart) { if (!BL.belowEvenings || process.env.NOBELOW || s.pending || s.flow !== "act" || s.dead || !s.origin) return; if (BL.firstOpen(s) && Math.random() < 0.3) { BL.firstAsk(s); if (s.pending) resolvePending(s, smart); if (s.pending || s.dead || s.flow !== "act") return; } for (const x of BL.tricks(s)) if (!smart || Math.random() < 0.1) BL.trick(s, x.k); BL.hollowTonight(s); const F = BL.farDead(s), N = BL.near(s); if (!smart && F.length && Math.random() < 0.1) { if (N.length > 4) BL.setNear(s, pickR(N).k, 0); BL.setNear(s, pickR(F).k, 1); } if (Math.random() < 0.65) return; const m = BL.maskWaits(s), E = BL.belowEvenings(s); if (m && m.ready && Math.random() < 0.5) BL.belowGo(s, "be_mask"); else if (E.length) BL.belowGo(s, pickR(E).k); if (s.pending) resolvePending(s, smart); }
// v6.0.0: home. Sees whoever's waiting, most of the time, and has an evening about half of them
function botHome(s, smart) { if (!BL.callers || process.env.NOHOME || s.pending || s.flow !== "act" || s.dead || s.title < 4) return; for (const c of BL.callers(s)) if (Math.random() < 0.8 && !s.pending && s.flow === "act" && !s.dead) { BL.seeCaller(s, c.q); if (s.pending) resolvePending(s, smart); } if (s.pending || s.dead || s.flow !== "act" || Math.random() < 0.5) return; const E = BL.evenings(s); if (E.length) { BL.eveningGo(s, pickR(E).k); if (s.pending) resolvePending(s, smart); } }
// v6.0.0: get them round a table, and see what each of them would do (NOGC=1: never asks anybody). GC=ride|hold|other picks what's asked for
function botPledge(s, smart) { if (!BL.gcOn || process.env.NOGC || s.pending || s.flow !== "act" || s.dead || s.siege || !BL.gcOn(s)) return; const free = () => !s.pending && !s.dead && s.flow === "act", D = s.dark; if (!smart && Math.random() < 0.6) return;
  if (free() && (BL.gloamActive(s) || D.risen || D.at || D.pressure > 60)) { const w = BL.gcWays(s).filter(w => !w.why); if (w.length) BL.gcCall(s, smart ? w[0].k : pickR(w).k); }
  const how = process.env.GC || pickR(["ride", "hold", "other"]), H = BL.voices(s).filter(h => !BL.gcOf(s, h) || !smart && Math.random() < 0.15);
  for (const h of H) { if (!free() || smart && BL.gcSame && BL.gcSame(s, h) || BL.gcTalk(s, h)) continue; const p = s.pending, ok = p.choices.filter(c => c.ok), c = !smart ? pickR(ok) : (how === "other" && ok.find(c => /instead$/.test(c.t))) || (how === "hold" && ok.find(c => / to stand at /.test(c.t))) || ok.find(c => / to ride with you$/.test(c.t)) || ok.find(c => /^(Ask what|Stay to|Ask them to send|Take what)/.test(c.t)) || ok[ok.length - 1]; BL.choose(s, c.i); resolvePending(s, smart); } }
// v7.10.0: a claim by blood. CLAIM=wait only marries for it, ask buys and befriends its way up, kill sends somebody after whoever's in front. The fuzz tries anything
function botClaim(s, smart) {
  if (!BL.claims || !s.intr || s.title < 4 || s.dead) return; const how = process.env.CLAIM; if (smart && !how) return; const I = s.intr;
  if (smart && !I.spouse && I.matches.length) { const L = I.matches.filter(m => m.house && !m.royal).map(m => [m, BL.matchInfo(s, m), BL.closeWants(s, m)]).filter(([m, x]) => x.ok && x.price <= s.gold * 0.7).sort((a, b) => (a[2] ? a[2].i : 9) - (b[2] ? b[2].i : 9)); if (L.length && (L[0][2] || Math.random() < 0.1)) BL.marry(s, L[0][0].id); }
  if (BL.askHome && I.spouse && I.spouse.gone) BL.askHome(s); if (how === "wait") return;
  for (const c of BL.claims(s)) { const h = c.h; if (!smart && Math.random() < 0.5) continue;
    for (const x of BL.claimAhead(s, h)) { const p = x.p; if (!p || Math.random() < (smart ? 0 : 0.5)) continue; const u = BL.uid(p);
      if (x.age < 18) { if (s.gold > (smart ? 1500 : 200)) BL.claimGuard(s, h, u); const G = BL.guardMatches(s, h, p); if (G.length && Math.random() < 0.3) BL.claimPromise(s, h, u, G[0].id); }
      else if (!p.ask) BL.claimAsk(s, h, u); else if (p.ask.k !== "no" && !(smart && p.ask.c > s.gold * 0.8)) BL.claimPay(s, h, u); }
    if (smart && how !== "kill") { const op = s.realm.houses[h].op, a = BL.operatives(s, "envoy")[0]; if (op < 45 && a && s.gold > BL.missionCost(s, "envoy", "h:" + h) * 3 && !I.missions.some(m => m.key === "h:" + h)) BL.sendMission(s, "envoy", a.ref, "h:" + h); }
    if (how === "kill" || !smart && Math.random() < 0.2) { const M = BL.claimMarks(s, h), O = M.length && BL.operatives(s, "assassinate"), key = M.length && `k:${h}:${BL.uid(M[0])}`; if (O && O.length && !I.missions.some(m => String(m.key).startsWith("k:"))) { const o = O.filter(o => !smart || !/^wall:/.test(o.ref) && !(/^sh:/.test(o.ref) && BL.shadowMana(s, "assassinate", key) > s.hero.mana) && !(/^ud:/.test(o.ref) && BL.deadMana(s, "assassinate", key, o.ref) > s.hero.mana)).map(o => [o, BL.missionOdds(s, "assassinate", o.ref, key) || 0]).sort((a, b) => b[1] - a[1])[0]; if (o && o[1] >= (smart ? 0.2 : 0) && s.gold > BL.missionCost(s, "assassinate", key)) BL.sendMission(s, "assassinate", o[0].ref, key); } } }
}
function botLand(s, smart, way) {
  if (!BL.landWays || s.pending || s.flow !== "act" || s.dead || s.title >= 4) return; const W = BL.landWays(s).filter(w => !w.why); if (!W.length) return;
  if (!way) { if (Math.random() < 0.35) { BL.landGo(s, pickR(W).k); resolvePending(s, smart); } return; }
  const order = { family: ["family"], wed: ["family"], village: ["village"], lists: ["lists", "trouble", "beast"], debt: ["debt"], ask: ["ask", "debt", "trouble", "family", "beast", "village"], any: ["ask", "village", "family", "trouble", "debt", "lists", "beast"] }[way] || [way], w = order.map(k => W.find(x => x.k === k)).find(Boolean); if (!w) return;
  BL.landGo(s, w.k); let g = 0;
  while (s.pending && s.pending.type === "event" && /^(land|ty)_/.test(s.pending.id) && g++ < 40) { const p = s.pending; if (p.result != null) { BL.eventContinue(s); continue; } if (p.id === "land_given") break; const ok = p.choices.filter(c => c.ok && !(process.env.DARK === "0" && DARKPICK.test(c.t)));
    let P = LANDPICK[p.id] || [/./]; if (way === "wed" && p.id === "land_family") P = [/to marry/, /Walk the walls/, /Mend it/].concat(P); if (way === "debt") { if (p.id === "land_note") P = [/I'd take/, /Keep it/]; if (p.id === "land_debt") P = [/Buy/, /Look at/, /Leave/]; } if (process.env.DARK === "1") P = [DARKPICK].concat(P);
    const c = P.map(r => ok.find(c => r.test(c.t))).find(Boolean) || ok[ok.length - 1] || p.choices[0]; BL.choose(s, c.i); if (s.pending && s.pending.type === "fight") { fightOnly(s, smart); } }
  resolvePending(s, smart);
}
const fightOnly = (s, smart) => { let g = 0; while (s.pending && s.pending.type === "fight" && !s.dead && g++ < 80) { if (s.pending.over) { BL.fightContinue(s); return; } fightMove(s, smart); } };
function botRegion(s, smart) {
  // v6.0.0: quarrels, settlements and the host in the valley: the fuzz tries anything on offer
  if (!smart && BL.hostTerms && s.title >= 4 && !s.pending && s.flow === "act" && !s.dead) for (const h of Object.keys(s.realm.houses)) { if (s.pending || s.dead) break;
    if (s.realm.houses[h].war) { const O = BL.warSettle(s, h).filter(o => !o.why); if (O.length && Math.random() < 0.15) BL.settleWar(s, h, pickR(O).k); } else if (Math.random() < 0.08 && BL.quarrelOpen(s, h)) resolvePending(s, smart);
    if (Math.random() < 0.08 && !s.pending) { const O = BL.hostTerms(s, h).filter(o => !o.why); if (O.length) { BL.tell(s, "The host in the valley", BL.hostAsk(s, h, pickR(O).k)); resolvePending(s, smart); } } }
  if (!BL.regionAsks || s.title < 4 || s.title > 5 || s.pending || s.flow !== "act" || s.dead) return;
  for (const q of BL.regionAsks(s)) { if (!smart && Math.random() < 0.6) continue; const a = s.region.asks.find(a => a.i === q.i); if (!a || !BL.regionOpen(s, a.i)) continue; const P = s.pending, ok = i => P.choices[i] && P.choices[i].ok;
    let i = P.choices.length - 1;
    if (!smart) { const O = P.choices.filter(c => c.ok); i = pickR(O).i; }
    else if (a.k === "bread") i = ok(0) && s.food > BL.foodNeed(s) * 3 ? 0 : ok(1) && s.food > BL.foodNeed(s) * 2 ? 1 : i;
    else if (a.k === "raid") i = ok(0) && BL.armyPower(s) > a.men * 1.1 && !s.siege ? 0 : ok(1) && s.gold > 500 ? 1 : i;
    else if (a.k === "heir") i = a.w ? 0 : 1;
    else if (a.k === "feud") i = ok(1) && s.gold > 900 ? 1 : 0;
    else if (a.k === "road") i = ok(0) && s.gold > 1500 ? 0 : ok(1) && s.gold > 700 ? 1 : i;
    BL.choose(s, i); resolvePending(s, smart); if (s.pending || s.dead || s.flow !== "act") return; }
  // the other things a neighbour does: trade, a loan, an envoy to whoever has to say it
  if (smart && s.title === 4 && BL.homeProv(s) && Math.random() < 0.5) { const p = BL.homeProv(s), T = BL.routeTargets(s).filter(k => /^l:/.test(k) && C.HOLDINGS[k.slice(2)].prov === p); if (T.length && s.gold > BL.routeCost(s, T[0]) * 3) BL.openRoute(s, T[0]);
    const Q = BL.borrowers(s).filter(b => /^l:/.test(b.p.key) && C.HOLDINGS[b.p.key.slice(2)].prov === p)[0]; if (Q && s.gold > 1200) { try { BL.lend(s, Q.p.key, "word"); } catch (e) { throw e; } }
    const w = BL.regionNamers(s, p).find(n => n.k !== "lords" && /opinion/.test(n.why)), h = w && (w.h || s.crown.house), a = BL.operatives(s, "envoy")[0]; if (h && a && s.gold > BL.missionCost(s, "envoy", "h:" + h) * 3 && !s.intr.missions.some(m => m.key === "h:" + h)) BL.sendMission(s, "envoy", a.ref, "h:" + h); }
  if (!BL.regionWhy(s)) { const N = BL.regionNamers(s, BL.homeProv(s)).filter(n => n.ok); if (N.length && (smart || Math.random() < 0.3)) { BL.regionAsk(s, (smart ? N[0] : pickR(N)).k); resolvePending(s, smart); } }
}
function botDynasty(s, smart) {
  const D = s.dyn; if (!D || process.env.NODYN) return;
  const kids = BL.kids(s);
  // v1.4.2: step down to a grown heir now and then (fuzz), or when old with a grown heir (smart)
  // v1.4.3: marry off grown children now and then
  if (BL.kidMatches && Math.random() < (smart ? 0.05 : 0.1)) for (const k of BL.kids(s)) { const M = BL.kidMatches(s, k); if (!M.length) continue; if (!smart && Math.random() < 0.3) BL.setKidWay(s, k.id, Math.random() < 0.5 ? "in" : "out"); const m = M.find(x => BL.kidMatchInfo(s, k, x).ok); if (m && BL.kidMatchInfo(s, k, m).cost < s.gold * 0.3) { BL.wedKid(s, k.id, m.id); break; } }
  if (BL.canStepDown && BL.canStepDown(s) === "" && (smart ? s.hero.age >= 62 && Math.random() < 0.1 : Math.random() < 0.01)) BL.stepDown(s);
  for (const k of kids) {
    const a = BL.kidAge(s, k);
    if (a >= 6 && a < 16 && !k.edu && !k.ward) {
      const T = BL.tutors(s, k), heir = BL.heir(s) === k;
      const edu = smart ? (heir && s.origin && s.suspicion < 50 ? "arts" : k.pot.might >= k.pot.cunning ? "arms" : "rule") : pickR(Object.keys(C.EDU));
      const t = T.find(x => x.kinds.includes(edu) && (x.id === "companion" || x.id === "you" || (x.skill || 0) >= 5)) || T.find(x => x.kinds.includes(edu));
      if (t) BL.educate(s, k.id, edu, t.id);
    }
    if (a >= 7 && a < 12 && !k.ward && BL.heir(s) !== k && Math.random() < (smart ? 0.03 : 0.05)) { const F = BL.fosterTargets(s); if (F.length) BL.foster(s, k.id, pickR(F)); }
    if (a >= 13 && s.origin && !k.knows && (BL.heir(s) === k || !smart) && Math.random() < 0.2) BL.tellSecret(s, k.id);
    if (!smart && k.ward && Math.random() < 0.02) BL.recallWard(s, k.id);
  }
  const ad = BL.adults(s);
  if (smart && ad.length && !D.heir) { const best = ad.slice().sort((a, b) => (b.knows - a.knows) || BL.ability(b) - BL.ability(a))[0]; BL.nameHeir(s, best.id); }
  if (!smart && kids.length && Math.random() < 0.03) BL.nameHeir(s, pickR(kids).id);
  // v9.0.0: tell a king about the north; order it, once you are one; call the grey ones off
  if (BL.tellKing && s.title >= 4 && !s.pending && !s.dead && s.flow === "act") {
    if (s.title < 6 && !process.env.NOTELL && BL.kingTellWhy(s) === "" && Math.random() < (smart ? 0.5 : 0.2)) BL.tellKing(s);
    if (s.title >= 6 && Math.random() < 0.5) for (const k of ["wall", "grain", "fires", "peace", "penny"]) { const id = C.READY[k].pick ? BL.readyKeeps(s, k)[0] : null, g = BL.readyCost(s, k); if (C.READY[k].pick && !id || s.gold < g.gold * (smart ? 3 : 1)) continue; if (BL.readyGoWhy(s, k, id) === "") { BL.readyGo(s, k, id); break; } }
    if (!s.pending && BL.candleWhy(s) === "" && s.wf && s.wf.on && Math.random() < 0.3) BL.candleGo(s);
  }
  if (s.title >= 4) { const W = BL.wardTargets(s).filter(id => s.realm.hold[id].lord.op < 40); if (W.length && Math.random() < 0.1) BL.takeWard(s, W[0]); if (!smart && D.wards.length && Math.random() < 0.03) BL.returnWard(s, pickR(D.wards).id); }
  if (BL.canLich(s) && s.hero.age >= (smart ? 55 : 30) && Math.random() < 0.3) BL.openLichDoor(s);
  if (!smart && Math.random() < 0.02 && s.title >= 4) BL.setLaw(s, "succession", pickR(Object.keys(C.LAWS.succession.opts)));
}
// v9.1.0: ALONE=1: a lord with a strong Hollow (or a very good sword) who goes to war by himself, with everything he's got; the fuzz goes alone to one job in five, with anybody
function botLone(s, has) { if (!process.env.ALONE || !BL.comeSet || s.siege || !has("war") || s.realm.threats.length || Math.random() < 0.3) return null; const T = BL.warTargets(s).filter(id => !BL.friendOf || !BL.friendOf(s, id)).map(id => { const D = BL.defenders(s, id), g = D.gar * D.q * C.WALLS[BL.wallsOf(s, id)].storm, o = s.realm.houses[s.realm.hold[id].liege].war && !s.realm.hold[id].fled ? D.field * D.q : 0; return { id, need: Math.max(g, o) }; }).sort((a, b) => a.need - b.need); const me = BL.hollowPower(s) * 0.85 + BL.heroWorth(s); if (!T.length || me < T[0].need * 1.3 || s.hero.mana < 40) return null; BL.comeSet(s, "all"); return ["war", { target: T[0].id, alone: 1 }]; }
const loneO = (s, id, o) => { if (BL.ALONE && BL.ALONE[id] && !BL.minor(s) && Math.random() < 0.2) { o.alone = 1; delete o.send; delete o.cos; delete o.captain; delete o.by; if (Math.random() < 0.5) o.quick = 1; const W = BL.comeWays(s); if (W.length) BL.comeSet(s, pickR(W).k); } return o; };
function botRealm(s, has) {
  if (s.title < 4) return null;
  const R = s.realm; { const l = botLone(s, has); if (l) return l; }
  for (const id of BL.direct(s)) if (R.hold[id].gar < 120 && s.gold > 400) BL.setGarrison(s, id, 120);
  for (const id of BL.direct(s)) for (const k of [BL.srcBuilding && BL.srcBuilding(id), "market", "granary", "mine", "barracks", "walls"].filter(Boolean)) { const o = BL.buildOptions(s, id).find(x => x.id === k); if (o && o.ok && s.gold > o.cost * 3 + BL.wages(s)) BL.build(s, id, k); }
  for (const id of BL.sworn(s)) if (R.hold[id].lord.op < 40 && s.gold > 600) BL.gift(s, id);
  for (const h of BL.atWar(s)) if (R.threats.length && s.gold > BL.peaceCost(s, h) * 3 && R.houses[h].weary > 4) BL.suePeace(s, h);
  if (s.siege) {
    const S2 = s.siege, D = BL.defenders(s, S2.target);
    const mine = BL.armyPower(s) + S2.levies.reduce((a, u) => a + u.men * 0.85, 0), theirs = S2.gar * D.q * C.WALLS[C.HOLDINGS[S2.target].walls].storm;
    // v1.8.4: offer terms when they look worn down; the bot keeps its word (fall choices put the kept ones first)
    if (BL.termsOdds && S2.termT !== s.turn) { const k = BL.termsOdds(s, "hard") > 0.45 ? "hard" : "generous"; if (BL.termsOdds(s, k) > 0.35) { BL.offerTerms(s, k); if (!s.siege) return ["rest"]; } }
    if (BL.siegeMind && BL.mindRank(s) >= 1 && !(S2.kn && S2.kn.food) && s.hero.mana > 30) BL.siegeMind(s, 1);
    if (!process.env.NOPOW && has("siege_crypt") && s.hero.mana > 60 && Math.random() < 0.5) return ["siege_crypt"];   // v8.0.0
    if (S2.food > 2 && mine > theirs * 3) return ["siege_storm"];
    if (!S2.src && S2.food > 2 && Math.random() < 0.4) return ["siege_seize"];   // v1.8.31
    if (S2.src !== "burned" && S2.food > 3 && Math.random() < 0.1) return ["siege_burn"];
    return ["siege_starve"];
  }
  if (has("trouble")) { const id = BL.troubles(s)[0]; const e = BL.troubleArmy(s, id); const em = e.units.reduce((a, u) => a + u.men, 0); if (BL.armyPower(s) > em * 0.9) return ["trouble", { id }]; }
  if (has("scheme")) { const c = BL.schemeTargets(s).filter(id => BL.turnChance(s, id, "bribe") >= 0.45 && s.gold > BL.bribeCost(s, id) * 1.6)[0]; if (c && Math.random() < 0.5) return ["scheme", { id: c, how: "bribe" }]; }
  const claimWar = s.crown && s.crown.succ && s.crown.backing === "you";   // pressing your claim: Kingsreach first
  // v8.1.0: friends don't swear one by one any more. They come over when you fight their lord, or when their region's seat is yours: so a player gathers friends under one lord, and then marches on him
  const fr = BL.friendWar ? BL.warTargets(s).filter(id => !BL.friendOf(s, id)).map(id => { const h = R.hold[id].liege, J = BL.friendsOf(s, h).filter(x => x !== id && BL.friendWar(s, x) === "join"), p = C.HOLDINGS[id].prov, seat = C.PROVINCES[p].seat === id, here = seat ? BL.friendsOf(s).filter(x => C.HOLDINGS[x].prov === p && !J.includes(x)).length : 0; return { id, h, n: J.length + here, m: J.reduce((a, x) => a + R.hold[x].levy, 0) }; }).filter(f => f.n >= (s.title === 4 ? 2 : 3) && C.HOUSES[f.h] && !(R.houses[f.h].truce > s.turn) && !BL.isAlly(s, f.h) && R.liege !== f.h) : [];
  if (has("war") && fr.length && !R.threats.length && !process.env.NOFRIENDS && s.food >= BL.foodNeed(s) && s.gold > BL.wages(s) * 0.5) { const mine = BL.armyPower(s) + BL.musterTotal(s) * 0.8;
    const T = fr.map(f => { const D = BL.defenders(s, f.id); return { ...f, need: Math.max(200, D.field * 0.9 * D.q - f.m * 0.5) }; }).filter(t => mine > t.need * 1.35).sort((a, b) => b.n - a.n || a.need - b.need); if (T.length) return ["war", { target: T[0].id, supply: "haul", pay: s.gold > 2000, night: Math.random() < 0.5 }]; }
  if (has("war") && (claimWar || (!R.threats.length && Math.random() < 0.45)) && s.food >= BL.foodNeed(s) && s.gold > BL.wages(s) * 0.5) {
    const mine = BL.armyPower(s) + BL.musterTotal(s) * 0.8;
    let T = BL.warTargets(s).filter(id => !BL.friendOf || !BL.friendOf(s, id)).map(id => { const D = BL.defenders(s, id); return { id, need: D.field * 0.9 * D.q }; }).filter(t => mine > t.need * 1.35).sort((a, b) => a.need - b.need);
    const kr = T.find(t => t.id === "kingsreach"); if (kr && (s.crown.backing === "you" || s.title >= 5)) T = [kr];
    if (s.title === 4 && BL.homeProv && BL.homeProv(s)) { const p = BL.homeProv(s), near = T.filter(t => C.HOLDINGS[t.id].prov === p); if (near.length) T = near; }   // v6.0.0: a lord who means to rise by the sword starts at home, as the peaceful bot does
    if (T.length) return ["war", { target: T[0].id, supply: "haul", pay: s.gold > 2000, night: Math.random() < 0.5 }];
  }
  return null;
}
function botAction(s, second) {
  if (!second) botSetup(s);
  return botChoose(s);
}
function botSetup(s) {
  botRecruit(s, process.env.FOCUS ? 1.5 : 2.2);
  const A = BL.actions(s).filter(a => a.ok);
  const has = id => A.find(a => a.id === id);
  const men = BL.men(s), H = s.hero;
  if (BL.canFound(s)) BL.found(s, null, null);
  // gear up the hero
  if (H.weapon < 2 && s.gold > BL.heroGearCost("weapon", H.weapon + 1) * 2 + 40) BL.buyHeroGear(s, "weapon");
  if (H.armour < 3 && s.gold > BL.heroGearCost("armour", H.armour + 1) * 2 + 40) BL.buyHeroGear(s, "armour");
  if (H.armour === 3 && BL.plateWhy && !BL.plateWhy(s) && s.gold > 5000) BL.buyHeroGear(s, "armour");
  for (const b of s.market.books.slice()) if (s.gold > C.BOOKS[b].price * 2 + 60) BL.buyBook(s, b);
  for (const c of s.companies) if (c.gear < 2 && s.gold > BL.gearCost(c, c.gear + 1) * 2.5 + BL.wages(s) * 2) BL.upgradeGear(s, c.id);
  for (const c of s.companies) if (!c.captain && BL.ownCo && BL.ownCo(c) && !(BL.beastCo && BL.beastCo(c)) && c.men >= 5) { const L = BL.captainChoices(s, c.id); if (L.length) BL.raiseCaptain(s, c.id, L.indexOf(L.slice().sort((a, b) => b.skill - a.skill)[0])); }   // v1.7.5: the bot raises the best man
  if (BL.tentsUpCost && BL.tentsUpCost(s) && s.gold > BL.tentsUpCost(s) * 4 + BL.wages(s) * 2) BL.tentsUp(s);   // v1.7.3
  botNight(s, true);
  botCourt(s, true);
  botIntrigue(s, true);
  botDynasty(s, true);
  botDark(s, true);
  botDepth(s, true);
}
function botChoose(s) {
  const A = BL.actions(s).filter(a => a.ok);
  const has = id => A.find(a => a.id === id);
  const men = BL.men(s), H = s.hero;
  { const A1 = BL.actions(s).filter(a => a.ok), has1 = id => A1.find(a => a.id === id); const dp = botDepthAction(s, has1); if (dp) return dp; }
  { const A0 = BL.actions(s).filter(a => a.ok), has0 = id => A0.find(a => a.id === id); const dk = botDarkAction(s, has0); if (dk) return dk; }
  if (has("train_mind") && Math.random() < 0.12) return ["train_mind"];
  if (has("adventure") && Math.random() < 0.08) { const ad = s.intr.advs.find(x => !x.busy), T = BL.advTargets(s).filter(t => !s.intr.jobs.some(j => j.key === t.key)); if (ad && T.length && s.gold > ad.fee) return ["adventure", { adv: ad.id, key: T[0].key }]; }
  if (has("hold_court") && Math.random() < 0.15) return ["hold_court"];
  if (has("cover") && (s.suspicion > 45 || (s.night && s.night.trail > 60)) && s.gold > 200) return ["cover", { how: s.renown >= 10 ? "alibi" : "bribe" }];
  if (s.hero.hp < BL.maxHp(s) * 0.5 || s.hero.wounds >= 2 || s.suspicion > 55) return s.siege ? ["siege_starve"] : ["rest"];
  const rr = botRealm(s, has); if (rr) return rr;
  const focus = process.env.FOCUS ? 0.9 : 0.5;
  if (has("study") && Math.random() < 0.5 * (1 - focus)) return ["study"];
  const undrilled = Object.keys(s.tactics).filter(t => t !== "line" && s.companies.some(c => BL.drillable(c, t) && !c.drills[t]));
  if (has("drill") && undrilled.length && Math.random() < 0.5 * (1 - focus) + 0.1) return ["drill", { tactic: undrilled[0] }];
  if (s.title >= 1) {
    const wages = BL.wages(s);
    if (has("contracts")) {
      const rt = c => BL.contractOdds(s, c).ratio, pick = s.contracts.filter(c => rt(c) >= 0.91).sort((a, b) => b.pay - a.pay)[0] || (men > 20 ? s.contracts.find(c => rt(c) >= 0.61) : null);
      if (pick && !process.env.TRAIN && Math.random() < 0.5 + focus * 0.45) return ["contracts", { id: pick.id }];
    }
  }
  const lair = Object.keys(s.lairs).find(k => s.lairs[k] === 1 && C.CREATURES[k].rank <= Math.max(0, BL.swordRank(s) - 1));
  if (has("hunt") && lair && Math.random() < 0.3) return ["hunt", { lair }];
  if (has("seek") && s.hero.lore < 5 && Math.random() < 0.3) return ["seek"];
  if (BL.swordRank(s) >= 2 && Math.random() < 0.2) return ["delve", { site: BL.swordRank(s) >= 3 ? "deephalls" : "barrows" }];
  if (BL.swordRank(s) >= 1 && Math.random() < 0.15) return ["delve", { site: "barrows" }];
  if (s.title === 0 && Math.random() < 0.45) return ["pit"];
  if (has("train_art") && Math.random() < 0.3) return ["train_art"];
  if (s.title === 0 && s.gold < 15) return ["labour"];
  return ["train_sword"];
}

// v7.11.0: ask for swords (NOSW=1 leaves it out). A sensible bot asks when it's at war, or about to be, and pays what's asked if it can; the fuzz asks anybody for anything and sends them home on a whim
function botSwords(s, smart) {
  if (!BL.askSwords || process.env.NOSW || s.title < 4 || s.dead || s.pending || !s.realm) return;
  if (smart) { const W = BL.atWar(s), foe = W[0] || null; if (!foe && Math.random() > 0.25) return; for (const c of BL.swordCards(s, foe).filter(c => !c.on && !c.no && c.p >= 0.35 && (c.h || W.length)).slice(0, 2)) BL.askSwords(s, c.k, foe, c.want.k !== "gold" && c.gold && c.gold * 4 < s.gold ? "gold" : ""); }
  else if (Math.random() < 0.25) { const foe = Math.random() < 0.5 ? pickR(Object.keys(C.HOUSES)) : null, L = BL.swordCards(s, foe); if (L.length) { const c = pickR(L); BL.askSwords(s, c.k, foe, Math.random() < 0.3 ? "gold" : ""); } }
  if (!smart && Math.random() < 0.05 && BL.swordsOn(s).length) BL.thankSwords(s, pickR(BL.swordsOn(s)).k);
  global.SWN = (global.SWN || 0) + BL.swordsOn(s).length;
}
// v8.3.0: what holds a high lord up (NOHOLD=1 leaves it out). A sensible bot works on whoever leads its own region: a plan against his gold and his favour, a quiet word with his worst-treated lord, and then
// it goes and talks to him. The fuzz does any of it to anybody, asks for hands, and has pictures painted
function botHolds(s, smart) {
  if (!BL.holdsUp || process.env.NOHOLD || s.title < 4 || s.dead || s.pending || !s.realm || s.siege) return; const run = id => { BL._.openEvent(s, id); };
  const L = Object.keys(C.HOUSES).filter(h => BL.holdsUp(s, h) && !s.realm.houses[h].war); if (!L.length) return; const p = BL.homeProv(s), h = smart ? L.find(h => BL.holdsLead(s, h).includes(p)) : pickR(L); if (!h) return;
  if (smart) {
    if (s.title >= 5 && Math.random() < 0.7) return; if (BL.holdReady(s, h)) { run("hu_end:" + h); if (s.pending) { const k = s.pending.choices.findIndex(c => c.ok); BL.choose(s, k); global.HOLDS = global.HOLDS || []; global.HOLDS.push([s.turn, h, k]); } resolvePending(s, smart); return; }
    const q = BL.holdsUp(s, h); if (!q.plan) for (const x of q.L) { if (x.w < 1) continue; const o = BL.holdPlans(s, h, x.k).filter(o => !o.why && o.g * 3 < s.gold && o.p >= 0.5).sort((a, b) => b.p - a.p)[0]; if (o) { BL.holdStart(s, h, x.k, o.w); break; } }
    const id = Object.keys(s.realm.hold).filter(id => s.realm.hold[id].liege === h && BL.sowWays(s, id) && !BL.sowWhy(s, id) && !BL.sowWays(s, id).devoted).sort((a, b) => s.realm.hold[a].lord.opL - s.realm.hold[b].lord.opL)[0]; if (id && Math.random() < 0.5) { run("hu_sow:" + id); if (s.pending) BL.choose(s, 0); resolvePending(s, smart); }
    return; }
  if (Math.random() < 0.3) { const k = pickR(["gold", "favour"]), o = pickR(BL.holdPlans(s, h, k).concat([null])); if (o) BL.holdStart(s, h, k, o.w); } if (Math.random() < 0.03) BL.holdStop(s);
  if (Math.random() < 0.3) { const id = pickR(Object.keys(s.realm.hold)); if (BL.sowWays(s, id) && !BL.sowWhy(s, id)) { run("hu_sow:" + id); resolvePending(s, smart); } } if (BL.holdReady(s, h) && Math.random() < 0.5) { run("hu_end:" + h); resolvePending(s, smart); }
  if (Math.random() < 0.05 && BL.lastWays) { const o = pickR(BL.lastWays(s).filter(o => !o.why).concat([null])); if (o) BL.lastDo(s, o.g, o.id, o.z); } if (Math.random() < 0.1) { const x = pickR(BL.houseFamily(s, h)), a = x && BL.handWhy(s, h, x.name); if (a && !a.why) BL.handAsk(s, h, x.name); resolvePending(s, smart); }
}
// v9.0.0: a dead high lord signs his castle away, and a castle's haunted for a year (NOOWED=1 leaves both out). Lessons are among the evenings below (botBelow); a dying house asks by itself
function botOwed(s, smart) {
  if (!BL.signWhy || process.env.NOOWED || s.pending || s.dead || s.flow !== "act" || !s.realm || !s.origin) return;
  if (BL.signWhy(s) === "" && Math.random() < (smart ? 0.5 : 0.3)) { BL._.openEvent(s, "sg_pen"); resolvePending(s, smart); if (s.pending || s.dead) return; }
  if (!s.hnt && Math.random() < 0.25) { const L = Object.keys(s.realm.hold).filter(id => BL.hauntWhy(s, id) === "" && (!smart || BL.hauntOdds(s, id) >= 0.5)); if (L.length) BL.hauntStart(s, pickR(L)); } else if (s.hnt && !smart && Math.random() < 0.05) BL.hauntStop(s);
}
if (process.env.S2R) BL.SLOT2_RENOWN = +process.env.S2R;
// v6.0: the bot's own dice are seeded too, so a life that breaks can be played again: SALT=n (printed with any error)
const SALT = +(process.env.SALT || Math.floor(Math.random() * 1e6)), dice = n => { let a = (n * 7919 + SALT) >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const broke = (what, e) => console.log(`${what} (again: SALT=${SALT})`, e.stack.split("\n").filter(l => !/node:internal/.test(l)).slice(0, 14).join("\n"));
function life(seed, smart, maxTurns = 200, start = null) {
  if (!start && (mode === "fuzz")) dice(seed);
  // v1.2: START=kess|winter|sun|dusk|random picks the start region (fuzz: random; sims: Kessmoor unless asked)
  const st = process.env.START ? (process.env.START === "random" ? pickR(Object.keys(C.STARTS)) : process.env.START) : smart ? "kess" : pickR(Object.keys(C.STARTS));
  const s = start || BL.newGame({ seed, name: "Test", background: pickR(C.BACKGROUNDS).id, start: st });
  resolvePending(s, smart);
  const T = { title: [null, null, null, null, null, null, null] };
  if (start) maxTurns += s.turn;
  else if (process.env.LORD) { s.title = 3; s.renown = 130; s.gold = 3000; if (!s.company) BL.found(s); s.title = 3; s.flags.landWon = "service"; BL.foundHouse(s, "Bot", "We hold.", null); BL.recruit(s, "infantry", 600, null, 1); s.pool.archers = 200; BL.recruit(s, "archers", 150); if (BL.tidy) BL.tidy(s); }
  // v0.6.7: HABITS=love|fear sets how the hero treats the men (sims); random habits on the fuzz
  const HB = process.env.HABITS, HP = { love: ["eat", "share", "mercy"], fear: ["apart", "keep", "hang"] }[HB];
  if (HP) { BL.setHabit(s, "table", HP[0]); BL.setHabit(s, "spoils", HP[1]); BL.setHabit(s, "disc", HP[2]); }
  else if (!smart) for (const k in C.HABITS) BL.setHabit(s, k, pickR(Object.keys(C.HABITS[k].opts)));
  while (!s.dead && s.turn < maxTurns) {
    const [id, opt] = smart ? botAction(s) : (() => { const A = BL.actions(s).filter(a => a.ok); const a = pickR(A); const o = {}; if (a.id === "contracts") { o.id = s.contracts[0].id; if (Math.random() < 0.3) o.share = 0.3 + Math.random() * 0.7; else if (Math.random() < 0.5) { const F = BL.freeCos(s); o.send = {}; for (const c of F) if (Math.random() < 0.7) o.send[c.id] = Math.round(c.men * Math.random()); o.co2 = F.filter(c => c.captain && Math.random() < 0.4).map(c => c.id); if (Math.random() < 0.2) o.seat2 = ["marshal", "keeper"]; if (Math.random() < 0.4 && F.length) o.captain = F[0].id; } } if (a.id === "drill") o.tactic = Object.keys(s.tactics).find(t => t !== "line"); if (a.id === "delve") o.site = pickR(["barrows", "deephalls"]); if (a.id === "war") { o.target = pickR(BL.warTargets(s)); o.supply = pickR(["haul", "forage"]); o.pay = Math.random() < 0.5; } if (a.id === "scheme") { o.id = pickR(BL.schemeTargets(s)); o.how = pickR(["bribe", "threat"]); } if (a.id === "trouble") o.id = pickR(BL.troubles(s)); if (a.id === "cover") o.how = pickR(["rumours", "bribe", "alibi"]); botNight(s, false); return [a.id, loneO(s, a.id, o)]; })();
    if (!smart && BL.canFound(s) && Math.random() < 0.5) BL.found(s);
    // v0.6.9: forge a blade when the bot can
    // v1.1.2: forge a weapon of some kind (the fuzz tries them all), keep ore in the vault or the Hollow, melt now and then
    if (BL.hireMaster && s.title >= 4 && !s.pending) { if (BL.canHireMaster(s) === "" && s.gold > (smart ? 900 : 400) && Math.random() < 0.1) BL.hireMaster(s);
      if (BL.canHireHalloran(s) === "" && s.gold > (smart ? 1400 : 600) && BL.sf(s).raw + BL.sf(s).iron > 0 && Math.random() < 0.15) BL.hireHalloran(s); }
    if (BL.forgeWays && s.crown && !s.pending) { const kind = smart ? (Math.random() < 0.5 ? "sword2" : "sword1") : pickR(BL.forgeKinds()); const w = BL.forgeWays(s).find(x => BL.canForge(s, null, x, kind) === ""); if (w) BL.forgeBlade(s, "Bot's Star", null, w, kind);
      if (!smart && BL.setOreStore && Math.random() < 0.05) BL.setOreStore(s, pickR(BL.oreStores(s)));
      if (!smart && BL.meltBlade && Math.random() < 0.01) { const b = BL.bladesAt(s, "you")[0]; if (b) BL.meltBlade(s, b); } }
    // v0.6.8: household men (HOUSE=0 turns it off for sims)
    if (s.title >= 4 && process.env.HOUSE !== "0") for (const c of s.companies.slice()) if (BL.canSwear(s, c) === "" && (smart || Math.random() < 0.3)) BL.takeIntoService(s, c.id);
    // v1.4: sign free companies on contracts and renew them (BANDS=0 turns it off for sims)
    if (s.title >= 4 && BL.hireBand && process.env.BANDS !== "0" && !s.pending) {
      const terms = C.BAND_TERMS.map(x => x.k), o = BL.bandOffers(s)[0], tm = smart ? "year" : pickR(terms);
      if (o && BL.canHireBand(s, o.id, tm) === "" && s.gold > BL.bandCost(o.price, tm) * (smart ? 3 : 1.2) && Math.random() < (smart ? 0.15 : 0.2)) BL.hireBand(s, o.id, tm);
      for (const id of Object.keys(BL.bands(s))) if (BL.canRenewBand(s, id, tm) === "" && s.gold > BL.bandCost(BL.bandRenewPrice(s, id), tm) * 2 && Math.random() < 0.5) BL.renewBand(s, id, tm);
      if (!smart && Math.random() < 0.02 && BL.onWages) { const W = BL.onWages(s), c = W[Math.floor(Math.random() * W.length)]; if (c) BL.letGo(s, c.id, Math.ceil(Math.random() * c.men)); }   // v5.7.0
      if (!smart && Math.random() < 0.01) { const id = Object.keys(BL.bands(s))[0]; if (id) BL.releaseBand(s, id); }
      // v1.4.1: call up your own levies now and then (MUSTER=0 turns it off)
      if (process.env.MUSTER !== "0" && BL.canMuster(s) === "" && Math.random() < (smart ? (s.siege ? 0.3 : 0.04) : 0.15)) BL.musterLevies(s, Math.round(BL.musterRoom(s) * (smart ? 0.5 : Math.random())));
    }
    if (!smart) botCourt(s, false);
    if (!smart) botIntrigue(s, false);
    if (!smart) botDynasty(s, false);
    if (!smart) botDark(s, false);
    if (!smart) botDepth(s, false);
    if (process.env.NOBIG && s.title < 4) s.contracts = s.contracts.filter(c => (c.est || 0) < 150);   // a life with no big battle in it
    botClaim(s, smart); resolvePending(s, smart);
    if (!smart || process.env.LAND) botLand(s, smart, smart ? process.env.LAND : null);
    botSwords(s, smart); botHolds(s, smart); botOwed(s, smart); if (BL.overGo && !process.env.NOHOLD && s.title >= 1 && s.title < 6 && !s.dead && !s.pending && Math.random() < 0.1) { BL.overGo(s); resolvePending(s, smart); } botWord(s, smart); botLists(s, smart); botHome(s, smart); botBelow(s, smart); botFar(s, smart); botPledge(s, smart);   // v6.0.0
    if (!smart || process.env.PEACE || process.env.REGION || process.argv[2] === "fuzz") botRegion(s, smart);
    else if (BL.regionYours && s.title === 4 && !s.pending && !s.dead && !BL.regionWhy(s)) { const N = BL.regionNamers(s, BL.homeProv(s)).filter(n => n.ok).sort((a, b) => (a.k === "sword") - (b.k === "sword")); if (N.length) { BL.regionAsk(s, N[0].k); resolvePending(s, smart); } }   // v6.0.0: it's a button on Home, and anybody would press it
    const ok = BL.act(s, id, opt || {});
    if (!ok) { if (!BL.act(s, "rest")) BL.act(s, "siege_starve"); }
    resolvePending(s, smart);
    // v0.7.6: your second action (SLOTS=1 plays the old one-action season, for comparison)
    if (process.env.SLOTS !== "1" && !s.dead && s.flow === "act" && BL.slotsLeft(s) > 0) {
      if (smart) { const [id2, o2] = botAction(s, true); if (process.env.TALLY) { global.T2 = global.T2 || {}; T2[id2] = (T2[id2] || 0) + 1; } const a2 = BL.actions(s).find(a => a.id === id2 && a.ok && a.track === "hero"); if (a2) BL.act(s, id2, o2 || {}); else BL.act(s, "train_sword"); }
      else { const A = BL.actions(s).filter(a => a.ok && a.track === "hero"); if (A.length) { const a = pickR(A), o = {}; if (a.id === "delve") o.site = "barrows"; if (a.id === "cover") o.how = "rumours"; if (a.id === "scheme") { o.id = pickR(BL.schemeTargets(s)); o.how = "bribe"; } if (a.id === "adventure") { const ad = s.intr.advs.find(x => !x.busy); o.adv = ad && ad.id; o.key = (BL.advTargets(s)[0] || {}).key; } BL.act(s, a.id, o); } }
      resolvePending(s, smart);
    }
    if (process.env.SLOTS === "1" && !s.dead && s.used) s.used.h = BL.HERO_SLOTS;
    // the other track: the company's work while you do your own
    if (!s.dead && s.flow === "act") {
      const A2 = BL.actions(s).filter(a => a.ok);
      if (smart) {
        const c2 = A2.find(a => a.id === "contracts") && s.contracts.filter(c => BL.contractOdds(s, c).ratio >= 0.91).sort((a, b) => b.pay - a.pay)[0];
        const undr = Object.keys(s.tactics).filter(t => t !== "line" && s.companies.some(c => BL.drillable(c, t) && !c.drills[t]));
        // with 2+ free companies the bot sometimes splits: the best captain's company on the contract, the rest drill
        const F = BL.freeCos(s), bc = BL.bestCaptain(s) || F[0];
        // v1.4: only the companies picked fight now, so the bot splits only when the captain's company can win alone
        const split = process.env.NOSPLIT !== "1" && F.length > 1 && undr.length && c2 && bc && BL.contractOdds(s, c2, 1, true, [bc.id]).ratio >= 1.65 && Math.random() < 0.5;
        if (c2 && Math.random() < 0.8) { BL.act(s, "contracts", split ? { id: c2.id, captain: (BL.bestCaptain(s) || {}).id, cos: [(BL.bestCaptain(s) || F[0]).id] } : { id: c2.id }); resolvePending(s, smart); }
        if (s.flow === "act" && !s.dead && BL.freeCos(s).length && BL.actions(s).find(a => a.id === "drill" && a.ok) && undr.length) BL.act(s, "drill", { tactic: undr[0] });
      } else if (A2.length && Math.random() < 0.6) {
        const a = pickR(A2), o = {}; if (a.id === "contracts") o.id = s.contracts[0].id; if (a.track !== "hero" && BL.freeCos(s).length > 1 && Math.random() < 0.5) o.cos = [pickR(BL.freeCos(s)).id]; if (a.id === "drill") o.tactic = Object.keys(s.tactics).find(t => t !== "line"); if (a.id === "delve") o.site = "barrows"; if (a.id === "adventure") { const ad = s.intr.advs.find(x => !x.busy); o.adv = ad && ad.id; o.key = (BL.advTargets(s)[0] || {}).key; } if (a.id === "trouble") o.id = pickR(BL.troubles(s)); if (a.id === "cover") o.how = "rumours"; if (a.id === "scheme") { o.id = pickR(BL.schemeTargets(s)); o.how = "bribe"; } if (a.id === "war") { o.target = pickR(BL.warTargets(s)); o.supply = "haul"; }
        BL.act(s, a.id, loneO(s, a.id, o));
      }
      resolvePending(s, smart);
    }
    // v2.5.1: the chapter's threat: the smart bot faces it once the odds shown are good (THR=65 by default); fuzz now and then
    if (!s.dead && s.flow === "act" && !s.pending && BL.threat) { const th = BL.threat(s); if (th && !th.quiet && (smart ? th.odds >= +(process.env.THR || 65) : Math.random() < 0.08)) { BL.threatFace(s); resolvePending(s, smart); } }
    if (!s.dead && s.flow === "act" && !s.pending && BL.deadJobs && Math.random() < 0.5) { const J = BL.deadJobs(s).filter(j => j.ok); if (J.length) { BL.deadJob(s, pickR(J).id); resolvePending(s, smart); } }   // v1.6.8: the Unburied's own job
    if (!s.dead && s.flow === "act") { if (!BL.endTurn(s)) throw new Error("couldn't end the season, turn " + s.turn); }
    resolvePending(s, smart);
    if (s.flow !== "act" && !s.dead) throw new Error("flow stuck at " + s.flow + " turn " + s.turn + " queue " + JSON.stringify((s.queue || []).slice(0, 4)) + " stack " + (s.stack || []).length + " pending " + (s.pending ? s.pending.type + ":" + (s.pending.id || "") : "-"));
    for (let t = 1; t <= 6; t++) if (s.title >= t && T.title[t] == null) T.title[t] = s.turn;
    for (let r = 1; r < C.RANKS.length; r++) { T.sw = T.sw || []; if (BL.swordRank(s) >= r && T.sw[r] == null) T.sw[r] = s.turn; }
    JSON.parse(BL.serialize(s));   // must stay serialisable
  }
  return { s, T };
}

const [mode = "", nArg = "100"] = process.argv.slice(2);
const N = +nArg;
const F0 = +process.env.FROM || 0;   // v5.3.0: FROM=60 fuzz 60 is the second half of fuzz 120, for running the halves side by side
if (mode === "fuzz") {
  let err = 0;
  for (let i = F0; i < F0 + N; i++) { try { life(1000 + i, false, 120); } catch (e) { err++; if (err < 5) broke("seed " + (1000 + i), e); } }
  for (let i = F0; i < F0 + N; i++) { try { life(5000 + i, true, 160); } catch (e) { err++; if (err < 8) broke("smart seed " + (5000 + i), e); } }
  console.log(`fuzz done: ${err} errors in ${N * 2} lives`);
} else if (mode === "saves") {
  // v1.0: old saves (JSON files in a folder) must load and play on: node tools/play.js saves <dir> [seasons]
  // v1.8.3: also reads .json.gz (the repo keeps 56 old saves in saves/: node tools/play.js saves saves)
  const fs = require("fs"), zlib = require("zlib"), dir = nArg, more = +process.argv[4] || 80; let ok = 0, err = 0;
  const read = f => f.endsWith(".gz") ? zlib.gunzipSync(fs.readFileSync(dir + "/" + f)).toString("utf8") : fs.readFileSync(dir + "/" + f, "utf8");
  for (const f of fs.readdirSync(dir).filter(f => /\.json(\.gz)?$/.test(f))) {
    dice([...f].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
    try { const s = BL.load(read(f)); if (s.dead) { ok++; continue; } life(1, true, more, s); life(2, false, 20, BL.load(read(f))); ok++; }
    catch (e) { err++; broke(f, e); }
  }
  console.log(`saves done: ${ok} loaded and played on, ${err} errors`);
} else if (mode === "sim") {
  const SW = C.RANKS.map(() => []);
  const R = { dead: 0, causes: {}, title: [0, 0, 0, 0, 0], tTurn: [[], [], [], [], []], susp: [], ren: [], men: [], hollow: [], sword: [], necro: [], wins: 0, losses: 0, gold: [], ages: [] };
  for (let i = 0; i < N; i++) {
    const { s, T } = life(9000 + i, true, 200);
    if (s.dead) { R.dead++; const c = s.dead.cause.replace(/ at \d+$/, "").replace(/Slain by .*/, "Slain"); R.causes[c] = (R.causes[c] || 0) + 1; R.ages.push(s.dead.age); }
    for (let t = 1; t <= 4; t++) if (T.title[t] != null) { R.title[t]++; R.tTurn[t].push(T.title[t]); }
    if (T.sw) T.sw.forEach((v, r) => { if (v != null) SW[r].push(v); });
    R.susp.push(s.suspicion); R.ren.push(s.renown); R.men.push(BL.men(s)); R.hollow.push(BL.hollowCount(s)); R.sword.push(BL.swordRank(s)); R.necro.push(BL.artRank(s)); R.wins += s.wins; R.losses += s.losses; R.gold.push(s.gold);
  }
  const med = a => { if (!a.length) return "-"; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  console.log(`lives ${N} (200 seasons max = 50 years)`);
  console.log(`died ${R.dead} (median age ${med(R.ages)})`, R.causes);
  for (let t = 1; t <= 4; t++) console.log(`reached ${C.TITLES[t].name}: ${R.title[t]} (${Math.round(R.title[t] / N * 100)}%), median season ${med(R.tTurn[t])} (year ${Math.round(med(R.tTurn[t]) / 4) || "-"})`);
  console.log(`end: renown ${med(R.ren)}, men ${med(R.men)}, hollow ${med(R.hollow)}, sword ${C.RANKS[med(R.sword)]}, necro ${C.RANKS[Math.max(0, med(R.necro))]}, suspicion ${med(R.susp)}, gold ${med(R.gold)}`);
  console.log(`battles won ${R.wins}, lost ${R.losses}`);
  console.log("sword rank reached (share, median year): " + C.RANKS.map((n, r) => r && SW[r].length ? `${n} ${Math.round(SW[r].length / N * 100)}% y${Math.round(med(SW[r]) / 4)}` : "").filter(Boolean).join(", "));
}
module.exports = { life, resolvePending, botAction };
