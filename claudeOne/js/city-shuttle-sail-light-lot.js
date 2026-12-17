/* Low, useful quay rooms in the surveyed north apron. Shoreline view,
 * crane sash, 8m sight line and walking crossing do not belong to the lot. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleSailLightLot=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const PREFIX="port-repair-north",ID="sail-light",Y=.36;
  const BOUNDS=Object.freeze([2732,-1429,2781,-1367]);
  const LIMIT=4;
  const EDGE=Object.freeze([[2732,-1429],[2767,-1429],[2781,-1367],[2732,-1367]].map(Object.freeze));
  const SPINE=Object.freeze([2750,-1429,2758,-1367]),CROSS=Object.freeze([2732,-1386,2781,-1380]),
    GATE=Object.freeze([2762.75,-1380,2767.25,-1367]);
  const KEEP=Object.freeze([SPINE,CROSS,GATE]);
  const P=(id,name,x,z)=>Object.freeze({id,name,x,y:Y,z});
  const SP= P("sail-light-quay","东港 · 北岸晒帆灯棚",2765,-1368.9);
  const SPAWN=Object.freeze({...SP,siteId:PREFIX+"/"+ID,pitch:-.022,yaw:Math.atan2(5.2,4.45)});
  const HANDOFF=P("canteen","交班热汤台",2770.20,-1373.35);
  const DRY=P("canvas","晒帆夹架",2745.28,-1396.8);
  const LAMP=P("bench","旧灯验光台",2761.80,-1407.5);
  const SEC=P("west-rack","西棚",2744.9,-1414.6);
  const TEA_HOOK=P("tea-hook","汤台竹钩",2773.72,-1372.31),WALK_HOOK=P("walk-hook","回程铜钩",2761.04,-1374.16);
  const LANES=Object.freeze([
    Object.freeze([[2765,-1367],[2765,-1373.35],[HANDOFF.x,HANDOFF.z]].map(Object.freeze)),
    Object.freeze([[2765,-1367],[2765,-1378.88],[2754,-1382.84],[2754,DRY.z],[DRY.x,DRY.z]].map(Object.freeze)),
    Object.freeze([[2754,DRY.z],[2754,-1407.5],[LAMP.x,LAMP.z]].map(Object.freeze))
  ]);
  const publicSpots=Object.freeze([
    HANDOFF,DRY,LAMP,SEC,TEA_HOOK,WALK_HOOK,P("western-tea","西边休息凳",2743.0,-1375.3),
    P("ring","晚班裁布圈",2764.7,-1392.45),P("pick","补件表架",2743.2,-1422.7)
  ]);
  const jade=[.22,.46,.42],gold=[.92,.704,.287],amber=[.68,.458,.267],cole=[.15,.23,.255],
    white=[.87,.83,.67],zinc=[.42,.49,.52],cloth=[.24,.55,.57],rust=[.64,.332,.234],
    pine=[.491,.338,.242],cream=[.66,.582,.433],warm=[.98,.733,.46],glass=[.38,.62,.56],
    storm=[.15,.31,.38],green=[.43,.55,.34];
  const steel={material:21},m={material:21,solid:false},glassFx={material:16,solid:false,emission:.11},
    ribs={material:5,glyph:"|",wx:.43,wy:.67},plank={material:26,wx:.75,wy:.11},
    banner={material:13,solid:false,wx:.65,wy:.56},light={material:6,solid:false,emission:.67},paint={material:2,solid:false};
  const allowed=(x,z)=>x>=2732&&z>=-1429&&z<=-1367&&x<=2767+14*(z+1429)/62;
  function author(b){
    const registered=[];
    function push(id,x,h,z,kind,body){
      const i=b.objects.length;body();
      registered.push({id:b.current.id+"/"+id,kind:"street-prop",fixture:kind,render:"native-webgl2-instanced",
        x,y:Y+h,z,groundY:Y,instanceRefs:b.objects.slice(i).map(o=>o.id)});
    }
    const p=(id,x,h,z,w,d,k,c,opt=steel)=>b.part(id,x,Y+h,z,w,d,k,c,opt);
    const c=(id,x,h,z,r,d,tint,opt=steel)=>b.cylinder(id,x,Y+h,z,r,d,r,tint,opt);
    const wire=(id,a,e,d,t,opt=m)=>b.beam(id,[a[0],Y+a[1],a[2]],[e[0],Y+e[1],e[2]],d,t,opt);
    const text=(id,word,x,h,z,color,u,yaw=0)=>b.text(id,word,x,Y+h,z,color,u,{...light,yaw});
    function lamp(id,x,z,tint,h=3.12){
      push(id,x,.083,z,"dock-lamp",()=>{
        c(id+"-base",x,.083,z,.22,.166,cream);
        c(id+"-post",x,h*.50,z,.069,h-.10,jade);
        wire(id+"-arm",[x,h-.42,z],[x+.42,h,z],.089,zinc);
        p(id+"-shade",x+.39,h,z,.61,.13,.48,cole);
        p(id+"-lens",x+.39,h-.079,z,.49,.055,.39,tint,light);
      });
    }
    function rack(id,x,z,width,ink){
      push(id,x,.14,z,"sail-rack",()=>{
        for(const q of [-1,1]){
          const u=x+q*(width*.5-.21);
          p(id+"-foot"+q,u,.082,z,.58,.164,.62,cream);
          p(id+"-leg"+q,u,1.158,z,.15,2.15,.16,cole);
          p(id+"-keeper"+q,u,2.21,z,.31,.23,.37,zinc,m);
        }
        for(const h of [.71,1.29,1.95])wire(id+"-clothes-"+h,[x-width*.50,h,z],[x+width*.5,h,z],.061,ink,steel);
        for(let i=0;i<7;i++){
          const u=x+(i-3)*width/7.56;
          p(id+"-clip-"+i,u,1.95+(i%2)*.13,z+.029,.105,.29,.065,i%3?rust:cream,m);
        }
      });
    }
    function crate(id,x,z,w,tint,word){
      push(id,x,.60,z,"returns-crate",()=>{
        p(id+"-heel-a",x-w*.32,.076,z,w*.22,.152,1.38,pine,plank);
        p(id+"-heel-b",x+w*.32,.076,z,w*.22,.152,1.38,pine,plank);
        p(id+"-side",x,.444,z,w,.59,1.42,tint,ribs);
        p(id+"-steel-lip",x,.790,z,w+.11,.102,1.52,cole);
        if(word)text(id+"-code",word,x,.550,z+.7115,white,.157);
      });
    }
    function stool(id,x,z,tint){
      push(id,x,.44,z,"shift-stool",()=>{
        for(const s of [-1,1])p(id+"-leg-"+s,x+s*.21,.183,z,.075,.365,.32,cole);
        p(id+"-seat",x,.410,z,.55,.092,.49,tint,plank);
        p(id+"-brace",x,.30,z+.16,.50,.07,.07,zinc);
      });
    }
    function canopy(id,x,z,w,d,tint,facade,kind){
      // Different eave pitches and one skewed cut corner. All main supports
      // stand outside the open bay's measurable walking lanes.
      const ax=x-w*.5,ex=x+w*.5,az=z-d*.5,ez=z+d*.5;
      const corner=kind===2?1.30:kind===1?.56:.90;
      const yp=(px,pz)=>3.052+(px-x)*(kind===1?.025:-.016)+(pz-z)*(kind===2?.019:-.020);
      const ring=[[ax+corner,az],[ex-.12,az],[ex,ez-corner],[ex-corner,ez],[ax,ez]];
      const centre=[x,Y+yp(x,z),z];
      for(const [i,e] of ring.entries()){
        const q=ring[(i+1)%ring.length];
        b.triangle(id+"-hood-"+i,[centre,[e[0],Y+yp(...e),e[1]],[q[0],Y+yp(...q),q[1]]],tint,
          {material:13,solid:true,wx:.75,wy:.54});
        wire(id+"-hem-"+i,[e[0],yp(...e)-.06,e[1]],[q[0],yp(...q)-.06,q[1]],.10,cole,steel);
      }
      for(const [i,a] of [[ax+.34,az+.33],[ex-.34,az+.32],[ax+.34,ez-.33],[ex-.94,ez-.35]].entries()){
        const y=yp(...a);
        p(id+"-shoe-"+i,a[0],.09,a[1],.49,.18,.51,cream);
        p(id+"-column-"+i,a[0],(y+.15)*.5,a[1],.145,y-.15,.157,cole);
        wire(id+"-strap-"+i,[a[0],y-.71,a[1]],[x+(a[0]-x)*.87,y-.13,a[1]],.082,zinc,steel);
      }
      p(id+"-front-board",x,2.943,ez-.07,w*.66,.42,.09,cole);
      text(id+"-title",facade,x,2.975,ez+.005,white,.244);
      return [ax,az,ex,ez];
    }
    function folder(){
      const [xl,zl,xr,zr]=canopy("dry-bay",2740.55,-1406.42,13.4,22.48,storm,"SAIL  /  DRY",1);
      p("dry-back",xl+.16,1.35,-1409.7,.193,2.70,15.5,rust,ribs);
      p("dry-north-wall",2739.82,1.35,zl+.22,10.7,2.70,.15,jade,ribs);
      p("dry-inset",2734.05,1.82,-1405.3,.07,.8,4.8,glass,glassFx);
      p("dry-fold-counter",2743.82,.4575,DRY.z,.71,.915,2.4,cole);
      p("dry-fold-worktop",2743.82,1.005,DRY.z,.91,.196,2.55,pine,plank);
      p("dry-clip-sockets",2743.86,1.106,DRY.z,.262,.027,1.84,zinc,m);
      for(const i of [0,1,2]){
        p("dry-clamp-body-"+i,2743.87,1.212,DRY.z+(i-1)*.63,.30,.195,.19,zinc);
        p("dry-clamp-grip-"+i,2743.87,1.342,DRY.z+(i-1)*.63,.15,.080,.28,rust,m);
      }
      rack("north-sun-rack",2738.2,-1418.8,6.88,jade);
      rack("washed-rack",2738.7,-1407.42,6.53,jade);
      rack("outdoor-dry-frame",2738.97,-1390.30,7.27,zinc);
      for(const [i,z] of [-1412.3,-1403.4,-1391.6].entries())
        crate("spare-canvas-"+i,2735.75,z,2.29,i%2?cream:jade,"SAIL");
      for(const [i,z] of [-1416.7,-1408.5,-1401.45].entries()){
        c("rope-drum-"+i,2744.93,.45,z,.56,.9,i%2?rust:pine,plank);
        c("rope-disc-"+i,2744.93,.912,z,.61,.151,cole);
        wire("rope-tied-"+i,[2744.55,.69,z-.41],[2745.28,.96,z+.37],.085,cream,steel);
      }
    }
    function inspection(){
      const [,z0,x1,z1]=canopy("lens-bench",2763.1,-1413.04,9.39,10.27,jade,"LENS  /  TEST",2);
      p("optics-back",2763.12,1.38,z0+.34,8.83,2.76,.22,storm,ribs);
      p("optics-right",x1-.23,1.19,-1414.64,.21,2.37,6.48,storm,ribs);
      p("optic-plinth",2762.64,.48,-1408.60,3.23,.96,1.30,cole);
      p("optic-console",2762.64,.961,-1408.60,3.35,.128,1.39,zinc);
      p("optic-eyebrow",2762.64,2.28,-1408.66,2.78,.246,.52,cole);
      for(const x of [2761.40,2763.88])p("optic-bearing-post-"+x,x,1.648,-1408.82,.15,1.272,.224,cole);
      p("optic-shroud",2762.64,1.697,-1408.92,2.49,.93,.109,storm);
      for(const [i,x] of [2761.92,2762.64,2763.36].entries()){
        p("lens-column-"+i,x,1.1225,-1408.49,.119,.213,.154,zinc);
        p("lens-pedestal-"+i,x,1.35,-1408.49,.245,.27,.479,cole);
        p("lens-socket-"+i,x,1.717,-1408.434,.494,.60,.082,zinc);
        p("lens-glass-"+i,x,1.723,-1408.384,.410,.493,.036,glass,glassFx);
        p("lens-card-number-"+i,x,2.004,-1408.367,.349,.10,.043,cole,m);
        text("slot-number-"+i,String(i+1),x,2.024,-1408.340,white,.116);
      }
      crate("test-store",2765.78,-1416.0,2.77,cream,"DRY");
      crate("glass-wraps",2761.26,-1416.78,2.21,jade,"GOOD");
      p("optics-spare-board",2761.14,1.85,z0+.497,2.64,1.08,.092,jade);
      text("test-sheet","LAMP 07",2761.14,2.039,z0+.556,gold,.236);
      p("inspection-threshold",2765.90,.018,z1+.03,2.31,.036,1.14,zinc,{...paint,solid:true});
    }
    function kitchen(){
      const [,z0,,z1]=canopy("kitchen",2772.18,-1374.60,8.27,7.29,rust,"SHIFT  /  SOUP",0);
      p("kitchen-back",2772.33,1.46,z0+.28,7.86,2.92,.18,jade,ribs);
      p("kitchen-basin",2774.19,.395,-1375.03,2.11,.79,1.27,zinc);
      p("kitchen-shelf",2773.90,1.00,-1375.04,3.74,.13,1.38,pine,plank);
      for(const x of [2772.25,2775.53])p("kitchen-shelf-upright-"+x,x,.474,-1375.24,.10,.952,.143,cole);
      for(const i of [0,1,2]){
        const x=2772.63+i*.95;
        c("soup-pot-"+i,x,1.164,-1375.29,.301,.242,cole);
        c("soup-lid-"+i,x,1.323,-1375.29,.311,.085,zinc,m);
        c("soup-handle-"+i,x,1.405,-1375.29,.071,.109,cole,m);
      }
      p("handoff-box",2771.33,.409,HANDOFF.z,.85,.818,1.69,cole);
      p("handoff-lid",2771.33,.888,HANDOFF.z,.971,.151,1.75,pine,plank);
      p("handoff-slot",2771.31,1.000,HANDOFF.z,.288,.073,1.17,jade,m);
      for(const s of [-1,1])p("handoff-label-post-"+s,2771.33,1.184,HANDOFF.z-.68+s*.59,.109,.466,.121,zinc);
      p("handoff-label",2771.33,1.43,HANDOFF.z-.68,.096,.61,1.52,cole,m);
      text("handoff-letter","SHIFT 2",2771.264,1.47,HANDOFF.z-.68,white,.145,-Math.PI/2);
      // Two parked seats outside working paths. The lamp is accessible after
      // handoff, never in the protected gate throat.
      stool("soup-seat-left",2774.76,-1371.47,pine);
      stool("soup-seat-right",2775.57,-1371.47,cream);
      const out=1.70;
      for(let j=0;j<10;j++)p("soup-stripe-"+j,2772.1+(j-4.5)*.708,2.654,z1+out*.38,.727,.049,out,j%3?rust:cream,{...banner,pitch:.14});
      lamp("soup-lamp",2775.63,-1370.15,warm,2.86);
      wire("tea-lantern-bolt",[2773.92,2.657,-1372.2],[2773.92,3.087,-1372.2],.061,zinc,steel);
      for(const s of [-1,1]){
        const x=2772.22+s*1.8;
        wire("soup-eave-power-drop-"+s,[x,2.522,-1371.32],[x,3.052,-1371.32],.058,zinc,steel);
      }
      push("walk-lantern-bracket",2760.34,.10,-1374.2,"dock-light-bracket",()=>{
        c("walk-bracket-base",2760.34,.10,-1374.2,.24,.2,cream);
        c("walk-bracket-upright",2760.34,1.442,-1374.2,.074,2.684,cole);
        wire("walk-bracket-arm",[2760.34,2.762,-1374.2],[2760.70,2.735,-1374.2],.082,zinc,steel);
        p("walk-bracket-eye",2760.70,2.70,-1374.2,.19,.160,.135,amber,m);
      });
      stool("walk-side-seat",2759.36,-1375.13,pine);
    }
    return b.site(ID,"东港北岸 · 夜班帆灯棚",0,0,"保留旧岸吊和海面视线，补帆架、真打灯检修台与换班热汤台共用原实铺地。",
      ()=>{
        folder();inspection();kitchen();
        for(const [i,x,z,t] of [
          [0,2735.15,-1424.4,gold],[1,2745.35,-1421.9,warm],[2,2746.22,-1405.3,glass],[3,2745.6,-1390.66,warm],
          [4,2735.40,-1373.7,warm],[5,2747.23,-1371.8,warm],[6,2760.3,-1422.74,glass],[7,2766.68,-1401.72,warm],
          [8,2762.93,-1392.92,warm],[9,2771.40,-1388.51,glass]
        ])lamp("work-lamp-"+i,x,z,t);
        for(const [i,x,z,w,t,tag] of [
          [0,2740.75,-1424.25,3.40,pine,"CLOTH"],[1,2736.23,-1391.5,2.28,rust,"MEND"],
          [2,2737.7,-1375.8,2.65,jade,"LIDS"],[3,2769.31,-1394.04,2.44,cream,"OIL"],
          [4,2767.8,-1388.5,2.75,storm,"REFLECT"],[5,2764.98,-1424.12,2.33,jade,"LENS"]
        ])crate("low-spares-"+i,x,z,w,t,tag);
        for(const [i,x,z,t] of [[0,2741.6,-1374.75,pine],[1,2744.71,-1374.75,pine],[2,2761.34,-1391.87,rust],[3,2764.2,-1390.52,cream]])
          stool("dock-stool-"+i,x,z,t);
        // Discrete thin markings show the working walk and do not occupy
        // the sight or freight area for purposes of auditing empty space.
        for(const [i,x] of [2751.15,2756.85].entries())for(let j=0;j<12;j++)
          p("spine-print-"+i+"-"+j,x,.006,-1373-j*4.45,.067,.011,1.77,white,paint);
        for(const [j,z] of [-1385.77,-1380.24].entries())for(let i=0;i<7;i++)
          p("cross-print-"+j+"-"+i,2734.25+i*6.05,.005,z,2.22,.01,.080,gold,paint);
        for(const [i,x] of [2763.27,2766.73].entries())for(let j=0;j<3;j++)p("gate-print-"+i+"-"+j,x,.005,-1367.63-j*4.87,.081,.010,1.08,white,paint);
      },{kind:"minigame",bounds:BOUNDS,outline:EDGE,streetObjects:registered});
  }
  return Object.freeze({PREFIX,ID,Y,BOUNDS,EDGE,LIMIT,SPINE,CROSS,GATE,KEEP,SPAWN,HANDOFF,DRY,LAMP,SEC,TEA_HOOK,WALK_HOOK,
    LANES,publicSpots,allowed,author});
});
