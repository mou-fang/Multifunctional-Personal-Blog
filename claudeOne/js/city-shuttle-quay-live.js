/* Moving parts of the public foam yard. The game owns the whole pose,
 * including the descent and the hand-off from hook to landing mat. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-quay-game-lot"):root.CityShuttleQuayGameLot);
  if(node)module.exports=api;
  else root.CityShuttleQuayLive=api;
})(typeof globalThis==="object"?globalThis:this,function(L){
  "use strict";
  const {X,Y,Z,TARGETS}=L;
  const ink=[.083,.143,.169],jade=[.176,.461,.466],steel=[.51,.62,.67],brass=[.958,.623,.218],
    foam=[.93,.94,.82],white=[.94,.98,1],mint=[.26,1,.51],red=[1,.17,.14];
  const metal={solid:false,material:21},matte={solid:false,material:2},lamp={solid:false,material:6,emission:.46},
    face={...lamp,pitch:Math.PI/2};
  const sounds=Object.freeze({align:["browse-bell",.72,1.24],miss:["door",.83,.71],
    land:["trail-stamp",.91,.88],done:["browse-bell",.94,1.54]});

  // The same silhouette faces both the elevated camera and the operator.
  function symbol(b,id,i,x,y,z,r,front=false){
    const c=TARGETS[i].color,m=front?face:lamp;
    if(i===0){
      const at=(u,v)=>front?[x+u,y-v,z]:[x+u,y,z+v];
      b.triangle(id,[at(0,-r),at(-.88*r,.6*r),at(.88*r,.6*r)],c,lamp);
    }else if(i===1)b.cylinder(id,x,y,z,r*.86,.008,r*.86,c,m);
    else b.part(id,x,y,z,r*1.45,.008,r*1.45,c,m);
  }
  function crate(b,i,x,y,z){
    const key="foam-"+i+"-",c=TARGETS[i].color;
    b.part(key+"case",x,y+.282,z,1,.564,.94,c,matte);
    b.part(key+"lid",x,y+.618,z,1.046,.108,.988,foam,matte);
    for(const s of [-1,1])b.part(key+"seal-"+s,x+s*.421,y+.35,z,.106,.70,1.006,c,lamp);
    b.part(key+"label",x,y+.68,z,.674,.016,.672,ink,matte);
    symbol(b,key+"top",i,x,y+.696,z,.314);
    b.part(key+"ticket",x,y+.282,z+.48,.586,.49,.02,ink,matte);
    symbol(b,key+"front",i,x,y+.282,z+.498,.231,true);
  }

  function crane(b,w,playing){
    // Run the bridge behind the load. The two outboard hoists leave an
    // open sight line to the label even at the south end of the rails.
    const {x,y,z,held}=w,back=z-.52,hook=y+.70,grip=held?.421:.531;
    const status=!w.open?ink:w.ready?mint:w.aligned?brass:w.slow?white:w.speed>.05?brass:jade;
    b.part("bridge",X,4.414,back,11.84,.176,.173,jade,metal);
    b.part("flange",X,4.509,back,11.84,.046,.225,steel,metal);
    b.part("warning",X,4.41,back+.092,11.46,.063,.022,brass,metal);
    b.part("trolley",x,4.61,back,1.31,.168,.638,ink,metal);
    if(playing)symbol(b,"order",w.target,x,4.701,back,.284);
    b.part("spreader",x,hook+.069,z-.376,1.13,.096,.088,steel,metal);
    for(const s of [-1,1]){
      const sx=X+5.8*s,u=x+s*.486,v=x+s*grip;
      // Wheel tread rests on the static tracks at y=4.15.
      b.cylinder("roller-"+s,sx,4.257,back,.107,.32,.107,ink,{...metal,roll:Math.PI/2});
      b.part("bogie-"+s,sx,4.32,back,.452,.167,.54,brass,metal);
      b.part("arm-"+s,u,4.586,z-.187,.162,.132,.428,brass,metal);
      b.cylinder("winch-"+s,u,4.494,z-.172,.136,.22,.136,steel,{...metal,roll:Math.PI/2});
      b.part("drive-light-"+s,u,4.669,z-.147,.152,.038,.238,status,w.open?lamp:metal);
      b.beam("cable-"+s,[u,4.444,z-.172],[v,hook+.094,z-.172],.044,steel,metal);
      b.part("jaw-"+s,v,hook+.09,z-.187,.144,.094,.48,brass,metal);
      b.part("grip-"+s,v,hook+.023,z-.088,.107,.046,.274,ink,matte);
    }
  }

  function signals(b,w,playing,reduced){
    const pulse=reduced?0:Math.sin(w.time*4)*.061;
    for(const [i,p] of TARGETS.entries()){
      const on=playing&&i===w.target,landed=i<w.landed,checked=i<w.calibrated;
      const tint=landed||on&&w.ready?mint:on?p.color:checked?white:ink;
      const paint=on||checked||landed?lamp:metal;
      b.part("key-light-"+i,X+(i-1)*.319,Y+1.035,Z+5.669,.219,.04,.071,tint,paint);
      for(const s of [-1,1]){
        const x=p.x+s*1.111;
        if(on){
          const edge=x+s*(w.aligned?0:pulse);
          b.triangle("aim-"+i+"-"+s,[[edge-s*.159,.445,p.z],[edge+s*.161,.445,p.z+s*.209],
            [edge+s*.161,.445,p.z-s*.209]],tint,paint);
        }else if(landed||checked)b.part("pad-light-"+i+"-"+s,x,.408,p.z,.106,.03,landed?.593:.239,tint,paint);
      }
    }
    if(!playing)return;
    // The centre stays clear of the floor icon. The brackets close into
    // longer corners on lock, so readiness also reads without colour.
    const color=w.ping==="miss"?red:w.ready?mint:w.aligned||w.slow?brass:white;
    const len=w.ready?.486:w.aligned||w.slow?.351:.259;
    for(const s of [-1,1])for(const t of [-1,1]){
      const x=w.x+s*.68,z=w.z+t*.68,id="cursor-"+s+"-"+t;
      b.part(id+"-x",x-s*len/2,.454,z,len+.069,.019,.079,color,lamp);
      b.part(id+"-z",x,.454,z-t*len/2,.079,.019,len+.069,color,lamp);
    }
  }

  function draw(b,audio,w,eye,reduced){
    if(!eye||Math.abs(eye[1]-Y)>40||Math.hypot(eye[0]-X,eye[2]-Z)>79)return;
    const playing=w.phase!=="idle"&&w.phase!=="done"&&w.landed<TARGETS.length;
    b.site("quay-hoist","泡棉空箱与双索吊车",0,0,"跟随吊爪对准图案，慢放到同色垫圈。",()=>{
      crane(b,w,playing);
      signals(b,w,playing,reduced);
      for(let i=0;i<w.landed;i++)crate(b,i,TARGETS[i].x,.43,TARGETS[i].z);
      if(w.held)crate(b,w.target,w.x,w.y,w.z);
      else if(playing&&w.calibrated===TARGETS.length&&(w.phase==="return"||w.phase==="pick")){
        // Stage the next case at home while the empty hook approaches.
        crate(b,w.target,X,.43,Z);
      }
    });
    if(w.ping&&sounds[w.ping]){
      const [kind,gain,pitch]=sounds[w.ping];
      audio.unshift({id:"quay-hoist-"+w.ping,kind,gain,pitch,x:w.x,y:w.y+.7,z:w.z,
        oneShot:true,event:w.time,radius:46});
    }
  }
  return Object.freeze({draw});
});
