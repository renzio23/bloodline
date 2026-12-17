// v1.8.42: one-on-one fights with your big dead (tools/onesim.js): an S-tier sword against Old Ferrus, read tells, flee under 35% health.
// Rows: alone, with a starfall blade, 3 death knights in front, swapping stance, at the side, knights + blade, a bear + 2 knights.
const C=require("../content.js"); require("../events.js");
const BL=require("../engine.js"); const P=require("../tools/play.js"); const X=BL._;
function run(opts,N=300){ let won=0,dead=0,fled=0,dkLost=0,exch=0;
 for(let seed=1;seed<=N;seed++){
  const s=BL.newGame({seed,name:"T",background:C.BACKGROUNDS[0].id,start:"kess"}); P.resolvePending(s,true);
  s.hero.stats.might=opts.might||14; s.hero.stats.agility=12; s.hero.weapon=opts.weapon||2; s.hero.sword=1e7; s.hero.wounds=0; s.hero.hp=BL.maxHp(s); s.hero.necro=opts.necro||0; s.hero.lore=5; s.hero.mana=200;
  if(opts.blade){ s.hero.blade=Object.keys(C.BLADES)[0]; }
  s.hollow.deathknight=opts.dk||0; BL.syncDK(s); s.hollow.creatures=opts.cre?opts.cre.map((k,i)=>({key:k,name:k+i})):[];
  s.origin=s.origin||"pact"; s.title=4; s.sov={st:{ferrus:{met:1}}};
  X.H.fight(s,"sov_ferrus",1,"x","sov",{sov:"ferrus",risk:0.15});
  let f=s.pending, n=0; if(!f||f.type!=="fight"){continue;}
  if(opts.dk||opts.cre){ const sel=BL.summonPreset(s,"all","fight"); BL.fight(s,"summon",sel); if(opts.stance) BL.fight(s,opts.stance); }
  const dk0=s.hollow.deathknight;
  while(!f.over&&n<60){ n++; const i=f.intent; let m=i==="attack"?"parry":i==="guard"?"feint":"parry";
    if(opts.flee && s.hero.hp<BL.maxHp(s)*0.35) m="flee";
    if(opts.swap&&f.allies&&f.allies.hp>0){ const want=i==="guard"?"side":"front"; if(f.stance!==want) BL.fight(s,want); }
    BL.fight(s,m); }
  exch+=n; if(f.over==="won")won++; else if(f.over==="fled")fled++; if(s.dead)dead++; dkLost+=dk0-s.hollow.deathknight;
 }
 console.log(JSON.stringify(opts).padEnd(60),"won",(100*won/N).toFixed(0)+"%","fled",(100*fled/N).toFixed(0)+"%","died",(100*dead/N).toFixed(1)+"%","DK lost/fight",(dkLost/N).toFixed(2),"exch",(exch/N).toFixed(1));
}
run({flee:1}); run({flee:1,blade:1}); run({flee:1,dk:3,necro:1e6}); run({flee:1,dk:3,necro:1e6,swap:1}); run({flee:1,dk:3,necro:1e6,stance:"side"}); run({flee:1,dk:3,necro:1e6,blade:1}); run({flee:1,cre:["greatbear"],dk:2,necro:1e6});
