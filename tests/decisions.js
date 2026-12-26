// Small, deterministic checks for household consequences.
const assert = require("node:assert/strict");
const B = require("../engine");
const s = B.newGame({seed:702,background:"acolyte",name:"Aster",start:"kess"});
const guard = (id,name,sword) => ({ id,name,sword,post:"yard",postSet:1,bond:97,con:"honourable" });
const a = guard(1,"Rill",4), b = guard(2,"Will",3), c = guard(3,"Finn",3);
s.court.wall = [c,b,a];
b.spx = 166;
s.report = [];
assert.equal(B.pillarLessons(s)[0].teacher,a);
a.held = true;
assert.equal(B.pillarLessons(s)[0].teacher,undefined);
a.held = false;
a.away = true;
assert.equal(B.pillarLessons(s)[0].points,8);
a.away = false;
B.drillPillars(s);
assert.deepEqual([b.sword,b.spx,c.spx],[4,0,8]);
assert.match(a.deeds[0],/Will/);
assert.match(b.deeds[0],/Rill/);
assert.equal(B.pillarLessons(s).length,1);
s.gold = 2000;
const H = B.household(s).find(h=>h.p===b);
assert.equal(B.kitWarmth(s,H).after,100);
B.kitGift(s,H.ref,"armour");
assert.equal(b.bond,100);
assert.equal(B.kitWarmth(s,H).wait,4);
s.turn += 4;
assert.equal(B.kitWarmth(s,H).wait,0);
const p = s.intr.spouse = {name:"Mae",bond:90,traits:["cold"],house:"aurel"};
s.realm.houses.aurel.op = 98;
const e = B.jewelEffect(s,{bond:15,house:5});
assert.deepEqual(e,{bond:98,house:2});
B.spouseGift(s,"fine");
assert.equal(p.bond,e.bond);
assert.equal(s.realm.houses.aurel.op,100);
const gold = s.gold;
B.spouseGift(s,"fine");
assert.equal(s.gold,gold);
console.log("Yard instruction, Book entries, kit and household gifts passed");
// Reciprocal release. Neither a ransom payout nor the favour for a free release.
s.pending=null;s.title=4;
const house=Object.keys(s.realm.houses).find(h=>B.houseHoldings(s,h).length);
const other=Object.keys(s.realm.houses).find(h=>h!==house);
assert(B.takeCaptive(s,{kind:"wall",id:b.id,house}));
const cid=b.held;
B.addPrisoner(s,{name:"Ser Alder",house:other,val:150});
assert.equal(B.exchangeOffers(s,cid).length,0);
B.addPrisoner(s,{name:"Dame Kit",house,val:110});
const prisoner=s.court.prisoners.at(-1);
s.tbcAsk={pid:prisoner.id};
assert.equal(B.exchangeOffers(s,cid).length,0);
s.tbcAsk=null;
const quote=B.exchangeOffers(s,cid)[0];
assert.equal(quote.cost,B.ransomCost(s,s.held.find(c=>c.id===cid))-110);
s.gold=quote.cost-1;
assert(!B.exchangeCaptive(s,cid,prisoner.id));
assert.equal(b.held,cid);
s.gold++;
const favours=s.dep?.st?.favours;
assert.match(B.exchangeCaptive(s,cid,prisoner.id),/white flag/);
assert(!b.held && !b.away);
assert.equal(s.gold,0);
assert.equal(s.dep?.st?.favours,favours);
assert(!s.court.prisoners.includes(prisoner));
assert(!B.exchangeCaptive(s,cid,prisoner.id));
assert(B.takeCaptive(s,{kind:"wall",id:a.id,house}));
B.addPrisoner(s,{name:"Dame Jane",house,val:9999});
assert(B.exchangeCaptive(s,a.held,s.court.prisoners.at(-1).id));
assert.equal(s.gold,0);
console.log("Prisoner exchange, trial, shortfall and duplicate checks passed");
// A trial must also resolve the head's entry in the family record.
const verdicts=new Set();
for(let seed=0;seed<16 && verdicts.size<2;seed++){
  const v=JSON.parse(JSON.stringify(s)), W=v.realm.houses[house];
  W.op=-60;
  const head={name:"Lady Mere",fate:"cells",dead:0};
  (W.fam ||= []).push(head);
  B.addPrisoner(v,{kind:"head",name:head.name,house});
  const pid=v.court.prisoners.at(-1).id;
  v.gold=5000;
  B.callTrial(v,{kind:"prisoner",pid,pname:head.name,pkind:"head"});
  const hire=v.pending.choices.at(-1);
  assert.match(hire.hint,/63% to win/);
  assert.match(v.pending.text,/15%/);
  v.rng=seed;
  B.choose(v,hire.i);
  assert(!v.court.prisoners.some(x=>x.id===pid));
  assert.equal(head.fate,head.dead?"dead":"free");
  assert.equal(W.op,head.dead?-60:-50);
  verdicts.add(head.fate);
}
assert.equal(verdicts.size,2);
console.log("Both verdicts reconciled with family and relations");

