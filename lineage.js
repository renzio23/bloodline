/* Household commissions. These attach to existing people and places. A grant
   moves its holder’s record, while buildings stay with the land. */
(function(root){
"use strict";
const B=root.BL||require("./engine.js"), {C,clamp,say,chron}=B._;
const name=id=>C.HOLDINGS[id].name;
const house=h=>C.HOUSES[h].name;
const favour=(person,n,min=0)=>{person.op=clamp(person.op+n,min,100)};
const home=(s,id)=>s.realm?.hold[id]?.liege==="you"&&!B.isFallen(s,id);
const office=s=>s.seals ||= {rights:{},history:[]};
const register=fn=>B.sealProviders.push(fn);
const price=(s,gold,food=0)=>s.gold<gold?`Need ${gold} gold`:s.food<food?`Need ${food} food`:"";
function remember(s,line){chron(s,line,true);say(s,line)}
const change=(r,n)=>{const before=r.pros??50;r.pros=clamp(before+n,0,100);return r.pros-before};

// The child directs one short grant. No new annual household task.
register((s,offer)=>{
  const g=s.dyn?.regent;
  if(!g||!B.minor(s)||s.title<4||g.mandate)return;
  const id=B.seatOf(s);
  if(!id||!home(s,id))return;
  const seasons=Math.min(4,g.until-s.turn);
  const group=`${g.who} brings two petitions from ${name(id)} · ${seasons} seasons`;
  for(const ward of [false,true]){
    const fee=ward?30:20;
    offer("wardship"+ward+id,group,ward?"Endow the village school":"Buy seed for the tenants",
      `${fee} gold each season · at most ${fee*seasons} · keep 100 gold in reserve. `+
      (ward?"Attend lessons twice for +1 cunning.":"Restore up to 4 prosperity each season.")+" Stops if you lose direct rule.", "",()=>{
        g.mandate={id,ward,fee,until:s.turn+seasons,paid:0,visits:0,pros:0,missed:0};
        return `${s.hero.name} wrote ${name(id)} on the first order, in a child's hand.`;
      });
  }
});
B.regentWork=s=>{
  const m=s.dyn?.regent?.mandate;
  if(!m||m.closed||s.turn>=m.until||m.last===s.turn)return;
  m.last=s.turn;
  const r=s.realm.hold[m.id];
  if(!home(s,m.id)||r.lord){m.closed=true;return}
  if(s.gold<m.fee+100)m.missed++;
  else {
    s.gold-=m.fee;m.paid+=m.fee;m.visits++;
    if(!m.ward)m.pros+=change(r,4);
    else if(m.visits===2&&s.hero.stats.cunning<20){
      s.hero.stats.cunning++;m.learned=true;
      remember(s,`${s.hero.name} learned to catch a false weight at the school in ${name(m.id)}. Cunning +1.`);
    }
  }
  if(s.turn+1===m.until)remember(s,B.regentLedger(m));
};
B.regentLedger=m=>m?`${name(m.id)} · ${m.paid} gold spent · ${m.visits} ${m.ward?"classes":"seed deliveries"} · ${m.ward?(m.learned?"+1 cunning":"no new skill"):"+"+Math.round(m.pros)+" prosperity"}${m.missed?" · "+m.missed+" unfunded":""}${m.closed?" · grant ended early":""}.`:"";
B.regentAudit=(s,a)=>{
  const m=a.mandate;
  if(!m)return "No household grant was recorded. "+B.gain(s,{gen:4});
  const recovered=Math.min(40,Math.floor(m.paid/4));
  const reward=recovered?B.gain(s,{gold:recovered}):B.gain(s,{gen:4});
  return B.regentLedger(m)+(recovered?" The guild matched a quarter of the audited spending. ":" Reading the rolls taught you to budget. ")+reward;
};

// A grant made to a knight carries a real company record into the lordship.
B.recordService=(s,c,k,b)=>{
  if(k.acting||k.held||B.hurt(s,k)||!k.id||c.levy||c.band||b.result!=="won"||!b.you.units.some(u=>u.co===c.id&&!u.ally&&!u.hero&&u.m0>0))return;
  const a=k.colours ||= {wins:0,storms:0,first:B.date(s),company:c.name};
  a.wins++;
  if(b.war?.kind==="storm")a.storms++;
  if(!a.deed||b.war?.kind==="storm"||b.start.them>b.start.you){
    a.deed=C.PLACES[b.place]?.name||b.name;a.date=B.date(s);a.company=c.name;
    a.outnumbered=b.start.them>b.start.you;
  }
};
B.serviceText=a=>a?`${a.wins} ${a.wins===1?"victory":"victories"}${a.storms?`, ${a.storms} ${a.storms===1?"wall":"walls"} stormed`:""}. ${(a.company||"").replace(/^./,c=>c.toUpperCase())} at ${a.deed}, ${a.date}${a.outnumbered?" against a larger host":""}.`:"";
B.landedService=(s,p,lord,company)=>{
  lord.service={founder:p.name,patron:s.hero.name,at:B.date(s),company,
    battles:p.battles||0,teacher:p.teacher,record:p.colours?{...p.colours}:null,depth:0};
};
B.lineText=L=>{
  const a=L?.service;
  return a?`${a.founder} left ${a.company} after ${a.battles} battle${a.battles===1?"":"s"}. ${a.patron} granted the land in ${a.at}. ${B.serviceText(a.record)}${a.teacher?" Trained by "+a.teacher+".":""}${a.depth?" "+a.depth+" succession"+(a.depth===1?"":"s")+" since the grant.":""}`:"";
};
register((s,offer)=>{
  if(s.title<4)return;
  for(const id of B.sworn(s)){
    const r=s.realm.hold[id],L=r.lord,a=L.service;
    if(!a||a.honour||!a.battles||!home(s,id)||B.inField(s,id))continue;
    const group=`${name(id)} · ${a.depth?L.name+" brings the colours of "+a.founder:a.founder+" asks where the old company should muster"}. ${B.serviceText(a.record)}`;
    for(const muster of [true,false]){
      const cap=Math.max(0,C.HOLDINGS[id].levy-r.levy);
      const men=Math.min(100,cap);
      offer("colours"+id+":"+muster+":"+a.depth,group,muster?"Hang the colours above the gate":"Return them to the veterans",
        muster?`120 gold · +${men} levy · +8 opinion`:"80 gold · +15 opinion · up to 10 prosperity",
        muster&&!men?"Levy full":price(s,muster?120:80),()=>{
          s.gold-=muster?120:80;favour(L,muster?8:15);
          a.honour=muster?"gate":"village";
          if(muster)r.levy+=men;else change(r,10);
          return muster?`${men} recruits at ${name(id)} swore beneath the colours of ${a.company}.`:
            `At ${name(id)} the veterans cut the flag into ribbons. Each family took one home.`;
        });
    }
  }
});

// An heir serves a real household. The second visit belongs to the child,
// even if the player changes the succession before the visit takes place.
register((s,offer)=>{
  if(s.title<4||!s.dyn)return;
  const k=B.heir(s),id=B.seatOf(s);
  if(!k||!id||k.ward||k.held||k.out||k.landed||k.apprenticeship||B.kidAge(s,k)<6||!home(s,id))return;
  const r=s.realm.hold[id],sp=B.spouse(s);
  const group=`${k.name} at ${name(id)} · one household duty, alongside schooling`;
  const options=[["mill","Keep the mill accounts","cunning","Up to 8 prosperity",70]];
  if(sp&&!sp.dead&&!sp.held&&!sp.gone&&C.HOUSES[sp.house]&&!s.realm.houses[sp.house].war&&B.houseVoice(s,sp.house))
    options.push(["kin","Receive envoys with "+sp.name,"presence","House "+house(sp.house)+" +10",100]);
  if(r.hall)options.push(["roll","Read the rolls of "+r.hall.name,"will","Remember the hall’s founder · 8 renown",40]);
  for(const [key,title,stat,note,cost] of options){
    offer("duty"+k.id+":"+id+":"+key,group,title,`${cost} gold · ${note} · up to +1 ${stat} potential now. If they inherit, they may return.`,price(s,cost),()=>{
      s.gold-=cost;
      const a=k.apprenticeship={id,key,date:B.date(s),teacher:key==="kin"?sp.name:key==="roll"?r.hall.name:s.hero.name};
      if(key==="kin"){a.house=sp.house;favour(s.realm.houses[a.house],10,-100)}
      if(key==="mill")change(r,8);
      if(key==="roll")B.gain(s,{renown:8});
      k.pot[stat]=Math.min(20,k.pot[stat]+1);
      return `${k.name} ${key==="kin"?"sat beside "+sp.name+" when the envoys called":key==="mill"?"caught a short measure at the mill":"read the names of the dead aloud"} at ${name(id)}.`;
    });
  }
});
register((s,offer)=>{
  const a=s.hero.apprenticeship;
  if(!a||a.returned||B.minor(s)||s.title<4||!home(s,a.id))return;
  const r=s.realm.hold[a.id];
  const group=`${name(a.id)} · ${a.date}. You remember ${a.key==="kin"?"the envoys beside "+a.teacher:a.key==="roll"?"the rolls of "+a.teacher:"the false measure at the mill"}.`;
  const h=a.house&&s.realm.houses[a.house];
  const kin=h&&!h.war&&B.houseVoice(s,a.house);
  offer("homecoming",group,kin?"Invite the envoys back":"Open the granaries",kin?`120 gold · House ${house(a.house)} +20`:"80 food · up to 12 prosperity · 10 renown",kin?price(s,120):price(s,0,80),()=>{
    a.returned=true;
    if(kin){s.gold-=120;favour(h,20,-100);return `The envoys remember the child beside ${a.teacher}. House ${house(a.house)} welcomed you back.`}
    s.food-=80;change(r,12);B.gain(s,{renown:10});
    return `${s.hero.name} served bread at ${name(a.id)}. This time you held the keys.`;
  });
  offer("homelevy",group,"Collect the old dues","Gain 140 gold · lose up to 15 prosperity","",()=>{
    a.returned=true;change(r,-15);s.gold+=140;
    return `${name(a.id)} paid the old dues. The hall fell silent as you counted.`;
  });
});

// A single defection in a succession war. The existing war roll reads backers,
// so a player can make a king without gaining any new soldiers or a title.
register((s,offer)=>{
  const K=s.crown,S=K?.succ,side=K?.backing;
  if(!S||!side||!S.claims[side]||S.compact||s.title<4||S.left<1)return;
  const spouse=B.spouse(s);
  for(const [h,old] of Object.entries(S.backers)){
    const W=s.realm.houses[h],former=S.claims[old];
    if(!W||W.war||!former||old==="you"||old===side||!B.houseHoldings(s,h).length)continue;
    const family=spouse&&!spouse.dead&&!spouse.held&&!spouse.gone&&spouse.house===h;
    const need=family?10:35,fee=family?110:240;
    const weight=Math.floor(B.houseStrength(s,h)*.5);
    if(weight<=0)continue;
    const group=`${S.claims[side].name} · win over one house before the succession war ends`;
    const why=W.op<need?`House opinion ${Math.floor(W.op)}/${need}`:price(s,fee);
    offer("swing:"+h+":"+side,group,family?`Send ${spouse.name} to House ${house(h)}`:`Underwrite House ${house(h)}`,
      `${fee} gold · move about ${weight} strength from ${former.name} to your side at the next count. Their former claimant’s house loses 15 opinion.`,why,()=>{
      s.gold-=fee;S.backers[h]=side;S.compact={h,side};
      const rival=s.realm.houses[former.house];if(rival)favour(rival,-15,-100);
      return `${family?spouse.name:"Your treasury"} won House ${house(h)} away from ${former.name}. The banners now stand for ${S.claims[side].name}.`;
    });
  }
});

// When the crown is secure, a royal audience can end a feud or consolidate
// the victors' support. The defeated house must still have land.
B.afterContest=(s,S,win)=>{
  const pact=S.compact;
  if(!pact||!s.realm.houses[pact.h])return;
  const won=pact.side===win;
  favour(s.realm.houses[pact.h],won?12:-12,-100);
  remember(s,`House ${house(pact.h)} ${won?"kept a place beside the new throne. Opinion +12.":"paid for backing the losing cause. Opinion −12."}`);
};
register((s,offer)=>{
  const K=s.crown;
  if(s.title!==6||!K||K.succ||B.minor(s)||(s.turn-(s.seals?.audience??-100))<12)return;
  const eligible=B.voices(s).filter(h=>!s.realm.houses[h].war)
    .sort((a,b)=>s.realm.houses[a].op-s.realm.houses[b].op);
  const h=eligible[0],ally=eligible.at(-1);
  if(!h||h===ally||s.realm.houses[h].op>=0||s.realm.houses[ally].op<10)return;
  const rival=s.realm.houses[h],friend=s.realm.houses[ally];
  const group=`The high table · House ${house(h)} wants the seat beside you held by House ${house(ally)}`;
  for(const mode of ["honour","both","loyal"]){
    const cost=mode==="both"?350:0;
    const [label,one,two]=mode==="honour"?["Seat the dissenter",25,-10]:mode==="both"?["Host both households",15,5]:["Keep faith with your ally",-8,15];
    const delta=n=>n>0?"+"+n:n;
    offer("table:"+h+":"+ally+":"+mode,group,label,
      `${cost?"350 gold · ":""}${house(h)} ${delta(one)} · ${house(ally)} ${delta(two)} · one audience in three years`,price(s,cost),()=>{
        s.gold-=cost;office(s).audience=s.turn;favour(rival,one,-100);favour(friend,two,-100);
        return mode==="both"?[`The steward sawed the high table in half. Both houses dined beside ${s.hero.name}.`, `The steward had a round table made, and said there was no top to it. Both houses walked round it once, looking. Then they sat down on either side of ${s.hero.name}.`, `The steward served the whole meal standing up, on account of the floor being washed. Both houses ate next to ${s.hero.name}, and nobody could say who'd been sat where.`][s.turn % 3]:
          `House ${house(mode==="honour"?h:ally)} sat beside ${s.hero.name}. The other party left before the music.`;
      });
  }
});

// A hall can endow one lasting local institution. It follows the holding,
// even on loss or removal of the ruler’s seat. No passive troop creation.
register((s,offer)=>{
  if(s.title<4)return;
  const id=B.seatOf(s),r=s.realm.hold[id];
  if(!r?.hall||r.foundation||!home(s,id))return;
  const group=`The hall of ${r.hall.name} at ${name(id)} · one permanent endowment`;
  for(const [kind,title,detail] of [
    ["granary","A common granary","Each autumn store up to 100 food from surplus above 400. Release it on request."],
    ["inn","A pilgrims’ hospice","Each spring restore up to 5 local prosperity. The Watch can shelter here after a tide."]]){
    offer("endow"+kind+id,group,title,"450 gold · "+detail,price(s,450),()=>{
      r.foundation={kind,name:title,patron:s.hero.name,date:B.date(s),stock:0};
      s.gold-=450;return `${title} opened beside the hall at ${name(id)}, endowed by ${s.hero.name}.`;
    });
  }
});
register((s,offer)=>{
  if(s.title<4)return;
  for(const id of B.direct(s)){
    const f=s.realm.hold[id].foundation;
    if(f?.kind!=="granary"||!home(s,id))continue;
    const stock=f.stock;
    const group=`${name(id)} · common granary · ${stock}/300 food`;
    if(stock)offer("release"+id,group,"Open the doors",`Return ${stock} food to your stores`,"",()=>{
      s.food+=stock;f.stock=0;return `The granary at ${name(id)} sent ${stock} food.`;
    });
    offer("store"+id+!!f.paused,group,f.paused?"Resume storage":"Suspend storage",
      "Each autumn · store up to 100 from surplus above 400, to a limit of 300","",()=>{
        f.paused=!f.paused;
        return `Autumn collection at ${name(id)} ${f.paused?"suspended":"resumed"}.`;
      });
  }
});
B.civicSeason=s=>{
  if(!s.realm||s.title<4||s.dead)return;
  for(const id of B.direct(s)){
    const r=s.realm.hold[id],f=r.foundation;
    if(!f||!home(s,id)||f.last===s.turn)continue;
    if(f.kind==="inn"&&s.season===0){
      change(r,5);f.last=s.turn;
    }
    if(f.kind==="granary"&&s.season===2&&!f.paused){
      const n=Math.min(100,300-f.stock,Math.floor(s.food)-400);
      if(n>0){
        s.food-=n;f.stock+=n;f.last=s.turn;
        say(s,`${name(id)} put ${n} food aside. ${f.stock} in reserve under your Seal.`);
      }
    }
  }
};

// The tally at Wolfgap. The burial record can be compared only after a
// witnessed victory. The branch never requires a pact or discloses one.
B.afterBurial=s=>{
  const b=s.seals;
  if(!b?.proof||b.returnees||b.thaw)return;
  b.thaw={date:B.date(s),tide:s.dark.tide};
  remember(s,"A mason laid the Wolfgap rubbing across the burial roll. The cuts line up with doorways. One row of houses is missing. Read the letter under your seal.");
};
register((s,offer)=>{
  const b=s.seals;
  if(!b?.thaw||b.returnees||s.title<4||!s.dark)return;
  const id=B.seatOf(s);
  if(!id||!home(s,id))return;
  const r=s.realm.hold[id],inn=r.foundation?.kind==="inn";
  const food=inn?40:120;
  const group=`${b.thaw.date} · The missing street. ${b.mason?b.mason+"’s":"The"} rubbing led the Watch to families wintering in a quarry. They have kept their keys.`;
  for(const stay of [true,false]){
    offer("street"+stay+id,group,stay?"Give them a street in "+name(id):"Help them reopen the pass",
      stay?`${food} food${inn?" with your hospice":""} · up to 14 prosperity · grain at the next warning`:
        "150 gold · +120 Watch · no new settlement",stay?price(s,0,food):price(s,150),()=>{
        b.returnees={id,stay,tide:b.thaw.tide};
        if(!stay){s.gold-=150;s.dark.watch+=120;return "The first fire in the pass came from a kitchen. A hundred and twenty joined the Watch."}
        s.food-=food;r.northHouse={date:B.date(s),patron:s.hero.name};change(r,14);
        return `At ${name(id)}, the carpenter cut every new lock to fit an old key.`;
      });
  }
});
register((s,offer)=>{
  const t=s.seals?.returnees;
  if(!t?.stay||t.paid||!s.dark||t.tide>=s.dark.tide||!B.gloamActive(s)||!home(s,t.id)||!s.realm.hold[t.id].northHouse)return;
  const group=`The old keys of ${name(t.id)} · the families from Wolfgap bring 240 food`;
  for(const take of [true,false])offer("keys"+take,group,take?"Feed the host":"Send it to the Watch",
    take?"+240 food":"+80 Watch","",()=>{
      t.paid=true;
      if(take)s.food+=240;else s.dark.watch+=80;
      return `The families of ${name(t.id)} brought their carts to ${take?"the army":"the Watch"}. Each driver wore a key on a red cord.`;
    });
});

// Losing a final holding to an army can leave a claim, never a free replacement.
// Keep the debt intact across another loss or the death of the exile.
B.noteExile=(s,id,h)=>{
  const b=s.seals;
  if(s.title<4||s.dead||!s.realm.houses[h]?.war||B.mineAll(s).length||b?.exile)return;
  const a=office(s).exile={id,h,ruler:s.hero.name,date:B.date(s)};
  remember(s,`${a.ruler} left ${name(id)} with a claim and no land. The road back is still open when the truces allow it.`);
};
B.exileLine=s=>{
  const a=s.seals?.exile;if(!a)return "";
  const text=a.host?`House ${house(a.host)} sheltered the family for 200 gold on restoration.`:a.refused?"The household took no patron.":"Seek shelter under your seal.";
  return `${a.date} · ${a.ruler} lost ${name(a.id)} to House ${house(a.h)}. ${text}`;
};
register((s,offer)=>{
  const a=s.seals?.exile;
  if(!a)return;
  const holdings=B.mineAll(s).filter(id=>home(s,id));
  if(!holdings.length) {
    if(a.host||a.refused)return;
    const spouse=B.spouse(s),kin=spouse&&!spouse.dead&&!spouse.held&&!spouse.gone?spouse.house:s.dyn?.dowager?.house;
    const group=`Exile from ${name(a.id)} · where will the household sleep?`;
    const allies=Object.keys(C.HOUSES).filter(h=>{
      const w=s.realm.houses[h];
      return h!==a.h&&w&&!w.war&&B.houseVoice(s,h)&&B.houseKeeps(s,h).some(id=>!B.isFallen(s,id))&&(h===kin||w.op>=35);
    }).sort((x,y)=>Number(y===kin)-Number(x===kin)||s.realm.houses[y].op-s.realm.houses[x].op);
    for(const h of allies.slice(0,3)){
      offer("sanctuary"+h,group,"Ride to House "+house(h)+(h===kin?" · family":""),"120 gold and 180 food now · repay 200 gold or lose 40 opinion on your return","",()=>{
        a.host=h;s.gold+=120;s.food+=180;
        return `House ${house(h)} opened its gates to the exiles of ${name(a.id)}. A signed debt went into the saddlebag.`;
      });
    }
    offer("noshelter",group,"Sleep under your own banners","Decline shelter · no debt · a song if you return","",()=>{
      a.refused=true;return "No prince gave you a bed. Your people slept around the banner.";
    });
    return;
  }
  const id=holdings.includes(a.id)?a.id:holdings[0],group=`A roof again at ${name(id)} · ${a.ruler} lost ${name(a.id)} in ${a.date}`;
  for(const repay of a.host?[true,false]:[false]){
    const W=s.realm.houses[a.host];
    const label=!a.host?"Call the household home":repay?"Pay House "+house(a.host):"Repudiate the debt";
    const detail=!a.host?(a.refused?"10 renown":"Record the return"):repay?"200 gold · +20 opinion":"Keep the gold · −40 opinion · +8 infamy";
    offer("restored"+repay+id,group,label,detail,repay?price(s,200):"",()=>{
      delete s.seals.exile;
      if(W){
        favour(W,repay?20:-40,-100);
        if(repay)s.gold-=200;else s.infamy+=8;
      }else if(a.refused)B.gain(s,{renown:10});
      return `${s.hero.name} brought the household to ${name(id)}. ${a.host?house(a.host)+(repay?" was repaid.":" still holds your dishonoured letter."):"The first meal was eaten standing, among the unpacked chests."}`;
    });
  }
});


// A local change can affect rents beyond this holding. Compare the two
// realm totals with the same harvest, troops and laws, excluding trade.
function withSite(s,id,site) {
  return {...s,realm:{...s.realm,hold:{...s.realm.hold,[id]:site}}};
}
B.landYield = function(s) {
  // Rent factors lazily initialise household favour on early saves.
  const I=B.realmIncome({...s});
  return { net:I.gold-I.wages-B.upkeep(s), food:I.food };
};
B.worksYield = function(s,id,k) {
  const site=s.realm.hold[id], build={...site.build}, alternate={...site,build};
  const built=build[k]===1;
  if(k==="walls") {
    alternate.walls=Math.min(3,B.wallsOf(s,id)+1);
    delete build.walls;
  } else if(built) delete build[k];
  else build[k]=1;
  const base=B.landYield(s), other=B.landYield(withSite(s,id,alternate)), sign=built?-1:1;
  return {gold:(other.net-base.net)*sign || 0, food:(other.food-base.food)*sign || 0};
};
// The household can pay masons immediately or provision a local work party.
// Ordinary recovery continues without either order.
B.repairOffers = function(s,id) {
  const r=s.realm?.hold[id];
  if(!r || s.title<4 || r.lord || !home(s,id) || (r.scar||0)<.059999 ||
     r.restoration?.turn===s.turn || s.realm.threats.some(x=>x.id===id)) return [];
  const wait=Math.ceil((r.scar-1e-8)/.03), before=B.landYield(s);
  return ["masons","neighbours"].map(k=>{
    const rapid=k==="masons", cost=rapid?wait*55:Math.min(160,wait*20);
    const site={...r,scar:rapid?0:r.scar/2};
    const pros=rapid?0:change(site,Math.min(5,wait));
    return {k,wait,scar:site.scar,pros,cost,resource:rapid?"gold":"food",
      gain:B.landYield(withSite(s,id,site)).net-before.net,
      ok:(rapid?s.gold:s.food)>=cost};
  });
};
B.restoreSite = function(s,id,key) {
  const order=B.repairOffers(s,id).find(x=>x.k===key);
  if(!order?.ok)return "";
  const r=s.realm.hold[id];
  s[order.resource]-=order.cost;
  r.scar=order.scar;
  if(order.pros)change(r,order.pros);
  r.restoration={turn:s.turn,date:B.date(s),patron:B.heroName(s),method:key};
  const text=key==="masons"?`${r.restoration.patron} hired masons to rebuild ${name(id)}. The masons left their marks on the new stone.`:
    `${r.restoration.patron} opened the stores of ${name(id)}. Families took turns roofing each other’s houses.`;
  chron(s,text,true);
  return `${text} −${order.cost} ${order.resource}.`;
};

// Run one selected disposition against an isolated copy. Report only public
// consequences, never generated names, oath sincerity or pending encounters.
B.landTerms = function(s,id,choice,grant=false,tenure) {
  if (!s.realm?.hold[id]) return null;
  const c=JSON.parse(JSON.stringify(s));
  if (grant) {
    if (!B.grantables(c).includes(id) || !B.grantees(c).some(g=>g.id===choice)) return null;
  } else if (c.pending?.type!=="fall" || c.pending.id!==id ||
             !B.fallChoices(c).some(o=>o.id===choice && !o.no)) return null;
  const read=state=>{
    const r=state.realm.hold[id];
    return { ...B.landYield(state), muster:B.musterRoom(state),
      local:r.levy, opinion:r.lord?.op, sworn:B.sworn(state).length,
      seats:B.provincesHeld(state).length };
  };
  const before=read(c);
  if (grant) B.grantLand(c,id,choice,tenure);
  else B.fallChoose(c,choice);
  const after=read(c);
  if (grant && !c.realm.hold[id].lord) return null;
  const proud=B.sworn(s).filter(k=>s.realm.hold[k].lord.op>=25 && c.realm.hold[k].lord?.op<25);
  const captain=grant && choice.startsWith("cap:") && c.companies.find(x=>x.id===+choice.slice(4));
  return {before,after, lostDues:proud.map(name), command:captain ? (captain.captain ? "Relief captain takes command" : "Company left without a captain") : ""};
};

if(typeof module!=="undefined"&&module.exports)module.exports=B;
})(typeof window!=="undefined"?window:globalThis);
