/* A paper carp lit by the four crossings between two old market stalls.
 * Its spine follows the very same bends as the residents below it. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleLanternWalk=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="lantern-walk",TITLE="鱼灯走四家",KEY="claudeOne:city-shuttle-lantern-walk:v1";
  const streets=["汤档里","树影巷","豆花里","茶笼巷"];
  const turn=Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const blank=()=>({v:1,seq:0,stage:0,flying:false,ink:0,last:0,print:0,exhibits:0});
  function clean(s){
    if(s?.v!==1||typeof s.flying!=="boolean")return blank();
    const {seq,stage,flying,ink,last,print,exhibits}=s;
    if(![seq,stage,ink,last,print,exhibits].every(Number.isSafeInteger)||
       seq<0||seq>1e9||stage<0||stage>5||flying&&(!stage||stage===5)||
       ink<0||ink>=2**Math.max(0,stage-1+Number(flying))||
       print<0||print>15||last<0||last>2||exhibits<0||exhibits>3||
       (last?!(exhibits&last):exhibits||print))return blank();
    return {v:1,seq,stage,flying,ink,last,print,exhibits};
  }
  function load(store){
    try{return clean(JSON.parse((store||globalThis.localStorage).getItem(KEY)));}
    catch{return blank();}
  }
  function save(receipt,store){
    try{
      const next=clean(receipt),old=load(store);
      if(next.seq>old.seq&&(next.exhibits&old.exhibits)===old.exhibits)
        (store||globalThis.localStorage).setItem(KEY,JSON.stringify(next));
    }catch{/* The procession still works in a private tab. */}
  }
  function route(fabric){
    const keepers=["0-1-3","4-1-3"].map(key=>fabric.VENDORS.find(v=>v.id==="banyan-lanes-parcel-"+key+"-vendor"));
    const legs=["1-5","2-5","3-6","4-6"].map(key=>
      fabric.LANES.find(l=>l.id==="banyan-lanes-side-alley-"+key).points.map(([x,y,z])=>({x,y,z})));
    const circles=legs.map(([p],i)=>({
      x:i?(p.x+legs[i-1].at(-1).x)/2:p.x,
      y:i%2?.389:.36,z:[1763.1,1784.85,1810.2,1834][i]
    }));
    circles.push({x:keepers[1].x,z:1857.75,y:.389});
    const paths=legs.map((lane,i)=>{
      const from=circles[i],end=circles[i+1],first=lane[0],last=lane.at(-1);
      const path=[from,{...from,x:first.x},...lane,{...end,x:last.x},end];
      const nodes=[];
      for(const p of path){
        const prev=nodes.at(-1),len=prev?dist(prev,p):0;
        if(!prev||len>.01)nodes.push({...p,d:prev?prev.d+len:0});
      }
      return nodes;
    });
    return {keepers,paths,circles};
  }
  function at(path,d){
    let i=1;
    while(i<path.length-1&&path[i].d<d)i++;
    const a=path[i-1],b=path[i],f=Math.min(1,Math.max(0,(d-a.d)/(b.d-a.d)));
    return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
  }
  function create(fabric,ledger){
    const {keepers,paths,circles}=route(fabric),s=clean(ledger);
    const name=k=>ID+"-"+k;
    let d=0,sweep=0,previous=null,guide="",sound=null,dirty=false;
    const fish=()=>s.flying?at(paths[s.stage-1],d):circles[Math.max(0,s.stage-1)];
    const active=p=>!!(s.stage&&p&&Math.abs(p.y-.38)<.18&&dist(p,fish())<7.5);
    const pattern=bits=>Array.from({length:4},(_,i)=>bits&(1<<i)?"金":"青").join("");
    const memory=()=>s.last?(s.last===1?"门前那尾大鱼":"两档的小鱼")+"还穿着你配的"+pattern(s.print)+"。":"";
    const close={id:"close",label:"先走了"};
    const action=(id,label,next)=>({id:name(id),label,next:name(next)});
    const nodes={};
    function page(key,text,choices=[close]){
      nodes[name(key)]={get text(){return typeof text==="function"?text():text;},choices};
    }
    page("offer",()=>memory()+"以前去妹妹铺子，直走一趟就到。灯会那天偏要过四家，家家都给鱼添一片鳞。你带它走一回？",[
      action("start","牵出纸鲤","explain"),close]);
    page("explain","到铺前的光圈，沿圈走半圈给鱼上弦。顺时针添金鳞，逆时针添青鳞。跟着它走，下个路口再绕。");
    page("busy",()=>s.stage===5?"鱼到妹妹那儿了，替我问问她，留一尾还是分两尾？":
      "看地图找鱼，它会等你。要是今天不走了，我先把它收回来。",[action("return","收回这趟鱼灯","returned"),close]);
    page("returned",()=>memory()+"等你下回有空再来。");
    page("visitor",()=>memory()+(s.stage?"咱家的鱼过了几家了？看地图，别让它等急了。":"想看它游过四家？沿巷往北，问问我哥阿全。"));
    page("arrived",()=>pattern(s.ink)+"。原来哥哥还记得。小时候只有一盏灯，他走在前头，我拎着尾巴。今晚怎么挂？",[
      action("single","茶笼巷挂一尾大鱼","single-end"),action("pair","分两尾，兄妹各一盏","pair-end"),close]);
    page("single-end","那就把这边的门开大一点。你看，对面喝茶的人都能数清鱼鳞了。");
    page("pair-end","我这尾朝北，他那尾朝南。两盏遥遥打个照面，谁也不用等收摊。");
    const entry=i=>i?s.stage===5?"arrived":"visitor":s.stage?"busy":"offer";
    const targets=keepers.map((v,i)=>({
      id:name(i?"sister":"brother"),actorId:v.id,kind:"person",speaker:i?"茶笼巷 · 阿好":"菜市南街 · 阿全",
      get entry(){return name(entry(i));},
      get label(){return i?s.stage===5?"和阿好挂鱼灯":"问阿好灯会的事":s.stage?"跟阿全商量收灯":"问阿全借鱼灯";},
      reach:1.95,requiresSight:true,dismissOnLeave:true,
      locate:ctx=>ctx.vehicle||ctx.carry?null:{x:v.x,y:v.y+1.41,z:v.z}
    }));
    function mark(p,kind,pitch){
      sound={id:name("paper"),kind,pitch,x:p.x,y:2.08,z:p.z,event:++s.seq,oneShot:true,gain:.72,radius:14};
      dirty=true;d=sweep=0;previous=null;guide="";
    }
    function choose(target,choice){
      const i=targets.findIndex(t=>t.id===target);
      if(i<0||choice==="close"||!nodes[targets[i].entry].choices.some(c=>c.id===choice))return false;
      if(choice===name("start"))s.stage=1;
      else{
        if(i){s.last=choice===name("single")?1:2;s.exhibits|=s.last;s.print=s.ink;}
        s.stage=s.ink=0;s.flying=false;
      }
      mark(keepers[i],i?"browse-bell":"paper-rustle",i?1.17:.88);
      return true;
    }
    function update(p,elapsed){
      guide="";
      if(!active(p)){previous=null;sweep=0;return;}
      if(s.stage===5){guide="鱼灯到了 · 去门口找阿好";return;}
      const point=fish(),r=dist(p,point),dt=Math.max(0,Math.min(elapsed,.1));
      const where=streets[s.stage-1]+" "+s.stage+"/4";
      if(s.flying){
        if(r>4.25){guide=where+" · 靠近鱼灯，它在等你";return;}
        const length=paths[s.stage-1].at(-1).d;
        d=Math.min(length,d+dt*2.17);
        guide=where+" · 跟着鱼灯走";
        if(d>=length){
          s.stage++;s.flying=false;
          mark(circles[s.stage-1],"paper-rustle",1.08);
        }
        return;
      }
      if(r<.58||r>1.65){
        previous=null;sweep=0;
        guide=where+(r<.58?" · 向外走到亮圈上":" · 沿亮圈绕鱼半圈");
        return;
      }
      // Signed angle at the crossing. Backtracking unwinds the same spring.
      // Break the trace on a skipped frame, a cut through the hub or a warp.
      const a=Math.atan2(p.z-point.z,p.x-point.x);
      if(previous&&dt>0){
        const delta=Math.atan2(Math.sin(a-previous.a),Math.cos(a-previous.a));
        if(dist(p,previous)<=dt*8+.08&&Math.abs(delta)<1.15)sweep+=delta;
        else sweep=0;
      }
      previous={x:p.x,z:p.z,a};
      if(Math.abs(sweep)>=turn-1e-5){
        if(sweep>0)s.ink|=1<<(s.stage-1);
        s.flying=true;
        mark(point,"browse-bell",sweep>0?1.21:.94);
      }else guide=where+" · "+(Math.abs(sweep)<.08?"沿圈绕半圈":(sweep>0?"金鳞":"青鳞")+"上弦 "+Math.floor(Math.abs(sweep)/turn*100)+"%");
    }
    function marker(){
      const p=!s.stage?keepers[0]:s.stage===5?keepers[1]:fish();
      return {kind:"street-life",phase:s.stage?"parade":"open",id:ID,label:"榕樹里 · "+TITLE,
        x:p.x,y:p.y,z:p.z,range:6,detail:!s.stage?memory()+"菜市南街向东，到第一条横街找阿全。":
          s.stage===5?"到茶笼巷找阿好挂鱼灯。":s.flying?"跟着鱼灯，走远了它会等你。":
          "沿圈走半圈上弦。顺时针是金鳞，逆时针是青鳞。在阿全处可收回。"};
    }
    function drain(){if(dirty){dirty=false;return {...s};}return null;}
    function draw(b,audio,events,camera,now,reduced,clock){
      events.push(marker());
      const visible=p=>Math.abs(camera[1]-2)<10&&Math.hypot(camera[0]-p.x,camera[2]-p.z)<46;
      if(sound){if(visible(sound))audio.unshift(sound);sound=null;}
      if(Math.abs(camera[0]+804)>57||camera[2]<1711||camera[2]>1905)return;
      const t=reduced?0:now,night=clock?.minutes>=1100||clock?.minutes<360;
      const lit={solid:false,material:6,emission:night?1.3:.76},paper={...lit,emission:night?.95:.38};
      const jade=[.13,.82,.75],gold=[1,.63,.13],silk=[.94,.19,.096];
      // Separate tail lobes and paper ribs follow the heading of the
      // lantern. The moving fish is overhead, never a pedestrian obstacle.
      function carp(key,p,h,yaw,scale,ink,count){
        const sy=Math.sin(yaw),cy=Math.cos(yaw),flap=Math.sin(t*3.9)*.115;
        const pt=(u,v,w)=>[(u*cy+w*sy)*scale,h+v*scale,(-u*sy+w*cy)*scale];
        b.site(name(key),TITLE,p.x,p.z,"绕灯半圈，给纸鲤添一片鳞。",()=>{
          const opt={...paper,yaw};
          b.ball("body",0,h,0,.213*scale,.236*scale,.43*scale,silk,opt);
          b.ball("face",...pt(0,0,.224),.217*scale,.224*scale,.218*scale,"warm",opt);
          for(const sign of [-1,1]){
            const eye=pt(sign*.184,.065,.3);
            b.ball("eye-"+sign,...eye,.057*scale,.055*scale,.055*scale,"ink",{solid:false});
            b.ball("pupil-"+sign,...pt(sign*.198,.077,.341),.022*scale,.021*scale,.021*scale,"white",lit);
            b.triangle("fin-"+sign,[pt(sign*.12,-.1,.15),pt(sign*.354,-.152+flap*.25,-.12),pt(sign*.15,-.08,-.18)],gold,paper);
            const tail=pt(flap,sign*.244,-.72);
            b.triangle("tail-"+sign,[pt(0,0,-.33),tail,pt(flap,0,-.61)],silk,paper);
            b.beam("trim-"+sign,pt(0,0,-.34),tail,.028*scale,gold,lit);
          }
          for(let j=0;j<4;j++){
            const w=.165-.132*j,r=Math.sqrt(1-(w/.43)**2);
            const color=j>=count?"ivory":ink&(1<<j)?gold:jade;
            b.ball("rib-"+j,...pt(0,0,w),.232*r*scale,.259*r*scale,.042*scale,color,{...lit,yaw});
          }
          b.beam("fringe",pt(0,-.18,0),pt(0,-.39,-.08),.025*scale,"warm",paper);
          b.ball("knot",...pt(0,-.39,-.08),.052*scale,.057*scale,.052*scale,silk,paper);
        });
      }
      for(let i=0;i<2;i++){
        const v=keepers[i];
        if(!visible(v))continue;
        const display=s.last&&(i||s.last===2);
        if(display||!i)carp("eaves-"+i,{x:v.x,z:v.z+2.2},3.02,i?Math.PI:0,
          display?s.last===2?.74:1.18:.51,s.print,display?4:0);
      }
      if(!s.stage||s.stage===5)return;
      const p=fish();
      if(!visible(p))return;
      const yaw=s.flying?p.yaw:Math.PI/2+sweep;
      // At launch a third-person camera can be directly between the paper
      // tail and the player. Keep the light on the ground as it passes.
      const height=2.81+Math.sin(t*2)*.038;
      if(Math.hypot(camera[0]-p.x,camera[1]-height,camera[2]-p.z)>1.52)
        carp("carp",p,height,yaw,1.09,s.ink,s.stage-1+Number(s.flying));
      b.site(name("light"),TITLE,p.x,p.z,"光圈与鱼鳞会随脚步转动。",()=>{
        if(s.flying){
          const tint=s.ink&(1<<(s.stage-1))?gold:jade,path=paths[s.stage-1];
          b.cylinder("reflection",0,p.y+.031,0,.195,.008,.37,tint,{...lit,yaw});
          for(let j=1;j<=3&&d+j<path.at(-1).d;j++){
            const q=at(path,d+j),u=Math.sin(q.yaw),v=Math.cos(q.yaw);
            const tip=[q.x-p.x,q.y+.045,q.z-p.z];
            for(const side of [-1,1])b.beam("wake-"+j+"-"+side,tip,
              [tip[0]-.31*u+side*.18*v,tip[1],tip[2]-.31*v-side*.18*u],.061,tint,lit);
          }
          return;
        }
        const start=previous?previous.a-sweep:0,dir=sweep<0?-1:1;
        const point=a=>[Math.cos(a),p.y+.034,Math.sin(a)];
        for(let j=0;j<24;j++){
          const a=start+j*dir*turn/12,progress=j*turn/12<Math.abs(sweep);
          b.beam("scale-"+j,point(a),point(a+dir*.213),progress?.101:.053,progress?sweep>0?gold:jade:"warm",lit);
        }
        b.cylinder("hub",0,p.y+.03,0,.237,.012,.237,"red",lit);
        b.beam("spindle",[0,p.y+.055,0],point(previous?.a??0),.042,"white",lit);
      });
    }
    return Object.freeze({mission:{targets,nodes},choose,update,drain,marker,draw,active,hint:()=>guide});
  }
  return Object.freeze({ID,TITLE,load,save,route,create});
});
