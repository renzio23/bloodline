const C=require("../content.js"); require("../events.js");
const BL=require("../engine.js"); const P=require("./play.js"); const X=BL._;
// v2.4.0: duels against a few foes at C and B sword rank, reading tells (as the smart bot does), using momentum techniques. Usage: node tools/duelsim.js
const xpFor=r=>{ const s=BL.newGame({seed:1,name:"T",background:C.BACKGROUNDS[0].id,start:"kess"}); for(let x=0;x<1e8;x=x?x*1.05:10){ s.hero.sword=x; if(BL.swordRank(s)>=r) return x; } };
function shownOf(t){ return /reels/.test(t)?"reel":/guard|waits|defensive|watching|hunkers|coils|crouches behind|paces|beats its wings/i.test(t)?"guard":/heavy|crush|winds|high|rears|rises|lifts|arches|glow|spring|everything/i.test(t)?"heavy":"attack"; }
function run(foe,scale,rank,wk,N=400){ let won=0,lost=0,fled=0,hpl=0,ex=0,tech=0; const xp=xpFor(rank);
 for(let seed=1;seed<=N;seed++){ const s=BL.newGame({seed,name:"T",background:C.BACKGROUNDS[0].id,start:"kess"}); P.resolvePending(s,true);
  s.hero.stats.might=12; s.hero.stats.agility=11; s.hero.weapon=2; s.hero.armour=2; s.hero.sword=xp; s.hero.wounds=0; s.hero.hp=BL.maxHp(s); s.hero.wk=wk;
  X.H.fight(s,foe,scale,"x","t",{risk:0}); const f=s.pending; if(!f||f.type!=="fight") continue; let n=0;
  while(!f.over&&n<80){ n++; const M=BL.fightMoves(s).filter(m=>m.ok); const has=id=>M.find(m=>m.id===id);
   const sh=shownOf(f.tell); let m=sh==="guard"?"feint":sh==="reel"?"strike":"parry";
   if(has("t_finish")) m="t_finish"; else if(f.mo>=2&&M.find(x=>x.tech&&x.id!=="t_read"&&x.id!=="t_finish")) m=M.find(x=>x.tech&&x.id!=="t_read"&&x.id!=="t_finish").id; else if(has("t_read")&&f.foe.deceit>=0.25&&f.mo>=1&&rank<3) m="t_read";
   if(s.hero.hp<BL.maxHp(s)*0.2) m="flee"; if(/^t_/.test(m)) tech++;
   const hp0=s.hero.hp; BL.fight(s,m); if(m==="t_read"){ continue; } }
  ex+=n; hpl+=1-s.hero.hp/BL.maxHp(s); if(f.over==="won")won++; else if(f.over==="fled")fled++; else lost++; }
 console.log(`${foe}x${scale} r${rank} ${wk}`.padEnd(28),"won",(100*won/N).toFixed(0)+"%","fled",(100*fled/N).toFixed(0)+"%","lost",(100*lost/N).toFixed(0)+"%","hp lost",(100*hpl/N).toFixed(0)+"%","exch",(ex/N).toFixed(1),"tech",(tech/N).toFixed(1)); }

for(const [foe,sc] of [["knight",1],["inquisitor",1],["barrowking",1],["thane",1]]) for(const r of [2,3]) run(foe,sc,r,"sword1");
for(const wk of ["short","axe","spear","great"]) run("thane",1,3,wk);
