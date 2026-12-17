/* Street-side props and animated paper in the existing courtyard service strip. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const value=factory(node?require("./city-shuttle-paper-dragon.js"):root.CityShuttlePaperDragon);
  if(node)module.exports=value;
  if(root)root.CityShuttlePaperLot=value;
})(typeof window!=="undefined"?window:globalThis,function(P){
  "use strict";
  const N=P.N,Y=P.Y,DR=P.DRAWER;
  const MARK=Object.freeze({id:P.ID,name:"老城夹街 · 清洁车追纸龙",x:N.watch.x,y:Y,z:N.watch.z});
  const RED=[.86,.25,.19],WET=[.62,.34,.24],BLACK=[.16,.20,.19],GOLD=[.92,.65,.26],WHITE=[.86,.79,.63],
    CYAN=[.31,.64,.74],GREEN=[.26,.56,.41],EDGE=[.56,.59,.52],INK=[.085,.125,.13],
    METAL={solid:false,material:21},WOOD={solid:false,material:26},RUBBER={solid:false,material:13},
    PAPER={solid:false,material:23,wx:.092,wy:.073},GLASS={solid:false,material:10},
    STAMP={solid:false,material:25},LED={solid:false,material:6,emission:.60,parameter:1.12};
  const FLAG=Object.freeze({x:-134.74,z:1500.10}),NET_STORE=Object.freeze({x:-128.19,z:1500.10}),
    HOST=Object.freeze({x:-115.81,z:1502.10}),WINDOW=Object.freeze({x:-114.82,z:1500.65}),
    CLAMP=Object.freeze({x:-121.95,z:1506.59});
  const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,a,b)=>Math.min(Math.max(n,a),b);
  function local(p,x,y,z){
    const a=Math.sin(p.yaw||0),c=Math.cos(p.yaw||0);
    return [p.x+x*c+z*a,p.y+y,p.z-x*a+z*c];
  }
  function staticArt(b,ground){
    const f=(x,z)=>{const y=ground?ground(x,z,1.1,1.8):Y;return Number.isFinite(y)?y:Y;};
    function put(id,x,z,h,w,a,d,t,opts=METAL){b.part(id,x,f(x,z)+h,z,w,a,d,t,opts);}
    const fx=FLAG.x,fz=FLAG.z,y=f(fx,fz);
    b.cylinder("paper-wind-flag-foot",fx,y+.025,fz,.166,.05,.166,EDGE,METAL);
    put("paper-wind-flag-pole",fx,fz,.786,.079,1.572,.079,EDGE);
    put("paper-wind-crossbar",fx,fz,1.452,.109,.068,.415,EDGE);
    for(const [i,color] of [[-1,WHITE],[1,RED]]){
      put("paper-wind-rail-"+i,fx+.16,fz+i*.17,1.452,.49,.064,.072,color);
      put("paper-wind-end-"+i,fx+.410,fz+i*.17,1.405,.045,.120,.114,BLACK);
    }
    put("paper-wind-notice",fx-.14,fz,.87,.48,.31,.051,BLACK);
    b.text("paper-wind-label","PAPER",fx-.14,y+.871,fz+.037,WHITE,.083);
    const ax=NET_STORE.x,az=NET_STORE.z;
    for(const side of [-1,1])put("paper-board-leg-"+side,ax+side*.254,az,.296,.073,.592,.066,EDGE);
    put("paper-board-rack",ax,az,.572,.72,.079,.32,INK,WOOD);
    put("paper-board-cord-ring",ax+.12,az+.19,.663,.098,.181,.078,CYAN);
    put("paper-panel-foot",CLAMP.x,CLAMP.z,.041,.39,.082,.44,BLACK,RUBBER);
    put("paper-panel-stand",CLAMP.x,CLAMP.z,.534,.071,1.07,.070,EDGE);
    put("paper-panel-cap",CLAMP.x,CLAMP.z,1.080,.52,.15,.172,BLACK);
    put("paper-panel-face",CLAMP.x,CLAMP.z-.098,1.078,.467,.09,.025,EDGE);
    for(const [i,c] of [[1,CYAN],[-1,GOLD]])put("paper-panel-switch-"+i,CLAMP.x+i*.137,CLAMP.z-.112,1.084,.131,.051,.027,c,LED);
    const dx=DR.x,dz=DR.z;
    put("paper-dropfoot",dx,dz,.063,.53,.126,.56,BLACK,RUBBER);
    put("paper-sorting-basket",dx,dz,.28,.58,.40,.59,GREEN,WOOD);
    for(const i of [-1,1]){
      put("paper-bin-rim-"+i,dx+i*.287,dz,.504,.051,.098,.62,EDGE);
      put("paper-bin-support-"+i,dx+i*.245,dz,.104,.061,.208,.39,EDGE);
    }
    put("paper-bin-back",dx,dz+.288,.50,.59,.088,.049,EDGE);
    for(const p of [N.watch,N.gate,N.sweep,N.bin])
      put("paper-side-tick-"+p.id,p.x+.245,p.z,.006,.21,.009,.27,p===N.sweep?CYAN:TINT(),STAMP);
    function TINT(){return [.67,.54,.29];}
    for(const side of [-1,1])put("paper-window-sill-foot-"+side,WINDOW.x+side*.30,WINDOW.z,.48,.073,.96,.079,EDGE);
    put("paper-window-display-base",WINDOW.x,WINDOW.z,.96,.71,.112,.368,BLACK,WOOD);
    put("paper-window-display-pane",WINDOW.x,WINDOW.z-.102,1.23,.68,.43,.027,[.53,.60,.56],GLASS);
    put("paper-window-display-top",WINDOW.x,WINDOW.z,1.47,.70,.078,.327,EDGE);
    put("paper-hat-stand",HOST.x-.42,HOST.z+.22,.513,.063,1.026,.065,EDGE);
    put("paper-hat-hook",HOST.x-.42,HOST.z+.22,1.01,.187,.083,.156,GOLD);
  }
  function foldQuad(b,id,x,y,z,w,d,twist,tint){
    const t=Math.sin(twist),c=Math.cos(twist);
    const a=[x+c*w,y,z-t*w],bb=[x-c*w,y+.018,z+t*w],k=[x+t*d,y+.048,z+c*d],l=[x-t*d,y,z-c*d];
    b.triangle(id+"-half-a",[a,k,bb],tint,PAPER);
    b.triangle(id+"-half-b",[a,bb,l],tint.map(v=>v*.86),PAPER);
  }
  function net(b,w,floor){
    const q=w.armed?{x:P.SCREEN.x,z:P.SCREEN.z+w.angle*.84}:NET_STORE;
    const y=floor(q.x,q.z);
    if(w.armed){
      for(const side of [-1,1])b.part("paper-net-upright-"+side,q.x,y+.535,q.z+side*.368,.061,1.07,.064,EDGE,METAL);
      for(const h of [.070,.972])b.part("paper-net-cross-"+h,q.x,y+h,q.z,.073,.062,.794,w.angle>0?RED:WHITE,WOOD);
      for(let j=0;j<6;j++){
        const z=mix(q.z-.32,q.z+.32,j/5);
        b.beam("paper-net-weft-"+j,[q.x,y+.10,z],[q.x,y+.932,z],.018,WHITE,PAPER);
      }
      for(let i=0;i<5;i++){
        const dy=.18+.159*i;
        b.beam("paper-net-wrap-"+i,[q.x,y+dy,q.z-.35],[q.x,y+dy,q.z+.35],.017,GOLD,PAPER);
      }
    }else{
      for(const side of [-1,1])b.part("paper-net-rest-"+side,q.x+side*.22,y+.68,q.z+.10,.064,.16,.09,EDGE,METAL);
      b.part("paper-net-folded",q.x,y+.676,q.z+.10,.53,.079,.147,w.angle>0?RED:WHITE,WOOD);
    }
  }
  function dragon(b,w,floor){
    const color=w.wet?WET:RED;
    for(const [i,s] of w.paper.entries()){
      const a=w.paper[Math.max(0,i-1)],h=Math.atan2(a.x-s.x+.01,a.z-s.z+.01)+Math.sin(w.t*3.6+i)*.23,
        y=Math.max(floor(s.x,s.z)+.012,s.y);
      foldQuad(b,"paper-dragon-segment-"+i,s.x,y,s.z,.192-i*.010,.212-i*.007,h,i%3===1?GOLD:color);
      if(!i){
        const h=.09+(w.wet?.006:.087);
        b.triangle("paper-dragon-head",[[-.19,.007,.137],[.16,.014,.17],[.03,h,-.18]].map(p=>[p[0]+s.x,p[1]+y,p[2]+s.z]),GOLD,PAPER);
        for(const side of [-1,1])b.ball("paper-eye-"+side,s.x+side*.057,y+.042,s.z+.083,.020,.020,.020,INK,METAL);
      }
    }
    for(const p of w.pieces){
      for(let i=0;i<5;i++){
        const dx=(i%3-1)*.074,dz=(Math.floor(i/3)-.5)*.081;
        foldQuad(b,"paper-bundle-"+p.id+"-"+i,p.x+dx,p.y+.019,p.z+dz,.101,.124,p.id+i*.34,i%3?color:GOLD);
      }
      if(w.wet)b.part("paper-wet-spot-"+p.id,p.x,floor(p.x,p.z)+.006,p.z,.42,.007,.30,[.41,.45,.40],GLASS);
    }
    if(w.unload!=null)for(let i=0;i<4;i++){
      const f=clamp(w.unload*1.36-i*.085,0,1),x=mix(w.cart.x,DR.x,f),z=mix(w.cart.z,DR.z,f),
        y=mix(w.cart.y+.48,DR.y+.02,f)+Math.sin(f*Math.PI)*.31;
      if(f<1)foldQuad(b,"paper-unload-strip-"+i,x,y,z,.099,.095,w.t*2.1+i*.79,i%2?GOLD:color);
    }
  }
  function robot(b,w,floor,reduced){
    const p=w.cart;
    function box(id,x,y,z,a,h,d,color,opts=METAL){b.part(id,...local(p,x,y,z),a,h,d,color,{...opts,yaw:p.yaw});}
    box("paper-cart-pan",0,.183,0,.838,.151,1.04,BLACK,RUBBER);
    box("paper-cart-body",0,.335,-.03,.819,.246,.941,GREEN);
    box("paper-cart-roof",0,.487,-.081,.738,.107,.808,EDGE);
    box("paper-cart-glazed-hopper",0,.505,-.22,.601,.102,.330,[.59,.67,.61],GLASS);
    box("paper-cart-front-trim",0,.283,.474,.646,.132,.080,INK);
    box("paper-cart-status",0,.357,.516,.338,.044,.019,w.blocked?GOLD:w.running?CYAN:GREEN,LED);
    for(const side of [-1,1]){
      const wh=local(p,side*.33,0,-.159),whY=floor(wh[0],wh[2])+.147;
      b.cylinder("paper-cart-wheel-"+side,wh[0],whY,wh[2],.147,.090,.147,BLACK,{...RUBBER,roll:Math.PI/2,yaw:p.yaw});
      b.cylinder("paper-cart-cap-"+side,wh[0],whY,wh[2],.068,.097,.068,EDGE,{...METAL,roll:Math.PI/2,yaw:p.yaw});
      const q=P.bristle(p,side),y=floor(q.x,q.z),selected=w.brush===side;
      b.beam("paper-cart-brush-arm-"+side,local(p,side*.246,.238,.327),[q.x,y+.106,q.z],.054,EDGE,METAL);
      b.cylinder("paper-cart-hub-"+side,q.x,y+.081,q.z,.131,.047,.131,selected?(side>0?CYAN:GOLD):BLACK,selected?LED:METAL);
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3+(selected&&w.running&&!reduced?w.t*14.0*side:0);
        b.beam("paper-cart-bristle-"+side+"-"+k,[q.x+Math.cos(a)*.083,y+.069,q.z+Math.sin(a)*.083],
          [q.x+Math.cos(a+.14)*.187,y+.011,q.z+Math.sin(a+.14)*.187],.031,side>0?WHITE:EDGE,RUBBER);
      }
    }
    if(w.unload!=null){
      const a=Math.sin(w.unload*Math.PI);
      box("paper-cart-chute",0,.272+.155*a,.543,.461,.065,.303,EDGE,{...METAL,pitch:.30+.91*a});
      box("paper-cart-flipped-tab",0,.346+.096*a,.627,.164,.063,.091,CYAN,{...LED,pitch:.30+.91*a});
    }
    if(w.phase!=="choice"&&w.phase!=="result"&&w.phase!=="return")for(let i=0;i<w.stored;i++){
      const r=local(p,(i-1)*.13,.563,-.25);
      foldQuad(b,"paper-hopper-scrap-"+i,r[0],r[1],r[2],.063,.118,p.yaw+i*.49,i%2?GOLD:RED);
    }
  }
  const SOUND={
    wind:["paper-rustle",.29,1.04],wet:["puddle-step",.28,.92],flip:["paper-rustle",.29,.96],snap:["vote-tap",.40,.84],
    caught:["neon-cup",.43,.91],miss:["paper-rustle",.32,1.30],yield:["vote-tap",.28,.78],start:["cart-rattle",.34,.96],
    switch:["vote-tap",.30,1.03],"paper-in":["paper-rustle",.41,1.02],park:["browse-bell",.28,.91],
    dump:["cart-rattle",.43,.80],drop:["paper-rustle",.36,.91],done:["opening-clap",.43,1.08],
    bell:["browse-bell",.34,.97],flutter:["neon-cup",.31,.85],paper:["paper-rustle",.30,1.05],dog:["dog-bark",.24,1.21]
  };
  function draw(b,audio,g,eye,now,reduced,Actors,Dogs,ground){
    const cues=g.takeSounds();
    if(!eye||Math.hypot(eye[0]-P.FIELD.x,eye[2]-P.FIELD.z)>49)return {people:0,animals:0};
    const w=g.world(),floor=(x,z,a=1.3)=>{const v=ground(x,z,a,2);return Number.isFinite(v)?v:Y;};
    b.site("paper-dragon-live","夹街原地的纸龙和边刷",0,0,"实物纸、风旗、扫地车与原走线隔开",function(){
      net(b,w,floor);robot(b,w,floor,reduced);dragon(b,w,floor);
      const dy= Math.sin(reduced?0:now*4.1)*.083,dir=w.wind,base=floor(FLAG.x,FLAG.z)+1.55;
      const flagA=[FLAG.x,base,FLAG.z],flagB=[FLAG.x,base-.152,FLAG.z],
        tip=[FLAG.x+.24,base+dy,FLAG.z+dir*.49];
      b.triangle("paper-live-wind-flag",[flagA,flagB,tip],dir>0?RED:WHITE,PAPER);
      const p=local(w.cart,0,.52,-.22);
      if(w.running)audio.push({id:P.ID+"-brush-loop",kind:"sweeper",x:p[0],y:p[1],z:p[2],radius:17,gain:.28,pitch:w.wet?.96:1.09});
      if(w.kind==="ribbon"){
        const x=WINDOW.x,y=floor(WINDOW.x,WINDOW.z)+1.27,z=WINDOW.z-.074,tail=[x+.26,y-.116+(reduced?0:dy*.31),z+.018];
        b.beam("paper-window-knot-hook",[x-.211,y+.179,z],[x-.152,y+.012,z],.037,EDGE,METAL);
        b.beam("paper-window-checked-knot",[x-.197,y+.075,z],[x-.148,y+.017,z+.007],.043,GOLD,WOOD);
        b.triangle("paper-kept-ribbon",[[x-.15,y+.025,z+.007],[x-.105,y-.077,z+.003],tail],RED,PAPER);
        foldQuad(b,"paper-pressed-remnant",x+.108,y-.118,z+.132,.125,.111,.17,GOLD);
      }
    });
    if(Actors){
      const face=w.kind==="hat"||w.phase==="choice"?N.hat:P.FIELD;
      const y=floor(HOST.x,HOST.z),yaw=Math.atan2(face.x-HOST.x,face.z-HOST.z),
        profile={...Actors.PROFILES[17],hat:"gold",paperTail:w.kind==="hat"};
      Actors.drawPerson(b,"paper-cleaner",{...HOST,y,yaw,lookYaw:w.phase==="wind"?.39:-.10},profile,
        ["watch","choice","revisit"].includes(w.phase)?"talk":"wait",now,0,14,0);

    }
    if(Dogs){
      const d=w.dog,pose={x:d.x,y:floor(d.x,d.z),z:d.z,yaw:d.yaw};
      Dogs.draw(b,{id:"paper-waiting-dog",model:"shiba",pose,travel:d.travel,speed:d.speed,age:reduced?0:now,
        inspect:0,action:"wait",bark:false},floor,false);
    }
    for(const e of cues){
      const effect=SOUND[e.kind];if(!effect)continue;
      const [kind,gain,pitch]=effect;
      audio.push({id:e.id,kind,gain,pitch,oneShot:true,event:e.seq,x:e.x,y:e.y+.24,z:e.z,radius:16});
    }
    return {people:Actors?1:0,animals:Dogs?1:0};
  }
  return Object.freeze({MARK,FLAG,NET_STORE,HOST,WINDOW,CLAMP,staticArt,draw});
});
