/* Standalone regression cases. Optional audit snapshots are read as copies. */
const assert = require("node:assert/strict");
const fs = require("fs"), B = require("../engine"), P = require("../tools/play");
const game = () => {
  const s = B.newGame({seed:105, background:"acolyte", start:"kess", name:"Rowan"});
  P.resolvePending(s, true);
  return s;
};
const copy = s => B.load(B.serialize(s));
const s = game();
s.origin = "pact";
s.hero.traits = [];
const xp = s.hero.necro;
assert.match(B.gain(s, {necro:44}), /61 necromancy/);
assert.equal(s.hero.necro - xp,61);
for (const sex of ["f","m"]) {
  s.hero.sex = sex;
  for (const age of [4,9,15,16,17,18]) {   // v7.10.0 (Renzio): nobody marries before eighteen
    s.hero.age = age;
    s.dyn = {kids:[], regent:{until:64}};
    s.turn = age===15 ? 63 : age*4;
    const m = {name:"A", age:23, bond:50, id:12, royal:true};
    s.intr = {spouse:m};
    assert.equal(B.childOdds(s).p>0, age===18);
    m.age=17;
    assert.equal(B.childOdds(s).p,0);
    if(age<18) {
      s.intr = {matches:[m]}; m.age=24;
      assert.equal(B.matchInfo(s,m).ok,false);
      B.marry(s,m.id);
      assert(!s.intr.spouse);
    }
  }
}
for(const type of Object.keys(B._.ENEMY)) for(const n of [1,2,3,7,36,100,351]) {
  assert.equal(B._.enemyArmy(s,type,n).units.reduce((a,u)=>a+u.men,0),n);
}
const a=game();
const enemy={kind:"host",gen:6,units:[{type:"infantry",men:750},{type:"archers",men:100},{type:"cavalry",men:150}],tactics:["line","hammer","shieldwall"]};
B.startBattle(a,{name:"Test",place:"harrowgate",att:"you",enemy,intro:""});
function possible(terrain) {
  const set=new Set();a.pending.terrain=terrain;
  for(let i=1;i<=100;i++){a.rng=1234567*i;for(const t of B.theirLikely(a,a.pending))set.add(t);assert.equal(a.rng,1234567*i)}
  return set;
}
assert(possible("plains").has("rotation"));
assert(possible("plains").has("envelop"));
assert(!possible("forest").has("envelop"));
a.pending.ekind=a.pending.them.kind="clansmen";
assert(possible("ford").has("pass"));
if(process.argv[2]){
  const read=n=>B.load(fs.readFileSync(process.argv[2]+"/"+n+".json","utf8"));
  for(const id of ["siege_storm","siege_night"]){
    const r=read("s1-siege");
    assert(B.act(r,id));
    const l=copy(r);
    P.resolvePending(l,true);B.actions(l);
    assert.equal(B.slotsLeft(l),0);
    assert(!B.act(l,"train_sword"));
    B.endTurn(l);P.resolvePending(l,true);B.actions(l);assert(B.slotsLeft(l)>0);
  }
  const r=read("s1-siege");
  assert(B.act(r,"train_sword"));
  assert(!B.act(r,"siege_storm"));
  for(const name of ["s1-gen2","s1-king"]){
    const r=read(name);assert(B.minor(r));assert(!B.childOdds(r).p);
    assert.equal(copy(r).dyn.kids.length,r.dyn.kids.length);
    const before=B.serialize(r);
    for(const k of B.kids(r))B.bequest(r,k);
    assert.equal(B.serialize(r),before);
  }
}
console.log("Ultimate rule checks passed");

if(process.argv[2]){
  const read=n=>B.load(fs.readFileSync(process.argv[2]+"/"+n+".json","utf8"));
  const f=read("s1-siege");B.act(f,"siege_storm");P.resolvePending(f,true);
  f.turn+=3;f.season=3;
  const k=B.addChild(f,{born:f.turn-16,name:"Brynn"});
  for(const route of ["grain","press"]){
    const t=copy(f),before=B.serialize(t),o=B.sealChoices(t).find(x=>x.key.startsWith(route));
    assert.equal(before,B.serialize(t));assert(o);
    assert(B.decideSeal(t,o.key));assert(!B.decideSeal(t,o.key));
    const r=copy(t);assert(B.onDeath(r,"An old wound"));P.resolvePending(r,true);
    assert(B.minor(r));assert.match(B.charterLine(r,"fellbrook"),route==="press"?/hearing/:/guarantees/);
    console.log(B.charterLine(r,"fellbrook"));
    assert.equal(B.sealChoices(r).some(o=>o.key.startsWith("petition")),route==="press");
    assert(B.decideSeal(r,"tutorregent"));
    r.turn=r.dyn.regent.until-1;B.sealSeason(r);r.turn++;r.hero.age=16;
    assert(B.decideSeal(r,"retain"));assert(!B.decideSeal(r,"retain"));
  }
  for(const change of [r=>r.lord=null,r=>r.liege="garrow",r=>r.lord.name="New lord"]){
    const t=copy(f);change(t.realm.hold.fellbrook);B.sealSeason(t);assert(!B.charterLine(t,"fellbrook"));
  }
}

