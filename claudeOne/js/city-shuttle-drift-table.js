/* A six-shot shore shift, played on the real long tabletop. Physics uses
 * fixed substeps, circular contacts, two rail cushions and the end well. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-drift-table-lot"):root.CityShuttleDriftTableLot);
  if(n)module.exports=api;else root.CityShuttleDriftTable=api;
})(typeof globalThis==="object"?globalThis:this,function(L){
  "use strict";
  const {TABLE,DESK,BOUNDS,BANDS}=L;
  const R=TABLE.ring,EDGE=TABLE.half-R,SOUTH=R+.019,PER=3,BANK=.744,FIX=1/150;
  const DIRECTIONS=Object.freeze([-.098,-.051,0,.051,.098]);
  const dirLabel=Object.freeze(["贴左沿","轻偏左","正中","轻偏右","贴右沿"]);
  const cap=(v,min,max)=>Math.max(min,Math.min(max,v));
  const xy=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const valid=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const near=(p,reach)=>valid(p)&&Math.abs(p.y-DESK.y)<.25&&xy(p,DESK)<1.51&&
    (!reach||reach({...p,y:p.y+.85},{...DESK,y:DESK.y+.85}));
  const speed=p=>Math.hypot(p.du,p.dv);
  function surface(minutes,rain){
    const m=Number.isFinite(minutes)?((minutes%1440)+1440)%1440:720;
    const wet=Number.isFinite(rain)?cap(rain,0,1):0;
    return Object.freeze({night:m<382||m>=1145,wet:wet>.24,rain:wet,grip:wet>.24?.655:.799});
  }
  function stamp(side,id,u,v,du,dv){
    return {id,side,u,v,du,dv,lost:false,drop:0,hit:0};
  }
  function collision(a,b){
    let dx=b.u-a.u,dz=b.v-a.v,d=Math.hypot(dx,dz);
    if(d>=R*2||a.lost||b.lost)return false;
    if(d<.000001){dx=a.id<b.id?1:-1;dz=0;d=0;}
    else {dx/=d;dz/=d;}
    const overlap=(R*2-d)*.5+.00005;
    a.u-=dx*overlap;a.v-=dz*overlap;b.u+=dx*overlap;b.v+=dz*overlap;
    const close=(b.du-a.du)*dx+(b.dv-a.dv)*dz;
    if(close>=0)return false;
    const impulse=-close*.883;
    a.du-=impulse*dx;a.dv-=impulse*dz;b.du+=impulse*dx;b.dv+=impulse*dz;
    a.hit++;b.hit++;return true;
  }
  function rail(p){
    let impact=false;
    if(p.u<-EDGE){p.u=-EDGE;if(p.du<0){p.du=-p.du*BANK;p.dv*=.923;impact=true;}}
    if(p.u>EDGE){p.u=EDGE;if(p.du>0){p.du=-p.du*BANK;p.dv*=.923;impact=true;}}
    if(p.v<SOUTH){p.v=SOUTH;if(p.dv<0){p.dv=-p.dv*.47;p.du*=.80;impact=true;}}
    if(p.v>=TABLE.length-R*.22){
      p.lost=true;p.drop=.001;p.drainStart=p.v;p.du=p.dv=0;
      impact=true;
    }
    return impact;
  }
  function lowerToTray(p,dt){
    p.drop=Math.min(2,p.drop+dt);
    const t=cap(p.drop/.094,0,1),target=TABLE.length+TABLE.sink;
    p.v=p.drainStart+(target-p.drainStart)*t;
  }
  function integrate(pucks,grip,dt=FIX){
    let impacts=0;
    for(const p of pucks){
      if(p.lost){lowerToTray(p,dt);continue;}
      const v=speed(p);
      if(v<.0086){p.du=p.dv=0;continue;}
      const f=Math.max(0,v-grip*dt)/v;
      p.u+=p.du*dt*(1+f)*.5;p.v+=p.dv*dt*(1+f)*.5;
      p.du*=f;p.dv*=f;
      if(rail(p))impacts++;
    }
    for(let k=0;k<2;k++)for(let i=0;i<pucks.length;i++)for(let j=i+1;j<pucks.length;j++)
      if(collision(pucks[i],pucks[j]))impacts++;
    for(const p of pucks)if(!p.lost&&rail(p))impacts++;
    return impacts;
  }
  function tally(pucks){
    const scores={you:0,rival:0};
    for(const p of pucks)if(!p.lost&&p.v<TABLE.length){
      const zone=BANDS.reduce((n,x)=>p.v-R>=x?n+1:n,0);
      scores[p.side]+=zone;
    }
    return Object.freeze(scores);
  }
  function meter(age,wet){
    const t=((age*(wet?.77:.91))%.99999+.99999)%.99999,f=1-Math.abs(2*t-1);
    return .22+f*.78;
  }
  function random(seed,n){
    let a=Math.imul(seed+0x3b1,n+17)>>>0;
    a=Math.imul(a^(a>>>16),0x21f0aaad);
    a=Math.imul(a^(a>>>15),0x735a2d97);return ((a^(a>>>15))>>>0)/4294967296;
  }
  function create({seed=1507,reach}={}){
    let frame=null,ticket=0,phase="idle",viewing=false,at=false,official=false,world=surface(),grip=world.grip,
      age=0,carry=0,pucks=[],aim=2,round=0,repeats=0,sign=0,event=null,lastClick=0,loaded=null,latest=null,blocker=false;
    const audio=(kind,spot=DESK)=>{event={kind,spot,n:++sign};};
    function snapshot(){
      return Object.freeze({phase,age,round,aim,power:meter(age,world.wet),grip,official,weather:world,
        meter:meter(age,world.wet),score:latest??tally(pucks),board:pucks.map(p=>Object.freeze({...p})),loaded});
    }
    function card(){
      if(!viewing||blocker)return null;
      const s=snapshot(),q=s.score,score=q.you+" : "+q.rival;
      let title="东港 · 收工滑签",line="",e="",f="";
      if(phase==="idle"){
        line=at?"下班和老印码滑三轮。签片贴分线才算，冲进回收槽就没分。":"沿亮线走到岸边桌头，找老印码签个对局。";
        if(at)e="在桌边开局";
      }else if(phase==="lineup"){
        title="第 "+(round+1)+"/3 签 · "+dirLabel[aim];
        line="E 换出手方向，F 让黄签出发。雨天桌面更滑，要轻一点。";
        if(at){e="调出手";f="推一枚签";}
      }else if(phase==="you"){
        title="黄签已出发";line="贴线、挤开旧签或掉入回收槽都按实物结算。";
      }else if(phase==="other"||phase==="rival"){
        title="老印码的青签";line="他在桌头接手。青签也会把黄签挤开。";
      }else if(phase==="done"){
        title=q.you>q.rival?"你先签一笔":q.you<q.rival?"这局老印码签":"一样准，盖双印";
        line="三轮都收尺了。只算停在得分带的签，下一班还可以再来。";
        if(at)e="再开三签";
      }
      return Object.freeze({id:L.ID,title,line,e,f,at:at?"desk":"",serial:ticket,phase,score,
        rank:phase==="lineup"?Math.round(100*s.power)+" 力":score,aim,active:phase!=="idle",
        mode:world.wet?"rain":world.night?"night":"day",marker:{id:L.ID,name:DESK.name,x:DESK.x,z:DESK.z}});
    }
    function setup(){
      phase="lineup";age=carry=round=0;aim=2;pucks=[];latest=null;loaded=null;
      grip=world.grip;official=true;repeats++;audio("start");
    }
    function newRoll(side,angle,v){
      const u=side==="you"?-.092:.098,du=Math.sin(angle)*v,dv=Math.cos(angle)*v;
      const p=stamp(side,pucks.length,u,TABLE.throat,du,dv);
      if(pucks.some(q=>!q.lost&&Math.hypot(q.u-u,q.v-TABLE.throat)<R*2)){
        // Reuse the other marked launch position, never teleport an earlier
        // signature. Slow slips rarely block the starting crease.
        const choices=[-.42,.41,0,.25,-.25];
        for(const j of choices)if(!pucks.some(q=>!q.lost&&Math.hypot(q.u-j,q.v-TABLE.throat)<R*2)){p.u=j;break;}
      }
      pucks.push(p);phase=side;age=carry=0;loaded=p.id;
      audio(side==="you"?"send":"reply",L.at(p.u,p.v));
    }
    function launchRival(){
      const x=random(seed,repeats*6+round*3),q=random(seed^6077,repeats*6+round*3+1);
      const band=[5.3,6.47,8.16][round]+(x-.5)*2.05;
      newRoll("rival",(q-.5)*.163,Math.sqrt(2*grip*(band-TABLE.throat)));
    }
    function animate(dt){
      age+=dt;
      if(phase!=="you"&&phase!=="rival"){
        // A round can settle while the last piece is still above the well.
        // The handoff timer need not wait, but the visible sink still moves.
        for(const p of pucks)if(p.lost)lowerToTray(p,dt);
      }
      if(phase==="other"){
        if(age>.77)launchRival();
        return;
      }
      if(phase!=="you"&&phase!=="rival")return;
      carry+=dt;let clicks=0;
      for(;carry+1e-8>=FIX;carry-=FIX)clicks+=integrate(pucks,grip);
      if(clicks&&age-lastClick>.17){
        const p=pucks.find(q=>q.hit)||pucks.at(-1);
        audio(p?.lost?"drop":"knock",L.at(p.u,p.v));lastClick=age;
      }else if(age<.17)lastClick=0;
      if((age>.61&&pucks.every(p=>p.lost||speed(p)<.024))||age>9.0){
        // Stop the faint last millimetre. Never move a score point.
        for(const p of pucks)p.du=p.dv=0;
        loaded=null;age=0;carry=0;lastClick=0;ticket++;
        if(phase==="you")phase="other";
        else{
          round++;
          if(round>=PER){phase="done";latest=tally(pucks);audio("result");}
          else phase="lineup";
        }
      }
    }
    function update({p,dt,minutes,rain=0,busy=false}={}){
      world=surface(minutes,rain);blocker=!!busy;
      const review=valid(p)&&Math.abs(p.y-L.Y)<1.6&&p.x>=2790&&p.x<=2811&&
        p.z<=BOUNDS[3]+9&&p.z>=BOUNDS[1]-9;
      const q=!!(!blocker&&review&&near(p,reach));
      if(q!==at||blocker)ticket++;
      at=q;viewing=review&&((phase!=="idle"&&phase!=="done")||xy(p,DESK)<9.45);
      if(!blocker)animate(Number.isFinite(dt)?cap(dt,0,.12):0);
      frame=card();return frame;
    }
    function action({id,at:there,key,serial}={},p){
      if(!frame||serial!==ticket||id!==L.ID||there!=="desk"||!at||!near(p,reach)||
         !(key==="E"?frame.e:key==="F"?frame.f:false))return false;
      if(key==="E"&&(phase==="idle"||phase==="done"))setup();
      else if(phase==="lineup"&&key==="E"){aim=(aim+1)%DIRECTIONS.length;audio("aim");}
      else if(phase==="lineup"&&key==="F")newRoll("you",DIRECTIONS[aim],1.42+3.50*meter(age,world.wet));
      else return false;
      ticket++;frame=card();return true;
    }
    function reset(){
      viewing=at=official=blocker=false;frame=null;ticket++;phase="idle";age=carry=round=aim=0;aim=2;
      pucks=[];loaded=latest=event=null;
    }
    const takeSound=()=>{const e=event;event=null;return e;};
    return Object.freeze({snapshot,update,action,reset,view:()=>frame,takeSound});
  }
  function mount({stage,listen,act}){
    const doc=stage.ownerDocument,el=(t,parent)=>{const n=doc.createElement(t);parent.append(n);return n;};
    const card=el("aside",stage);card.className="cs-streetpulse cs-drift-table";card.hidden=true;
    card.setAttribute("aria-label","岸边滑签");
    const head=el("header",card);head.className="cs-streetpulse__badge";
    const title=el("strong",head),badge=el("span",head);badge.className="cs-streetpulse__rank";
    const note=el("p",card);const controls=el("div",card);controls.className="cs-streetpulse__actions";
    const keys={};
    for(const key of ["E","F"]){
      const b=el("button",controls);b.type="button";b.dataset.driftKey=key;
      b.setAttribute("aria-keyshortcuts",key);listen(b,"click",()=>act(key));keys[key]=b;
    }
    const set=(n,s)=>{if(n.textContent!==s)n.textContent=s;};
    return Object.freeze({update(v,enabled,touch){
      card.hidden=!enabled||!v;if(card.hidden)return false;
      set(title,v.title);set(badge,v.rank);set(note,v.line);
      card.dataset.driftMode=v.mode;card.dataset.driftPhase=v.phase;
      for(const key of ["E","F"]){
        const btn=keys[key],label=v[key.toLowerCase()];btn.hidden=!label;
        if(label)set(btn,(touch?"":key+" ")+label);
      }
      controls.hidden=!v.e&&!v.f;
      return true;
    },dispose(){card.remove();}});
  }
  return Object.freeze({R,EDGE,stamp,integrate,tally,surface,meter,create,mount,DIRECTIONS});
});