// Talks belong to this war and this exchange, even across a reload.
assert(!s.realm.houses[house].whiteFlag);
const reload=t=>B.load(B.serialize(t));
const war=reload(s);
war.gold=5000;
war.realm.houses[house].war=war.realm.houses[other].war=1;
function swap(t,id,name){
  assert(B.takeCaptive(t,{kind:"wall",id,house}));
  const n=B.wallById(t,id).held;
  B.addPrisoner(t,{name,house,val:9999});
  assert(B.exchangeCaptive(t,n,t.court.prisoners.at(-1).id));
  return n;
}
const flag=swap(war,a.id,"Lady Green");
assert(B.takeCaptive(war,{kind:"spouse",house}));
B.addPrisoner(war,{name:"Ser Grey",house,val:800});
const [one,two,both]=Object.keys(war.realm.hold);
war.realm.threats=[{id:one,house},{id:two,house:other},{id:both,house},{id:both,house:other}];
war.realm.campaigns=[one,two,both].map(id=>({target:{kind:"threat",id},stage:"march"}));
const terms=reload(war);
const price=B.whitePeace(terms,house).cost;
function refuse(t,ref=flag){
  const before=B.serialize(t);
  assert.equal(B.peaceTerm(t,house,"white",ref),"");
  assert(B.serialize(t)===before);
}
refuse(terms,flag+1);
refuse({...terms,gold:price-1});
refuse({...terms,turn:terms.turn+4});
refuse({...terms,tbcAsk:{pid:1}});
refuse({...terms,tbc:{pid:1}});
const second=reload(terms);
swap(second,b.id,"Lady Gold");
refuse(second);
const bent=reload(terms);
B.swearFealty(bent,house);
bent.realm.houses[house].war=1;
assert(!B.whitePeace(bent,house),"An old exchange survived fealty");
const treaty=reload(terms);
treaty.turn+=3;
const at=B.whitePeace(treaty,house).a.at;
treaty.siege={target:at,levies:[],seasons:1};
const initial=treaty.gold;
assert.match(B.peaceTerm(treaty,house,"white",String(flag)),/2 more freed/);
assert.equal(treaty.gold,initial-price);
assert.equal(treaty.dep?.st?.favours,favours);
assert.equal(treaty.realm.houses[house].truce,treaty.turn+12);
assert(!treaty.intr.spouse.held && !treaty.siege);
assert.deepEqual(treaty.court.prisoners.map(p=>p.name),["Ser Alder"]);
assert.deepEqual(treaty.realm.campaigns.map(c=>c.target.id),[two,both]);
assert(treaty.realm.houses[other].war);
refuse(treaty);
const empty=reload(war);
empty.realm.houses[house].weary=100;
empty.held=[]; empty.court.prisoners=[];
assert.equal(B.whitePeace(empty,house).cost,60);
assert.doesNotMatch(B.peaceTerm(empty,house,"white",flag),/0 more freed/);
console.log("White flag, two wars, shared relief, truce and reload passed");
const family=reload(terms);
const child=(id,age,props={})=>({id,born:family.turn-4*age,alive:1,name:"Ash"+id,sex:"f",...props});
Object.assign(family.dyn,{heir:41,kids:[child(41,20),child(42,15),child(43,18),child(49,17),
  child(44,17,{held:1}),child(45,14,{betrothed:1}),child(46,19,{ward:house})],
  sibs:[child(47,20,{sib:1,landed:1}),child(48,18,{sib:1,sex:"m",way:"out"})]});
