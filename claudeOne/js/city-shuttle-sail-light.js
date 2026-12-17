/* Cloth and stencil puzzle on three permanent quay workstations. The same
 * ordered physical aperture model feeds the gold/cyan lenses and E/F cues. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-sail-light-lot"):root.CityShuttleSailLightLot);
  if(n)module.exports=api;else root.CityShuttleSailLight=api;
})(typeof globalThis==="object"?globalThis:this,function(L){
  "use strict";
  const {HANDOFF,DRY,LAMP,TEA_HOOK,WALK_HOOK,Y}=L;
  const STATIONS=Object.freeze([HANDOFF,DRY,LAMP,TEA_HOOK,WALK_HOOK]);
  const sig=(name,code)=>Object.freeze({name,code:Object.freeze(code)});
  const FABRIC=Object.freeze([sig("顺针布",[0,1,2]),sig("回纹布",[0,2,1]),sig("盐花布",[0,2,2])]);
  const SHAPES=Object.freeze(["圆","三角","方"]);
  const read=(cloth,turn)=>Object.freeze(FABRIC[cloth].code.map((_,i,a)=>a[(i+turn)%a.length]));
  const EQ=(a,b)=>a.every((n,i)=>n===b[i]);
  const words=a=>a.map(i=>SHAPES[i]).join(" · ");
  const len=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const valid=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const clamp=(n,max=1)=>Math.max(0,Math.min(max,n));
  const wrap=n=>((n%1440)+1440)%1440;
  const lamps=Object.freeze([[.41,.82,.93],[.97,.73,.28],[.95,.51,.37]].map(Object.freeze));
  function climate(minutes,rain){
    const minute=Number.isFinite(minutes)?wrap(minutes):720,wet=Number.isFinite(rain)?clamp(rain):0;
    return Object.freeze({minute,wet,rain:wet>.244,night:minute<369||minute>=1115});
  }
  function matching(p,q,reach){
    return valid(p)&&len(p,q)<1.46&&Math.abs(p.y-q.y)<.19&&(!reach||reach({...p,y:p.y+.96},{...q,y:q.y+.96}));
  }
  function plan(seed,number,mode,firstStamp){
    const bias=mode.night?2:0,w=mode.rain?3:0;
    const c=(seed+number+bias+w)%3,r=(Math.floor(seed/3)+number+w*2+(mode.night?1:0))%3;
    return Object.freeze({c,r,code:read(c,r),mode,firstStamp:!!firstStamp});
  }
  function create({seed=13,reach}={}){
    seed=(Math.max(0,seed|0)>>>0);
    let stage="idle",mode=climate(0,0),job=null,cycle=0,ticket=0,sound=null,emitId=0,
      place=null,frame=null,vis=false,busy=false,selected=0,fitted=-1,turn=0,result="",verifyAge=0,
      tries=0,which="",supportWas=false,done=0,now=0;
    function reset(){
      stage="idle";job=null;selected=0;fitted=-1;turn=0;verifyAge=0;tries=0;which="";done=0;
      result="";place=null;vis=false;frame=null;sound=null;ticket++;
    }
    function play(k,q){sound={id:++emitId,k,q};}
    function run(){
      job=plan(seed,cycle++,mode,supportWas);
      selected=0;fitted=-1;turn=0;tries=0;verifyAge=0;which="";result="";stage="cloth";
      play("slip",HANDOFF);
    }
    const ready=()=>fitted>=0&&EQ(job.code,read(fitted,turn));
    const exposed=()=>fitted>=0?read(fitted,turn):null;
    function card(){
      if(!vis||busy)return null;
      const at=place?.id||"",heading=job?words(job.code):"旧灯 · 待修";
      let title="东港 · 北岸帆灯",e="",f="",line="",target=HANDOFF;
      if(stage==="idle"){
        line=at==="canteen"?(supportWas?"修件市集的补帆到了。给下一班再拼一盏灯。":"交班前试一盏灯。记三片亮窗的形状。"):"先到热汤台收夜班灯纸。";
        if(at==="canteen")e="领灯纸";
      }else if(stage==="cloth"||stage==="aim"){
        const flash=at==="bench",rack=at==="canvas",pattern=FABRIC[selected];
        title=stage==="cloth"?"晒帆架 · 先选布":"用透灯看三个窗";
        target=stage==="cloth"?DRY:fitted!==job.c?DRY:LAMP;
        if(rack){
          line="现在是 "+pattern.name+"："+words(pattern.code)+"。夹上它带去透灯。";
          e="换一块布";f="夹上帆片";
        }else if(flash&&stage==="aim"){
          line="透出 "+words(exposed())+"。对上灯纸才亮。";
          e="转一格光片";f="试点亮";
        }else line=stage==="cloth"?"去西侧晒帆架。图样顺序能转，形状数量不能改。":
          result==="wrong"?"刚才没对上，回西边换布或在灯台再转一格。":"从晒帆架沿白线过来，在北侧验光台把三格对齐。";
      }else if(stage==="test"){
        title="灯罩正在试亮";line="先看实物，等三格稳定。";target=LAMP;
      }else if(stage==="carry"){
        title="帆灯已经修好";target=HANDOFF;
        line=at==="canteen"?"你来定：灯暖一处等人的桌，还是照着回码头的路？":"回热汤台，把这盏灯送给夜班。";
        if(at==="canteen"){e="挂热汤台";f="挂回程架";}
      }else if(stage==="hang"){
        title="把灯挂上去";target=which==="tea"?TEA_HOOK:WALK_HOOK;
        line="走到 "+target.name+"，把灯挂牢。";
        if(place===target)e="挂好帆灯";
      }else if(stage==="done"){
        target=HANDOFF;title=which==="tea"?"这桌留灯":"回程带点亮";
        line=which==="tea"?"挂灯的人喝上了汤。台边留了一把凳。":"晚到的人沿灯走到遮棚，袖口再没有滴一路。";
        if(at==="canteen")e="换一张灯纸";
      }
      return Object.freeze({id:L.ID,title,line,badge:heading,e,f,at,serial:ticket,phase:stage,
        mode:mode.rain?"rain":mode.night?"night":"day",active:stage!=="idle",
        marker:{id:L.ID+"-"+target.id,name:target.name,x:target.x,z:target.z}});
    }
    function update({p,dt=0,time,minutes,rain=0,oldRepair=false,blocked=false}={}){
      mode=climate(minutes,rain);if(Number.isFinite(time))now=time;
      supportWas=!!oldRepair;busy=!!blocked;
      vis=valid(p)&&Math.abs(p.y-Y)<1.7&&p.x>2728&&p.x<2786&&p.z<-1360&&p.z>-1434;
      const q=vis&&!busy?STATIONS.find(q=>matching(p,q,reach))||null:null;
      if(q!==place||busy)ticket++;
      place=q;
      if(stage==="test"&&!busy){
        verifyAge+=clamp(Number.isFinite(dt)?dt:0,.12);
        if(verifyAge>=.91){
          if(ready()){stage="carry";play("match",LAMP);result="match";}
          else{stage="aim";play("misfit",LAMP);result="wrong";tries++;}
          ticket++;
        }
      }
      frame=card();return frame;
    }
    function action({id,serial,at,key}={},p){
      if(!frame||id!==L.ID||serial!==ticket||!place||at!==place.id||!matching(p,place,reach)||
        !(key==="E"?frame.e:key==="F"?frame.f:false))return false;
      if(place===HANDOFF&&(stage==="idle"||stage==="done")&&key==="E")run();
      else if(place===DRY&&(stage==="cloth"||stage==="aim")){
        if(key==="E"){selected=(selected+1)%3;play("cloth",DRY);}
        else{fitted=selected;stage="aim";result="";play("clamp",DRY);}
      }else if(place===LAMP&&stage==="aim"){
        if(key==="E"){turn=(turn+1)%3;result="";play("wheel",LAMP);}
        else{stage="test";verifyAge=0;play("click",LAMP);}
      }else if(place===HANDOFF&&stage==="carry"){
        which=key==="E"?"tea":"walk";stage="hang";play("slip",HANDOFF);
      }else if(stage==="hang"&&key==="E"&&place===(which==="tea"?TEA_HOOK:WALK_HOOK)){
        stage="done";done++;play("hang",place);
      }else return false;
      ticket++;frame=card();return true;
    }
    const world=()=>Object.freeze({stage,job,selected,fitted,turn,result,verifyAge,tries,which,done,now,mode,
      pattern:exposed(),ok:!!job&&ready()});
    const takeSound=()=>{const s=sound;sound=null;return s;};
    return Object.freeze({update,action,world,takeSound,reset,view:()=>frame});
  }
  function mount({stage,listen,act}){
    const doc=stage.ownerDocument;
    const el=(t,p)=>{const n=doc.createElement(t);p.append(n);return n;};
    const card=el("aside",stage);card.className="cs-streetpulse cs-sail-light";card.hidden=true;
    card.setAttribute("aria-label","北岸帆灯");
    const head=el("header",card);head.className="cs-streetpulse__badge";
    const name=el("strong",head),badge=el("span",head);badge.className="cs-streetpulse__rank";
    const note=el("p",card);note.setAttribute("aria-live","polite");
    const action=el("div",card);action.className="cs-streetpulse__actions";
    const keys={};
    for(const key of ["E","F"]){
      const a=el("button",action);a.dataset.sailKey=key;a.type="button";
      a.setAttribute("aria-keyshortcuts",key);listen(a,"click",()=>act(key));keys[key]=a;
    }
    const set=(a,t)=>{if(a.textContent!==t)a.textContent=t;};
    return Object.freeze({update(v,enabled,touch){
      card.hidden=!enabled||!v;if(card.hidden)return false;
      set(name,v.title);set(badge,v.badge);set(note,v.line);
      if(card.dataset.sailMode!==v.mode)card.dataset.sailMode=v.mode;
      if(card.dataset.sailPhase!==v.phase)card.dataset.sailPhase=v.phase;
      for(const k of ["E","F"]){
        const a=keys[k],label=v[k.toLowerCase()];
        a.hidden=!label;if(label)set(a,(touch?"":k+" ")+label);
      }
      action.hidden=!v.e&&!v.f;
      return true;
    },dispose(){card.remove();}});
  }
  return Object.freeze({climate,plan,create,mount,read,SHAPES,FABRIC,lamps,STATIONS});
});
