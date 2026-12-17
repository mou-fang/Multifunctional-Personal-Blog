/* The thirteenth empty tin: local chance, visible causes and two persistent consequences. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleVending=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const ID="flower-vending-13",TITLE="第十三只空罐",Y=.36;
  const MACHINE=Object.freeze({x:1025,y:Y,z:1676});
  const point=(id,title,x,z,r=.87)=>Object.freeze({id,title,x,y:Y,z,r});
  const SITES=Object.freeze({
    repair:point("repair","红贩卖机 · 光眼",1024.28,1677.24),
    tune:point("tune","饮水台 · 空罐共鸣架",1025.82,1679.79),
    callback:point("callback","分类盘 · 巷口日报",1023.64,1678.74,.93)
  });
  const CANS=Object.freeze([
    Object.freeze({id:"red",title:"红罐",at:point("can-red","红罐",1022.45,1677.66,.72),ink:[.85,.27,.20],delay:.21,span:1.83}),
    Object.freeze({id:"blue",title:"蓝罐",at:point("can-blue","蓝罐",1027.16,1678.46,.72),ink:[.25,.62,.87],delay:.82,span:2.35}),
    Object.freeze({id:"gold",title:"黄罐",at:point("can-gold","黄罐",1023.58,1679.82,.72),ink:[.89,.68,.22],delay:1.41,span:2.55})
  ]);
  const NOTES=Object.freeze(["high","low"]);
  const TALES=Object.freeze({repair:{
    title:"静音光眼",saved:"摊主把旧读头拆下，夹在蓝色回收盘上。别再把雨点或乱飞的小票当零钱。",
    visit:"饮水台边的人听见真车铃了。蓝盘里只有分好类的罐盖，机身只在真有人时亮。"
  },tune:{
    title:"整点空罐班",saved:"两只空罐挂上共鸣柱；灯字改成「免费听一小节」，不再是假找零。",
    visit:"陆姨靠在架旁等节拍。她说楼上邻居听一响，顺手把晾衣杆敲成了第四声。"
  }});
  const WITNESSES=Object.freeze([
    Object.freeze({id:"lu",profile:19,route:Object.freeze([[1029.40,1677.90],[1027.98,1679.12],[1027.47,1680.04]].map(Object.freeze))}),
    Object.freeze({id:"yu",profile:10,route:Object.freeze([[1022.40,1684.60],[1022.42,1682.70],[1022.10,1681.19]].map(Object.freeze))})
  ]);
  const MOUTH=Object.freeze({x:1025,y:1.10,z:1676.61}),LOW=Y+.0801;
  const ARRIVAL_ID="flower-goose-crossing";
  const ACCESS=Object.freeze([[812.75,1754.2],[825,1754.2],[837.25,1754.2],
    [838.72,1734.98],[838.72,1716.12],[838.72,1697.26],[838.72,1678.40],
    [838.72,1659.54],[838.72,1647.24],[839.54,1646.42],[858.4,1646.42],[877.26,1646.42],
    [896.12,1646.42],[914.98,1646.42],[933.84,1646.42],[952.7,1646.42],[971.56,1646.42],
    [986.32,1646.42],[995.34,1649.7],[1014.2,1668.56],[1020.76,1669.38],[1021.58,1670.2],
    [1024.04,1677.58],[SITES.repair.x,SITES.repair.z]].map(Object.freeze));
  const len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  function mix(a,b,t){return a+(b-a)*t;}
  function random(seed){
    let n=seed>>>0;return ()=>{
      n=(n+0x6d2b79f5)>>>0;let a=Math.imul(n^(n>>>15),n|1);
      a^=a+Math.imul(a^(a>>>7),a|61);
      return ((a^(a>>>14))>>>0)/4294967296;
    };
  }
  function clean(o){
    const v=o?.v===1?o:{},kind=typeof v.kind==="string"&&Object.hasOwn(TALES,v.kind)?v.kind:null;
    return {v:1,rev:Number.isSafeInteger(v.rev)&&v.rev>=0&&v.rev<1e9?v.rev:0,
      kind,wet:!!kind&&v.wet===true,seen:!!kind&&v.seen===true};
  }
  function shape(can,age,wet=false){
    const span=can.span*(wet?1.27:1);
    const u=age>=span-1e-9?1:clamp(age/span,0,1),t=u<.28?0:(u-.28)/.72,exitX=1025+(can.at.x-1025)*.095,exitZ=1677.04;
    let x,y,z;
    if(u<.28){
      const a=u/.28;
      x=mix(MOUTH.x,exitX,a);z=mix(MOUTH.z,exitZ,a);
      y=mix(MOUTH.y,LOW,a*a)+.021*Math.sin(a*Math.PI);
    }else{
      const e=t*(2-t),bend=.17*Math.sin(t*Math.PI);
      x=mix(exitX,can.at.x,e)+bend;
      z=mix(exitZ,can.at.z,e)+bend*.50;
      y=LOW+Math.abs(Math.sin(t*Math.PI*3))*(1-t)*.019;
    }
    return {x,y,z,spin:u*13-1.3*(u*u),angle:0,yaw:Math.PI/2+Math.atan2(can.at.x-exitX,can.at.z-exitZ),
      stopped:u>=1,rest:span,drop:age>0};
  }
  function walk(route,age){
    let at=Math.max(0,age);
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(at<=length){
        const t=at/length;
        return {x:a[0]+dx*t,y:Y,z:a[1]+dz*t,yaw:Math.atan2(dx,dz),travel:age,walk:true};
      }
      at-=length;
    }
    const p=route.at(-1);
    return {x:p[0],y:Y,z:p[1],yaw:Math.atan2(MACHINE.x-p[0],MACHINE.z-p[1]),travel:age,walk:false};
  }
  function create({seed=Math.floor(Math.random()*0x100000000),ledger,reach}={}){
    const rng=random(seed),saved=clean(ledger);
    let t=0,phase="idle",at=null,serial=0,stamp="",view=null,dirty=null,due=null,endingAt=0,
      onset=0,weather=false,run=0,chosenCans=[],deployed=[],held=[],
      disposition=null,witnessStop=0,pulse=null,sounds=[],soundSeq=0,observation=null,hint="",hintEnd=0,
      holdEnd=0,revisitPending=!!saved.kind&&!saved.seen,archived=[],recital=null;
    function say(text){
      hint=text;hintEnd=t+2.4;
    }
    function spendSound(kind,index,location=MACHINE){
      sounds.push({id:ID+"-"+kind,kind,event:++soundSeq,location,index:index??0});
      if(sounds.length>24)sounds.shift();
    }
    function setCycle(rain){
      phase="omen";weather=rain>=.22;run++;onset=t;observation={omenFor:2.10+rng()*1.52,
        life:25+rng()*5.5,stagger:0,started:null,schedule:null};
      const ordered=CANS.slice();
      for(let i=ordered.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[ordered[i],ordered[j]]=[ordered[j],ordered[i]];}
      chosenCans=ordered;
      deployed=[];held=[];archived=[];pulse=null;disposition=null;
      const first=rng()<.5?"low":"high";
      observation.schedule=[first,NOTES[weather?1-NOTES.indexOf(first):Math.floor(rng()*2)],NOTES[Math.floor(rng()*2)]];
      spendSound(weather?"drip":"jitter",1);
    }
    function end(kind){
      if(kind){
        saved.rev=Math.min(999999999,saved.rev+1);saved.kind=kind;saved.wet=weather;saved.seen=false;
        dirty={...saved};disposition=kind;revisitPending=false;
        say(TALES[kind].saved);spendSound(kind,7);
      }else{
        say("余姨把空罐拨回蓝盘，说等白天再看。你可以继续走。");spendSound("close",8);
      }
      endingAt=t;witnessStop=Math.max(0,t-onset-1.1);archived=held.slice();held=[];phase="end";pulse=null;
    }
    function returns(){
      phase="revisit";holdEnd=t+16;recital=saved.kind==="tune"?{at:t,count:0}:null;
      if(!recital)spendSound("bell",3);
    }
    function near(p,site){
      return finite(p)&&Math.abs(p.y-site.y)<.38&&len(p,site)<=site.r&&(!reach||reach(p,site));
    }
    function shell(p,busy){
      if(busy||!finite(p)||Math.abs(p.y-Y)>.52||len(p,MACHINE)>8.2)return null;
      let d=Infinity,choice=null;
      const candidates=Object.values(SITES).concat(phase==="spill"?chosenCans.filter(c=>{
        const info=deployed.find(a=>a.id===c.id);
        return info?.rested&&!held.includes(c.id)&&held.length<2;
      }).map(c=>c.at):[]);
      for(const q of candidates){
        const dist=len(p,q);
        if(dist<d&&near(p,q)){d=dist;choice=q;}
      }
      return choice;
    }
    function reason(){return weather?"雨滴排成排，蓝灯把三声水滴当成了零钱。":"跑偏的小票堵在光眼前，黄灯忽明忽暗，清脆地响一长一短。";}
    function build(p,busy){
      const local=!busy&&finite(p)&&Math.abs(p.y-Y)<.52&&len(p,MACHINE)<8.2;
      if(!local)return null;
      const site=at?.id||"",owned=held.length;
      let line="",e=null,f=null,progress=null,marker=null;
      if(phase==="idle"&&saved.kind&&!saved.seen)line="两位路人走远了。下次经过，旧机留下的东西还在。";
      else if(phase==="omen")line=reason();
      else if(phase==="spill"){
        line=owned>=2?"手上是两只空罐。机身查光眼，饮水台边可留一小节。":
          "空罐落在铺面上；靠近已经停住的罐再拾取（"+owned+"/2）。";
        if(site.startsWith("can-")&&owned<2){
          const can=chosenCans.find(q=>q.at.id===site);
          if(can)e="捡起 "+can.title;
        }
        if(owned>=2&&site==="repair")e="校对光眼";
        if(owned>=2&&site==="tune")e="把空罐挂上音架";
      }else if(phase==="calibrate"){
        line=hint&&t<hintEnd?hint:reason()+" 按机身预兆校对相应件。";
        if(site==="repair"){e="掀开挡眼的小票";f="倒掉接雨托盘";}
        marker=SITES.repair;
      }else if(phase==="stabilize"){
        line=t>=holdEnd?"复原灯长亮：现在合上光眼。":"短灯闪时先别合盖。等稳定后收尾。";
        if(site==="repair"&&t>=holdEnd)e="合盖并归放旧读头";
        marker=SITES.repair;
      }else if(phase==="tune"){
        const now=t-pulse.at,window=now>=.31&&now<=1.24,note=observation.schedule[pulse.step];
        line=window?(note==="high"?"▲ 高音 · 敲短罐":"▼ 低音 · 敲长罐"):(hint&&t<hintEnd?hint:"等牌灯定下来，再碰罐沿。");
        progress=(pulse.step+1)+"/3";
        if(site==="tune"&&window){e="▲ 高音";f="▼ 低音";}
        marker=SITES.tune;
      }else if(phase==="end"){
        line=hint&&t<hintEnd?hint:disposition?"两位来客沿原路走了。下次经过，看看留下来的东西。":"这一阵过去了，轴道照常通行。";
      }else if(phase==="revisit"){
        line=TALES[saved.kind]?.visit||"分类盘边有一张新条子。";
        if((site==="callback"||site==="tune"||site==="repair")&&!saved.seen)e="看看留在这里的东西";
      }else return null;
      return {serial,title:TITLE,phase,at:site,line,e,f,progress,marker,held:owned,wet:weather,outcome:saved.kind};
    }
    function refresh(p,busy){
      at=shell(p,busy);
      const v=build(p,busy),tok=v?[v.phase,v.at,v.e,v.f,v.progress].join("|"):"";
      if(tok!==stamp){stamp=tok;serial++;}
      view=v?{...v,serial}:null;
      return view;
    }
    function update(p,elapsed=0,rain=0,busy=false){
      t+=clamp(Number.isFinite(elapsed)?elapsed:0,0,.12);
      const enter=finite(p)&&Math.abs(p.y-Y)<.54&&len(p,MACHINE)<16;
      const visible=finite(p)&&Math.abs(p.y-Y)<.65&&len(p,MACHINE)<33;
      // An obscured pose (menus/cameras/vehicles) is not a physical departure.
      if(finite(p)&&!enter&&saved.kind&&!saved.seen)revisitPending=true;
      if(revisitPending&&enter&&saved.kind&&!saved.seen&&phase==="idle"&&!busy){revisitPending=false;returns();}
      if(phase==="idle"&&visible&&!busy&&(!saved.kind||saved.seen)){
        phase="waiting";due=t+7.1+rng()*27.4;
      }
      if(phase==="waiting"&&t>=due)setCycle(rain);
      if(phase==="omen"){
        const bells=weather?[.31,.72]:[.69];
        while(observation.stagger<bells.length&&t-onset>=bells[observation.stagger])
          spendSound(weather?"drip":"jitter-tail",2+observation.stagger++);
      }
      if(phase==="omen"&&t-onset>=observation.omenFor){
        phase="spill";observation.started=t;endingAt=t+observation.life;
        deployed=chosenCans.map((c,i)=>({id:c.id,born:t+.21+i*.57,rested:false,clinked:false}));
      }
      if(phase==="spill"){
        deployed.forEach((r,i)=>{
          const can=CANS.find(c=>c.id===r.id),age=t-r.born;
          const pose=shape(can,age,weather);
          if(age>.52&&!r.clinked){r.clinked=true;spendSound("rolling",10+i,pose);}
          if(pose.stopped&&!r.rested){r.rested=true;spendSound("rest",20+i,pose);}
        });
      }
      if(["spill","tune","calibrate","stabilize"].includes(phase)&&t>=endingAt)end(null);
      if(phase==="tune"){
        if(t-pulse.at>1.37){
          pulse.at=t+.22;pulse.heard=false;
          say("这一拍过去了，下一次亮同样的牌再补。");
        }else if(t-pulse.at>=.31&&!pulse.heard){
          pulse.heard=true;
          spendSound("cue-"+observation.schedule[pulse.step],pulse.step);
        }
      }
      if(phase==="end"&&t-endingAt>7){
        phase="idle";
        if(visible&&(!saved.kind||saved.seen)){
          phase="waiting";due=t+53+49*rng();
        }
      }
      if(phase==="revisit"){
        if(recital){
          const bars=["cue-low","cue-high","cue-low"];
          while(recital.count<bars.length&&t-recital.at>=.15+.39*recital.count)
            spendSound(bars[recital.count],170+recital.count++);
        }
        if(t>holdEnd||!enter&&saved.seen){phase="idle";recital=null;}
      }
      return refresh(p,busy);
    }
    function act(msg,p){
      if(!view||!at||msg?.serial!==serial||msg.at!==at.id||!["E","F"].includes(msg.key)||
        !near(p,at)||!(msg.key==="E"?view.e:view.f))return false;
      const yes=msg.key==="E";serial++;
      if(phase==="spill"){
        if(at.id.startsWith("can-")){
          const c=chosenCans.find(x=>x.at.id===at.id);
          if(!c||held.includes(c.id)||held.length>=2)return false;
          held.push(c.id);say(c.title+"留在手里。");spendSound("pick",30+held.length);
        }else if(at.id==="repair"){
          phase="calibrate";endingAt=Math.max(endingAt,t+12.7);say("先看看，是光眼挡住了，还是水接多了。");
        }else if(at.id==="tune"){
          phase="tune";endingAt=Math.max(endingAt,t+15.7);pulse={step:0,at:t+.24,heard:false};
          spendSound("tune-in",42);
        }
      }else if(phase==="calibrate"){
        if(yes!==!weather){
          say("不对，这不是刚才机身上的那一个预兆。还可以改。");spendSound("reject",44+(serial%8));
        }else{
          phase="stabilize";holdEnd=t+2.05;spendSound("service",51);
        }
      }else if(phase==="stabilize"){
        end("repair");
      }else if(phase==="tune"){
        const note=observation.schedule[pulse.step];
        if((yes?"high":"low")!==note){pulse.at=t+.21;pulse.heard=false;say("敲反了。等同一格灯形再亮，重新来。");spendSound("reject",61+serial%8);}
        else{
          spendSound(yes?"high":"low",71+pulse.step);
          if(++pulse.step>=3)end("tune");else{pulse.at=t+.11;pulse.heard=false;}
        }
      }else if(phase==="revisit"){
        saved.seen=true;saved.rev=Math.min(999999999,saved.rev+1);dirty={...saved};holdEnd=t+3.7;
        spendSound(saved.kind==="tune"?"concert":"bell",92);
      }else return false;
      return !!refresh(p,false);
    }
    function world(){
      const motion=phase==="omen"||phase==="spill"||phase==="calibrate"||phase==="stabilize"||phase==="tune",scatter=phase==="end";
      return {phase,wet:weather,kind:saved.kind,seen:saved.seen,t,onset,id:run,plan:phase==="tune"?{...pulse,note:observation.schedule[pulse.step]}:null,
        stable:phase==="stabilize"&&t>=holdEnd,held:held.length,at:at?.id||null,recital:recital?Math.max(0,t-recital.at):null,
        heldIds:held.slice(),canParts:deployed.filter(r=>!(scatter?archived:held).includes(r.id)&&t>=r.born).flatMap((r,i)=>{
          if(!motion&&!scatter)return [];
          const collection=scatter?clamp((t-endingAt-1.4-i*.58)/1.38,0,1):0;
          if(collection>=1)return [];
          const c=CANS.find(v=>v.id===r.id),p=shape(c,t-r.born,weather);
          if(collection>0){
            p.x=mix(p.x,1023.70,collection);p.z=mix(p.z,1678.29,collection);
            p.y+=.121*clamp((collection-.73)/.27,0,1);p.spin+=collection*7;
          }
          return [{...c,...p,visible:true,collection}];
        }),witnesses:WITNESSES.flatMap((w,i)=>{
          const length=w.route.slice(1).reduce((dist,p,j)=>dist+Math.hypot(p[0]-w.route[j][0],p[1]-w.route[j][1]),0),
            elapsed=motion?Math.max(0,t-onset-1.1-i*.64):Math.max(0,witnessStop-i*.64),
            retreat=scatter?Math.max(0,t-endingAt-.42)*1.18:0;
          if(!motion&&!scatter)return [];
          const dist=Math.min(length,elapsed*1.18)-retreat;
          if(dist<=.001)return [];
          const p=walk(w.route,dist),leaving=retreat>0;
          return [{...p,id:w.id,profile:w.profile,walk:leaving||dist<length-.012,yaw:leaving?p.yaw+Math.PI:p.yaw}];
        })};
    }
    function reset(){
      phase="idle";revisitPending=!!saved.kind&&!saved.seen;held=[];archived=[];deployed=[];stamp="";view=null;at=null;serial++;sounds=[];pulse=null;recital=null;
    }
    return Object.freeze({update,act,world,reset,view:()=>view,
      takeLedger:()=>{const r=dirty;dirty=null;return r;},takeSounds:()=>{const r=sounds;sounds=[];return r;},
      record:()=>({...saved})});
  }
  return Object.freeze({ID,TITLE,Y,MACHINE,MOUTH,ARRIVAL_ID,ACCESS,SITES,CANS,WITNESSES,TALES,shape,walk,create,clean});
});
