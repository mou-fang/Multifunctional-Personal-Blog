/* Residents and performances in the physical CBD courtyard. All motion uses
 * the game clock. No UI timeouts, wall-clock triggers, pooled clones on top
 * of one another or global gain/brightness changes. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-night-lot"):root.CityShuttleNightLot,
    node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-weather-people"):root.CityShuttleWeatherPeople);
  if(node)module.exports=api;
  if(root)root.CityShuttleNightCast=api;
})(typeof window!=="undefined"?window:globalThis,function(N,A,WeatherPeople){
  "use strict";
  const {X,Z,F,NODES,PT,frame,TABLES,STOOLS}=N,[PINK,CYAN,GOLD,RED,INK]=N.colors;
  const {PI,sin,cos,abs,hypot}=Math,TAU=2*PI;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const soft=x=>clamp(x)**2*(3-2*clamp(x));
  const glow={material:6,emission:1.51,solid:false},steel={material:21,solid:false};
  const adults=[0,1,2,4,5,10,12,13,16,18,19,22,23];
  const tops=[[.56,.18,.26],[.14,.16,.23],[.11,.58,.57],[.5,.43,.8],[.98,.47,.23],[.74,.75,.65]];
  const walkStyle=(i)=>({...A.PROFILES[adults[(i*23)%adults.length]],top:tops[(i*17)%tops.length]});
  const BILLS=Object.freeze([
    Object.freeze({id:"brass",title:"金丝杂技",act:"hoops",swing:1,voice:"neon-voice",drum:"neon-drum",ink:GOLD}),
    Object.freeze({id:"silk",title:"反拍俱乐部",act:"silks",swing:1.22,voice:"neon-solo",drum:"neon-break",ink:CYAN})
  ]);
  function bill(program,world={}){
    if(!program.service)return null;
    const night=Math.max(1,Number.isInteger(world.nightOrdinal)?world.nightOrdinal:1);
    const nightBill=BILLS[(night-1)%BILLS.length];
    // The public bill never replaces a picked microphone, formal finale,
    // or a performer currently taking the player's input.
    return {night,backed:!world.show&&!world.focus,final:program.phase==="last-call",...nightBill};
  }
  function schedule(minute){
    const m=minute<360?minute+1440:minute;
    const dusk=soft((m-1020)/120),close=1-soft((m-1515)/105);
    return {service:m>=1080&&m<1620,neon:soft((m-1020)/134)*(1-soft((m-1575)/87)),
      density:(.34+.66*soft((m-1070)/145))*dusk*close,
      energy:(.43+.57*soft((m-1070)/145))*dusk*close,
      phase:m<1020?"rehearsal":m<1080?"setup":m<1200?"opening":m<1515?"peak":m<1620?"last-call":"closed"};
  }

  // Each audience cluster has approach lanes, a look target and numbered
  // standing spaces. The player can cut through the open sector of the arc.
  function activityAnchor(id,kind,x,z,slots){
    return Object.freeze({id,kind,x,z,slots:Object.freeze(slots.map(Object.freeze))});
  }
  function arc(id,x,z,r,count,first,last){
    return activityAnchor(id,"watch",x,z,Array.from({length:count},(_,i)=>{
      const a=first+(last-first)*i/(count-1),len=r+.11*sin(i*2.78);
      return [x+sin(a)*len,z+cos(a)*len];
    }));
  }
  function queue(id,x,z,count,dx,dz){
    return activityAnchor(id,"line",x,z,Array.from({length:count},(_,i)=>[
      x+(i+1.39)*dx+.062*sin(i*4),z+(i+1.39)*dz+.08*cos(i*4)]));
  }
  const ANCHORS=[
    arc("dance-left",8,-5,4.45,12,-2.62,-.43),arc("dance-right",8,-5,4.45,12,.43,2.62),
    arc("dance-rail",8,-5,5.81,10,.37,1.74),arc("dance-wing",8,-5,5.66,11,-1.97,-.4),
    // Leave the west aisle open to walk up, and keep third-person sightlines clear.
    arc("ring",23,5,3.84,17,0,3.51),arc("ring-back",23,5,4.97,11,.02,2.47),
    arc("mic", -5,12.8,3.7,9,-.53,1.06),arc("mic-side",-5,12.8,3.23,5,2.35,3.38),
    queue("tea",-16,12.94,5,.90,-.18),queue("ice",-19,24.4,5,.97,.04),
    queue("spice",-20,-13.7,4,0,1.01),queue("club",22.1,18,6,.84,.54),
    queue("tickets",12.7,-20,5,0,.90),queue("door",37,-9,6,-.88,.14),
    activityAnchor("balcony","reply",10.8,22.6,[[9.13,21.4],[9.15,22.4],[9.16,23.4],[10.8,23.95],[12.16,23.85]]),
    activityAnchor("screen","chat",-4,-11.7,[[-4.8,-11.8],[-4.05,-10.85],[-3.33,-11.96]]),
    activityAnchor("courtyard","chat",6.5,11.5,[[5.41,11.2],[6,12.45],[7.3,11.7],[7.38,10.58],[6.2,10.24]]),
    activityAnchor("front","chat",22,-10,[[21,-10.3],[22,-9.1],[23.14,-10],[22.22,-10.96]]),
    activityAnchor("will-call","chat",-5,-2,[[-6,-2],[-4.8,-3.2],[-4.05,-1.91],[-5.21,-1.2]])
  ];
  // Two outbound and inbound routes separated by a kerb's width. Visitors
  // arrive from the real office lane as well as the station side of the lot.
  const LANES=[
    [[29,-29],[28.4,-21],[28.8,-13],[27.9,-7],[19,-2.4],[13.55,3.4],[12.73,9.5]],
    [[13.87,9],[14.87,3.58],[19.6,-1.5],[29.2,-6.43],[30.1,-13],[29.7,-21],[30.27,-29]],
    [[34.5,23.78],[30.8,23.66],[29.9,19],[30.7,12.1],[33.2,9.3],[33.1,1.5]],
    [[34.43,1.8],[34.4,10],[32.12,12.67],[31.3,18.63],[32.29,22.35],[35.3,22.53]],
    [[-16.35,-17.46],[-16.3,-10.89],[-15.48,-7.55],[-9.44,-6.71],[-4.3,-6.8],[.45,-5.63],[.51,1.4],[.75,6.76]],
    [[-.52,6.84],[-.75,1.18],[-.76,-4.8],[-4.1,-5.65],[-9.53,-5.62],[-16,-6.22],[-17.32,-10.54],[-17.49,-17.44]]
  ];
  const paths=[0,2,4].map(k=>{
    const path=[...LANES[k],...LANES[k+1],LANES[k][0]];
    let length=0;
    const steps=path.slice(1).map(([x,z],i)=>{
      const [u,v]=path[i],dx=x-u,dz=z-v,start=length,d=hypot(dx,dz);
      length+=d;
      return {start,d,u,v,dx,dz};
    });
    return {length,steps};
  });
  function walk(path,m){
    const q=path.steps.find(s=>s.start+s.d>=m)||path.steps.at(-1),f=clamp((m-q.start)/q.d);
    return [q.u+q.dx*f,q.v+q.dz*f,Math.atan2(q.dx,q.dz)];
  }
  const stageLabels={ring:"熊师傅",mic:"阿禾",dance:"红帽",blue:"蓝帽",drum:"鼓手",tea:"梅嬢",screen:"小檀"};
  const inStreet=p=>!!p&&p.x>1017&&p.x<1089&&p.z> -366&&p.z< -298&&abs(p.y-F)<2.26;
  const active=eye=>eye&&hypot(eye[0]-X,eye[2]-Z)<109&&abs(eye[1]-F)<32;
  function ensemble({time:t,reduced,program:p,rain,world:w={},observer,clear}){
    const folks=[],dark=p.service,d=p.density;
    const show=bill(p,w),second=show?.backed&&show.id==="silk";
    const move=reduced?.25:1,progress=t*move,period=progress*TAU/1.8;
    const shelter=soft((rain-.14)/.24);
    const crowdBias=w.show==="square"?1:w.show==="lanes"?-1:0;
    const guest=dark&&w.singer==="guest"&&w.focus!=="mic"&&w.event!=="mic"&&shelter<.5;
    const lateSet=guest&&w.show==="square",lantern=guest&&w.show==="lanes";
    const leadRed=w.dancer?w.dancer==="red":(Math.floor(t/27)+Number(!!second))%2===0;
    const fade=t<27||w.dancer?1:soft((t%27)/1.64);
    const redShare=leadRed?fade:1-fade;
    const song=lateSet?[8,-7.24]:lantern?[-10.15,16.52]:[-5,12.8];
    const juggle=[23+5.6*shelter,5];
    const perform={ring:juggle,mic:song,dance:[8,-5]};
    function add(id,x,z,yaw,mode,profile,opts={}){
      const {y=F,handTargets,gear,travel=0,speed=0,role="watch",place="",facing,crouch,gaitCycles}=opts;
      folks.push({id:"neon-"+id,role,place,profile,mode,speed,travel,gear,
        pose:{...PT(x,z,y),yaw,handTargets,crouch,gaitCycles,lookYaw:facing,name:stageLabels[id]}});
    }
    function artist(id,x,z,yaw,profile,mode="wait",hands,opts={}){
      add(id,x,z,yaw,mode,profile,{role:"perform",place:id,handTargets:hands,...opts});
    }
    function dance(id,x,z,red){
      const share=red?redShare:1-redShare,phase=period+(red?0:PI);
      const swing=show?.backed?show.swing:1,
        sway=(second?.28*sin(phase*2)+.15*sin(phase):.43*sin(phase))*(show?.final ? .83 : 1),
        flourish=dark?.48+.52*share:.48;
      const arms=[-1,1].map(k=>[k*(.39+.095*sin(phase)),1.35+flourish*(.39*k*cos(phase*(second?1:2))+.081),
        .18+.15*sin(phase+k)*(second?Math.cos(phase):1)]);
      const dress={...A.PROFILES[red?1:2],hat:red?RED:CYAN,top:red?PINK:CYAN,bottom:INK};
      artist(id,x+sway*flourish,z+1.39*share-.82+.21*sin(phase),.51*sin(phase*.5)+(red?.42:-.42),dress,
        "walk",arms,{speed:.52,gaitCycles:phase/TAU*2*swing,crouch:(.16+.14*sin(phase*(second?1:2)))*flourish});
    }
    const hum=sin(period)*.15;
    if(p.phase!=="closed"){
      dance("dance",6.82,-4.89,true);
      if(dark)dance("blue",9.26,-4.89,false);
      artist("mic",...song,lateSet?0:PI/2,{...A.PROFILES[2],height:1.77,top:[.1,.87,.64],skirt:true},
        "wait",[[-.37,1.33+hum,.23],[.071,1.55,.23]]);
      artist("drum",song[0]+(lateSet?-1.17:0),song[1]+(lateSet?.47:1.25),lateSet?0:PI/2,
        {...A.PROFILES[4],top:GOLD},"wait",[[-1],[1]].map(([k])=>[.165*k,1.12+.20*Math.max(0,k*sin(period*4)),.344]));
      artist("ring",...juggle,-PI/2,{...A.PROFILES[12],top:[.91,.263,.11],height:1.77},"wait",
        [-1,1].map(k=>[.356*k,1.13+k*.102*cos(period*3),.32]));
      add("tea",-16.98,14.05,PI/2,"vendor",A.PROFILES[11],{role:"vendor"});
      add("screen",-3.55,-13.52,1.26,"talk",A.PROFILES[10],{role:"host"});
      if(!dark){
        if(p.phase==="rehearsal"||p.phase==="setup"){
          add("paint",4.5,-16.96,PI,"hang",A.PROFILES[6],{role:"repair"});
          add("sound",4.27,-8.43,-PI/2,"collect",A.PROFILES[20],{role:"unload"});
        }
      }else{
        add("skewer",-20,-14.77,0,"vendor",A.PROFILES[21],{role:"vendor"});
        if(p.phase!=="last-call")add("sweet",-20.09,24.47,PI/2,"vendor",A.PROFILES[11],{role:"vendor"});
      }
    }
    for(const [i,[x,z]] of TABLES.entries()){
      if(p.phase==="closed")continue;
      if(!dark&&i>1||dark&&i>1&&((i*7)%13+.5)/14>d+.09)continue;
      for(const [j,[u,v]] of STOOLS.entries()){
        const cheer=w.response==="tea"&&i<7;
        add("table-"+i+"-"+j,x+u,z+v,j?-PI/2:PI/2,cheer?"sit":(i+j)%4?"eat":"sit-phone",walkStyle(i*2+j),
          {role:"seated",place:"tea",handTargets:cheer?[[-.29,1.51+hum,.21],[.25,1.52-hum,.18]]:undefined});
      }
    }
    for(const [a,anchor] of ANCHORS.entries()){
      const danceCluster=anchor.id.startsWith("dance"),circus=anchor.id.startsWith("ring");
      const count=anchor.slots.length;
      const act=danceCluster?"dance":circus?"ring":anchor.id.startsWith("mic")?"mic":anchor.id;
      // A quarter of the audience follows a roaming finale to the smaller
      // stages. On a wet night, the bench rows and covered stalls stay busy.
      const priority=anchor.kind==="line"?.19:anchor.kind==="chat"?.13:0;
      const showBias=danceCluster?.21*crowdBias:-.16*crowdBias;
      const limit=dark?clamp(d+priority+showBias-(rain>.37&&danceCluster?.22:0)):0;
      const seats=Math.round(count*limit);
      for(let j=0;j<count;j++){
        if(Math.floor(j*seats/count)===Math.floor((j+1)*seats/count))continue;
        let [x,z]=anchor.slots[j];
        if(danceCluster){
          const angle=(redShare*2-1)*.071;
          [x,z]=[8+cos(angle)*(x-8)-sin(angle)*(z+5),-5+sin(angle)*(x-8)+cos(angle)*(z+5)];
        }
        if(circus){
          const shift=shelter*.51,r=w.spread?1.18:1;
          x=23+(x-23)*r+shift*5.6;z=5+(z-5)*r;
        }
        const lean=anchor.kind==="line"?.22*sin(progress*2.2-j):undefined;
        const [u,v]=circus?juggle:[anchor.x,anchor.z];
        const yaw=Math.atan2(u-x,v-z);
        const live=w.response===anchor.id||w.event===act&&w.pulse;
        const hand=live||anchor.kind==="watch"&&sin(progress*.92+j*37+a)>.65;
        const clap=sin(period*3+j*.72)*.121;
        const pose=anchor.kind==="line"?j===0?"buy":j%3?"wait":"phone":anchor.kind==="chat"?"talk":hand?"wait":(j+a)%5?"wait":"photograph";
        const y=anchor.id==="balcony"?F+.54:F;
        const gear=rain>.2&&anchor.id!=="balcony"&&act!=="mic"&&j%5===0&&!hand?"umbrella":null;
        add(anchor.id+"-"+j,x,z,yaw,pose,walkStyle(j+17*a),{role:anchor.kind,place:act,y,gear,facing:lean,
          handTargets:hand?[[-.185+clap,1.57+hum,.31],[.185-clap,1.57+hum,.31]]:undefined});
      }
    }
    for(const [j,path] of paths.entries()){
      // Keep familiar figures in both directions on the two car-free spines.
      const count=dark?4+Math.floor(d*10):2;
      for(let i=0;i<count;i++){
        const speed=1.22+.07*(j%3),travel=(t*speed+path.length*((i*5)%14+.33)/14)%path.length;
        const [u,v,yaw]=walk(path,travel);
        add("pass-"+j+"-"+i,u,v,yaw,"walk",walkStyle(7*j+i),{speed,travel,role:"passing",gear:rain>.19?"coat":null});
      }
    }
    // Keep every performance and all player action marks available. Render
    // no double-booked slot. Positions are deterministic across a camera turn.
    folks.sort((a,b)=>Number(b.role==="seated")-Number(a.role==="seated"));
    const occupied=[],marks=Object.values(NODES);
    const room=({x,y,z},radius=.27)=>!clear||clear(x,y+.67,z,radius)&&clear(x,y+1.17,z,radius)&&clear(x,y+1.54,z,.217);
    const free=({x,y,z})=>!occupied.some(o=>{
      const a=x-o.pose.x,h=z-o.pose.z;return a*a+h*h<.76*.76;
    })&&(!observer||abs(y-observer.y)>1.6||(x-observer.x)**2+(z-observer.z)**2>.65*.65);
    const aimClear=({x,y,z})=>!marks.some(q=>(x-q.x)**2+(z-q.z)**2<.79*.79);
    const drifts=[0,.39,-.39,.76,-.76];
    for(const person of folks){
      const {pose,role}=person;
      if(role==="perform"||role==="seated"){occupied.push(person);continue;}
      const ox=pose.x,oz=pose.z,sideX=cos(pose.yaw),sideZ=-sin(pose.yaw);
      for(const offset of drifts){
        pose.x=ox+offset*sideX;pose.z=oz+offset*sideZ;
        if(aimClear(pose)&&free(pose)&&room(pose)){occupied.push(person);break;}
      }
    }
    return {people:occupied,perform,shelter,leadRed,lateSet,show};
  }
  function tones(audio,state,reach){
    const {program:p,eye,rain,time:t,world:w,cast:c}=state;
    const [sx,sz]=c.perform.mic,[rx,rz]=c.perform.ring;
    const ear={x:eye[0],y:eye[1],z:eye[2]};
    const emit=(id,kind,u,v,gain,radius,extra={})=>{
      const source=PT(u,v,F+1.37);
      if(hypot(source.x-ear.x,source.y-ear.y,source.z-ear.z)>radius)return;
      const blocked=reach&&!reach(ear,source);
      audio.push({id:"neon-"+id,kind,...source,radius,gain:gain*(blocked?.45:1),muffle:blocked?.91:0,offset:t,...extra});
    };
    if(!p.service){
      if(p.phase!=="closed"){
        emit("check","voice",-2,-13,.29,14);
        emit("cases","cart-rattle",4.15,-8.27,.28,16,{oneShot:true,event:Math.floor(t/7)});
      }
      return;
    }
    const power=.38+.62*p.energy,show=c.show?.backed?c.show:null;
    emit("square","crowd",8,-3,(show?.final ? .36 : .55)*power,39);
    emit("bar","crowd",-12,14,.39*power,27);
    emit("spice","opening-sizzle",-19.7,-13.5,.54*power,18);
    emit("patter","voice",-16.8,13.95,.47*power,17);
    emit("call","voice",-19.4,-14.38,.35*power,20,{pitch:1.32});
    const drumKind=w.lead==="drum"?"neon-break":w.lead?"neon-drum":show?.drum||"neon-drum";
    const voiceKind=w.lead==="voice"?"neon-solo":w.lead?"neon-voice":show?.voice||"neon-voice";
    // The quiet booking turns down only the singer's background speaker.
    // Live controls, deliberate duets, both answering crowds and the
    // separate finale PA keep their original parts and levels.
    const corner=w.singer==="corner"&&!w.focus;
    emit("drum",drumKind,sx,sz+1.2,(w.backing!=null?.14+.21*w.backing:w.lead==="drum"?.72:show?.final ? .28 : .41)*
      power*(corner?.74:1),corner?21:31);
    emit("dance","neon-bass",8,-5,.59*power,34);
    emit("singer",voiceKind,sx,sz,(w.audition!=null?.12+.23*w.audition:w.lead==="voice"?.77:.56)*
      power*(corner?.70:1),corner?28:48);
    if(w.mix)emit("mix",w.mix==="rain"?"neon-eaves":"neon-tea",sx+.53,sz,.58*power*(corner?.68:1),corner?16:24);
    for(const [id,u,v] of [["tea",-14.2,14],["balcony",11,22.3]]){
      if(w.response===id||w.lead==="crowd"||w.show==="lanes")
        emit("reply-"+id,w.lead==="crowd"?"neon-outro":"neon-chorus",u,v,w.response===id?.68:.37,31);
    }
    if(w.note&&NODES[w.focus]){
      const pos=NODES[w.focus];
      emit("ear-"+w.note,"neon-cup",pos.x-X,pos.z-Z,.74,9,
        {oneShot:true,event:w.noteSeq??Math.floor(t/1.1),pitch:w.note==="high"?1.34:.81,offset:0});
    }
    if(w.spread||w.pulse)emit("cheer","opening-clap",rx,rz,.56,27,{oneShot:true,event:Math.floor(t/2.2)});
    if(rain>.2)emit("awning","rain",11,23,.27*rain,11);
  }
  function stage(b,state){
    const {world:w,time:t,program:p,reduced,rain,cast:c}=state;
    const dt=reduced?0:t,beat=dt*TAU/1.8,power=p.neon;
    b.site("neon-stage","霓虹不夜街 · 今夜节目",X,Z,"亮拍、道具和应援都跟随舞台上的真实演出。",()=>{
      const stage=frame(b,"show",0,0),[x,z]=c.perform.ring,[sx,sz]=c.perform.mic;
      // Thin cable and hanging lamps across the square. Its two ends attach
      // to the bar and the original east-side retail wall. Spare light slots
      // illuminate the artists from the front, not just the back of the stage.
      const wire=u=>{
        const q=(u+13)/50.48;
        return [u,F+6.97-5.27*q*(1-q),-1.36+q*.97];
      };
      const billTint=c.show?.backed?c.show.ink:null;
      const cueTint=w.light==="gold"?GOLD:w.light==="cyan"?CYAN:billTint;
      const warm=[1,.58,.35];
      const bulbs=[["azure",1.2,CYAN,18],["vocal",7.03,cueTint||warm,15],
        ["fuchsia",14.91,PINK,18],["arc",23.6,GOLD,16]];
      const emit=(id,u,h,v,col,r,level=1)=>{
        if(power<.015)return;
        const flux=power*level*(1+.056*sin(beat*.5+u));
        // The lit lens also contributes to the native fourteen-light array.
        // Its radius and falloff are local; no change to sky/exposure.
        b.ball("lens-"+id,u,F+h,v,.091,.078,.091,col,
          {material:6,emission:12.1*flux,parameter:r,solid:false});
      };
      const pole=(id,a,b2,w=.035)=>b.beam(id,a,b2,w,INK,steel);
      let last=wire(-13);
      for(let j=1;j<=28;j++){
        const u=-13+j*50.48/28,pos=wire(u),[x,y,v]=pos;
        pole("wire"+j,last,pos);last=pos;
        if(j%3&&bulbs.every(q=>abs(q[1]-x)>.62)){
          const tone=[PINK,GOLD,CYAN][Math.floor(j/3)%3];
          b.ball("bead"+j,x,y-.085,v,.089,.116,.089,tone,{...glow,emission:power*1.35});
        }
      }
      for(const [id,u,tint,r] of bulbs){
        const top=wire(u),[x,y,v]=top;
        pole(id+"-hook",top,[x,y-.55,v],.034);
        b.cylinder(id+"-rim",x,y-.59,v,.19,.127,.19,"silver",steel);
        b.cylinder(id+"-gel",x,y-.68,v,.153,.068,.153,tint,{...glow,emission:power*1.39});
        emit(id,x,y-F-.749,v,tint,r,1.19);
      }
      // Every accent is tied to an actual cabinet, canopy or façade. A
      // half-metre floating lightbox used to cover parts of the shop names.
      const lamps=[
        ["mirror",1.2,4.9,-15.2,PINK,18,1.2,4.9,-17.7],
        ["radio",-7,4.5,-15.2,CYAN,17,-7,4.5,-17.7],
        ["bar",-4,3.54,15.4,CYAN,13,-4,4.41,15.4],
        ["circus",28.6,4.5,5,GOLD,14,28.6,5.45,5],
        ["club",20,4.5,19,RED,14,20,4.5,18],
        ["tea",-15.8,2.8,13.1,GOLD,9,-15.8,3,13.1],
        ["wok",-21.8,3,-5,RED,14,-24,3,-5],
        ["rain",11.6,4.2,21.3,PINK,10,11.6,4.81,21.3],
        ["dance-l",3.21,2.72,-8.54,c.leadRed?RED:CYAN,15,3.21,1.27,-8.54],
        ["dance-r",12.6,2.72,-8.54,c.leadRed?CYAN:RED,15,12.6,1.27,-8.54]
      ];
      for(const [id,u,h,v,col,r,ax,ay,az] of lamps){
        pole(id+"-stem",[ax,F+ay,az],[u,F+h,v],.058);
        b.cylinder(id+"-socket",u,F+h+.09,v,.125,.093,.125,INK,steel);
        emit(id,u,h,v,col,r,r<=10?.38:h<3?.63:.93);
      }
      if(p.service){
        const onstage=w.focus===w.event?w.event:"";
        const title=w.show==="lanes"?"唱遍整条街":w.show==="square"?"整座城合唱":
          onstage==="dance"?"街舞抢拍":onstage==="ring"?"落地请鼓掌":onstage==="mic"?"末班副歌":
          c.show?.final?"末班副歌":c.show?.title||"霓虹不夜街";
        stage.box("feature",-2.45,10.78,-17.35,14.39,8.42,.051,"white",{material:55,detail:N.index[title],phase:1,solid:false});
        for(let k=0;k<21;k++){
          const h=.29+.55*(.5+.5*sin(beat*2+.64*k))+.22*(.5+.5*cos(k*1.8-beat));
          stage.box("meter"+k,-8.78+k*.636,4.38+h*.5,-17.32,.478,h,.08,
            w.light==="cyan"?CYAN:w.light==="gold"?GOLD:c.show?.backed&&k%3!==1?c.show.ink:[CYAN,PINK,GOLD][Math.floor(k/7)],glow);
        }
        const pulse=w.cue&&w.pulse,winner=w.cue==="high"?RED:w.cue==="low"?CYAN:c.leadRed?PINK:CYAN;
        for(let j=0;j<3;j++){
          const lamp=!!(w.lamps&(1<<j));
          stage.box("cue-"+j,7.22+j*.78,.058,-2.7,.58,.032,.44,lamp||pulse?GOLD:winner,glow);
          stage.box("control-"+j,-2.55+j*.55,.978,-13.28,.32,.295,.12,lamp?GOLD:CYAN,glow);
        }
        for(let j=0;j<2;j++){
          const high=j===0,v=high?-.51:.51;
          stage.box("catch"+j,20.58,.05,5+v,.46,.03,.54,pulse&&high===(w.cue==="high")?"white":high?GOLD:RED,glow);
        }
      }
      for(let j=0;j<3;j++){
        const on=!!(w.lamps&(4>>j));
        stage.box("circus-"+j,25.52+j*.314,1.019,1.716,.175,.196,.08,on?GOLD:INK,on?glow:steel);
      }
      if(p.phase==="closed")return;
      const singer=c.people.find(person=>person.id==="neon-mic").pose;
      const microphone=frame(b,"mike",sx,sz,singer.yaw);
      b.beam("mike-shaft",microphone.pos(.071,1.55,.23),microphone.pos(.018,1.61,.16),.08,INK,steel);
      b.ball("mike-head",...microphone.pos(.018,1.61,.16),.057,.055,.055,"silver",steel);
      const drummer=c.people.find(person=>person.id==="neon-drum").pose;
      const drum=frame(b,"drum",drummer.x-X,drummer.z-Z,drummer.yaw);
      drum.post("barrel",0,.903,.38,.238,.34,RED,steel);
      drum.post("skin",0,1.086,.38,.252,.034,"ivory",steel);
      // Real hand-level curls and airborne props, not a canvas show title.
      // The rehearsed/walk-up trick keeps its previous ball timing.
      const prop=c.show?.backed?c.show.act:"balls";
      for(let j=0;j<3;j++){
        const phase=dt/(prop==="silks"?1.22:.9)+j*(2/3),q=phase%1,k=Math.floor(phase)%2?-1:1,
          u=x-.32,h=F+1.15+4*q*(1-q)*(prop==="silks"?.98+j*.063:1.19+j*.076),v=z+k*.356*(1-2*q),
          tint=[PINK,CYAN,GOLD][j];
        if(prop==="hoops"){
          const a=phase*PI+dt*.9,axis=cos(a),oblique=sin(a),ring=[];
          for(let s=0;s<12;s++){
            const theta=s/12*TAU;
            ring.push([u+sin(theta)*.182*oblique,h+cos(theta)*.182,v+sin(theta)*.182*axis]);
          }
          b.ring("air-hoop-"+j,ring,.033,tint,glow);
        }else if(prop==="silks"){
          const cloth=f=>[u+sin(f*6+phase*TAU)*.11,h-f*.37,v+cos(f*4+phase*TAU)*.16+k*f*.18];
          for(let s=0;s<6;s++)b.beam("falling-silk-"+j+"-"+s,cloth(s/6),cloth((s+1)/6),.058+(5-s)*.006,tint,glow);
        }else b.ball("trick"+j,u,h,v,.098,.098,.098,tint,glow);
      }
      if(w.focus==="ring"&&w.cue){
        const a=clamp((w.beat||0)/.61),px=x-.32+(19.7-x+.32)*a,high=w.cue==="high";
        const y=1.22+4*a*(1-a)*(high?1.85:.28);
        if(high){
          b.ball("lantern",px,F+y,5,.207,.254,.207,GOLD,glow);
          stage.post("wick",px,y-.31,5,.034,.135,RED,steel);
        }else for(let j=-3;j<=3;j++){
          stage.box("fan"+j,px,y+.134*cos(j*.42),5+.134*sin(j*.42),.055,.292,.107,j%2?"white":RED,
            {material:13,solid:false,pitch:j*.42});
        }
      }
      for(const [i,[u,v]] of TABLES.entries()){
        const open=soft((p.density-(i%4)*.085)*2);
        if(open>.04){
          stage.post("leaf"+i,u,.858,v,.49+.214*open,.042,"gold",{material:26,solid:false});
          for(let j of [-1,1])stage.post("cup"+i+"-"+j,u+j*.297,.94,v+.13,.064,.142,"ivory",steel);
        }
      }
      if(p.service||p.phase==="setup")for(const [i,[u,v]] of [[-16,14],[-20,-13.7],[-19,24.75]].entries()){
        if(i===2&&p.phase==="last-call")continue;
        for(let j=0;j<6;j++){
          const f=(dt*.42+j/6)%1,r=.057+.118*f;
          b.ball("steam"+i+"-"+j,u+.29*sin(f*5+i),F+1.57+f*1.21,v+.14*cos(f*6),r,r*1.22,r,
            "white",{material:16,solid:false,emission:.18});
        }
      }
      if(!p.service&&p.phase!=="closed"){
        for(let j=0;j<3;j++)stage.box("case"+j,3.21,.22+j*.42,-7.45,.78,.39,.42,j%2?CYAN:INK,steel);
        for(let j=0;j<6;j++)stage.box("rung"+j,4.47,.34+j*.44,-17.42,.59,.051,.08,"silver",steel);
        for(const j of [-1,1])stage.box("rail"+j,4.47+j*.32,1.52,-17.42,.064,3.03,.08,"gold",steel);
      }
      if(w.note&&NODES[w.focus]){
        const q=NODES[w.focus],h=w.note==="high";
        stage.box("note",q.x-X,(q.y-F)+(h?2.52:2.18),q.z-Z,.51,.18,.51,h?GOLD:CYAN,glow);
      }
    });
  }
  function draw(b,audio,state,reach){
    const {cast:c,eye,program:p,time:t,aspect}=state;
    const metrics={phase:p.phase,people:c.people.length,visible:0,stationary:0,passing:0,
      dance:0,mic:0,ring:0,sheltered:c.shelter>.9,lit:p.neon>.68,headliner:c.leadRed?"red":"blue",seats:0,
      bill:c.show?.id||"",night:c.show?.night||0,lastCall:!!c.show?.final,
      billProp:c.show?.backed?c.show.act:p.phase==="closed"?"":"balls"};
    const yaw=eye[3],forwardX=sin(yaw),forwardZ=-cos(yaw);
    for(const {id,role,pose,profile,mode,speed,travel,gear,place} of c.people){
      if(role==="passing")metrics.passing++;else metrics.stationary++;
      if(role==="seated")metrics.seats++;
      if(role==="perform"&&p.service){
        if(place==="dance"||place==="blue")metrics.dance++;
        if(place==="ring"||place==="mic")metrics[place]++;
      }
      const dx=pose.x-eye[0],dz=pose.z-eye[2],distance=hypot(dx,dz,pose.y-eye[1]);
      if(distance>91)continue;
      const forward=dx*forwardX+dz*forwardZ;
      if(distance>5&&Number.isFinite(yaw)&&(forward< -2||abs(dx*forwardZ-dz*forwardX)>Math.max(0,forward)*.95*(aspect||1.8)+4))continue;
      const lod=role==="perform"?distance:distance<21?distance:distance<37?55:86;
      if(gear)WeatherPeople.draw(b,id,pose,profile,mode,t,speed,lod,travel,gear);
      else A.drawPerson(b,id,pose,profile,mode,t,speed,lod,travel);
      metrics.visible++;
    }
    stage(b,state);
    tones(audio,state,reach);
    return metrics;
  }
  return Object.freeze({schedule,bill,active,inStreet,ensemble,draw,ANCHORS,LANES});
});
