/* Real instanced head shapes, sample cabinet and signed photographs in the existing shop recess. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-barber.js"):root.CityShuttleBarber);
  if(node)module.exports=api;
  if(root)root.CityShuttleBarberLot=api;
})(typeof window!=="undefined"?window:globalThis,function(Barber){
  "use strict";
  const STEEL={material:21,solid:false},WOOD={material:11,solid:false},
    MAT={material:23,solid:false},PAPER={material:6,emission:.09,solid:false},HAIR={material:29},SKIN={material:28};
  const BRASS=[.70,.48,.22],TEAL=[.20,.42,.36],PAPER_INK=[.27,.30,.22],
    IVORY=[.76,.69,.48],WINE=[.46,.21,.14],GOLD=[.77,.50,.15],GREEN=[.36,.64,.30];
  const MID=642.8926551724137,FACE=1699.2400000000002,MIRROR=FACE+2.232;
  const MARK=Object.freeze({id:"shiqu-barber",name:Barber.TITLE,x:MID,z:FACE+.4,y:.425});
  const PHOTO=Object.freeze({x:640.85,y:1.81,z:MIRROR-.05});
  const CARD=Object.freeze({x:639.37,y:1.28,z:1698.62});
  function head(e,id,c,r,profile,time=0){
    const look=profile.headStyle;
    if(!["ps-one","moss","gold-block"].includes(look))return false;
    const [cx,cy,cz]=c,[rx,ry,rz]=r;
    const off=(x,y,z)=>[cx+x*rx,cy+y*ry,cz+z*rz];
    const triangle=(key,a,b,d,tint,material=29)=>
      e.b.triangle((e.prefix||"")+id+key,[a,b,d].map(p=>e.point(p)),tint,{material,solid:false,detail:0});
    if(look==="ps-one"){
      const ring=(y,w,d)=>Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return off(w*Math.cos(a),y,d*Math.sin(a));});
      const crown=[ring(-1.01,.58,.71),ring(-.63,.98,.90),ring(.37,1.13,1.01),ring(.91,1.08,.95),ring(1.18,.74,.72)];
      for(let layer=1;layer<crown.length;layer++)for(let i=0;i<8;i++){
        const j=(i+1)%8,a=crown[layer-1],b=crown[layer],
          ink=(layer>=3?[.12,.19,.26]:profile.skin).map(n=>n*(.78+((i*5+layer*3)%9)*.042)),
          shade=ink.map(n=>n*.88);
        triangle("ps-face-"+layer+"-"+i+"a",a[i],b[i],a[j],ink,layer>=3?29:28);
        triangle("ps-face-"+layer+"-"+i+"b",a[j],b[i],b[j],shade,layer>=3?29:28);
      }
      for(let i=0;i<8;i++)triangle("ps-top-"+i,crown[4][i],off(.04,1.27,-.11),crown[4][(i+1)%8],[.15+i*.008,.23,.31]);
    }else if(look==="moss"){
      e.ball(id+"head",c,r,profile.skin,SKIN);
      e.ball(id+"moss-crop",off(0,.62,-.19),[rx*1.1,ry*.48,rz*1.03],[.15,.26,.12],HAIR);
      e.ball(id+"moss-bank",off(-.30,.98,-.18),[rx*.66,ry*.23,rz*.69],[.30,.47,.18],HAIR);
      for(let i=0;i<7;i++){
        const swing=profile.stillHead?0:Math.sin(time*1.8+i)*.13;
        const h=1.25+((i*7)%5)*.21,x=(i%4-.95)*.42,z=i<4?.18:-.51;
        const start=off(x,.91,z),tip=off(x+(i%2?.36:-.28)+swing,h,z+i*.05-.10);
        e.beam(id+"moss-stem-"+i,start,tip,.012*rx/.093,[.29,.54,.23],HAIR);
        for(let j of [-1,1]){
          const y=h-.25+(j+1)*.12;
          triangle("moss-leaf-"+i+"-"+j,off(x,y,z),off(x+j*.57+swing,y+.29,z+.17),off(x+j*.13,y+.17,z+.29),i%2?GREEN:[.45,.67,.25]);
        }
      }
    }else{
      // Geometric gold blocks are a costume: not the city's missing-texture shader.
      e.part(id+"gold-core",off(0,.03,0),[rx*2.17,ry*1.92,rz*2.06],GOLD,STEEL);
      for(let row=0;row<4;row++)for(let col=0;col<4;col++){
        const x=(col-1.5)*.53,y=(row-1.5)*.47,s=(row+col)%2;
        const ink=s?[.89,.64,.24]:[.54,.36,.13],depth=rz*(s?.21:.13);
        const dims=[rx*.515,ry*.455,depth];
        for(const z of [-1,1])e.part(id+"gold-pixel-"+z+"-"+row+"-"+col,off(x,y,z*1.04),dims,ink,STEEL);
        if(row===3)e.part(id+"gold-top-"+col,off(x,1.01,.03),[rx*.48,ry*.14,rz*1.93],ink,STEEL);
        if(col===0||col===3)for(let j=0;j<3;j++)
          e.part(id+"gold-side-"+row+"-"+col+"-"+j,off(col===0?-1.09:1.09,y,(j-1)*.60),[rx*.15,ry*.450,rz*.56],
            ((row+j+col)%2)?GOLD:BRASS,STEEL);
      }
      for(const i of [-1,1]){
        e.part(id+"gold-eye-"+i,off(i*.43,.19,1.19),[rx*.42,ry*.24,rz*.09],[.18,.12,.10],STEEL);
        e.part(id+"gold-glint-"+i,off(i*.43-.12,.25,1.24),[rx*.10,ry*.08,rz*.05],IVORY,PAPER);
      }
    }
    return true;
  }
  function art(b){
    // Anchored to the original open counter and old wall mirror.
    const tags=["ORIG","PS-1","MOSS","GOLD"];
    const colors=[PAPER_INK,[.29,.40,.52],GREEN,BRASS];
    b.part("barber-look-cloth",644.01,1.711,FACE+.59,1.82,.028,.43,TEAL,MAT);
    for(let i=0;i<4;i++){
      const x=643.29+.48*i;
      b.part("barber-sample-"+i,x,1.771,FACE+.62,.30,.090,.25,colors[i],WOOD);
      b.part("barber-sample-rim-"+i,x,1.842,FACE+.62,.18,.110,.18,colors[i],Object.assign({shape:i===1||i===3?0:1},STEEL));
      b.text("barber-sample-letter-"+i,tags[i],x,1.753,FACE+.47,IVORY,.081,{yaw:Math.PI});
    }
    for(const dx of [-.604,.605]){
      b.part("barber-framework-post-"+dx,MID+dx,1.93,MIRROR-.02,.057,1.36,.071,BRASS,STEEL);
    }
    for(const h of [1.265,2.591]){
      b.part("barber-framework-lintel-"+h,MID,h,MIRROR-.019,1.24,.058,.067,BRASS,STEEL);
    }
    b.part("barber-drawer",640.59,1.15,MIRROR-.21,.77,.078,.31,WINE,WOOD);
    b.part("barber-portrait-frame",PHOTO.x,PHOTO.y,PHOTO.z,.59,.56,.049,WINE,WOOD);
    b.part("barber-portrait-exposure",PHOTO.x,PHOTO.y,PHOTO.z-.029,.48,.444,.012,IVORY,MAT);
    b.ball("barber-portrait-hair",PHOTO.x,PHOTO.y+.061,PHOTO.z-.037,.113,.110,.011,PAPER_INK,MAT);
    b.ball("barber-portrait-face",PHOTO.x,PHOTO.y+.023,PHOTO.z-.047,.076,.090,.009,[.59,.42,.29],MAT);
    b.ball("barber-portrait-shoulders",PHOTO.x,PHOTO.y-.120,PHOTO.z-.046,.17,.075,.009,TEAL,MAT);
    b.part("barber-portrait-fold",PHOTO.x+.166,PHOTO.y+.165,PHOTO.z-.048,.128,.125,.013,[.35,.27,.16],MAT);
    for(const dx of [-.19,.18])b.part("barber-portrait-pins-"+dx,PHOTO.x+dx,PHOTO.y+.212,PHOTO.z-.063,.024,.03,.028,BRASS,STEEL);
    b.part("barber-docket-stand",CARD.x,CARD.y-.19,CARD.z,.075,.42,.075,TEAL,STEEL);
    b.part("barber-docket-case",CARD.x,CARD.y+.072,CARD.z,.39,.26,.054,WINE,WOOD);
    b.part("barber-docket-paper",CARD.x,CARD.y+.071,CARD.z-.035,.33,.199,.014,IVORY,MAT);
    b.text("barber-docket-label","2003",CARD.x,CARD.y+.09,CARD.z-.045,PAPER_INK,.113,{yaw:Math.PI});
  }
  function draw(b,audio,state,eye,now,reduced,Actors){
    if(!state||!eye||Math.hypot(eye[0]-MID,eye[2]-FACE)>27)return 0;
    const w=state.world();
    let count=0;
    if(w.guest){
      const p=w.guest,pose={...p,lookYaw:w.mode==="fitting"?(reduced?.45:Math.sin(w.fit*1.45)*.51):0};
      Actors.drawPerson(b,"shiqu-barber-alin",pose,{...Barber.wear(p.look,Actors.PROFILES[19]),stillHead:reduced},
        p.mode,now,p.mode==="walk"?1.16:0,3,p.distance);
      count++;
    }
    if(w.at==="rack"||w.preview)b.site("shiqu-barber-live-display","榕桥理髮的镜侧试样",0,0,"本地灯色和三维试样",function(){
      if(w.at==="rack"){
        const i=Barber.IDS.indexOf(w.selected);
        const x=643.29+.48*i;
        b.part("barber-sample-selected",x,1.732,FACE+.475,.27,.026,.021,IVORY,PAPER);
      }
      if(w.preview){
        // A small physical mirror-side head display uses the actual selected head,
        // never a swatch, screenshot or DOM silhouette.
        const pose={x:MID,y:1.89,z:MIRROR-.18,yaw:Math.PI},id="shiqu-mirror-sample-";
        const fake=new Actors.Emitter(b,pose,id);
        const profile={...Barber.wear(w.preview,Actors.PROFILES[0]),stillHead:reduced};
        const skull=[.093,.132,.096];
        fake.part("mount",[0,-.18,-.038],[.088,.18,.083],BRASS,STEEL);
        if(!head(fake,"preview-",[0,0,0],skull,profile,now)){
          fake.ball("original",[0,0,0],skull,profile.skin,SKIN);
          fake.ball("original-hair",[0,.083,-.012],[.098,.054,.089],profile.hair,HAIR);
        }
      }
    });
    if(w.guest&&w.mode==="fitting"&&w.fit<.45){
      audio.push({id:"shiqu-barber-paper",kind:"paper-rustle",x:PHOTO.x,y:1.3,z:PHOTO.z,gain:.23,pitch:1.14,radius:7,oneShot:true,event:w.take});
    }
    return count;
  }
  function portrait(p,clear){
    const focus={x:p.x,y:p.y+1.56,z:p.z};
    for(const [shift,distance] of [[.14,1.64],[-.18,1.57],[.26,1.39],[0,1.25]]){
      const eye={x:p.x+shift,y:p.y+1.63,z:p.z-distance};
      if(!clear(eye,focus))continue;
      const dx=focus.x-eye.x,dy=focus.y-eye.y,dz=focus.z-eye.z;
      return [eye.x,eye.y,eye.z,Math.atan2(dx,-dz),Math.atan2(dy,Math.hypot(dx,dz)),0,0,1];
    }
    return null;
  }
  return Object.freeze({MARK,PHOTO,CARD,head,art,draw,portrait});
});
