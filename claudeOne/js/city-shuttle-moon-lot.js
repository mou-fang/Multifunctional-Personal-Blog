/* The practice-side lamp, soft-ball rail, and handover pieces on the original shallow-bay terrain. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const value=factory(node?require("./city-shuttle-moon-caddie.js"):root.CityShuttleMoonCaddie);
  if(node)module.exports=value;
  if(root)root.CityShuttleMoonLot=value;
})(typeof window!=="undefined"?window:globalThis,function(M){
  "use strict";
  const N=M.N,A=M.LIGHT,BRONZE=[.54,.44,.28],WHITE=[.87,.85,.74],BROWN=[.37,.26,.16],
    TINT=[.81,.61,.21],COLD=[.34,.68,.76],GREEN=[.45,.72,.41],BLACK=[.15,.18,.19],RED=[.67,.22,.19],
    METAL={solid:false,material:21},WOOD={solid:false,material:26},RUBBER={solid:false,material:18},
    LED={solid:false,material:6,emission:1.07,parameter:1.28},GLASS={solid:false,material:10,emission:.10},
    MARK=Object.freeze({id:M.ID,name:"浅湾会所 · 球童追月",x:N.tee.x,y:N.tee.y,z:N.tee.z});
  const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,a,b)=>Math.min(Math.max(n,a),b);
  const HOST=Object.freeze({x:1495.00,z:2520.40}),DISPLAY=Object.freeze({x:1518.60,z:2517.72}),
    FLAG=Object.freeze({x:1507.13,z:2519.10});
  function art(b,ground){
    const tee=N.tee,table=DISPLAY,light=N.repair;
    function p(label,x,z,h,w,dy,d,tint,options=METAL){b.part(label,x,ground(x,z)+h,z,w,dy,d,tint,options);}
    p("moon-tee-rubber",M.LAUNCH.x-.11,M.LAUNCH.z,.006,.73,.010,.53,BROWN,RUBBER);
    p("moon-tee-guide",tee.x+.42,tee.z,.005,.52,.007,.089,TINT,LED);
    p("moon-tee-warning-pole",tee.x-.24,tee.z+.86,.59,.078,1.18,.077,BRONZE);
    p("moon-tee-warning-board",tee.x-.24,tee.z+.86,1.15,.74,.37,.064,BLACK);
    b.text("moon-tee-warning-letter","SOFT SHOT",tee.x-.24,ground(tee.x-.24,tee.z+.86)+1.14,tee.z+.896,WHITE,.071);
    // Training meter rail and tee sit off the existing putting line.
    p("moon-meter-top",tee.x+.41,tee.z-1.18,.78,1.54,.12,.077,BLACK);
    for(const side of [-1,1])p("moon-meter-stanchion-"+side,tee.x+.41+side*.68,tee.z-1.18,.42,.064,.84,.062,BRONZE);
    const x=A.x,z=A.z,gy=ground(x,z);
    b.cylinder("moon-lamp-foot",x,gy+.095,z,.36,.19,.36,BRONZE,METAL);
    b.cylinder("moon-lamp-stand",x,gy+.527,z,.10,.86,.10,BRONZE,METAL);
    b.cylinder("moon-lamp-seat",x,gy+.972,z,.30,.082,.30,BROWN,METAL);
    for(let i=0;i<3;i++){
      const g=i*Math.PI*2/3;
      b.beam("moon-seat-bracket-"+i,[x,gy+.63,z],[x+Math.cos(g)*.23,gy+.95,z+Math.sin(g)*.23],.045,BRONZE,METAL);
    }
    p("moon-restore-mark",light.x,light.z,.037,.60,.032,.37,TINT,WOOD);
    p("moon-flag-holder",FLAG.x,FLAG.z,.57,.083,1.14,.084,BRONZE);
    p("moon-flag-panel",FLAG.x,FLAG.z,1.10,.58,.28,.067,WHITE,WOOD);
    b.text("moon-signal-letters","STOP",FLAG.x,ground(FLAG.x,FLAG.z)+1.08,FLAG.z+.042,BLACK,.083);
    for(const [id,q] of [["west",N.pickup],["east",N.end]]){
      p("moon-dock-mark-"+id,q.x,q.z,.017,.63,.028,.25,WHITE,WOOD);
      for(const side of [-1,1])p("moon-mini-lane-edge-"+id+"-"+side,q.x+side*.58,q.z+.17,.047,.056,.091,.38,BLACK,RUBBER);
    }
    p("moon-table-plinth",table.x,table.z,.077,.65,.15,.59,BRONZE,WOOD);
    for(const side of [-1,1])for(const v of [-1,1])
      p("moon-table-leg-"+side+"-"+v,table.x+side*.30,table.z+v*.197,.472,.069,.83,.070,BLACK);
    p("moon-table-top",table.x,table.z,.920,.88,.089,.68,BROWN,WOOD);
    p("moon-display-label",table.x,table.z+.31,1.03,.57,.15,.031,BLACK);
    b.text("moon-display-letter","MOON",table.x,ground(table.x,table.z+.31)+1.019,table.z+.337,WHITE,.077);
  }
  function pRel(a,u,h,d){
    const s=Math.sin(a.yaw||0),c=Math.cos(a.yaw||0);
    return [a.x+u*c+d*s,a.y+h,a.z-u*s+d*c];
  }
  function globe(b,id,x,y,z,ink,loaded=false){
    // The active mouth lies on the real strike plane x=x and has a clear radius of .238m.
    // The lens and guard bars sit behind the scoring plane, not across its opening.
    const rim=.263;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,n=a+Math.PI/6,cy=Math.cos(a),sz=Math.sin(a);
      const old=[x,y+rim*cy,z+rim*sz],next=[x,y+rim*Math.cos(n),z+rim*Math.sin(n)];
      b.beam(id+"-lip-"+i,old,next,.031,BRONZE,METAL);
      if(i%2===0)b.beam(id+"-rib-"+i,old,[x+.315,y+.126*cy,z+.126*sz],.024,BRONZE,METAL);
    }
    b.ball(id+"-glass",x+.223,y,z,.165,.217,.215,ink,GLASS);
    b.cylinder(id+"-back-cap",x+.344,y,z,.13,.063,.13,BLACK,{...METAL,pitch:Math.PI/2,yaw:Math.PI/2});
    b.ball(id+"-optic",x+.266,y,z,.054,.061,.054,ink,LED);
    if(loaded)b.ball(id+"-cork-ball",x+.110,y-.138,z,.043,.043,.043,[1,.91,.63],LED);
  }
  function cartArt(b,c,ground){
    const dims={yaw:c.yaw,solid:false,material:21};
    const box=(name,u,h,d,w,dy,dz,tint,opt=dims)=>b.part(name,...pRel(c,u,h,d),w,dy,dz,tint,opt);
    box("moon-cart-lime-deck",0,.563,0,1.26,.116,1.61,GREEN);
    box("moon-cart-trim",0,.539,.82,1.12,.071,.088,BLACK);
    for(const side of [-1,1]){
      box("moon-cart-plate-"+side,side*.612,.72,.08,.065,.22,1.28,BLACK);
      for(const v of [-1,1]){
        const [x,,z]=pRel(c,side*.468,0,v*.54),y=ground(x,z)+.167;
        b.beam("moon-cart-wheel-post-"+side+"-"+v,[x,y+.084,z],[x,c.y+.536,z],.075,BRONZE,METAL);
        b.cylinder("moon-cart-wheel-"+side+"-"+v,x,y,z,.167,.080,.167,BLACK,
          {...RUBBER,yaw:c.yaw,pitch:0,roll:Math.PI/2});
        b.cylinder("moon-cart-hubcap-"+side+"-"+v,x,y,z,.060,.088,.060,WHITE,
          {...METAL,yaw:c.yaw,pitch:0,roll:Math.PI/2});
      }
      b.beam("moon-cart-push-arm-"+side,pRel(c,side*.46,.62,-.59),pRel(c,side*.46,1.12,-.97),.067,BROWN,METAL);
    }
    b.beam("moon-cart-handle",pRel(c,-.46,1.12,-.97),pRel(c,.46,1.12,-.97),.074,BROWN,RUBBER);
    box("moon-cart-stand",0,.637,.33,.61,.084,.67,BROWN);
    box("moon-cart-hour-light",0,.642,.817,.28,.095,.086,TINT,{...LED,yaw:c.yaw});
  }
  const SOUND={
    ready:["browse-bell",.28,1.06],switch:["paper-rustle",.34,.94],strike:["golf-strike",.43,1.12],
    grass:["puddle-step",.26,1.29],bell:["neon-cup",.39,.89],cart:["cart-rattle",.29,.96],
    park:["vote-tap",.32,.82],signal:["paper-rustle",.29,.92],lift:["cart-rattle",.35,1.11],
    repair:["browse-bell",.40,1.06],exhibit:["opening-clap",.39,1.10],return:["neon-cup",.25,1.16],paper:["paper-rustle",.27,1.16]
  };
  function draw(b,audio,g,eye,time,reduced,Actors,player,ground){
    const effects=g.takeSounds();
    if(!eye||Math.hypot(eye[0]-A.x,eye[2]-A.z)>54)return 0;
    const w=g.world(),p=player?.showBody&&w.held?player:null;
    const groundAt=(x,z)=>{const y=ground(x,z,4.7,3.1);return Number.isFinite(y)?y:N.tee.y;};
    b.site("shallow-moon-live","浅湾软球与维修车",0,0,"浅湾原步行区的实体球和灯罩",function(){
      const active=["caught","cart","park","carry"].includes(w.phase),h=groundAt(DISPLAY.x,DISPLAY.z);
      if(!active)globe(b,"moon-original-shell",A.x,A.y,A.z,w.kind==="repair"?GREEN:TINT,false);
      if(w.kind==="exhibit")globe(b,"moon-kept-shell",DISPLAY.x,h+1.250,DISPLAY.z,COLD,true);
      if(w.phase==="caught"&&w.cart){
        const f=w.transfer,to={x:w.cart.x+.05,y:w.cart.y+.998,z:w.cart.z-.22};
        globe(b,"moon-service-lift",mix(A.x,to.x,f),mix(A.y,to.y,f)+Math.sin(f*Math.PI)*.24,mix(A.z,to.z,f),TINT,true);
      }
      const current=w.cart??M.cartAt(0,groundAt);
      cartArt(b,current,groundAt);
      if(w.cart){
        if(w.attached)globe(b,"moon-wheel-carried",w.cart.x+.05,w.cart.y+.998,w.cart.z-.22,TINT,true);
        if(w.signal)for(const h of [.05,.13,.21])b.part("moon-lane-signal-"+h,FLAG.x,groundAt(FLAG.x,FLAG.z)+.985+h,FLAG.z+.046,.46,.045,.038,GREEN,LED);
      }
      if(w.ball&&w.phase!=="caught")b.ball("moon-live-softball",w.ball.x,w.ball.y,w.ball.z,.043,.043,.043,[1,.93,.66],LED);
      if(p){
        const f=pRel({x:p.x,y:p.y,z:p.z,yaw:Math.PI-(p.bodyYaw??p.yaw)},0,.99,.47);
        globe(b,"moon-hand-carried",f[0],f[1],f[2],TINT,true);
      }
      if(w.meter){
        const q=w.meter,x=N.tee.x-.24,z=N.tee.z-1.135,floor=groundAt(N.tee.x+.41,N.tee.z-1.18);
        for(let i=0;i<22;i++){
          const f=i/21,window=f>=q.range[0]&&f<=q.range[1],head=Math.abs(f-q.power)<.026,
            color=head?WHITE:window?TINT:f<q.range[0]?BRONZE:RED;
          b.part("moon-meter-cell-"+i,x+i*.062,floor+.789,z,.044,.053,.011,color,head||window?LED:METAL);
        }
      }
    });
    if(Actors){
      const gaze=Math.atan2(A.x-HOST.x,A.z-HOST.z),groundHost=groundAt(HOST.x,HOST.z);
      Actors.drawPerson(b,"moon-caddie",{...HOST,y:groundHost,yaw:gaze,lookYaw:reduced?0:.09*Math.sin(time*1.6)},
        Actors.PROFILES[10],w.phase==="aim"||w.phase==="caught"?"talk":"wait",time,0,12,0);
      const c=w.cart??M.cartAt(0,groundAt),r=pRel(c,.04,0,-1.38);
      let mechanicYaw=c.yaw,travel=c.distance;
      if(w.phase==="caught"){
        const liftX=A.x+.42,liftZ=A.z+.83,go=clamp(w.age/.56,0,1),back=w.transfer,
          k=go*(1-back),x=mix(r[0],liftX,k),z=mix(r[2],liftZ,k);
        mechanicYaw=Math.atan2((go<1?1:-1)*(liftX-r[0]),(go<1?1:-1)*(liftZ-r[2]));
        travel=go+back;r[0]=x;r[2]=z;
      }
      const moving=!!w.cart&&(w.phase==="caught"||w.phase==="cart"||w.phase==="result"&&w.age>.65);
      Actors.drawPerson(b,"moon-mechanic",{x:r[0],y:groundAt(r[0],r[2]),z:r[2],yaw:mechanicYaw,
        lookYaw:w.phase==="park"?-.38:0},Actors.PROFILES[17],moving?"walk":w.phase==="park"?"talk":"wait",time,moving?1.44:0,13,travel);
    }
    for(const e of effects){
      const cue=SOUND[e.kind];if(!cue)continue;
      const [kind,gain,pitch]=cue;
      audio.push({id:e.id,kind,gain,pitch,event:e.event,oneShot:true,x:e.x,y:e.y+.17,z:e.z,radius:16});
    }
    return Actors?2:0;
  }
  return Object.freeze({MARK,DISPLAY,FLAG,HOST,art,draw,globe});
});
