/* Resident street fixtures stay in place. This layer dresses one real machine and its contained can scene. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-vending.js"):root.CityShuttleVending);
  if(node)module.exports=api;
  if(root)root.CityShuttleVendingLot=api;
})(typeof window!=="undefined"?window:globalThis,function(V){
  "use strict";
  const {MACHINE:M,Y,SITES:N}=V;
  const MARK=Object.freeze({id:V.ID,name:"花城步行轴 · 第十三只空罐",x:M.x,y:Y,z:M.z+.62});
  const BLACK=[.19,.23,.26],EDGE=[.52,.60,.58],ROSE=[.67,.26,.27],WARM=[.90,.73,.40],
    BLUE=[.27,.57,.83],LIME=[.48,.76,.40],WHITE=[.80,.79,.65],METAL={material:21,solid:false},
    LENS={material:1,solid:false},PAPER={material:23,wx:.071,wy:.063,solid:false},
    LED={material:6,emission:.56,parameter:1.3,solid:false},WOOD={material:26,solid:false};

  function slat(b,id,x,y,z,w,h,d,tint,mat=METAL){b.part(id,x,y,z,w,h,d,tint,mat);}
  function can(b,id,p,tint,angle=0,scale=1){
    const r=.076*scale,h=.150*scale,twist=angle+Math.PI/2,q={...METAL,pitch:twist,yaw:p.yaw||0,shape:2};
    b.cylinder(id+"-shell",p.x,p.y,p.z,r,h,r,tint,q);
    if(Number.isFinite(p.spin)){
      const sin=Math.sin(p.spin),cos=Math.cos(p.spin),yaw=p.yaw||0;
      b.part(id+"-turning-stripe",p.x+sin*Math.cos(yaw)*r*.986,
        p.y+cos*r*.945,p.z-sin*Math.sin(yaw)*r*.986,.015*scale,.01*scale,h*.68,WHITE,
        {...PAPER,yaw,roll:-p.spin});
    }
    const ay=Math.cos(twist),dx=Math.sin(p.yaw||0)*Math.sin(twist),dz=Math.cos(p.yaw||0)*Math.sin(twist);
    for(const side of [-1,1]){
      const m=side*h*.47,at=[p.x+dx*m,p.y+ay*m,p.z+dz*m];
      b.cylinder(id+"-rim-"+side,...at,r*1.05,.016*scale,r*1.05,EDGE,q);
      if(side<0)b.cylinder(id+"-top",...at,r*.79,.019*scale,r*.79,[.68,.71,.68],q);
    }
  }
  function staticArt(b){
    // Trim in front of the original collision shell x=1025, z=1676.
    slat(b,"vending-13-bezel",M.x,2.182,1676.505,1.11,.71,.081,BLACK);
    slat(b,"vending-13-window",M.x-.105,1.584,1676.576,.65,.503,.040,[.34,.42,.43],LENS);
    for(const side of [-1,1])slat(b,"vending-13-slot-cheek-"+side,
      M.x+.03+side*.385,.977,1676.566,.070,.262,.161,BLACK);
    slat(b,"vending-13-slot-sill",M.x+.03,.906,1676.571,.766,.064,.157,BLACK);
    slat(b,"vending-13-tray-inner",M.x+.03,.848,1676.620,.694,.047,.192,EDGE);
    slat(b,"vending-13-bell",M.x+.446,1.657,1676.545,.137,.472,.057,EDGE);
    for(let i=0;i<4;i++)slat(b,"vending-13-bell-slit-"+i,M.x+.444,1.535+i*.079,1676.579,.112,.023,.017,BLACK);
    for(let i=0;i<4;i++){
      can(b,"vending-13-stock-"+i,{x:M.x-.34+i*.154,y:1.51+(i%2)*.10,z:1676.608,yaw:0},V.CANS[i%3].ink,-Math.PI/2,.66);
    }
    for(const x of [-.568,.568]){
      slat(b,"vending-13-upright-"+x,M.x+x,1.75,1676.522,.058,1.64,.073,ROSE);
    }
    b.text("vending-13-model","13 / CANS",M.x,2.416,1676.557,WHITE,.157);
    b.text("vending-13-tariff","LOCAL",M.x,1.218,1676.596,WARM,.096);
    const a={x:1023.70,z:1678.29};
    slat(b,"vending-13-catch-rim",a.x,Y+.073,a.z,.613,.052,.514,EDGE);
    slat(b,"vending-13-catch-inset",a.x,Y+.103,a.z,.543,.026,.447,BLACK);
    for(const x of [-.263,.263])for(const z of [-.182,.182])
      slat(b,"vending-13-catch-foot-"+x+"-"+z,a.x+x,Y+.030,a.z+z,.041,.060,.047,BLACK);
    for(const x of [-.296,.296])slat(b,"vending-13-catch-rail-"+x,a.x+x,Y+.13,a.z,.031,.08,.513,EDGE);
    slat(b,"vending-13-pulse-pole",1026.02,Y+.565,1680.48,.071,1.13,.071,EDGE);
    slat(b,"vending-13-pulse-cap",1026.02,Y+1.14,1680.48,.367,.083,.194,BLACK);
    b.text("vending-13-pulse-sign","BEAT",1026.02,Y+1.08,1680.581,WARM,.097);
    slat(b,"vending-13-print-clamp",1024.340,1.271,1679.629,.32,.034,.082,EDGE);
    slat(b,"vending-13-print-bracket",1024.495,1.213,1679.760,.047,.151,.296,EDGE);
    slat(b,"vending-13-print-cantilever",1024.611,1.179,1679.843,.266,.047,.094,EDGE);
  }
  const SOUND=Object.freeze({drip:["puddle-step",.21,1.39],jitter:["browse-bell",.31,.93],"jitter-tail":["vote-tap",.27,1.10],
    rolling:["cart-rattle",.25,1.36],rest:["hail-metal",.25,.86],pick:["paper-rustle",.25,1.31],
    service:["vote-tap",.32,.79],reject:["door",.24,.84],close:["paper-rustle",.25,.82],
    repair:["browse-bell",.42,1.12],tune:["opening-clap",.34,1.19],"tune-in":["neon-cup",.33,.92],
    "cue-high":["neon-cup",.33,1.29],"cue-low":["neon-cup",.36,.76],high:["neon-cup",.43,1.30],
    low:["neon-cup",.44,.78],concert:["opening-clap",.31,.90],bell:["browse-bell",.31,.93]});
  function noteMark(b,x,y,z,high,tint){
    if(high)b.triangle("vending-13-note-high",[[x-.088,y-.045,z],[x+.088,y-.045,z],[x,y+.106,z]],tint,LED);
    else b.triangle("vending-13-note-low",[[x-.088,y+.056,z],[x+.088,y+.056,z],[x,y-.109,z]],tint,LED);
  }
  function animated(b,w,now,reduced){
    const warn=w.phase==="omen",active=["spill","calibrate","stabilize","tune"].includes(w.phase);
    const base=w.kind==="repair"?LIME:w.kind==="tune"?WARM:BLACK;
    const light=warn||active?w.wet?BLUE:WARM:base,period=reduced?1:Math.floor(now*2.1)%2;
    for(let i=0;i<3;i++){
      const x=M.x-.28+(i*.137),color=i===0||period||w.stable?light:EDGE;
      slat(b,"vending-13-status-"+i,x,2.168,1676.563,.108,.084,.019,color,LED);
    }
    if(warn){
      if(w.wet){
        for(let i=0;i<3;i++){
          const f=reduced?.54:((now*.83+i*.171)%1+1)%1,x=M.x-.337+i*.161,y=2.298-f*.423;
          b.ball("vending-13-rain-dot-"+i,x,y,1676.581,.023,.032,.024,BLUE,LENS);
        }
      }else{
        slat(b,"vending-13-stray-ticket",M.x+.128,2.211,1676.591,.238,.137,.018,WHITE,
          {...PAPER,roll:reduced?-.29:-.29+Math.sin(now*2.8)*.087});
      }
    }
    if(w.phase==="calibrate"||w.phase==="stabilize"){
      slat(b,"vending-13-alignment",M.x+.147,2.237,1676.572,.152,.202,.028,w.stable?LIME:BLUE,LED);
      b.cylinder("vending-13-light-lock",M.x+.149,2.096,1676.594,.054,.038,.047,w.stable?LIME:WARM,LED);
    }
    if(w.kind==="repair"){
      slat(b,"vending-13-retired-eye",1023.70,Y+.156,1678.30,.148,.094,.112,BLUE,METAL);
      for(const [i,x] of [1023.53,1023.62,1023.76,1023.87].entries())
        b.cylinder("vending-13-cap-"+i,x,Y+.134,1678.22+i*.064,.036,.015,.036,i%2?EDGE:BLUE,METAL);
      slat(b,"vending-13-patch-sticker",M.x-.221,1.442,1676.625,.183,.096,.012,LIME,PAPER);
    }
    if(w.kind==="tune"||w.plan){
      for(const [i,x] of [1025.91,1026.17].entries()){
        const n=w.recital??-6,shake=reduced?.02:Math.sin((n+i*.24)*15.2)*Math.max(0,.34-n*.18);
        if(w.kind==="tune"||w.plan?.step>=i){
          b.beam("vending-13-can-rope-"+i,[x,Y+1.139,1680.532],[x+shake*.07,Y+1.001,1680.536],.014,WARM,METAL);
          can(b,"vending-13-chime-"+i,{x:x+shake*.079,y:Y+.937,z:1680.539,yaw:.7+i*.4},i===0?BLUE:ROSE,-Math.PI/2,.72);
        }
      }
      if(w.plan)noteMark(b,1026.03,Y+1.288,1680.57,w.plan.note==="high",w.plan.note==="high"?WARM:BLUE);
      if(w.kind==="tune")slat(b,"vending-13-kept-programme",1026.02,Y+.783,1680.507,.34,.16,.036,WARM,PAPER);
    }
    for(const c of w.canParts){
      can(b,"vending-13-tin-"+c.id,c,c.ink,c.angle);
      const d=Math.min(.56,Math.hypot(c.x-M.x,c.z-M.z)*.18),end=c.collection>0;
      if(!end&&(active||w.phase==="end")){
        for(let i=0;i<3;i++){
          const x=c.x+(M.x-c.x)*(i+1)*.105,z=c.z+(1676.61-c.z)*(i+1)*.10;
          slat(b,"vending-13-trace-"+c.id+"-"+i,x,Y+.008,z,.075+d*(.28-i*.035),.006,.082+d*.09,
            w.wet?[.29,.45,.52]:[.45,.46,.32],w.wet?LENS:{material:25,solid:false});
        }
      }
    }
  }
  function draw(b,audio,g,eye,now,reduced,Actors,player){
    if(!g||!eye)return 0;
    const signals=g.takeSounds();
    if(Math.hypot(eye[0]-M.x,eye[2]-M.z)>42)return 0;
    const w=g.world();
    b.site("flower-vending-live","第十三只空罐",0,0,"原贩卖机实物活动。",function(){
      animated(b,w,now,reduced);
      if(player?.showBody&&w.held){
        const yaw=player.bodyYaw??player.yaw,front=.32,belly=.17;
        for(const [i,id] of w.heldIds.entries()){
          const c=V.CANS.find(c=>c.id===id),side=i===0?belly:-belly;
          can(b,"vending-13-player-tin-"+id,
            {x:player.x+Math.sin(yaw)*front+Math.cos(yaw)*side,y:player.y+.98-.24*(player.crouch||0),z:player.z-Math.cos(yaw)*front+Math.sin(yaw)*side,yaw},
            c.ink,-Math.PI/2,.91);
        }
      }
    });
    if(Actors)for(const p of w.witnesses){
      const look=Math.atan2(M.x-p.x,M.z-p.z)-p.yaw;
      Actors.drawPerson(b,"vending-13-neighbour-"+p.id,
        {...p,lookYaw:Math.max(-.49,Math.min(.49,Math.atan2(Math.sin(look),Math.cos(look))))},
        Actors.PROFILES[p.profile],p.walk?"walk":"talk",now,p.walk?1.18:0,6,p.travel);
    }
    for(const signal of signals){
      const spec=SOUND[signal.kind];if(!spec)continue;
      const [kind,gain,pitch]=spec,at=signal.location;
      audio.push({id:signal.id,kind,event:signal.event,oneShot:true,x:at.x,y:at.y!==Y?at.y:Y+1.06,z:at.z,gain,
        pitch:pitch+((signal.index%5)*.021),radius:14});
    }
    return w.witnesses.length;
  }
  return Object.freeze({MARK,staticArt,draw,can});
});
