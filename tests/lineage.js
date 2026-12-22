/* Run from the repository root. Audit campaigns, if available, are copies.
   Standalone tests do not need the campaign directory. */
const assert=require("node:assert/strict"),fs=require("fs");
const B=require("../engine.js"),P=require("../tools/play.js");
const copy=s=>B.load(B.serialize(s));
const press=(s,key)=>{
  const before=B.serialize(s);
  const o=B.sealChoices(s).find(o=>o.key.startsWith(key));
  assert(o,"Missing "+key);assert(!o.why,o.why);assert.equal(B.serialize(s),before);
  const line=B.decideSeal(s,o.key);
  assert(line);assert.equal(B.decideSeal(s,o.key),"","repeat "+key);
  return line;
};
function game(){
 const t=B.newGame({seed:702,background:"acolyte",name:"Aster",start:"kess"});
 P.resolvePending(t,true);t.title=4;
 const id=B.start(t).grant, r=t.realm.hold[id];
 r.liege="you";r.lord=null;r.hall={date:B.date(t),name:"Aster"};
 t.gold=2000;t.food=620;
 return t;
}
{
 const s=game(),id=B.seatOf(s),r=s.realm.hold[id];
 press(s,"endowgranary");assert.equal(s.gold,1550);
 s.season=2;B.civicSeason(s);B.civicSeason(s);
 assert.equal(r.foundation.stock,100);assert.equal(s.food,520);
 press(s,"store");s.turn+=4;B.civicSeason(s);assert.equal(r.foundation.stock,100);
 press(s,"store");s.turn+=4;s.food=413;B.civicSeason(s);
 assert.equal(s.food,400);assert.equal(r.foundation.stock,113);
 r.liege="garrow";assert(!B.decideSeal(s,"release"+id));
 r.liege="you";const next=copy(s);press(next,"release");assert.equal(next.food,513);
 assert.equal(next.realm.hold[id].foundation.stock,0);
 console.log("Shared store survives loss and return, treasury and food conserved");
}
{
 const s=game(),r=s.realm.hold[B.seatOf(s)];
 press(s,"endowinn");r.pros=72;s.season=0;B.civicSeason(s);B.civicSeason(s);
 assert.equal(r.pros,77);s.turn+=4;r.pros=99;B.civicSeason(s);assert.equal(r.pros,100);
}
{
 const s=game(),k={id:72},c={id:7,name:"The Ashes"},b={result:"won",war:{kind:"storm"},start:{them:500,you:200},you:{units:[{co:7,m0:90}]},name:"The high wall"};
 k.held=1;B.recordService(s,c,k,b);assert(!k.colours);
 delete k.held;B.recordService(s,c,k,b);assert.equal(k.colours.storms,1);
 assert.match(B.serviceText(k.colours),/The high wall/);
}
{
 const s=game(),id="highgate";
 for(const h of B.mineAll(s))s.realm.hold[h].liege="garrow";
 s.realm.hold[id].liege="you";s.realm.hold[id].lord=null;
 s.realm.houses.garrow.war=1;
 s.realm.houses.aurel.op=60;s.realm.houses.aurel.war=0;
 B.loseHolding(s,id,"garrow","Highgate fell in battle.");
 assert.equal(s.seals.exile.id,id);
 const t=copy(s);
 assert.equal(B.mineAll(t).length,0);
 t.realm.houses.garrow.truce=t.turn+3;
 assert(!B.warTargets(t).includes(id));
 t.realm.houses.garrow.truce=0;
 assert(B.warTargets(t).includes(id));
 const start=t.gold;
 console.log(press(t,"sanctuaryaurel"));assert.equal(t.gold,start+120);
 assert(!B.decideSeal(t,"noshelter"));
 t.realm.hold[id].liege="you";t.realm.hold[id].lord=null;
 const refuse=copy(t),op=refuse.realm.houses.aurel.op;
 press(refuse,"restoredfalse");assert.equal(refuse.realm.houses.aurel.op,op-40);
 console.log(press(t,"restoredtrue"));assert.equal(t.gold,start-80);assert(!t.seals.exile);
}

