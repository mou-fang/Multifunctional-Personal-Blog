/* 《红灵借半拍》 · N 04. The street performer follows the same pavement as
 * the player. Only a deliberate invitation starts the four-step mirror game. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleRedRunner=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="stadium-red-runner",TITLE="红灵借半拍",KEY="claudeOne:city-shuttle-red-runner:v1";
  const LANE=1.78,ROW=4.65,BEATS=4,WIN=3;
  const scarlet=[.88,.069,.106],amber=[1,.69,.18],ink=[.14,.04,.065],cream=[1,.92,.73];
  const cloth={solid:false,material:13},lit={solid:false,material:6,emission:.76};
  const clamp=t=>Math.min(1,Math.max(0,t)),ease=t=>clamp(t)**2*(3-2*clamp(t));
  function clean(r){
    const blank={v:1,tries:0,wins:0,best:0,last:0,pattern:-1};
    if(r?.v!==1)return blank;
    const {tries,wins,best,last,pattern}=r;
    if(![tries,wins,best,last,pattern].every(Number.isSafeInteger)||tries<1||tries>1e8||
      wins<0||wins>tries||best>BEATS||last<0||last>best||pattern<0||pattern>3||
      (best>=WIN)!==(wins>0)||wins===tries&&last<WIN||tries===1&&last!==best)return blank;
    return {v:1,tries,wins,best,last,pattern};
  }
  function load(storage){
    try{return clean(JSON.parse((storage||globalThis.localStorage).getItem(KEY)));}
    catch{return clean();}
  }
  function save(record,storage){
    try{
      const next=clean(record),old=load(storage);
      if(next.tries<=old.tries||next.wins<old.wins||next.best<old.best)return;
      (storage||globalThis.localStorage).setItem(KEY,JSON.stringify(next));
    }catch{/* A private session still has the current pennant. */}
  }

  function create({gate,ledger,reach,random=Math.random}){
    // Gate origin + 15 m half-road + 4 m pavement + 3.6 m down the white line.
    const x=gate.x,z=gate.z+22.6,y=.38,mark={x,y,z},runner={x,y,z:z+ROW};
    const saved=clean(ledger);
    let phase="idle",age=0,cool=0,serial=0,cue=null,dirty=false,round=0,score=0,
      pattern=0,steps=[],hold=0,judgement="",sound=null,sequence=0;
    const playing=()=>phase==="step"||phase==="judge";
    const near=p=>!!p&&Math.abs(p.x-x)<10&&Math.abs(p.z-z)<10&&Math.abs(p.y-y)<.23;
    const planted=(p,at)=>Math.abs(p.x-at)<.7&&Math.abs(p.z-z)<1.04;
    const facing=p=>-Math.cos(p.yaw)>.72;
    function ready(p){
      return near(p)&&planted(p,x)&&facing(p)&&p.speed<.34&&!p.crouched&&!p.traversal&&!p.carry&&
        (!reach||reach({...p,y:p.y+1.48},{...runner,y:y+1.34}));
    }
    function soundAt(kind,at,pitch=1){
      sound={id:ID+"-"+kind,kind,event:++sequence,oneShot:true,...at,y:y+.75,pitch,radius:16,gain:.83};
    }
    function reset(delay=0){
      phase="idle";age=0;cue=null;cool=delay;sound=null;
    }
    function next(name){phase=name;age=0;hold=0;}
    function routine(){
      const side=pattern&1?1:-1,low=pattern&2?1:3;
      steps=[side,0,-side,0].map((lane,i)=>({x:x+LANE*lane,y,z,low:i===low}));
      next("step");
    }
    function join(ticket,p){
      if(phase!=="offer"||!cue?.e||ticket!==cue.serial||!ready(p))return false;
      // The direction and the low beat can both change. A previous performance
      // never repeats verbatim, even after a save and reload.
      const n=Math.floor(random()*(saved.pattern<0?4:3));
      pattern=saved.pattern>=0&&n>=saved.pattern?n+1:n;
      round=score=0;cue=null;routine();soundAt("trail-stamp",runner);return true;
    }
    function settle(){
      saved.tries++;saved.last=score;saved.best=Math.max(score,saved.best);saved.pattern=pattern;
      if(score>=WIN)saved.wins++;
      dirty=true;next("bow");soundAt(score>=WIN?"browse-bell":"paper-rustle",runner,1.21);
    }
    function guide(p,target){
      if(planted(p,target.x))return p.speed>=.42?"停稳":target.low===!!p.crouched?"稳住":target.low?"蹲下":"起身";
      // Snap only the components already inside the footprint. A sideways
      // camera must still give a correct movement arrow on the touch pad.
      const dx=Math.abs(target.x-p.x)<.7?0:target.x-p.x,dz=Math.abs(z-p.z)<1.04?0:z-p.z;
      const angle=Math.atan2(dx,-dz)-p.yaw;
      return "↑↗→↘↓↙←↖"[((Math.round(4*angle/Math.PI)%8)+8)%8]+" "+Math.hypot(dx,dz).toFixed(1)+"m";
    }
    function present(p){
      if(phase==="idle"){
        cue=null;return;
      }
      if(playing()){
        const target=steps[round],judged=phase==="judge";
        cue={active:true,phase,beat:round+1,score,low:target.low,
          left:judged?0:clamp(1-age/3.2),guide:judged?judgement:guide(p,target)};
        return;
      }
      let line="",e="";
      if(phase==="omen")line="北门白线上多了一双红脚印。有人在等你。";
      if(phase==="offer"){
        if(ready(p)){
          e="跟红灵比步";
          line=saved.tries?"阿绫「上回 "+saved.last+"/4，这次换个步子？」":"阿绫「跟我踩金印，四中三。走开就停。」";
        }else if(!planted(p,x))line="红灵阿绫招手 · "+guide(p,mark)+" 到白线红脚印";
        else line=facing(p)?"站稳再接拍":"转身面向场内的红衣人";
      }
      if(phase==="bow")line=score>=WIN?"合拍 "+score+"/4 · 阿绫把金穗系在北门。":
        "合拍 "+score+"/4 · 阿绫「红结留着，下回接上。」";
      const ticket=e?(cue?.e?cue.serial:++serial):0;
      cue={phase,line,e,serial:ticket};
    }
    function update(p,dt,busy=false){
      const elapsed=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;
      cool=Math.max(0,cool-elapsed);
      if(!near(p)||busy||p.carry||p.traversal||Math.hypot(p.x-x,p.z-runner.z)<1.16){
        if(phase!=="idle")reset(14);
        return;
      }
      if(phase==="idle"){
        if(cool>0||!elapsed||p.crouched||Math.hypot(p.x-x,p.z-runner.z)<1.4)return;
        if(random()>=.65){cool=7+random()*6;return;}
        next("omen");soundAt("paper-rustle",runner);
      }
      if(playing()&&(Math.abs(p.x-x)>3.22||Math.abs(p.z-z)>2.16)){
        reset(14);return;
      }
      age+=elapsed;
      if(phase==="omen"&&age>=1.55){
        next("offer");soundAt("browse-bell",runner,.81);
      }else if(phase==="offer"&&age>=20){
        reset(24);
      }else if(phase==="step"){
        const target=steps[round],on=planted(p,target.x),pose=!!p.crouched===target.low;
        hold=on&&pose&&p.speed<.42&&age>=.72?hold+elapsed:0;
        if(hold>=.23||age>=3.2){
          const hit=hold>=.23;
          judgement=hit?"合拍":!on?"踩偏":!pose?(target.low?"没压低":"没起身"):"慢半拍";
          if(hit)score++;
          next("judge");soundAt(hit?"trail-stamp":"ball",target,hit?1.16:.76);
        }
      }else if(phase==="judge"&&age>=.78){
        if(round+1===BEATS)settle();
        else{round++;next("step");}
      }else if(phase==="bow"&&age>=4.8)reset(24);
      present(p);
    }
    function marker(){
      const record=saved.tries?" 上回 "+saved.last+"/4，最佳 "+saved.best+"/4，金穗 "+saved.wins+" 枚。":"";
      return {kind:"street-life",id:ID,phase:"warmup",...mark,range:8,label:"体育场北门 · "+TITLE,
        detail:"N 04 白线下偶有红衣演员。面向场内站在红脚印上，按互动自愿跟步。移到金印上站稳或蹲伏，四中三。走开即停。"+record};
    }
    function draw(b,audio,events,camera,A,reduced){
      events.push(marker());
      if(Math.abs(camera[1]-y)>11||Math.hypot(camera[0]-x,camera[2]-z)>40)return 0;
      if(sound){audio.push(sound);sound=null;}
      if(phase==="idle"&&!saved.tries)return 0;
      const game=playing(),target=game?steps[round]:null;
      const u=phase==="step"?ease(age/.72):1,previous=steps[round-1];
      const from=previous?.x??x,pos=game?from*(1-u)+target.x*u:x;
      const low=game?Number(!!previous?.low)*(1-u)+Number(target.low)*u:0;
      const lean=phase==="bow"&&!reduced?.48*Math.sin(Math.PI*clamp(age/1.32)):0;
      const signal=game?(target.low?.93:1.56):phase==="bow"?1.04:1.69;
      const hand=[.31,signal-.36*low-.31*lean,.32+.17*lean];
      if(phase!=="idle"&&phase!=="omen"){
        const profile={...A.PROFILES[1],id:ID,top:scarlet,bottom:ink,hat:scarlet,sleeves:true,shoes:amber};
        const moving=!reduced&&phase==="step"&&age<.72;
        const turn=moving?Math.sign(target.x-from)*1.4*Math.sin(Math.PI*u):0;
        const pose={...runner,x:pos,yaw:Math.PI-turn,onDeck:false,name:"红灵 · 阿绫",handTargets:[null,hand],
          inspect:lean,crouch:low,lookYaw:0,lookPitch:.09*low};
        A.drawPerson(b,ID,pose,profile,moving?"run":"wait",reduced?0:age,moving?2.4:0,
          Math.hypot(camera[0]-pos,camera[2]-runner.z),LANE*u);
        // The flag shares the runner's actual wrist and local yaw, including
        // the half turn into the next lane. It never owns a collision shape.
        b.site(ID+"-flag","阿绫的领步旗",pos,runner.z,"沿着白线换手领步",()=>{
          const e=new A.Emitter(b,pose),[a,h,d]=hand,tail=reduced?0:.08*Math.sin(age*3.8);
          e.part("baton",[a,h+.08,d],[.06,.39,.06],amber,{...lit,shape:2,parameter:1});
          e.part("fold",[a+.123,h+.216,d],[.24,.085,.027],scarlet,cloth);
          e.beam("silk",[a+.23,h+.216,d],[a+.42,h-.079,d+tail],.055,scarlet,cloth);
        });
      }
      b.site(ID,TITLE,x,z,"北门白线上的镜像热身",()=>{
        if(saved.tries){
          // Sew the most recent result and the best count under the real
          // N 04 panel. A later miss does not remove an earned gold tassel.
          const dy=4.71,dz=-1.65;
          for(const s of [-1,1]){
            const gold=s===1?saved.wins>0:saved.last>=WIN,c=gold?amber:scarlet,l=gold?.89:.56;
            const k=s*2.35;
            b.part("cord-"+s,k,dy-l/2,dz,.28,l,.04,c,cloth);
            b.triangle("tail-"+s,[[k-.14,dy-l,dz],[k+.14,dy-l,dz],[k,dy-l-.24,dz]],c,cloth);
            for(let j=0;j<(s===1?saved.best:saved.last);j++)
              b.part("stitch-"+s+"-"+j,k,dy-.12-j*.117,dz,.295,.045,.055,cream,lit);
          }
        }
        if(phase==="idle")return;
        for(const lane of game?[-1,0,1]:[0]){
          const k=lane*LANE,on=game&&Math.abs(target.x-x-k)<.01;
          const color=on?(phase==="judge"&&judgement==="合拍"?cream:amber):game?ink:scarlet;
          for(const s of [-1,1]){
            const id=lane+"-"+s;
            b.part("toe-"+id,k+s*.157,.412,.078,.156,.013,.25,color,on||!game?lit:cloth);
            b.part("heel-"+id,k+s*.157,.412,-.119,.127,.013,.096,color,on||!game?lit:cloth);
            if(on||!game)b.part("edge-"+id,k+s*.685,.409,0,.046,.012,2.04,color,lit);
          }
          if(on)for(let j=1;j<=4;j++)b.part("guide-"+j,k,.408,j*.82+.44,.083,.012,.31,color,lit);
        }
      });
      return phase==="idle"||phase==="omen"?0:1;
    }
    return Object.freeze({update,join,near,playing,draw,marker,reset,view:()=>cue,
      drain(){if(!dirty)return null;dirty=false;return {...saved};}});
  }
  return Object.freeze({create,load,save});
});