assert.deepEqual(B.peaceHostages(family).map(k=>k.id),[42]);
assert.deepEqual(B.peaceWeds(family).map(k=>k.id),[43,48]);
for(const [kind,id] of [["wed",42],["wed",44],["wed",49],["hostage",45],["wed",46],["wed",47],["wed",999]]){
  const before=B.serialize(family);
  assert(!B.peaceTerm(family,house,kind,id));
  assert(B.serialize(family)===before);
}
for(const [kind,id] of [["wed",43],["wed",48],["hostage",42]]){
  const t=reload(family), gold=t.gold;
  assert(B.peaceTerm(t,house,kind,id));
  assert(!t.realm.houses[house].war);
  assert.equal(t.gold,gold);
  const k=B.kidById(t,id)||B.sibById(t,id);
  assert.equal(id===42?k.ward:id===43?k.wedHouse:k.spouse.house,house);
}
const extinct=reload(terms);
for(const id of B.houseHoldings(extinct,house)) extinct.realm.hold[id].liege=other;
assert(!B.whitePeace(extinct,house));
B.settleWars(extinct);
assert(!extinct.realm.houses[house].whiteFlag);
const royal=reload(terms);
royal.realm.houses[house].op=30;
B.becomeKing(royal,true);
assert(!royal.realm.houses[house].whiteFlag);
console.log("Kin eligibility, marriage, hostage, royal peace and defeated house passed");
for(const v of [reload(terms),extinct]){
  if(v!==extinct) v.intr.spouse.dead=1;
  const n=v.held[0].id, before=B.serialize(v);
  assert(!B.ransom(v,n));
  assert(!B.exchangeOffers(v,n).length);
  assert(!B.missionTargets(v,"rescue").some(t=>t.key==="h:"+house+":"+n));
  assert(B.serialize(v)===before);
}
const paid=reload(terms), rescue=B.missionTargets(paid,"rescue")[0];
const ransom=B.ransomCost(paid,paid.held[0]), money=paid.gold;
assert(B.ransom(paid,paid.held[0].id));
assert(!B.missionTargets(paid,"rescue").some(t=>t.key===rescue.key));
assert.match(B.missionEffect(paid,{type:"rescue",key:rescue.key},house,"Kit"),/empty/);
assert.equal(paid.gold,money-ransom);
// A first appointment is an honour, not an infinite source of bond.
const posts=reload(s);
const [first,next,young]=posts.court.wall;
first.keeper=1;first.bond=next.bond=50;
assert(!B.makeKeeper(posts,999));
assert.equal(B.keeperOf(posts),first);
B.makeKeeper(posts,next.id);
assert.equal(next.bond,65);
B.makeKeeper(posts,first.id);
B.makeKeeper(posts,next.id);
assert.equal(next.bond,62);
assert.equal(first.bond,44);
const retired=reload(posts);
assert(B.release(retired,next.id));
assert(!B.keeperOf(retired));
for(const field of ["held","away","ledBy"]){
  const t=reload(posts), w=B.wallById(t,first.id);
  if(field==="ledBy")t.ledBy={["pillar:"+w.id]:t.turn};
  else w[field]=1;
  assert.equal(B.postOf(t,w),"away");
  assert(!B.setPost(t,w.id,"auto"));
  assert(!B.release(t,w.id));
  assert(!B.makeKeeper(t,w.id));
  assert(!B.trialChamps(t).some(c=>c.key==="wall:"+w.id));
}
first.sword=7;next.sword=6;young.sword=2;
assert.equal(B.pillarLessons(posts)[0].teacher,first);
assert.equal(B.pillarLessons(posts).length,1);
console.log("First Pillar, away orders and high-rank instruction passed");
function trialFixture(){
  const v=reload(s);
  v.court.wall=[{...guard(12,"Nell",2),skill:3,keeper:1}];
  v.gold=5000;
  B.addPrisoner(v,{name:"Sir Moss",house,val:150});
  const prisoner=v.court.prisoners.at(-1);
  B.callTrial(v,{kind:"prisoner",stakes:"death",pid:prisoner.id,pname:prisoner.name,pkind:prisoner.kind});
  return reload(v);
}
const missing=trialFixture(), choice=missing.pending.choices.find(x=>x.t==="Nell");
missing.court.wall[0].away=1;
B.choose(missing,choice.i);
assert.equal(missing.gold,5000,"A missing champion was silently replaced by a hire");
assert(missing.tbc && !missing.pending.choices.some(x=>x.t==="Nell"));
const lost=trialFixture();
for(let seed=0;seed<50;seed++){
  const v=structuredClone(lost);
  v.rng=seed;
  B.choose(v,choice.i);
  if(!v.court.wall.length){
    assert(v.dep.fell.includes(12));
    assert(v.court.book.find(x=>x.id===12).end.died);
    assert(!B.keeperOf(v));
    break;
  }
  assert(seed<49,"No champion death exercised");
}
const names=reload(s);
const line=names.realm.houses[house].fam=[{name:"Ash",born:100,fate:"cells"},{name:"Ash",born:126,fate:"cells"}];
B.recordHeadFate(names,{name:"Lord Ash",kind:"head",house,headBorn:126},"execute");
assert.deepEqual(line.map(h=>h.fate),["cells","dead"]);
console.log("Stale trial, First Pillar death and namesakes passed");
const refused=reload(s);
B.addPrisoner(refused,{name:"Lord Ash",kind:"head",house,headBorn:126});
const captive=refused.court.prisoners.at(-1);
refused.realm.houses[house].fam=[{name:"Ash",born:100,fate:"cells"},{name:"Ash",born:126,fate:"cells"}];
refused.tbcAsk={pid:captive.id,pname:captive.name,pkind:"head"};
B._.openEvent(refused,"tbc_demand");
B.choose(refused,2);
assert(!refused.court.prisoners.includes(captive));
assert.deepEqual(refused.realm.houses[house].fam.map(h=>h.fate),["cells","dead"]);