if(!process.argv[2])process.exit(0);
const read=(f="s1-end")=>B.load(fs.readFileSync(process.argv[2]+"/"+f+".json","utf8"));
{
 const t=read("s1-gen2"),g=t.dyn.regent;
 assert(g);press(t,"wardshiptrue");
 const start=t.hero.stats.cunning;
 t.gold=110;B.regentWork(t);assert.equal(t.gold,110);
 const lost=copy(t);lost.realm.hold[g.mandate.id].liege="garrow";lost.turn++;B.regentWork(lost);
 assert(lost.dyn.regent.mandate.closed);
 t.gold=300;for(let i=0;i<3;i++){t.turn++;B.regentWork(t);B.regentWork(t)}
 assert.equal(t.gold,210);assert.equal(t.hero.stats.cunning,Math.min(20,start+1));
 t.turn=g.until-1;B.sealSeason(t);t.turn++;assert(!t.dyn.regent);
 const before=t.gold;console.log(press(t,"audit"));assert.equal(t.gold,before+22);
}
{
 const s=read(),k=B.heir(s),op=s.realm.houses.orrin.op;
 console.log(press(s,"duty"+k.id+":ashford:kin"));
 assert.equal(s.realm.houses.orrin.op,op+10);
 const t=copy(s);assert(B.onDeath(t,"a test death"));P.resolvePending(t,true);
 assert.equal(t.hero.apprenticeship.house,"orrin");
 assert(!B.decideSeal(t,"homecoming"));t.turn=t.dyn.regent.until;t.hero.age=16;delete t.dyn.regent;
 const harsh=copy(t),m=harsh.gold;press(harsh,"homelevy");assert.equal(harsh.gold,m+140);
 assert(!B.decideSeal(harsh,"homecoming"));console.log(press(t,"homecoming"));
}
{
 const t=read();
 assert(B.isFallen(t,"highgate"));assert(!B.grantables(t).includes("highgate"));
 assert.match(B.grantLand(t,"highgate","stranger"),/can't/);
 t.dark.fallen=t.dark.fallen.filter(id=>id!=="highgate");
 const id=B.grantables(t)[0];
 const c=t.companies.find(c=>c.captain&&!c.captain.acting&&!c.band&&!c.levy&&!c.captain.held&&!B.hurt(t,c.captain)&&B.grantees(t).some(g=>g.id==="cap:"+c.id));
 const k=c.captain;
 B.recordService(t,c,k,{result:"won",start:{them:900,you:700},you:{units:[{co:c.id,m0:100}]},name:"Salt Ford"});
 B.grantLand(t,id,"cap:"+c.id);
 const l=t.realm.hold[id].lord;
 assert.equal(l.service.founder,k.name);
 assert.match(B.lineText(l),/Salt Ford/);
 assert.notEqual(c.captain?.id,k.id);
 const another=copy(t);console.log(press(another,"colours"+id+":false"));assert(!B.sealChoices(another).some(x=>x.key.startsWith("colours"+id)));
}
{
 const t=read();console.log(press(t,"table:"));assert(!B.sealChoices(t).some(x=>x.key.startsWith("table:")));
}
{
 const t=read("s2-highlord"),K=t.crown;
 K.vacant=1;B.startSuccession(t);B.backClaimant(t,"you");
 const h=Object.keys(K.succ.backers).find(h=>B.houseHoldings(t,h).length);
 const W=t.realm.houses[h];W.op=45;W.war=0;
 console.log(press(t,"swing:"+h+":you"));
 assert.equal(K.succ.backers[h],"you");
 const next=copy(t);assert(!B.sealChoices(next).some(x=>x.key.startsWith("swing:")));
 K.succ.claims={you:K.succ.claims.you};K.succ.left=1;
 B.crownSeason(t);assert.equal(W.op,57);
}
{
 const t=read("s2-tide1");
 t.seals={history:[],rights:{},proof:"private",mason:"Arden"};t.dark.broken=1;
 B._.openEvent(t,"gloam_broken");B.choose(t,0);B.eventContinue(t);
 assert(t.seals.thaw);assert(!t.pending);t.food=500;t.gold=500;
 const other=copy(t),before=other.dark.watch;press(other,"streetfalse");assert.equal(other.dark.watch,before+120);
 console.log(press(t,"streettrue"));assert.equal(t.food,380);
 assert(!B.decideSeal(t,"keystrue"));
 const a=copy(t);a.dark.tide++;a.dark.come=1;a.dark.broken=0;a.dark.lost=0;
 console.log(press(a,"keystrue"));assert.equal(a.food,620);assert(!B.decideSeal(a,"keysfalse"));
}
console.log("All lineage cases passed");
