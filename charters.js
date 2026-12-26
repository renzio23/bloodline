/* The seal follows the office. Personal testimony follows only the signatory.
   Optional decisions use the same fresh eligibility check in the UI and in play. */
(function(root){
"use strict";
const B=root.BL || require("./engine.js"), {C,clamp,chron,say}=B._;
const keep=id=>C.HOLDINGS[id].name, house=id=>C.HOUSES[id]?.name || "the crown";
const book=s=>s.seals ||= {rights:{}, history:[]};
const sign=(s,line)=>{
  const log=book(s).history;
  log.unshift({date:B.date(s),name:s.hero.name,line});
  log.length=Math.min(12,log.length);
  chron(s,line,true);
  return line;
};
const opinion=(lord,n)=>{lord.op=clamp(lord.op+n,0,100)};
const live=(s,id)=>s.realm?.hold[id]?.liege==="you" && s.realm.hold[id].lord;
const rights=s=>Object.values(s.seals?.rights||{}).filter(c=>live(s,c.id)?.seal===c.mark&&live(s,c.id).name===c.lord);
B.charterLine=(s,id)=>{
  const c=s.seals?.rights[id];
  if(!c || live(s,id)?.seal!==c.mark||live(s,id).name!==c.lord)return "";
  return `${c.date} · ${c.lord} to ${c.maker}. ${c.terms}. ${[c.reply,c.verdict].filter(Boolean).join(" ") || (s.turn-c.at<=20?"Winter relief may be claimed.":"Service confirmed.")}${c.witness?" Witnessed by "+c.witness+".":""}`;
};
const fall=B.fallChoose;
B.fallChoose=function(s,choice){
  const p=s.pending, id=p?.id, from=p?.from;
  const transferred=choice==="kneel"&&from?B.houseHoldings(s,from):[id];
  const out=fall.apply(this,arguments);
  const L=live(s,id);
  if(p?.type!=="fall" || s.pending===p || !L || !["kneel","oath","oathblade"].includes(choice))return out;
  const b=book(s), mark=`${s.turn}-${id}-${b.seq=(b.seq||0)+1}`;
  L.seal=mark;
  const c=b.rights[id]={id,mark,from,transferred,at:s.turn,date:B.date(s),maker:s.hero.name,lord:L.name,
    royal:from===s.crown?.house, great:choice==="kneel", forced:choice==="oathblade",
    witness:p.witness || null, terms:choice==="oathblade"?"Service at sword point":"Service in return for winter relief"};
  say(s,sign(s,`${L.name} sealed the charter of ${keep(id)}. ${c.terms}.`));
  return out;
};
B.sealedTransfer=(s,id,h)=>rights(s).some(c=>c.from===h&&s.turn-c.at<=1&&c.transferred?.includes(id));
B.oathAttention=s=>{
  const c=rights(s).filter(x=>!x.confirmed && !x.inherited && s.turn-x.at<20 && (x.royal||x.great));
  if(!c.length)return null;
  const credit=s.seals?.service&&s.seals.service.h===s.crown?.house&&s.turn-s.seals.service.at<8?4:0;
  const score=Math.max(0,Math.min(14,c.reduce((sum,x)=>sum+(x.great?9:5),0))-credit);
  return [`${c[0].lord}${c.length>1?" and "+(c.length-1)+" more":""} now answer${c.length===1?"s":""} your seal${credit?" · recent service −4":""}`,score];
};
const old=B.onSucceed;
B.onSucceed=function(s,lines){
  if(old)old.apply(this,arguments);
  const b=s.seals;
  const last=s.dyn.rulers.at(-2);
  if(last){
    const deed=s.chronicle.slice().reverse().find(e=>e.big&&e.n>=last.from&&e.n<last.to);
    last.legacy=[deed?.t,s.dyn.dowager?"The household of "+s.dyn.dowager.name:null].filter(Boolean);
  }
  if(!b)return;
  delete b.regency;
  const keeper=rights(s).filter(c=>!c.inherited).sort((a,b)=>Number(!!b.broken)-Number(!!a.broken)||Number(!!b.reply)-Number(!!a.reply))[0];
  for(const c of rights(s)){
    if(c.inherited)continue;
    delete c.writ;
    c.inherited=s.hero.name;
    const L=live(s,c.id);
    const text=c.broken?"demands a hearing for the grain taken":c.reply?"guarantees the succession":"renews the oath";
    opinion(L,c.broken?-8:c.reply?12:3);
    c.verdict=`${L.name} ${text} under ${s.hero.name}.`;
    if(c===keeper)lines.push(sign(s,c.verdict));
  }
  if(last&&keeper)last.legacy.push(keeper.verdict);
  b.last=keeper?.verdict;
  delete b.mentor;
};
const options=[];
B.sealProviders=options;
B.sealChoices=function(s){
  if(s.dead || s.pending || !s.realm)return [];
  const list=[];
  function offer(key,group,title,detail,blocked,act){
    list.push({key,group,title,detail,why:blocked||"",act});
  }
  for(const provider of options)provider(s,offer);
  // Expiring hearings precede unbounded commissions, whatever the provider order.
  const rank=o=>/^(petition|grain|spare|hire|press|tutor|gift|retain|audit|dismiss)/.test(o.key)?0:
    /^(sanctuary|noshelter|restored|keys|street|swing:|aidDue|homecoming|homelevy)/.test(o.key)?1:
    /^(ruin|teach|road|colours|table:|endow|release|store)/.test(o.key)?3:2;
  return list.sort((a,b)=>rank(a)-rank(b));
};
B.decideSeal=function(s,key){
  const choice=B.sealChoices(s).find(x=>x.key===key);
  if(!choice||choice.why)return "";
  return sign(s,choice.act());
};
options.push((s,offer)=>{
  for(const c of rights(s)){
    const r=s.realm.hold[c.id], L=r.lord;
    if(c.broken && c.inherited && !c.settled){
      for(const pay of [true,false])offer("petition"+pay+c.mark,`The heir’s first hearing · ${keep(c.id)}. “${c.maker} took the grain we had put by. Here is the seal.”`,pay?"Repay "+L.name:"Uphold the old order",
        pay?"120 gold · restore 16 opinion":"Keep the levy precedent · +3 infamy",pay&&s.gold<120?"Need 120 gold":"",()=>{
          c.settled=true;
          if(s.seals.last===c.verdict)delete s.seals.last;
          if(pay){s.gold-=120;opinion(L,16)}else s.infamy+=3;
          return c.verdict=`${s.hero.name} ${pay?"paid restitution at":"upheld the seizure at"} ${keep(c.id)}.`;
        });
    }
    if(c.inherited||c.reply||s.seals.lastWinter===s.turn||s.season!==3||s.turn<=c.at||s.turn-c.at>20||B.inField(s,c.id)||r.levy<25)continue;
    const n=Math.min(50,Math.floor(r.levy/2)),grain=2*n;
    if(!r.trouble && (r.pros??50)>=80 && r.levy>=C.HOLDINGS[c.id].levy)continue;
    const group=`Winter at ${keep(c.id)} · ${L.name} asks to keep ${n} hands at the mills`;
    function answer(id,title,detail,why,fn){
      offer(id+c.mark,group,title,detail,why,()=>{
        s.seals.lastWinter=s.turn;const line=fn();
        c.reply=`${L.name} ${line} in ${B.date(s)}.`;
        return c.reply;
      });
    }
    answer("spare","Send the levy home",`${n} out of muster · prosperity +8 · trust +10`,"",()=>{
      r.levy-=n;r.pros=clamp((r.pros??50)+8,0,100);opinion(L,10);return "kept the millers home by your leave";
    });
    answer("grain","Open your stores",`${grain} food · keep the levy · trust +14`,s.food<grain?"Short of grain":"",()=>{
      s.food-=grain;opinion(L,14);return "received grain under the charter";
    });
    answer("hire","Pay for hired hands",`${n*4} gold · keep the levy · trust +8`,s.gold<n*4?"Short of gold":"",()=>{
      s.gold-=n*4;opinion(L,8);return "hired hands on your silver";
    });
    answer("press",c.forced?"Invoke the sword oath":"Break the promise",`Take ${n} food · trust −18 · prosperity −10 · a debt for your heir`,"",()=>{
      s.food+=n;r.pros=Math.max(0,(r.pros??50)-10);opinion(L,-18);c.broken=true;return "delivered the millers’ grain under protest";
    });
    break;
  }
});
B.royalService=(s,c)=>{
  if(!s.crown||s.title>=6||!c.deed||!(c.kind==="pass"||c.kind==="skirmish"&&s.realm.liege===s.crown.house))return;
  book(s).service={h:s.crown.house,at:s.turn};
  const pledge=rights(s).find(x=>x.writ);
  if(pledge&&validWrit(s,pledge.writ)){
    delete pledge.writ;pledge.confirmed=true;
    const W=s.realm.houses[s.crown.house];
    W.op=clamp(W.op+10,-100,100);
    return sign(s,`${s.crown.king.name} honoured your field service. ${pledge.lord} now answers to you by royal leave.`);
  }
  if(B.oathAttention(s))return "Your service eases concern about new oaths for two years.";
};
const validWrit=(s,w)=>s.title<6&&s.turn<w.until&&!s.crown?.vacant&&s.crown?.house===w.house&&
  s.crown.king?.name===w.king&&!s.realm.houses[w.house]?.war;
const letters={
  just:["The King asks for a sealed guarantee.",0,8],
  weak:["The King needs your name behind his.",0,12],
  grasping:["The crown sets a price on its consent.",180,5],
  cruel:["The King has invited your rivals to court.",100,3],
  mad:["The King calls your new seals a second throne.",240,2]
};
options.push((s,offer)=>{
  const pending=rights(s).find(x=>x.writ);
  if(pending&&validWrit(s,pending.writ)){
    offer("rescind"+pending.mark,`${pending.lord} · ${pending.writ.until-s.turn} season${pending.writ.until-s.turn===1?"":"s"} to earn confirmation`,
      "Withdraw your pledge","Win a pass contract or a royal liege’s skirmish for +10 favor. Withdrawal or expiry costs 6 favor.","",()=>{
        const W=s.realm.houses[pending.writ.house];W.op=clamp(W.op-6,-100,100);
        delete pending.writ;return "Your herald returned the blank charter.";
      });
  }
  const c=rights(s).find(x=>!x.inherited&&!x.confirmed&&!x.answered&&(x.royal||x.great)&&s.turn-x.at<20);
  if(!c||!s.crown)return;
  const L=live(s,c.id), K=s.crown, W=s.realm.houses[K.house];
  if(s.title>=6){
    offer("confirm"+c.mark,"Royal judgment","Confirm "+L.name,"Recognize local rights · +12 opinion","",()=>{
      c.confirmed=true;opinion(L,12);return `The crown confirmed the rights of ${keep(c.id)}.`;
    });
    offer("fine"+c.mark,"Royal judgment","Impose a relief fee","80 gold · −12 opinion","",()=>{
      c.confirmed=true;opinion(L,-12);s.gold+=80;return `${L.name} paid for a new seal.`;
    });
    return;
  }
  if(!W||!B.keyeOn(s)||W.war||K.vacant||!K.king||B.kingPower(s).weak)return;
  const [letter,cost,credit]=letters[K.king.temper]||letters.just;
  const title=letter+" · "+L.name;
  offer("loyal"+c.mark,title,"Ask royal confirmation",`${cost?cost+" gold · ":""}royal favor +${credit} · end the dispute`,s.gold<cost?"Short of gold":"",()=>{
    s.gold-=cost;W.op=clamp(W.op+credit,-100,100);c.confirmed=true;
    return `${K.king.name} confirmed ${L.name} in your service.`;
  });
  if(!pending&&["just","weak","grasping"].includes(K.king.temper)){
    offer("writ"+c.mark,title,"Earn consent in the field",
      "Four seasons including this one to win a pass contract or a skirmish for your royal liege · +10 favor and consent, or −6 on failure. Ends if the ruler changes.","",()=>{
        c.answered=true;c.writ={house:K.house,king:K.king.name,until:s.turn+4};
        return `${K.king.name} left the charter blank. Bring back a field seal for ${L.name}.`;
      });
  }
  offer("refuse"+c.mark,title,"Keep an independent court","Your lord +8 · royal favor −12 · the King still watches","",()=>{
    c.answered=true;opinion(L,8);W.op=clamp(W.op-12,-100,100);return `${L.name} brought appeals to you over the crown's objections.`;
  });
});
const seat=(s,k)=>s.court?.seats?.[k];
options.push((s,offer)=>{
  const d=s.dyn, b=s.seals;
  if(B.minor(s)&&!b?.mentor){
    for(const k of ["marshal","hand","treasurer","scholar","regent"]){
      const person=k==="regent"?{name:d.regent?.who||"the council"}:seat(s,k);
      if(!person||person.away||person.held)continue;
      const stat=k==="marshal"?"might":k==="scholar"?"will":k==="treasurer"?"cunning":"presence";
      offer("tutor"+k,"Lessons under the regency",person.name,`Learn ${stat} · one private apprenticeship`,"",()=>{
        book(s).mentor={name:person.name,stat};s.hero.stats[stat]=Math.max(s.hero.stats[stat],Math.min(20,s.hero.stats[stat]+1));
        if(person.op!=null)opinion(person,6);
        return `${person.name} taught ${s.hero.name} the duties of rule.`;
      });
    }
  }
  if(b?.regency){
    const a=b.regency;
    for(const [id,label,detail] of [["gift","Reward the service","100 gold · 10 renown"],["retain","Keep as adviser","Learn from the old court · +12 generalship XP"],["audit","Examine the accounts",a.mandate?.paid?"Guild match · "+Math.min(40,Math.floor(a.mandate.paid/4))+" gold":"+4 generalship XP"],["dismiss","Return the seal","End the regency quietly"]]){
      offer(id,["Of age",a.who,a.seasons+" seasons",B.regentLedger(a.mandate)].filter(Boolean).join(" · "),label,detail,id==="gift"&&s.gold<100?"Need 100 gold":"",()=>{
        delete b.regency;
        const result=id==="gift"?B.gain(s,{gold:-100,renown:10}):id==="retain"?B.gain(s,{gen:12}):id==="audit"?B.regentAudit(s,a):"The seal is yours.";
        return `${a.who} delivered the seal. ${result}`;
      });
    }
  }
});
// The mill toll. Attach it to an existing job, never generate extra work or a roll.
const litigants=(s,f)=>[f.a,f.b].map(id=>s.realm.hold[id]?.lord);
B.tollJob=(s,c)=>{
  const f=s.seals?.toll;
  if(!f||f.closed||f.hired||c.kind!=="escort")return;
  const [a,b]=litigants(s,f);
  if(a?.name!==f.first||b?.name!==f.second)return;
  c.toll=f.a;c.desc+=` It takes ${a.name}'s side against ${b.name}'s toll.`;
  c.name+=" · disputed toll";
};
B.tollAccept=(s,c)=>{
  const f=s.seals?.toll;
  if(!c.toll||!f||f.closed||f.hired)return;
  const [a,b]=litigants(s,f);
  if(a?.name!==f.first||b?.name!==f.second)return;
  f.hired=s.hero.name;opinion(a,8);opinion(b,-6);
  sign(s,`${f.hired} took ${a.name}’s silver on the disputed mill road. ${b.name} contested the crossing.`);
};
function tollSeason(s){
  if(!s.realm)return;
  if(s.turn<=4&&!s.seals?.toll){
    const start=B.start(s), ids=Object.keys(s.realm.hold).filter(id=>C.HOLDINGS[id].prov===start.prov&&s.realm.hold[id].lord);
    const [a,b]=ids;
    if(!b)return;
    const first=s.realm.hold[a].lord.name,second=s.realm.hold[b].lord.name;
    book(s).toll={a,b,first,second};
    say(s,`Two lords, one bridge. ${first} disputes ${second}’s toll on flour. The millers want an escort.`);
  }
  const f=s.seals?.toll;
  if(!f||f.closed)return;
  const [a,b]=litigants(s,f);
  if(a?.name!==f.first||b?.name!==f.second){
    f.closed=true;say(s,sign(s,`A change of hands at the bridge ended the suit between ${f.first} and ${f.second}.`));
  }else if(s.turn>=52){
    f.closed=true;
    const winner=a.gen>=b.gen?f.a:f.b, loser=winner===f.a?f.b:f.a;
    const r=s.realm.hold[loser];r.pros=Math.max(0,(r.pros??50)-6);
    say(s,sign(s,`${s.realm.hold[winner].lord.name} won the mill toll. The carts bypass ${keep(loser)} now.`));
  }
}
options.push((s,offer)=>{
  const f=s.seals?.toll;
  if(!f||f.closed||s.turn<16||s.title<4)return;
  const [a,b]=litigants(s,f);
  if(a?.name!==f.first||b?.name!==f.second)return;
  const group=`${a.name} and ${b.name} · ${f.hired?"The old pay roll bears "+f.hired+"’s mark.":"Both demand the mill toll."}`;
  for(const mode of ["free","split"])offer("bridge"+mode,group,mode==="free"?"Buy perpetual passage":"Split the toll",
    mode==="free"?"150 gold · both villages +10 prosperity":"Both lords +6 opinion · uphold the toll",mode==="free"&&s.gold<150?"Need 150 gold":"",()=>{
      f.closed=true;f.open=mode==="free";
      if(f.open){s.gold-=150;for(const id of [f.a,f.b]){const r=s.realm.hold[id];r.pros=clamp((r.pros??50)+10,0,100)}}
      else {opinion(a,6);opinion(b,6)}
      return f.open?`${s.hero.name} bought the bridge. The millers broke the bar for firewood.`:`${a.name} and ${b.name} set two locks on one toll chest. Each keeps one key.`;
    });
});
// Northern road. Only the appointed officer can draw against the writ.
const available=(s,p)=>p&&!p.away&&!B.hurt(s,p);
function roadSeason(s){
  const r=s.seals?.road;
  if(!r||r.done)return;
  const p=seat(s,r.post);
  if(s.title<6||p?.id!==r.id){delete s.seals.road;say(s,sign(s,`${r.name}’s authority over the northern road lapsed. ${r.paid} gold spent.`));return}
  if(!s.dark||!available(s,p)||r.wait||s.gold<60||r.paid+60>r.cap)return;
  s.gold-=60;r.paid+=60;r.work+=p.skill>=7?2:1;
  if(r.work>=6){
    r.done=true;opinion(p,10);s.dark.watch+=120;
    say(s,sign(s,`${p.name} opened the road for ${r.paid} gold. The Watch gained 120 volunteers. Grain wagons can now reach the passes.`));
  }else if(r.reserve||r.paid===r.cap)r.wait=true;
}
options.push((s,offer)=>{
  if(!s.dark||s.title<6)return;
  const r=s.seals?.road;
  if(r?.done)return;
  if(r){
    const p=seat(s,r.post), group=`${r.name} · northern road ${r.work}/6 · ${r.paid}/${r.cap} gold${!available(s,p)?" · absent":s.gold<60?" · needs 60 gold":""}`;
    if(r.wait)offer("approveRoad",group,r.paid===r.cap?"Extend by 180 gold":"Approve next works","60 gold at season end when affordable","",()=>{
      if(r.paid===r.cap)r.cap+=180;r.wait=false;return "The next stretch is authorised.";
    });
    offer("revokeRoad",group,"Revoke the writ","Works stop · sunk costs are lost","",()=>{delete s.seals.road;return `${r.name} surrendered the writ after spending ${r.paid} gold.`});
    return;
  }
  for(const post of ["hand","marshal","treasurer"]){
    const p=seat(s,post);if(!available(s,p))continue;
    const cost=p.skill>=7?180:360;
    for(const reserve of [false,true])offer("road"+post+reserve,"Open the northern road · +120 Watch and easier relief",p.name+(reserve?" · review each stage":" · delegate"),
      `${post} · ${cost/60} seasons at 60 gold · ceiling ${reserve?180:cost} · revocable`,"",()=>{
        book(s).road={post,name:p.name,id:p.id,paid:0,work:0,cap:reserve?180:cost,reserve};
        return `${p.name} took the writ. No soldiers move under this seal.`;
      });
  }
});
B.peaceOfNorth=s=>{book(s).compact=s.crown.house;sign(s,`House ${house(s.crown.house)} pledged wagons against the next tide in return for the crown.`)};
options.push((s,offer)=>{
  const b=s.seals, d=s.dark, a=b?.aid;
  if(!d)return;
  if(a?.due){
    const W=s.realm.houses[a.h];
    for(const pay of [true,false])offer("aidDue"+pay,"After the thaw · "+house(a.h),pay?"Name them in the victory":"Claim the victory alone",
      pay?`Return ${a.deposit} gold · house opinion +15`:"Forfeit surety · 12 renown · house opinion −18","",()=>{
        if(pay)s.gold+=a.deposit;else s.renown+=12;
        if(W)W.op=clamp(W.op+(pay?15:-18),-100,100);
        if(pay)b.carters=a.h;
        delete b.aid;return pay?`The names of House ${house(a.h)}’s carters were cut beside those of the knights.`:"The carters’ names were left off the stone.";
      });
    return;
  }
  if(!B.gloamActive(s)||a?.tide===d.tide)return;
  const ids=[...new Set([b?.compact,b?.carters,s.crown?.house,"garrow",...Object.keys(C.HOUSES)])];
  const h=ids.find(k=>C.HOUSES[k]&&s.realm.houses[k]&&!s.realm.houses[k].war&&B.houseVoice(s,k));
  if(!h)return;
  const w=s.realm.houses[h],remember=b?.carters===h,free=remember||b?.compact===h||w.op>=60||d.fallen.length>=2||b?.road?.done||b?.proof==="public";
  const deposit=free?0:200, amount=((b?.road?.done?600:300)+(remember?100:0))*(w.weary>=5?0.5:1);
  offer("aid"+d.tide,"The winter convoy · "+house(h)+(remember?" · the families on the stone bring an extra wagon":"")+(w.weary>=5?" · war weariness halves supplies":""),free?"Call in the wagons":"Pledge surety",`${deposit?deposit+" gold held until victory · ":""}${amount} food · decide public credit after victory`,s.gold<deposit?"Need collateral":"",()=>{
    s.gold-=deposit;s.food+=amount;
    book(s).aid={h,tide:d.tide,deposit};if(b?.compact===h)delete b.compact;
    if(remember)delete b.carters;
    return `House ${house(h)} sent ${amount} food to your host.`;
  });
});

// A lesson is a deed, never reconstructed from the names of two weapons.
const captains=s=>s.companies.filter(c=>c.captain&&!c.captain.acting&&!c.band&&!c.levy&&!B.awayCompanies(s).includes(c.id));
const free=(s,w)=>w&&!w.held&&!w.away&&!B.hurt(s,w);
const fallGuard=B.wallFall;
B.wallFall=function(s,w,where){
  const b=s.seals, m=w.apprentice;
  if(m&&w.arms?.q==="master"&&w.arms.name===m.weapon&&!b?.relic&&s.court.wall.includes(w)){
    book(s).relic={...m,teacher:w.name,where,arms:w.arms};
    delete w.arms;
    sign(s,`${w.name} fell ${where}. ${m.weapon} came back wrapped in a saddle cloth.`);
  }
  return fallGuard.apply(this,arguments);
};
options.push((s,offer)=>{
  const relic=s.seals?.relic;
  if(relic){
    const group=`${relic.weapon} · ${relic.teacher} taught ${relic.name} with it in ${relic.date}.`;
    const co=captains(s).find(c=>c.captain.id===relic.id);
    if(co&&free(s,co.captain)&&(!co.captain.arms||co.captain.arms.q==="common")){
      offer("inheritBlade",group,"Give it to "+relic.name,"Replace ordinary arms · +15 bond","",()=>{
        co.captain.arms=relic.arms;co.captain.bond=clamp(co.captain.bond+15,0,100);delete s.seals.relic;
        return `${relic.name} took ${relic.weapon}. The old grip still bore the cuts of the first lesson.`;
      });
    }
    offer("buryBlade",group,"Bury it with "+relic.teacher,"Lose the weapon · +8 bond to the Pillars","",()=>{
      for(const p of s.court.wall)p.bond=clamp(p.bond+8,0,100);delete s.seals.relic;
      return `They buried ${relic.weapon} point down so ${relic.teacher} could draw it standing.`;
    });
    return;
  }
  const mentor=s.court?.wall.find(p=>free(s,p)&&B.postOf(s,p)!=="away"&&p.arms?.q==="master"&&p.arms.name&&!p.apprentice&&p.battles>=5);
  if(!mentor)return;
  for(const co of captains(s)){
    const c=co.captain;
    if(c.teacher||s.used?.cos?.[co.id]||!free(s,c)||c.sword>=mentor.sword||c.arms&&c.arms.q!=="common")continue;
    offer("teach"+mentor.id+"-"+c.id,`${mentor.name} offers one pupil a lesson with ${mentor.arms.name}`,c.name+" · "+co.name,"40 gold · +1 sword · one pupil per veteran",s.gold<40?"Need 40 gold":"",()=>{
      mentor.apprentice={id:c.id,name:c.name,weapon:mentor.arms.name,date:B.date(s)};
      c.teacher=mentor.name;c.sword++;s.gold-=40;
      const line=`${mentor.name} taught ${c.name} with ${mentor.arms.name}.`;
      B.bookDeed(s,mentor,line);return line;
    });
  }
});
options.push((s,offer)=>{
  if(!s.dark||s.title<4||s.seals?.proof||!(s.dark.signs||s.dark.tide||s.dark.come))return;
  const trip=s.seals?.trip;
  if(trip){
    if(s.turn<trip.back)return;
    const w=s.court?.wall.find(p=>p.id===trip.id);
    if(!w||w.held||w.away)return;
    for(const open of [true,false])offer("tablet"+open,`${w.name} found a tally at Wolfgap. The cut marks count winters, not men.`,open?"Send rubbings to the great houses":"Give the tally to the Watch",
      open?"Public evidence · no surety for northern aid":"Keep the account private · +80 Watch","",()=>{
        s.seals.mason=w.name;s.seals.proof=open?"public":"private";delete s.seals.trip;
        if(!open)s.dark.watch+=80;
        return open?`${w.name} showed the court how often the line of winter graves began again.`:"The Watch set a second line of fires above the old graves.";
      });
    return;
  }
  for(const w of s.court?.wall||[]){
    if(!free(s,w)||B.postOf(s,w)==="away")continue;
    offer("ruin"+w.id,"The empty cairns of Wolfgap",`Send ${w.name} · leaves ${{family:"your family",yard:"the yard"}[B.postOf(s,w)]||"your side"}`,"60 food · two seasons away · 1 in 5 risk of two extra seasons wounded",s.food<60?"Need 60 food":"",()=>{
      s.food-=60;const wound=B._.chance(s,.2);
      w.away="cairns";book(s).trip={id:w.id,back:s.turn+2,wound};
      return `${w.name} took a mason’s hammer and two mules into Wolfgap.`;
    });
  }
});
function tripSeason(s){
  const t=s.seals?.trip;
  if(!t)return;
  const w=s.court?.wall.find(p=>p.id===t.id);
  if(!w){delete s.seals.trip;return}
  if(s.turn+1>=t.back&&w.away==="cairns"){
    w.away=null;if(t.wound)w.hurt=t.back+2;
    say(s,`${w.name} returned from Wolfgap${t.wound?" wounded":""}. A stone tally awaits your seal.`);
  }
}

B.sealSeason=s=>{
  B.regentWork(s); B.civicSeason(s);
  tripSeason(s);
  tollSeason(s);roadSeason(s);
  const d=s.dyn;
  if(d?.regent&&s.turn+1>=d.regent.until){
    book(s).regency={who:d.regent.who,mandate:d.regent.mandate,seasons:s.turn+1-(d.rulers.at(-1)?.from??s.turn)};
    say(s,s.hero.name+" is of age. The regent returns the seal.");d.regent=null;
  }
  if(s.seals)for(const id in s.seals.rights){
    const c=s.seals.rights[id];
    if(live(s,id)?.seal!==c.mark || live(s,id)?.name!==c.lord){
      if(c.verdict===s.seals.last)delete s.seals.last;
      delete s.seals.rights[id];continue;
    }
    if(c.writ){
      if(!validWrit(s,c.writ)){
        delete c.writ;delete c.answered;
      }else if(s.turn+1>=c.writ.until){
        const W=s.realm.houses[c.writ.house];W.op=clamp(W.op-6,-100,100);
        say(s,sign(s,`The field charter for ${c.lord} expired. Royal favor fell by six.`));
        delete c.writ;
      }
    }
  }
};
if(typeof module!=="undefined"&&module.exports)module.exports=B;
})(typeof window!=="undefined"?window:globalThis);