{
 const f=(id,sex,born,more)=>({id,sex,born,role:"child",...more});
 const daughter=f(1,"f",1),son=f(2,"m",2),elder=f(3,"m",0,{dead:1}),grand=f(4,"f",23,{parent:3});
 assert.equal(B.nextKin([daughter,son]),son);
 assert.equal(B.nextKin([daughter]),daughter);
 assert.equal(B.nextKin([daughter,elder,grand,son]),grand);
 const head={id:0,role:"head"};
 const children=[daughter,elder,son].map(p=>({...p,parent:0}));
 assert.equal(B.nextKin([head,...children,grand]),grand);
 assert.equal(B.nextKin([head,...children,{...grand,dead:1}]),children[2]);
 daughter.role="heir";assert.equal(B.nextKin([daughter,son]),daughter);
}
if(process.argv[2]){
 const read=(n="s1-end")=>B.load(fs.readFileSync(process.argv[2]+"/"+n+".json","utf8"));
 const select=(s,key)=>{const o=B.sealChoices(s).find(o=>o.key.startsWith(key));assert(o,key);assert(!o.why,o.why);assert(B.decideSeal(s,o.key));return o};
 {
  const s=read(),[a,b,c]=B.direct(s);for(const id of [a,b,c]){const r=s.realm.hold[id];r.build.barracks=1;r.levy=500}
  s.gold=137;B.setBarMix(s,50,0);
  B.intakeOrder(s,a,{local:true,cavalry:100,reserve:480,limit:90});
  B.intakeOrder(s,b,{floor:17,target:B.householdMen(s)+60});
  B.intakeOrder(s,c,{pause:true});
  const q=B.barracksInfo(s);assert.equal(q.cost,110);assert.equal(q.next,60);assert.deepEqual(q.got,{archers:20,cavalry:20,infantry:20});
  assert.deepEqual(B.barracksInfo(copy(s)),q);
  s.gold=2;assert.equal(B.barracksInfo(s).next,0);
  s.gold=5000;const home=B.seatOf(s);s.realm.hold[home].pros=85;
  const before=B.buildLimit(s,home);
  assert(B.estate(s,home,"hall"));assert.equal(B.buildLimit(copy(s),home),before+1);
  assert(!B.estate(s,home,"hall"));assert(!B.estate(s,home,"walls"));
  assert(B.estate(s,home,"barracks"));assert(!s.realm.hold[home].intake);
 }
 {
  const s=read();select(s,"roadhandtrue");const watch=s.dark.watch;
  B.sealSeason(s);s.turn++;B.sealSeason(s);assert.equal(s.seals.road.paid,60);
  for(let i=0;i<2;i++){select(s,"approveRoad");s.turn++;B.sealSeason(s)}
  assert.equal(s.dark.watch,watch+120);
  select(s,"aid");assert(!B.sealChoices(s).some(x=>x.key.startsWith("aid")));
 }
 {
  let s=read();select(s,"teach");
  const w=s.court.wall.find(p=>p.apprentice),weapon=w.arms.name;
  const pupil=w.apprentice.id;B.wallFall(s,w,"at the ford");s=copy(s);select(s,"inheritBlade");
  assert.equal(s.companies.find(c=>c.captain?.id===pupil).captain.arms.name,weapon);
  assert(!s.seals.relic);
  select(s,"ruin");const u=s.seals.trip;
  s.turn=u.back-1;B.sealSeason(s);s.turn++;select(s,"tablettrue");assert.equal(s.seals.proof,"public");
 }
 {
  const s=read();const F=B.sf(s);F.iron=4;s.gold=5000;
  const opts={words:"A long road",motif:"moon"};
  B.forgeBlade(s,"Ten Winters",null,"iron","great",opts);
  const key=Object.keys(F.forged).at(-1);assert.equal(F.iron,1);assert.equal(F.forged[key].design.words,opts.words);
  B.renameBlade(s,key,"Eleven Winters");
  const r=copy(s);assert.equal(B.sf(r).forged[key].design.seed,"Ten Winters");
  B.meltBlade(r,key);const after=B.sf(r).iron;assert.equal(after,4);B.meltBlade(r,key);assert.equal(B.sf(r).iron,after);
 }
 for(const temp of ["just","weak","grasping","cruel","mad"]){
  const s=read("s1-siege");B.act(s,"siege_storm");P.resolvePending(s,true);
  const c=s.seals.rights.fellbrook;c.royal=true;
  s.crown.king.temper=temp;s.crown.king.dies=s.turn+30;s.realm.houses[s.crown.house].war=0;
  if(temp==="just"){
    const t=copy(s);select(t,"writ");
    const late=copy(t);late.turn+=3;B.sealSeason(late);
    assert(!late.seals.rights.fellbrook.writ);assert(B.oathAttention(late));
    B.royalService(t,{kind:"pass",deed:true});assert(!B.oathAttention(t));
  }
  const yes=copy(s);select(yes,"loyal");assert(!B.oathAttention(yes));
  const no=copy(s);select(no,"refuse");assert(B.oathAttention(no));
  s.crown.king.dies=s.turn+1;assert(!B.sealChoices(s).some(o=>o.key.startsWith("loyal")));
 }
 console.log("Estate, regency, road, pupil, expedition, forge and crown checks passed");
}

