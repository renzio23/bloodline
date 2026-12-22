/* Run standalone or pass a directory of archived campaign copies. */
const assert = require("node:assert/strict"), fs = require("fs");
const B = require("../engine"), P = require("../tools/play");
const clone = s => JSON.parse(JSON.stringify(s));
function check(s, id, key, grant) {
  const before = B.serialize(s), t = B.landTerms(s,id,key,grant);
  assert(B.serialize(s) === before, "Preview changed save for " + key);
  assert(t,key);
  const actual = clone(s);
  if (grant) B.grantLand(actual,id,key);
  else B.fallChoose(actual,key);
  const I = B.realmIncome(actual), r = actual.realm.hold[id];
  assert.deepEqual(t.after,{
    net:I.gold-I.wages-B.upkeep(actual), food:I.food, muster:B.musterRoom(actual),
    local:r.levy, opinion:r.lord?.op, sworn:B.sworn(actual).length,
    seats:B.provincesHeld(actual).length
  },key);
  return t;
}
const s=B.newGame({seed:702,background:"acolyte",name:"Aster",start:"kess"});
P.resolvePending(s,true);
s.title=4;
const [id,seat,proud]=Object.keys(s.realm.hold).filter(id=>id!=="kingsreach" && s.realm.hold[id].lord);
for (const k of [id,seat,proud]) s.realm.hold[k].liege="you";
s.realm.hold[id].lord=s.realm.hold[seat].lord=null;
Object.assign(s.realm.hold[proud].lord,{traits:["proud"],op:26});
const t=check(s,id,"stranger",true);
assert.equal(t.after.local,Math.floor(t.before.local/2));
assert(t.lostDues.includes(B._.C.HOLDINGS[proud].name));
assert.equal(B.landTerms(s,id,"missing",true),null);
assert.equal(B.landTerms(s,id,"hold"),null);
if (process.argv[2]) {
  const load=f=>B.load(fs.readFileSync(process.argv[2]+"/"+f+".json","utf8"));
  const k=load("s1-end");
  const grantees=B.grantees(k);
  for (const g of grantees) check(k,"ashford",g.id,true);
  const lord=load("s1-siege");
  let fall;
  const old=B.fallChoose;
  try {
    B.fallChoose=(state,choice)=>{fall=clone(state);return old(state,choice)};
    B.act(lord,"siege_storm");P.resolvePending(lord,true);
  } finally { B.fallChoose=old; }
  assert(fall);
  const terms=B.fallChoices(fall).filter(c=>!c.no);
  for (const c of terms) check(fall,fall.pending.id,c.id,false);
  for (const [nature,key,keeps] of [["refuse","hold",true],["true","hold",false],["true","oath",true],["refuse","execute",false]]) {
    const state=clone(fall), target=state.pending.id;
    state.realm.hold[target].lord.oathN=nature;
    state.terms={kept:0,broke:0};
    state.pendingTerms={kind:"generous",id:target};
    const options=B.fallChoices(state);
    assert.match(options.find(c=>c.id===key).desc,keeps?/Keeps your word/:/Breaks your word/);
    if(nature==="refuse") assert.equal(B.landTerms(state,target,"oath"),null);
    check(state,target,key,false);
    B.fallChoose(state,key);
    assert.deepEqual(state.terms,{kept:+keeps,broke:+!keeps});
    assert.equal(state.pendingTerms,null);
  }
  const camp=load("s1-siege");
  B.siegeInfo(camp);
  for(const trait of ["sea","crowded","river"]) {
    const target=Object.keys(camp.realm.hold).find(k=>B.keepTrait(k)===trait);
    assert(target);
    Object.assign(camp.siege,{target,food:3,est:[2,6],seasons:1});
    camp.siege.kn.food=1;
    const w=B.siegeOutlook(camp);
    assert.equal(w.starve[0],Math.ceil(3/B.siegeDrain(camp,camp.siege)));
    assert.equal(parseInt(B.siegeInfo(camp).foodTxt,10),w.starve[0]);
  }
  camp.siege.levies=[{men:200}];
  camp.season=3;
  const cost=B.campSupply(camp);
  assert.equal(cost.need,Math.ceil(24*B.haulMult(camp)));
  assert.equal(cost.menLost,camp.companies.concat(camp.siege.levies).reduce((n,c)=>n+Math.ceil(c.men*35/1000),0));
  console.log("Oaths, supply and terrain checks passed");
  console.log(grantees.length,"candidates and",terms.length,"settlements matched");
}
console.log("Land previews passed");
// Every building under current laws. No mutations while pricing the works.
const estate=clone(s), site=estate.realm.hold[id];
estate.gold=5000;estate.food=500;
site.build={};site.walls=1;
const snapshot=B.serialize(estate);
for (const k of Object.keys(B._.C.BUILDINGS)) {
  const d=B.worksYield(estate,id,k), copy=clone(estate), x=copy.realm.hold[id];
  if(k==="walls") x.walls++; else x.build[k]=1;
  const income=B.realmIncome(copy), base=B.landYield(estate);
  assert.equal(d.gold,income.gold-income.wages-B.upkeep(copy)-base.net,k);
  assert.equal(d.food,income.food-base.food,k);
  if(k!=="walls")assert.deepEqual(B.worksYield(copy,id,k),d);
}
assert(B.serialize(estate)===snapshot);
site.scar=.3;site.pros=70;
estate.realm.threats=[{id}];
assert.equal(B.repairOffers(estate,id).length,0);
estate.realm.threats=[];
for(const order of B.repairOffers(estate,id)) {
  const a=clone(estate),old=B.landYield(a);
  assert.equal(order.wait,10);
  assert(B.restoreSite(a,id,order.k));
  assert.equal(a[order.resource],estate[order.resource]-order.cost);
  assert.equal(B.landYield(a).net-old.net,order.gain);
  assert.equal(a.realm.hold[id].pros,order.k==="masons"?70:75);
  assert(!B.restoreSite(a,id,order.k));
  assert.equal(B.load(B.serialize(a)).realm.hold[id].restoration.method,order.k);
}
estate.gold=estate.food=0;
assert(!B.restoreSite(estate,id,"neighbours"));
assert(!B.restoreSite(estate,id,"masons"));
assert.equal(site.scar,.3);
console.log("Construction, recovery and reload checks passed");
// A stale construction order must not spend in a lost or granted keep.
const orderState=clone(estate), place=orderState.realm.hold[id];
orderState.gold=3000;
orderState.food=1000;
place.pros=99.75;
const party=B.repairOffers(orderState,id).find(x=>x.k==="neighbours");
assert.equal(party.pros,.25);
const project=B.buildOptions(orderState,id).find(o=>o.ok);
for(const change of [{liege:"aurel"},{liege:"you",lord:{name:"Ed"}}]){
  Object.assign(place,change);
  const before=B.serialize(orderState);
  assert(!B.restoreSite(orderState,id,"neighbours"));
  assert(!B.build(orderState,id,project.id));
  assert(B.serialize(orderState)===before);
}
place.lord=null;
assert(B.restoreSite(orderState,id,"neighbours"));
assert.equal(place.pros,100);
assert.equal(orderState.food,1000-party.cost);
assert(B.build(orderState,id,project.id));
assert.equal(orderState.gold,3000-project.cost);
place.walls=3;
assert(!B.buildOptions(orderState,id).find(o=>o.id==="walls").ok);
console.log("Lost and regained keeps, fractional prosperity and wall limit passed");
