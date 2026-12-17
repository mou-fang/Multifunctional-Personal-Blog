/* A small catch-and-release facility on the existing solid quay. Physical
 * coordinates are shared with the Worker rules and minimap registration. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-toxic-fishing"):root.CityShuttleToxicFishing,
    ()=>node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  else root.CityShuttleToxicFishingLot=api;
})(typeof globalThis==="object"?globalThis:this,function(F,actors){
  "use strict";
  const {TABLE:T,PEGS,SPAWN,WATER,SPECIES,ACCESS}=F;
  const MARK=F.MARK;
  const RAIL=2850.68,SOUTH=-1183.8,NORTH=-1208.2,top=.36;
  const officiant=Object.freeze({x:2841.27,y:top,z:-1197.58,yaw:-Math.PI*.59});
  const steel={material:21}, wood={material:26,wx:.4,wy:.32}, runner={material:26,wx:.41,wy:.59,solid:false};
  const metal={...steel,solid:false}, decal={material:23,solid:false};
  const light={material:6,solid:false,emission:.47};
  const yellow=[.98,.78,.21],jade=[.49,.86,.36],pink=[.82,.35,.22],bone=[.88,.83,.68];
  const dyes=Object.freeze([Object.freeze([.49,.82,.88]),jade,pink]);
  let keeper=null;
  const xyz=q=>[q.x,q.y,q.z],lerp=(a,c,t)=>a+(c-a)*t,clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const recycle=q=>[q.x+1.22,q.y+.38,q.z+.80];
  const mix=(a,b,t)=>a.map((n,i)=>lerp(n,b[i],t));
  function at(s,x,y,z){return [s.x+x,y,s.z+z];}
  function hi(tint){return {...light,emission:tint};}
  function author(b){
    // Two actual walkable triangle faces bridge the existing 46 cm platform
    // seam. No street, rail clearance envelope or casting positions move.
    const {points:[,lo,upper]}=ACCESS,width=F.RAMP_WIDTH;
    const q=(p,s)=>[p[0],p[1],p[2]+s*width*.5];
    b.site("quay-access","原岸吊平台 · 步行接坡",0,0,"以两片实际共边地面接通原站区与货运码头，不需越栏或跳上地台。",()=>{
      b.triangle("ramp-a",[q(lo,-1),q(lo,1),q(upper,1)],"stone",{material:24});
      b.triangle("ramp-b",[q(lo,-1),q(upper,1),q(upper,-1)],"stone",{material:24});
    },{kind:"walk",bounds:[lo[0],lo[2]-width*.5,upper[0],upper[2]+width*.5]});
    b.site(F.ID,"毒液港 · 七号吊机放流钓赛",0,0,
      "沿港口原岸墙的三块号牌、夜间浮标反光和回收桌。保留码头装卸与原有行走面。",
      ()=>{
      for(let i=0;i<=6;i++){
        const z=lerp(NORTH,SOUTH,i/6);
        b.part("guard-boot-"+i,RAIL,top+.012,z,.36,.024,.36,"silver",decal);
        b.part("guard-stanchion-"+i,RAIL,top+.51,z,.126,1.02,.126,"silver",steel);
        b.part("rescue-stripe-"+i,RAIL-.067,top+.78,z,.018,.21,.123,yellow,metal);
      }
      for(const [i,y] of [top+.55,top+1.012].entries())
        b.beam("guard-rail-"+i,[RAIL,y,NORTH],[RAIL,y,SOUTH],.104,"silver",steel);
      b.part("end-stop-north",RAIL-.4,top+.73,NORTH,.85,.081,.093,"roof",steel);
      b.part("end-stop-south",RAIL-.4,top+.73,SOUTH,.85,.081,.093,"roof",steel);
      for(const [i,p] of PEGS.entries()){
        for(const o of [-.67,.67]){
          b.part("peg-inlay-"+i+"-"+o,p.x,top+.006,p.z+o,1.71,.012,.11,dyes[i],decal);
          b.part("peg-wing-"+i+"-"+o,p.x-.86,top+.006,p.z+o*.72,.10,.012,.32,dyes[i],decal);
        }
        b.part("number-plate-"+i,RAIL-.105,top+1.06,p.z,.083,.34,.74,"roof",metal);
        b.text("peg-"+i,"0"+(i+1),RAIL-.165,top+1.057,p.z,dyes[i],.18,{...light,yaw:-Math.PI/2});
        b.part("float-guide-"+i,p.cast.x-.47,WATER+.14,p.cast.z-.8,.29,.31,.24,dyes[i],hi(.32));
        const [rx,ry,rz]=recycle(p);
        b.cylinder("peg-recycle-bin-"+i,rx,ry-.21,rz,.21,.34,.22,"teal",steel);
        b.cylinder("peg-recycle-rim-"+i,rx,ry-.045,rz,.225,.055,.235,bone,metal);
        b.cylinder("peg-recycle-opening-"+i,rx,ry-.015,rz,.167,.015,.172,"ink",metal);
      }
      const x=T.x+3.05,z=T.z+.1;
      b.part("scale-table",x,top+.90,z,.93,.10,1.67,"brick",wood);
      for(const u of [-.37,.37])for(const v of [-.70,.70])
        b.part("scale-table-leg-"+u+"-"+v,x+u,top+.43,z+v,.074,.86,.090,"roof",steel);
      b.part("measuring-tray",x-.07,top+.968,z+.24,.67,.036,.90,"silver",steel);
      for(let i=0;i<6;i++)
        b.part("tray-mm-"+i,x-.306,top+.994,z-.109+i*.14,.087+(i%2)*.056,.012,.014,"ink",decal);
      b.part("return-label",x-.475,top+.78,z-.03,.025,.24,.96,"teal",decal);
      b.text("return-lettering","RELEASE",x-.508,top+.79,z-.034,bone,.11,{...metal,yaw:-Math.PI/2});
      b.part("glove-recycle",x+.02,top+.32,z+1.31,.58,.64,.59,"teal",steel);
      b.part("glove-slot",x-.01,top+.648,z+1.31,.44,.024,.15,"ink",metal);
      const bx=T.x+3.5,bz=T.z+2.13;
      b.part("score-post",bx,top+.9,bz,.127,1.8,.127,"roof",steel);
      b.part("scoreboard",bx,top+1.67,bz,.16,1.00,1.89,"roof",steel);
      b.part("score-cap",bx-.015,top+2.19,bz,.30,.057,1.96,"brick",runner);
      b.text("score-title","GLOW CUP",bx-.13,top+2.015,bz,yellow,.205,{...light,yaw:-Math.PI/2});
      b.text("score-ghost","CRANE 07",bx-.131,top+1.37,bz-.055,bone,.146,{...metal,yaw:-Math.PI/2});
      b.beam("approach-chevron-1",[T.x-4,top+.015,T.z-.42],[T.x-3.4,top+.015,T.z],.037,yellow,decal);
      b.beam("approach-chevron-2",[T.x-3.4,top+.015,T.z],[T.x-4,top+.015,T.z+.42],.037,yellow,decal);
      b.light("stand-worklamp",bx-.14,top+2.23,bz,bone,4.8,{emission:.5,solid:false});
    },{kind:"minigame",bounds:[2834,-1208.2,2851,-1183.8]});
  }
  function ring(b,label,q,r,n,c,y,radiusX=1){
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,d=(i+1)*2*Math.PI/n;
      b.beam(label+"-"+i,[q[0]+Math.cos(a)*r*radiusX,y,q[2]+Math.sin(a)*r],
        [q[0]+Math.cos(d)*r*radiusX,y,q[2]+Math.sin(d)*r],.032,c,hi(.23));
    }
  }
  function currentLines(b,hour,reduced,t){
    const dim=hour>18||hour<6?.65:.24;
    b.site("glow-current","岸下三股水纹",0,0,"三处不同远近的原水面，没有新水池、没有碰撞盖板。",()=>{
      for(const [j,q] of PEGS.entries()){
        const tint=dyes[j],x0=q.cast.x,z0=q.cast.z;
        const from=j===1?-3:-1.8,amp=j===1?.71:.35;
        for(let i=0;i<6;i++){
          const xy=(n,s)=>[x0+from+n*(j===1?.98:.62),WATER+.012+j*.003,
            z0+amp*Math.sin(n*.66+j+(reduced?0:t*.52))+s*(.18+n*.033)];
          const a=xy(i,-1),c=xy(i,1),d=xy(i+1,1),e=xy(i+1,-1);
          const effect={material:34,solid:false,detail:(.22+dim*.47)*(1-i*.09)};
          b.triangle("current-"+j+"-"+i+"a",[a,c,d],tint,effect);
          b.triangle("current-"+j+"-"+i+"b",[a,d,e],tint,effect);
        }
      }
    });
  }
  function sign(b,state){
    b.site("glow-cup-live","放流赛当日分牌",0,0,"参赛成绩、旧纪录和见过的鱼随真实放流结算变化。",()=>{
      const x=T.x+3.36,z=T.z+2.13,y=top+1.68;
      const score=state.best?"BEST "+String(state.best).padStart(2,"0"):"FIRST CAST";
      b.text("best",score,x-.02,y,z,state.best>F.PAR?yellow:jade,.156,{...light,yaw:-Math.PI/2});
      if(state.best>F.PAR){
        b.ball("champion-stamp",x-.075,y,z+.785,.059,.109,.111,yellow,hi(.67));
        for(let i=0;i<3;i++)b.ball("champion-eye-"+i,x-.122,y+.013,z+.73+i*.055,.015,.025,.018,"ink",metal);
      }
    });
  }
  function fish(b,state,q,roll){
    // Close examination turns the actual catch, not only its caption.
    if(state.inspect){
      const source=b,a=-Math.PI*.39,c=Math.cos(a),s=Math.sin(a);
      const turn=([x,y,z])=>[q[0]+(x-q[0])*c+(z-q[2])*s,y,q[2]-(x-q[0])*s+(z-q[2])*c];
      b={
        ball:(label,x,y,z,w,h,d,tint,o)=>source.ball(label,...turn([x,y,z]),w,h,d,tint,{...o,yaw:a}),
        part:(label,x,y,z,w,h,d,tint,o)=>source.part(label,...turn([x,y,z]),w,h,d,tint,{...o,yaw:a}),
        beam:(label,x,y,w,tint,o)=>source.beam(label,turn(x),turn(y),w,tint,o),
        triangle:(label,pts,tint,o)=>source.triangle(label,pts.map(turn),tint,o)
      };
    }
    const def=SPECIES[state.id],c=def.colour;
    if(state.id==="glove"){
      b.ball("glove-palm",q[0],q[1],q[2],.21,.099,.14,c,metal);
      b.part("glove-cuff",q[0]-.18,q[1]-.014,q[2],.17,.13,.24,"teal",metal);
      for(let i=0;i<4;i++)
        b.beam("glove-finger-"+i,[q[0]+.1,q[1],q[2]-.1+i*.061],
          [q[0]+.29-Math.abs(i-1.5)*.054,q[1]+.04,q[2]-.13+i*.084],.061,c,metal);
      b.beam("glove-thumb",[q[0],q[1],q[2]-.09],[q[0]+.097,q[1]+.05,q[2]-.25],.073,c,metal);
      return;
    }
    const eyeT=state.id==="third",long=state.id==="shade",length=long?.72:eyeT?.53:.42,d=long?.11:.163;
    b.ball("fish-body",q[0],q[1],q[2],length,d,.135,c,hi(eyeT?.45:.23));
    b.ball("fish-belly",q[0]+.055,q[1]-.071,q[2],length*.80,d*.54,.129,bone,metal);
    b.triangle("caudal-fin",[[q[0]-length*.68,q[1],q[2]],[q[0]-length-.23,q[1]+.19,q[2]+roll],
      [q[0]-length-.21,q[1]-.16,q[2]+roll]],c,hi(.19));
    b.triangle("dorsal-fin",[[q[0]-.20,q[1]+.11,q[2]],[q[0]+.092,q[1]+d+.17,q[2]-.06],
      [q[0]+.196,q[1]+.04,q[2]]],c,metal);
    for(const side of [-1,1]){
      const ax=q[0]+length*.66,ey=q[1]+.03,zz=q[2]+side*.113;
      b.ball("fish-eye-"+side,ax,ey,zz,.05,.053,.033,bone,hi(.29));
      b.ball("fish-pupil-"+side,ax+.012,ey,zz+side*.025,.022,.028,.017,"ink",metal);
      b.triangle("side-fin-"+side,[[q[0]+.11,q[1],q[2]+side*.10],[q[0]-.29,q[1]-.08,q[2]+side*.25],
        [q[0]-.12,q[1]+.014,q[2]+side*.106]],bone,metal);
    }
    if(eyeT){
      b.ball("fish-third-eye",q[0]+length*.52,q[1]+d*.89,q[2],.061,.056,.052,yellow,hi(.64));
      b.ball("fish-pupil-centre",q[0]+length*.55,q[1]+d*1.10,q[2]-.006,.027,.026,.026,"ink",metal);
    }
  }
  function drawCast(b,w,t,reduced){
    const p=w.peg,q=p.cast,hist=xyz(q),dye=dyes[PEGS.indexOf(p)],now=reduced?0:t;
    const hand=at(p,.15,p.y+1.23,.27);
    const mid=at(p,1.28,p.y+1.95,.10);
    const tip=at(p,2.55,p.y+2.12-(w.phase==="fight"?w.tension*.31:0),-.04);
    const u=clamp(w.age/.67,0,1);
    const float= w.visual==="flight"?mix(tip,hist,u):
      [lerp(q.x,p.x+2,w.progress*.75),q.y+.24+Math.sin(now*4)*.028,q.z+Math.sin(now*2)*.086];
    if(w.visual==="flight")float[1]+=4*u*(1-u)*1.85;
    if(w.visual==="tap")float[1]-=reduced?.055:Math.pow(Math.sin(w.age*10),4)*.08;
    if(w.visual==="sink")float[1]-=.22;
    b.site("glow-cast","荧光浮漂与软竿",0,0,"水上实际浮漂、连续有弧度的线、鱼和放流动画。不会改变水面碰撞。",()=>{
      if(w.phase==="release"){
        const k=clamp(w.age/.96,0,1);
        const from=at(p,.61,p.y+.61,.12);
        const to=w.id==="glove"?recycle(p):at(p,4.02,WATER-.09,.55);
        const pos=mix(from,to,k);
        pos[1]+=(reduced?0:1.25)*4*k*(1-k);
        if(k<.92)fish(b,w,pos,0);
        if(k>.59&&w.id!=="glove")ring(b,"release-ring",to,.42+k*.57,12,jade,WATER+.036);
        return;
      }
      if(w.phase==="landed"){
        const model=at(p,w.inspect?.39:.62,p.y+(w.inspect?.96:.69)+Math.sin(now*4)*.046,.18);
        fish(b,w,model,Math.sin(now*6)*.07);
        const points=Array.from({length:8},(_,i)=>[model[0]+.68*Math.cos(i*Math.PI/4),
          model[1]-.14,model[2]+.39*Math.sin(i*Math.PI/4)]);
        b.ring("net-brim",points,.037,"silver",metal);
        for(let i=0;i<8;i+=2)b.beam("net-spoke-"+i,points[i],[model[0],model[1]-.45,model[2]],.025,jade,metal);
        return;
      }
      b.beam("rod-grip",hand,at(p,.55,p.y+1.53,.20),.085,"roof",metal);
      b.beam("fibre-butt",hand,mid,.043,bone,metal);
      b.beam("fibre-tip",mid,tip,.027,dye,metal);
      b.ball("reel",hand[0]+.26,hand[1]+.15,hand[2],.103,.113,.079,"silver",metal);
      let prev=tip;
      for(let i=1;i<=8;i++){
        const t=i/8,pos=mix(tip,float,t);
        pos[1]-=4*t*(1-t)*(.29-(w.tension||0)*.22);
        b.beam("line-"+i,prev,pos,.021,bone,hi(.14));prev=pos;
      }
      const marker=w.visual==="sink"?pink:dye;
      b.cylinder("float-keel",float[0],float[1],float[2],.080,.282,.080,marker,hi(.42));
      b.ball("float-pearl",float[0],float[1]+.12,float[2],.076,.074,.073,bone,hi(.76));
      if(w.visual!=="flight"){
        const push=w.visual==="give",urgency=w.visual==="sink"?1:.43;
        ring(b,"wave-inner",float,urgency+.20*Math.sin(now*2),9,marker,WATER+.034,push?1.43:.88);
        if(w.visual==="sink"||w.phase==="fight")
          ring(b,"wave-outer",float,urgency+.62,12,marker,WATER+.043,push?1.43:.82);
      }
      if(w.phase==="fight"&&w.step>0)fish(b,w,[float[0]+.3,WATER+.10+Math.max(0,Math.sin(now*6))*.18,float[2]+.27],0);
    });
  }
  const AUDIO=Object.freeze({
    splash:{kind:"golf-splash",gain:.60,radius:35},strike:{kind:"browse-bell",gain:.55,radius:32},
    reel:{kind:"golf-strike",gain:.34,radius:14},snap:{kind:"golf-strike",gain:.62,radius:25},
    land:{kind:"golf-cup",gain:.55,radius:28}
  });
  function draw(b,audio,game,camera,t,reduced){
    const dist=Math.hypot(camera[0]-T.x,camera[1]-T.y,camera[2]-T.z);
    if(dist>100)return false;
    const {record,hour}=game.district();
    sign(b,record);
    const Actors=actors();
    keeper??=Object.assign({},Actors.PROFILES[4],{hat:[.58,.43,.22],top:[.68,.38,.16],bottom:[.16,.26,.27],bag:false,apron:true,worn:true});
    const w=game.world();
    const pose=w?{...officiant,yaw:Math.atan2(w.peg.x-officiant.x,w.peg.z-officiant.z)}:officiant;
    Actors.drawPerson(b,"glow-cup-xiaoman",pose,keeper,w?.phase==="landed"?"photograph":"wait",reduced?0:t,0,dist,0);
    if(dist<68)currentLines(b,hour,reduced,t);
    if(w&&dist<60)drawCast(b,w,t,reduced);
    if(dist<50){
      audio.push({id:"toxic-fishing-surf",kind:"water",x:2851.3,y:WATER,z:T.z,gain:.27,radius:45});
      const a=game.takeSound();
      if(a&&AUDIO[a.kind])audio.push({id:"toxic-fishing-"+a.kind,...AUDIO[a.kind],x:a.at.x,y:a.at.y,z:a.at.z,
        oneShot:true,event:a.event});
    }
    return true;
  }
  return Object.freeze({MARK,SPAWN,RAIL,NORTH,SOUTH,author,draw,officiant});
});