{
  const z=require("node:zlib"),dir=require("node:path").join(__dirname,"..","saves");
  const saves=fs.readdirSync(dir).filter(f=>f.endsWith(".json.gz"));
  for(const f of saves){
    const t=B.load(z.gunzipSync(fs.readFileSync(dir+"/"+f)).toString());
    const once=B.serialize(t),again=B.load(once);
    B.sealChoices(again);
    assert(B.serialize(again)===once,"Repeated migration or inspection changed "+f);
  }
  console.log(saves.length+" archived saves stable after a second load and seal preview");
}
{
  const t=game(), grant=B.start(t).grant;
  t.title=4;t.realm.hold[grant].liege="garrow";
  assert.equal(copy(t).realm.hold[grant].liege,"garrow");
  const c=t.companies[0];
  if(c){
    c.type="warwolves";c.captain=null;c.lts=[];c.raise=0;
    const before=t.nextCap;const again=copy(t);
    assert.equal(before,again.nextCap);
  }
}

// Isolate one claimant to exercise the result, independent of the war roll.
{
  const t=game(), K=t.crown, F=t.realm.houses.aurel.fam;
  const heir=F.find(p=>p.role==="heir");
  heir.sex="f";heir.name="Agnes Aurel";
  K.vacant=1;K.house="aurel";
  B.startSuccession(t);
  assert.equal(K.succ.claims.heir.name,"Agnes Aurel");
  K.succ.claims={heir:K.succ.claims.heir};K.succ.left=1;
  B.crownSeason(t);
  assert.equal(K.king.name,"Queen Agnes Aurel");
  assert.equal(heir.role,"head");
  assert.equal(F.filter(p=>!p.dead&&p.role==="head").length,1);
}
if(process.argv[2]){
  const t=B.load(fs.readFileSync(process.argv[2]+"/s2-tide1.json","utf8"));
  const answer=(s,id,i)=>{
    B._.openEvent(s,id);assert(s.pending.choices.some(x=>x.i===i&&x.ok));
    B.choose(s,i);B.eventContinue(s);
  };
  answer(t,"saviour_crown",1);
  assert.equal(t.title,5);assert.equal(t.seals.compact,"aurel");
  t.dark.come=1;t.dark.broken=0;t.dark.lost=0;
  const convoy=s=>B.decideSeal(s,"aid"+s.dark.tide);
  assert(convoy(t));assert.equal(t.seals.aid.deposit,0);
  t.dark.broken=1;answer(t,"gloam_broken",0);
  for(const credit of [true,false]){
    const s=copy(t);assert(B.decideSeal(s,"aidDue"+credit));
    s.dark.come=1;s.dark.broken=0;s.dark.lost=0;s.dark.tide++;
    s.realm.houses.aurel.weary=0;
    const start=s.food;
    assert(convoy(s));assert.equal(s.food-start,credit?400:300);
    assert(!s.seals.carters);
  }
  console.log("Named queen and both convoy histories passed");
}
