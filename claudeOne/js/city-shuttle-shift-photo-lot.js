/* Lower quay darkroom. The north-south shooting axis and the 7m east
 * entrance are kept clear of structures; the floor stays the original dock. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-shift-photo"):root.CityShuttleShiftPhoto);
  if(n)module.exports=api;else root.CityShuttleShiftPhotoLot=api;
})(typeof globalThis==="object"?globalThis:this,function(P){
  "use strict";
  const {Y,PREFIX,ID,BOOTH,PLATE,CREW,BOUNDS,SPINE}=P;
  const EXIT=Object.freeze([2788.65,-1654.5,2791,-1647.5]);
  const PANEL=Object.freeze({x:2776.000,z:-1639.318,y:Y+1.892});
  const HANG=Object.freeze({x:2775.884,z:-1639.318,y:Y+2.07});
  const teal=[.16,.35,.38],undyed=[.80,.74,.64],door=[.496,.298,.164],dark=[.115,.153,.161],
    zinc=[.509,.575,.567],gold=[.94,.624,.267],cinnabar=[.604,.208,.174],white=[.965,.912,.715],glass=[.261,.531,.610];
  const solid={material:21},form={material:5},wood={material:26,wx:.32,wy:.30},matte={material:21,solid:false},
    strip={material:6,emission:.34,solid:false},wash={material:19,solid:false},ink={material:21,solid:false};
  const ACCESS=Object.freeze([
    [2791,-1651],[2786.9,-1651],[2774.55,-1651],[BOOTH.x,BOOTH.z],
    [2774.55,-1651],[2768.3,-1653.3],[2761.1,-1656.7],[PLATE.x,PLATE.z]
  ].map(a=>Object.freeze(a)));
  function author(b){
    const streetObjects=[];
    const p=(id,x,h,z,w,t,d,c,m=solid)=>b.part(id,x,Y+h,z,w,t,d,c,m);
    const cyl=(id,x,h,z,r,t,c,m=solid)=>b.cylinder(id,x,Y+h,z,r,t,r,c,m);
    const rod=(id,a,c,t,colour,m=solid)=>b.beam(id,[a[0],Y+a[1],a[2]],[c[0],Y+c[1],c[2]],t,colour,m);
    const text=(id,value,x,h,z,scale,color=white,yaw=0)=>b.text(id,value,x,Y+h,z,color,scale,{...matte,yaw});
    const register=(id,fixture,x,h,z,draw)=>{
      const start=b.objects.length;
      draw();
      streetObjects.push({id:PREFIX+"/"+ID+"/"+id,kind:"street-prop",fixture,y:Y+h,groundY:Y,x,z,
        render:"native-webgl2-instanced",instanceRefs:b.objects.slice(start).map(o=>o.id)});
    };
    function lamp(id,x,z){
      register(id,"portrait-lamp",x,.068,z,()=>{
        p(id+"-foot",x,.068,z,.47,.136,.44,zinc);
        cyl(id+"-post",x,1.53,z,.072,2.82,dark);
        p(id+"-arm",x+.18,2.873,z,.48,.09,.09,zinc);
        p(id+"-hat",x+.35,2.835,z,.33,.12,.25,teal);
        p(id+"-window",x+.35,2.779,z,.204,.043,.15,white,strip);
      });
    }
    function bench(id,x,z,dir=0){
      register(id,"portrait-bench",x,.478,z,()=>{
        for(const s of [-1,1]){
          p(id+"-shoe"+s,x+s*.605,.042,z,.185,.084,.57,zinc);
          p(id+"-leg"+s,x+s*.605,.256,z,.14,.345,.127,teal);
          p(id+"-crossbar"+s,x+s*.605,.402,z,.163,.064,.497,teal);
        }
        for(const i of [-1,0,1])p(id+"-slat"+i,x,.478,z+i*.151,1.58,.10,.137,undyed,wood);
        if(dir){
          for(const s of [-1,1])p(id+"-brace"+s,x+s*.61,.645,z+dir*.176,.083,.451,.097,teal);
          p(id+"-back",x,.831,z+dir*.178,1.52,.17,.088,door,wood);
        }
      });
    }
    function dryingRack(id,x,z){
      register(id,"portrait-rack",x,.817,z,()=>{
        for(const s of [-1,1]){
          p(id+"-shoe"+s,x+s*.73,.105,z,.147,.21,.56,teal);
          p(id+"-stand"+s,x+s*.73,.795,z,.094,1.17,.102,door,wood);
        }
        p(id+"-bottom",x,.333,z,1.59,.11,.47,zinc);
        p(id+"-rail",x,1.361,z,1.59,.089,.14,zinc);
        for(let i=0;i<5;i++){
          const u=x-.52+i*.26,h=i%2?1.154:1.139;
          p(id+"-clip"+i,u,1.306,z,.079,.084,.054,gold);
          p(id+"-print"+i,u,h,z,.205,.277,.025,i%2?undyed:white,matte);
          p(id+"-backprint"+i,u,h-.008,z+.019,.147,.174,.036,i%2?glass:teal,ink);
        }
      });
    }
    function shelter(){
      // West-facing service opening. The full overhang extends 1.79m
      // from the fascia, not from the back office.
      const cx=2779.79,cz=-1641.45,f=2776.07,xr=2783.54,south=cz+4.48,north=cz-4.48;
      p("booth-floor",cx,.068,cz,7.5,.136,9.1,teal,{material:2});
      p("back",xr,1.55,cz,.18,2.90,9.0,undyed,form);
      for(const [i,z] of [north,south].entries()){
        p("end-wall-"+i,cx,1.533,z,7.51,2.86,.20,teal,form);
        p("end-plinth-"+i,cx,.201,z,7.52,.244,.24,dark);
      }
      p("roof",cx,3.172,cz,7.68,.222,9.20,zinc);
      p("north-drip",cx,3.073,north-.095,7.69,.08,.15,dark);
      p("south-drip",cx,3.073,south+.095,7.69,.08,.15,dark);
      p("fascia",f+.09,2.936,cz,.226,.38,9.05,teal,form);
      for(const [i,z] of [cz-3.91,cz+3.91].entries()){
        p("front-foot-"+i,f,.080,z,.30,.16,.35,zinc);
        p("front-column-"+i,f,1.460,z,.18,2.64,.19,dark);
        rod("sunshade-brace-"+i,[f+.05,2.82,z],[f-1.67,2.61,z],.057,teal);
      }
      const count=28;
      for(let i=0;i<count;i++){
        const w=8.83/count;
        p("stripe-"+i,f-.905,2.713,north+.07+w*(i+.5),1.79,.075,w+.002,i%3===0?gold:i%3===1?undyed:teal,
          {...form,roll:.084});
      }
      p("awning-heart",f-1.765,2.626,cz,.105,.138,8.92,teal,form);
      p("open-counter",f+.26,.951,cz-.95,.79,.188,4.93,undyed,wood);
      p("counter-plinth",f+.42,.491,cz-.95,.622,.741,4.66,teal,form);
      p("opening-sill",f+.164,1.026,cz-.95,.919,.083,4.99,door,wood);
      p("inner-glass",f+.61,1.60,cz-2.29,.078,1.097,1.74,glass,{material:16,solid:false});
      for(const [i,z] of [cz-3.15,cz-1.43,cz+.7].entries())
        p("glass-frame-"+i,f+.71,1.623,z,.165,1.202,.093,zinc);
      p("glass-head",f+.69,2.176,cz-1.62,.176,.09,3.32,zinc);
      p("roll-edge",f+.57,1.665,cz+.55,.095,1.207,.96,door,form);
      for(let i=0;i<8;i++)p("shutter-line-"+i,f+.508,1.13+.137*i,cz+.55,.026,.013,.939,undyed,ink);
      p("desk-back",f+2.15,.640,cz-1.01,.63,1.12,4.72,dark,form);
      p("desk-cpt",f+2.13,1.219,cz-1.01,.61,.068,4.71,undyed,wood);
      p("tub",f+2.12,1.28,cz-.18,.33,.102,.73,gold,form);
      p("front-light-rail",f+.115,2.783,cz,.108,.052,8.2,white,strip);
      p("shop-sign-core",f-.026,2.907,cz,.123,.276,6.63,door,form);
      text("front-name","ROLL CALL",f-.098,2.906,cz-.12,.188,white,-Math.PI/2);
      for(const [i,z] of [cz-3.44,cz+3.44].entries()){
        p("porch-bulb-"+i,f-.072,2.676,z,.179,.072,.21,gold,strip);
        p("porch-bulb-clip-"+i,f-.053,2.721,z,.158,.045,.17,zinc);
      }
    }
    function wallDisplay(){
      const {x,z}=PANEL;
      p("sample-case-pier",x+.119,1.26,z,.16,2.25,1.98,teal);
      p("sample-case",x,1.527,z,.145,1.324,1.72,teal,form);
      p("sample-case-face",x-.065,1.528,z,.06,1.21,1.53,door,form);
      p("sample-tray",x-.17,.895,z,.31,.11,1.75,undyed,wood);
      for(const s of [-1,1])p("sample-case-side"+s,x-.062,1.527,z+s*.78,.176,1.28,.069,undyed,wood);
      p("sample-case-top",x-.066,2.18,z,.175,.105,1.66,undyed,wood);
      p("sample-case-plate",x-.158,2.072,z,.099,.184,1.399,dark,form);
      text("sample-case-title","TONIGHT",x-.221,2.072,z,.132,white,-Math.PI/2);
      for(const s of [-1,1]){
        p("sample-tack"+s,x-.119,1.903,z+s*.410,.053,.038,.06,zinc);
        p("sample-back"+s,x-.114,1.523,z+s*.413,.044,.63,.68,undyed,form);
      }
    }
    function guide(){
      // These scuffed shoe-size marks are thin non-solid paint on the old
      // floor, not part of the furnishing manifest or support structure.
      for(const [i,q] of [PLATE,...CREW].entries()){
        for(const s of [-1,1]){
          const x=q.x+s*.12,z=q.z+(i===0?s*.05:0);
          p("footprint-"+i+"-"+s,x,.007,z,.116,.007,.313,i===0?white:gold,wash);
        }
      }
      for(const [i,z] of [-1658.92,-1657.1].entries())
        p("guide-cyan-"+i,2754,.006,z,.318,.005,.052,teal,wash);
      for(const [i,z] of [-1651.86,-1651.15].entries())
        p("east-footprint-"+i,2787.56,.007,z,.31,.007,.127,white,wash);
    }
    b.site(ID,"东港 · 北岸交班照相棚",0,0,"把夜班工友、吊箱和旧脚印留在同一张相里",()=>{
      guide();shelter();wallDisplay();
      lamp("frame-approach-light",2770.32,-1650.3);
      lamp("west-watch-light",2747.2,-1648.05);
      lamp("north-lane-light",2760.42,-1672.75);
      bench("staging-bench",2744.67,-1645.95,1);
      bench("wall-wait-bench",2773.70,-1635.94,-1);
      bench("lane-wait-bench",2763.24,-1667.28,1);
      dryingRack("rain-dry-rack",2785.1,-1638.88);
      dryingRack("print-stage-rack",2766.86,-1668.05);
    },{kind:"shift-portrait",bounds:BOUNDS,streetObjects});
    return streetObjects;
  }
  return Object.freeze({PREFIX,ID,EXIT,PANEL,HANG,ACCESS,author,BOUNDS,SPINE});
});
