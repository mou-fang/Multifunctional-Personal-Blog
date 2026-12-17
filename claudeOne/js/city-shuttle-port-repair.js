/* Seven's handcart. The player flips two real wayside levers and releases
 * a tagged parcel. No teleports, inventory edits, or client-supplied route. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-port-repair-lot"):root.CityShuttlePortRepairLot);
  if(node)module.exports=api;
  else root.CityShuttlePortRepair=api;
})(typeof globalThis==="object"?globalThis:this,function(L){
  "use strict";
  const {SPAWN,CONSOLE,SWITCHES,SHOPS,PATHS,Y}=L;
  const STATIONS=Object.freeze([CONSOLE,...SWITCHES]);
  const tag=i=>SHOPS[i].tag,shop=i=>SHOPS[i].name;
  const valid=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const human=(p,q)=>distance(p,q)<1.56&&Math.abs(p.y-q.y)<.22;
  const roundY=(p,q)=>({...p,y:q});
  const cargo=(name,to)=>Object.freeze({name,to});
  const JOBS=Object.freeze([
    cargo("一盒圆灯片",0),cargo("三角补帆布",1),cargo("方瓷把手",2)
  ]);
  const paths=PATHS.map(p=>{
    let total=0;
    return {get length(){return total;},parts:p.slice(1).map((end,i)=>{
      const at=p[i],dx=end[0]-at[0],dz=end[1]-at[1],length=Math.hypot(dx,dz);
      const row={at,dx,dz,length,lo:total,hi:total+length,yaw:Math.atan2(dx,-dz)};total+=length;return row;
    })};
  });
  function pose(index,metres,back=false){
    const route=paths[index],d=clamp(metres,0,route.length);
    const a=route.parts.find(q=>q.hi>=d)||route.parts.at(-1);
    const t=(d-a.lo)/a.length;
    // Wheels stay on the measured rail. Only the marker's small yaw changes
    // smoothly at joins; the cart never takes a chord off the actual path.
    const j=route.parts.indexOf(a),current=a.yaw,older=route.parts[j-1]?.yaw??current,next=route.parts[j+1]?.yaw??current;
    const dif=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const yaw=current+dif(current,older)*clamp(1-(d-a.lo)/1.16)*.5+dif(current,next)*clamp(1-(a.hi-d)/1.16)*.5;
    return {x:a.at[0]+a.dx*t,y:Y,z:a.at[1]+a.dz*t,yaw,back};
  }
  function shift(minutes,rain){
    const min=Number.isFinite(minutes)?((minutes%1440)+1440)%1440:720,wet=Number.isFinite(rain)?clamp(rain):0;
    return Object.freeze({min,night:min<370||min>=1125,rain:wet,wet:wet>.24});
  }
  const nearest=(p,reach)=>{
    if(!valid(p))return null;
    return STATIONS.find(q=>human(p,q)&&(!reach||reach(roundY(p,p.y+.84),roundY(q,q.y+.84))))||null;
  };
  function reports(code,night,wet){
    const first=(code+(night?2:1)+(wet?1:0))%3,end=wet?2:1;
    return [JOBS[first],JOBS[(first+end)%3],JOBS[(first+3-end)%3]];
  }
  function create({seed=7,reach}={}){
    let snap=null,ticket=0,at=null,stage="idle",orders=null,index=0,run=0,miss=0,good=0,
      flags=[false,false],cargoIndex=-1,position=0,speed=0,age=0,dtEnd=0,ping=null,seq=0,
      planned=null,visible=false,blocked=false,mode=shift(),way=null,loaded=false,stamp=0,noted=null,yielding=false,prior=null,vx=0,vz=0;
    const nextDestination=()=>flags[0]?0:flags[1]?1:2;
    const issue=()=>orders?.[index]||null;
    const activelyMoving=()=>stage==="out"||stage==="dwell"||stage==="back";
    const auth=()=>({at:at?.id||"",serial:ticket});
    function audio(type,q){ping={id:++seq,type,q};}
    function relocate(){
      ticket++;snap=null;at=null;stage="idle";orders=null;index=0;run=0;miss=0;good=0;flags=[false,false];
      cargoIndex=-1;position=speed=age=dtEnd=stamp=0;ping=null;planned=null;visible=blocked=false;
      way=null;loaded=false;noted=null;yielding=false;prior=null;vx=vz=0;
    }
    function begin(){
      planned=mode;orders=reports(Math.max(0,seed|0)+run++,planned.night,planned.wet);index=miss=good=stamp=0;
      flags=[false,false];stage="route";way=null;loaded=true;noted=null;audio("paper",CONSOLE);
    }
    function go(){
      cargoIndex=nextDestination();stage="out";position=speed=age=0;loaded=true;way=null;noted=null;
      audio("send",CONSOLE);
    }
    function finish(){
      const cargo=issue(),right=cargo&&cargoIndex===cargo.to;
      loaded=!right;
      if(right){stamp|=1<<cargoIndex;good++;}
      else miss++;
      way=right?"回签":"送错";
      noted={cargo:cargo?.name,to:cargoIndex,right};
      stage="dwell";age=0;dtEnd=mode.wet?1.24:1.06;
      audio(right?"stamp":"wrong",SHOPS[cargoIndex]);
    }
    function returnHome(){
      const prior=noted?.right;
      if(prior)index++;
      stage=index>=3?"done":"route";
      position=speed=age=0;loaded=stage!=="done";
      if(stage==="done")audio("done",CONSOLE);
      else audio("land",CONSOLE);
    }
    function move(dt,p){
      yielding=false;
      if(!activelyMoving())return;
      age+=dt;
      const path=paths[cargoIndex];
      if(stage==="dwell"){
        if(age>=dtEnd){stage="back";age=0;speed=0;}
        return;
      }
      const out=stage==="out",remaining=out?path.length-position:position;
      const max=mode.wet?5.32:6.40,braking=3.45,accel=5.65;
      let stopNow=false;
      if(valid(p)&&Math.abs(p.y-Y)<1.05){
        const present=pose(cargoIndex,position,!out),ahead=pose(cargoIndex,position+(out?1:-1)*Math.min(2.63,remaining),!out);
        const dx=present.x-p.x,dz=present.z-p.z,span=Math.max(.001,distance(ahead,present));
        const aheadSpeed=Math.max(.92,speed);
        const rx=(ahead.x-present.x)/span*aheadSpeed-vx,rz=(ahead.z-present.z)/span*aheadSpeed-vz;
        const t=clamp(-(dx*rx+dz*rz)/Math.max(.001,rx*rx+rz*rz),0,.56);
        const projected=t>0&&Math.hypot(dx+rx*t,dz+rz*t)<1.52;
        const current=Math.hypot(dx,dz);
        stopNow=current<1.25;
        yielding=current<1.56||distance(p,ahead)<1.59||projected;
      }
      const v=yielding?0:Math.min(max,Math.sqrt(2*braking*Math.max(0,remaining)));
      speed=stopNow?0:Math.max(0,speed+clamp(v-speed,-(yielding?9.6:braking)*dt,accel*dt));
      const delta=speed*dt;
      if(!yielding&&remaining<=Math.max(delta,.014)){
        position=out?path.length:0;speed=0;
        if(out)finish();else returnHome();
      }else position=clamp(position+(out?delta:-delta),0,path.length);
    }
    function card(){
      if(!visible||blocked)return null;
      const p=issue(),lane=nextDestination(),near=at?.id||"";
      let title="东港 · 七号修件",line="",e="",f="",target=null;
      let badge=good+"/3 回签",lock=false;
      if(stage==="idle"){
        line=near==="desk"?"交班前要送三件货。先认工单，再去扳岔。":"找轨道边的发车台，帮忙送三件修理料。";
        if(near==="desk")e="领这批工单";
        target=CONSOLE;
      }else if(stage==="route"){
        title=tag(p.to)+" · "+p.name;
        line=near==="desk"?"当前去 "+tag(lane)+" "+shop(lane)+"。工单指定 "+tag(p.to)+"。":
          near==="fork-one"?(flags[0]?"一号岔通 A 灯片作坊。":"一号岔直行至二号，供 B / C。"):
          near==="fork-two"?(flags[1]?"二号岔通 B 补帆棚。":"二号岔直行至 C 搪瓷铺。"):
          way==="送错"?"货原样退回。看工单，重拨岔位再发一次。":
          "工单送 "+shop(p.to)+"。"+(lane===p.to?"两岔位置正确，回发车台。":"用实际岔杆改道。");
        if(near==="desk")f="发小车";
        if(near==="fork-one")e=flags[0]?"拨向二号":"拨向 A";
        if(near==="fork-two")e=flags[1]?"拨向 C":"拨向 B";
        target=lane===p.to?CONSOLE:(p.to===0||flags[0]?SWITCHES[0]:SWITCHES[1]);
      }else if(stage==="done"){
        title="三件全收齐";
        line=miss?"退了 "+miss+" 趟，三张单都回签了。":"三张单都一次回签。把交班牌翻到背面。";
        if(near==="desk")e="换下一批";
        target=CONSOLE;
      }else{
        title=stage==="dwell"?(noted?.right?"收件回签":"原件退还"):"小车在轨上";
        line=yielding?"小车正在让路。往轨道边挪一步，它就继续。":stage==="out"?"正在驶往 "+tag(cargoIndex)+" "+shop(cargoIndex)+"。":
          stage==="back"?(loaded?"带着原件回厂，等它停稳再拨岔。":"送达，小车空载回发车台。"):
          noted?.right?"工棚收下了 "+noted.cargo+"。":"这里不是这件货的目的地。";
        badge=good+"/3 回签";lock=!!near;target=stage==="back"?CONSOLE:SHOPS[cargoIndex];
      }
      return Object.freeze({id:L.ID,...auth(),title,line,e,f,phase:stage,badge,active:stage!=="idle",
        lock,mode:mode.wet?"rain":mode.night?"night":"day",score:good,target:target?.name,
        marker:target?{id:"crane-seven-"+target.id,x:target.x,z:target.z,name:target.name}:null});
    }
    function update({p,dt=0,minutes,rain=0,busy=false}={}){
      const delta=clamp(Number.isFinite(dt)?dt:0,0,.12);
      mode=shift(minutes,rain);blocked=!!busy;
      visible=valid(p)&&Math.abs(p.y-Y)<2&&p.x>L.BOUNDS[0]-4&&p.x<L.BOUNDS[2]+4&&
        p.z>L.BOUNDS[1]-5&&p.z<L.BOUNDS[3]+9;
      const q=!busy&&visible?nearest(p,reach):null;
      // Unlimited frame refreshes keep a valid ticket alive, but moving out
      // of reach or changing state cannot authorize replayed key packets.
      if(q!==at||busy)ticket++;
      at=q;
      if(valid(p)&&prior&&delta>.0001&&distance(p,prior)<1.8){
        vx=clamp((p.x-prior.x)/delta,-9.5,9.5);vz=clamp((p.z-prior.z)/delta,-9.5,9.5);
      }else{vx=0;vz=0;}
      prior=valid(p)&&!busy?{x:p.x,z:p.z}:null;
      if(!busy)move(delta,p);
      snap=card();
      return snap;
    }
    function action({at:id,serial,key}={},p){
      if(blocked||!snap||!at||id!==at.id||serial!==ticket||nearest(p,reach)!==at||
         !(key==="E"?snap.e:key==="F"?snap.f:false))return false;
      if((stage==="idle"||stage==="done")&&key==="E"&&at===CONSOLE)begin();
      else if(stage==="route"&&at===CONSOLE&&key==="F")go();
      else if(stage==="route"&&key==="E"&&SWITCHES.includes(at)){
        const i=SWITCHES.indexOf(at);flags[i]=!flags[i];way=null;audio("lever",at);
      }else return false;
      ticket++;snap=card();return true;
    }
    function world(){
      const handcart=cargoIndex>=0&&activelyMoving()?pose(cargoIndex,position,stage==="back"):pose(0,0);
      return Object.freeze({shift:mode,planned,stage,job:issue(),run,loaded,speed,stamp,route:cargoIndex,noted,yielding,
        score:good,miss,age,flags:flags.slice(),position:{...handcart,distance:position},progress:index,
        indicator:at?.id||""});
    }
    function takeSound(){const p=ping;ping=null;return p;}
    return Object.freeze({update,action,view:()=>snap,relocate,world,takeSound});
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    const make=(tag,parent)=>{const e=d.createElement(tag);parent.appendChild(e);return e;};
    const card=make("aside",stage);card.className="cs-streetpulse cs-port-repair";card.hidden=true;
    card.setAttribute("aria-label","七号修件工单");
    const head=make("header",card);head.className="cs-streetpulse__badge";
    const title=make("strong",head),badge=make("span",head);badge.className="cs-streetpulse__rank";
    const hint=make("p",card);hint.setAttribute("aria-live","polite");
    const actions=make("div",card);actions.className="cs-streetpulse__actions";
    const keys={};
    for(const key of ["E","F"]){
      const btn=make("button",actions);btn.type="button";btn.dataset.portKey=key;
      btn.setAttribute("aria-keyshortcuts",key);listen(btn,"click",()=>act(key));keys[key]=btn;
    }
    const put=(e,s)=>{if(e.textContent!==s)e.textContent=s;};
    return Object.freeze({update(q,enabled,touch){
      card.hidden=!enabled||!q;
      if(card.hidden)return false;
      put(title,q.title);put(badge,q.badge);put(hint,q.line);
      if(card.dataset.portMode!==q.mode)card.dataset.portMode=q.mode;
      if(card.dataset.portPhase!==q.phase)card.dataset.portPhase=q.phase;
      for(const key of ["E","F"]){
        const label=q[key.toLowerCase()],btn=keys[key];
        btn.hidden=!label;if(label)put(btn,(touch?"":key+"  ")+label);
      }
      actions.hidden=!q.e&&!q.f;return true;
    },dispose(){card.remove();}});
  }
  return Object.freeze({create,shift,mount,nearest,pose,STATIONS,JOBS});
});
