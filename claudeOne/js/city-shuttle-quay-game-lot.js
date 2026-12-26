/* The foam yard sits on the existing quay. The moving bridge, claw and
 * cargo are separate, with no static beam across their travel or the camera. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleQuayGameLot=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const PREFIX="quay-game",ID="foam-yard",X=2774,Z=-1730,Y=.36;
  const DESK=Object.freeze({x:X,y:Y,z:Z+7});
  const target=(x,z,color,name)=>Object.freeze({x:X+x,z:Z+z,color:Object.freeze(color),name});
  const TARGETS=Object.freeze([
    target(-3.2,-1.9,[1,.33,.19],"橙三角"),
    target(0,2.05,[.18,.86,.92],"青圆"),
    target(3.2,-1.35,[1,.79,.16],"黄方")
  ]);

  const ink=[.083,.143,.169],deck=[.143,.253,.298],jade=[.176,.461,.466],enamel=[.84,.85,.726],
    iron=[.386,.472,.509],brass=[.958,.623,.218],oak=[.61,.392,.245],warm=[1,.835,.566];
  const steel={material:21},plate={...steel,solid:false},rib={material:5,wx:.32,wy:.62,glyph:"|"},
    glass={material:16,emission:.065},wood={material:26,wx:.21,wy:.43},
    glow={material:6,solid:false,emission:.56},paint={material:2,solid:false};

  function author(b){
    // Local dimensions in metres. Only the public desk and landing coordinates
    // leave this file, in the same world frame as the player and cargo.
    const box=(id,x,h,z,w,t,d,c,m=steel)=>b.part(id,X+x,Y+h,Z+z,w,t,d,c,m);
    const disc=(id,x,h,z,r,t,c,m=plate)=>b.cylinder(id,X+x,Y+h,Z+z,r,t,r,c,m);
    const brace=(id,x,h,z,u,v,w,t,c)=>b.beam(id,[X+x,Y+h,Z+z],[X+u,Y+v,Z+w],t,c,plate);
    const streetObjects=[];
    function fixture(id,kind,x,h,z,draw){
      const first=b.objects.length;
      draw();
      streetObjects.push({id:b.current.id+"/"+id,kind:"street-prop",fixture:kind,render:"native-webgl2-instanced",
        x:X+x,y:Y+h,z:Z+z,groundY:Y,instanceRefs:b.objects.slice(first).map(o=>o.id)});
    }

    // Repeat each shape on the console and back wall. Even a landed box
    // covering the mark on the floor leaves a visible, colour-independent key.
    function mark(id,i,x,h,z,r,upright=false){
      const c=TARGETS[i].color,m=upright?{...glow,pitch:Math.PI/2}:glow;
      const vertex=(u,v)=>upright?[X+x+u,Y+h-v,Z+z]:[X+x+u,Y+h,Z+z+v];
      const y0=upright?h:h-.005,z0=upright?z-.005:z;
      if(i===0){
        b.triangle(id,[vertex(0,-r),vertex(-r*.88,r*.60),vertex(r*.88,r*.60)],c,glow);
      }else if(i===1){
        disc(id,x,y0,z0,r*.86,.010,c,m);
      }else{
        box(id,x,y0,z0,r*1.45,.010,r*1.45,c,m);
      }
    }
    function field(){
      box("foam-liner",0,.014,0,11.36,.028,9.04,deck,{...plate,wx:1.1});
      for(const side of [-1,1]){
        box("side-scale-"+side,side*5.21,.031,0,.042,.008,7.56,enamel,plate);
        box("end-scale-"+side,0,.031,side*4.05,10.47,.008,.042,enamel,plate);
        for(let k=-3;k<=3;k++){
          box("depth-"+side+"-"+k,side*5.04,.031,k,k===0?.51:.26,.009,.066,k===0?brass:enamel,plate);
        }
      }
      for(const [i,q] of TARGETS.entries()){
        const x=q.x-X,z=q.z-Z,id="pad-"+i;
        disc(id+"-foot",x,.034,z,.918,.018,ink);
        disc(id+"-ring",x,.047,z,.818,.018,q.color,glow);
        disc(id+"-centre",x,.056,z,.659,.012,ink);
        mark(id+"-symbol",i,x,.070,z,.534);
      }
    }

    function track(side){
      const x=5.8*side,id=side<0?"west-":"east-";
      box(id+"kickboard",x,.56,0,.24,1.12,9.39,jade,rib);
      box(id+"cap",x,1.12,0,.27,.082,9.42,enamel);
      for(const end of [-1,1]){
        const z=end*4.21,key=id+(end<0?"north-":"south-");
        box(key+"shoe",x,.34,z,.75,.68,.86,iron);
        box(key+"leg",x,1.99,z,.34,3.08,.36,brass);
        box(key+"band",x,1.43,z,.378,.17,.395,ink,plate);
        brace(key+"knee",x,1.94,z,x,3.51,end*2.61,.159,brass);
        box(key+"stop",x,3.844,z,.42,.32,.233,ink);
        box(key+"end-lamp",x,3.855,z+.118*end,.306,.113,.032,warm,glow);
        box(key+"flood",x-side*.212,3.235,end*3.83,.433,.154,.592,ink,plate);
        box(key+"lens",x-side*.258,3.15,end*3.83,.35,.046,.469,warm,glow);
      }
      // Clear running surface at world y=4.15, end stops beyond z=±4.09.
      box(id+"girder",x,3.587,0,.32,.272,9.17,jade);
      box(id+"bottom-flange",x,3.455,0,.471,.083,9.18,ink);
      box(id+"track",x,3.745,0,.404,.09,9.19,iron);
      box(id+"trim",x+side*.163,3.6,0,.032,.085,8.58,enamel,plate);
    }

    function guard(){
      // The rear and side walls are taller than a vault. The solid, clear
      // upper front pane also stops vaulting without hiding the nearest mat.
      box("back-wall",0,.635,-4.6,11.6,1.27,.214,jade,rib);
      box("back-rim",0,1.29,-4.6,11.63,.093,.257,brass);
      for(const [i,q] of TARGETS.entries()){
        box("badge-"+i,q.x-X,.703,-4.477,.88,.855,.049,ink,plate);
        mark("badge-symbol-"+i,i,q.x-X,.703,-4.447,.362,true);
      }
      box("front-wall",0,.282,4.6,11.6,.564,.218,deck,rib);
      box("front-rim",0,.557,4.6,11.63,.081,.235,brass);
      box("safety-pane",0,1.168,4.6,11.6,1.184,.057,[.48,.724,.761],glass);
      box("top-rail",0,1.778,4.6,11.62,.055,.095,iron);
      for(const side of [-1,1]){
        box("pane-post-"+side,side*3.31,1.174,4.6,.079,1.227,.119,iron);
        box("corner-post-"+side,side*5.71,1.174,4.6,.118,1.227,.14,iron);
        box("reflector-"+side,side*3.31,.385,4.717,2.31,.099,.025,enamel,glow);
      }
    }

    function controls(){
      fixture("station","crane-console",0,.97,5.83,()=>{
        box("station-plinth",0,.49,5.83,1.973,.98,.771,jade,rib);
        box("station-sill",0,.10,5.83,2.095,.20,.816,ink);
        box("station-top",0,.958,5.83,2.26,.123,.877,ink);
        box("station-edge",0,.949,6.275,2.261,.045,.031,brass,glow);
        for(const side of [-1,1]){
          const x=side*.766,key=side<0?"lever-":"wheel-";
          disc(key+"mount",x,1.036,5.935,.181,.046,iron);
          disc(key+"boot",x,1.079,5.935,.116,.078,deck);
          if(side<0){
            disc(key+"stem",x,1.169,5.935,.029,.17,iron);
            b.ball(key+"grip",X+x,Y+1.262,Z+5.935,.083,.092,.083,brass,plate);
          }else{
            disc(key+"dial",x,1.151,5.935,.149,.106,enamel);
            box(key+"line",x,1.207,5.856,.029,.015,.121,ink,plate);
          }
        }
        TARGETS.forEach((_,i)=>{
          const x=(i-1)*.319;
          disc("key-base-"+i,x,1.033,5.954,.143,.039,iron);
          disc("key-face-"+i,x,1.052,5.954,.127,.026,ink);
          mark("key-mark-"+i,i,x,1.077,5.954,.105);
        });
      });
    }
    function shelter(){
      for(const s of [-1,1]){
        const x=s*2.43;
        for(const z of [5.57,8.93]){
          const id="column-"+s+"-"+z;
          box(id+"-foot",x,.214,z,.384,.428,.401,iron);
          box(id+"-post",x,1.638,z,.164,2.976,.184,jade);
          brace(id+"-brace",x,2.375,z,x-s*.656,2.988,z,.088,brass);
        }
        box("joist-"+s,x,3.097,7.32,.186,.195,4.138,deck,{...steel,pitch:.055});
        box("desk-light-"+s,s*1.21,2.999,5.89,1.294,.062,.142,warm,glow);
        fixture("bench-"+s,"spectator-bench",s*3.934,.475,8.819,()=>{
          for(const offset of [-.771,.771]){
            box("seat-leg-"+s+"-"+offset,s*3.934+offset,.197,8.82,.157,.394,.514,jade);
          }
          box("seat-"+s,s*3.934,.44,8.82,2.095,.116,.553,oak,wood);
          box("seat-back-"+s,s*3.934,.642,9.088,2.095,.428,.106,deck);
          box("seat-tip-"+s,s*3.934,.861,9.088,2.095,.074,.124,brass,plate);
        });
      }
      // The two outer panels cover the benches. The side exits remain open.
      box("light-header",0,3.144,5.89,4.89,.27,.228,deck);
      box("roof",0,3.269,7.31,5.71,.187,4.202,jade,{...rib,pitch:.055});
      for(const s of [-1,1]){
        box("wing-"+s,s*3.953,3.038,7.31,2.65,.125,4.196,jade,{...rib,roll:-s*.144});
        box("wing-edge-"+s,s*5.267,2.871,7.31,.109,.193,4.186,brass);
        brace("wing-strut-"+s,s*2.43,2.35,8.93,s*4.625,2.901,8.93,.12,iron);
        brace("wing-forward-"+s,s*2.43,2.35,5.57,s*4.625,2.901,5.57,.12,iron);
      }
      box("fascia",0,2.956,9.375,5.72,.536,.16,ink);
      b.text("title","FOAM CARGO",X,Y+2.968,Z+9.422,enamel,.268);
      for(const s of [-1,1]){
        box("beacon-"+s,s*2.385,2.957,9.464,.623,.133,.027,brass,glow);
        box("step-guide-"+s,s*1.09,.005,8.56,.095,.011,2.75,enamel,paint);
        box("arrow-"+s,s*.245,.006,7.492,.645,.013,.118,brass,{...paint,yaw:-s*.519});
      }
    }
    return b.site(ID,"东港公众工坊 · 空箱也要对号",0,0,
      "旧码头上的泡棉空箱场。走进南棚对好三种落垫，左右两边都能离开操作台。",()=>{
        field();track(-1);track(1);guard();controls();shelter();
      },{kind:"minigame",bounds:[X-6.2,Z-4.77,X+6.2,Z+10],streetObjects});
  }
  return Object.freeze({PREFIX,ID,X,Z,Y,DESK,TARGETS,author});
});
