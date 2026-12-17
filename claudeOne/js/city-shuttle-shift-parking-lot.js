/* Real two-sided off-street standing bays on the old shift square.
 * No driveway is cut through the pre-existing public footway. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-shift-parking"):root.CityShuttleShiftParking,
    n?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(n)module.exports=api;else root.CityShuttleShiftParkingLot=api;
})(typeof globalThis==="object"?globalThis:this,function(P,A){
  "use strict";
  const {Y,ISLAND,PREFIX,ID,BOUNDS,AISLE,CURBS,BAYS,BOARD,CREW}=P;
  const NORTH=-906.65,SOUTH=-884.47,END_N=-909.24,END_S=-881.64;
  const PAD=Object.freeze({west:Object.freeze([2144.58,2147.872]),east:Object.freeze([2160.128,2163.28])});
  const V=(x,z)=>Object.freeze([x,z]);
  const WALK=Object.freeze([V(2154,-876.52),V(2154,-879.26),V(2161.50,-879.26),V(2161.50,END_S+.019),
    V(BOARD.x,BOARD.z),V(2161.36,BOARD.z),V(2161.36,-905.08),V(2161.38,END_N),V(2154,END_N),
    V(2146.69,END_N),V(2146.69,-886.03),V(2146.69,END_S),V(2154,-879.26)]);
  const INK=[.108,.155,.160],IVORY=[.82,.81,.697],OCHRE=[.89,.68,.296],BONE=[.94,.88,.739],
    BRASS=[.57,.429,.235],STEEL=[.466,.568,.575],GLASS=[.24,.519,.595],GREEN=[.234,.389,.371],
    BEAM=[.93,.965,.809],TAN=[.63,.513,.352],RUST=[.638,.288,.192],TILES=[.451,.481,.452];
  const slope={material:24,wx:2.4},tile={material:24,wx:1.14,wy:.8},
    metal={material:21},paint={material:24,solid:false},ink={material:21,solid:false},
    warm={material:6,emission:.61,solid:false},glass={material:16,emission:.09,solid:false},
    placard={material:26,wx:.29,wy:.25},woods={material:26,wx:.46,wy:.25};
  const mass=/^(chassis|cabin-floor|front-body|rear-body|hood|boot|cabin-roof|lower-sill-|door-[+-]?1$|.*wheel-.*rubber)/;
  function addCar(b,q){
    const ref=q.id+"-stationary",start=b.objects.length;
    const adapter={
      site:idSite,
      part(name,x,y,z,w,h,d,t,m){b.part(name,x,y,z,w,h,d,t,{...m,solid:mass.test(name.slice(ref.length))});},
      beam:b.beam.bind(b),ring:b.ring.bind(b)
    };
    function idSite(_id,_name,x,z,_description,draw){
      b.site("parked-"+q.id,"场内临停 "+q.tag,x,z,"同一车位的实体低亮车灯、接地轮胎和候车标签。无司机、不开出旧主街。",()=>{
        draw(adapter);
        const side=-q.side,width=q.width*.491,delta=side*width,face=side*Math.PI*.5;
        b.part("attached-park-pass",delta,Y+1.071,.310,.057,.169,.43,INK,ink);
        b.text("attached-code",delta+side*.043,Y+1.071,.310,OCHRE,.117,{...warm,yaw:face});
      },{kind:"lot-parked-car"});
    }
    A.drawVehicle(adapter,ref,{x:q.x,y:Y-.010,z:q.z,yaw:q.yaw},{type:q.type,paint:q.paint,
      driver:false,parked:true,hideDriver:true},0,66);
    const site=b.sites.at(-1);
    site.streetObjects=[{id:site.id+"/parked",kind:"lot-parked-car",placement:"lot",stationary:true,
      side:q.side,yaw:q.yaw,floorRef:q.floorRef,curbRef:q.curbRef,slot:q.id,
      x:q.x,z:q.z,groundY:Y,y:q.type==="van"?1.44:1.18,length:q.length,width:q.width,
      render:"native-webgl2-instanced",instanceRefs:b.objects.slice(start).map(o=>o.id)}];
  }
  function author(b){
    const streetObjects=[];
    const p=(id,x,y,z,w,h,d,t,m=metal)=>b.part(id,x,y,z,w,h,d,t,m);
    const post=(id,x,y,z,r,h,t,m=metal)=>b.cylinder(id,x,y,z,r,h,r,t,m);
    const rod=(id,a,c,w,t,m=metal)=>b.beam(id,a,c,w,t,m);
    const text=(id,value,x,y,z,t,s=.15,yaw=0)=>b.text(id,value,x,y,z,t,s,{...warm,yaw});
    const register=(id,fixture,x,y,z,draw)=>{
      const start=b.objects.length;draw();
      streetObjects.push({id:PREFIX+"/"+ID+"/"+id,kind:"street-prop",fixture,x,y,z,
        groundY:ISLAND,render:"native-webgl2-instanced",instanceRefs:b.objects.slice(start).map(o=>o.id)});
    };
    function ramp(id,x0,x1,z0,y0,z1,y1){
      const a=[x0,y0,z0],e=[x0,y1,z1],c=[x1,y1,z1],d=[x1,y0,z0];
      b.triangle(id+"-a",[a,e,c],TILES,slope);
      b.triangle(id+"-b",[a,c,d],TILES,slope);
    }
    function aisles(){
      for(const row of ["west","east"]){
        const [x0,x1]=PAD[row],west=row==="west",edge=CURBS[row],cx=(x0+x1)/2,cz=(NORTH+SOUTH)/2,span=SOUTH-NORTH;
        p("island-"+row,cx,Y+.085,cz,x1-x0,.17,span,TILES,tile);
        p("curb-"+row,edge+(west?-.088:.088),Y+.085,cz,.176,.17,span,IVORY,{material:41});
        const cut0=west?x0:x0+.006,cut1=west?x1-.006:x1;
        ramp("north-ramp-"+row,cut0,cut1,END_N,Y,NORTH,ISLAND);
        ramp("south-ramp-"+row,cut0,cut1,SOUTH,ISLAND,END_S,Y);
        const fenceLine=west?x0+.03:x1-.03;
        // Keep existing approaches fully open; the high outer edge isn't
        // a shortcut around the real eased shoulder ramps.
        for(let i=0;i<17;i++)p("outer-tactile-"+row+"-"+i,fenceLine,ISLAND+.005,NORTH+1.32+i*1.12,.069,.01,.59,INK,paint);
        for(let i=0;i<8;i++)for(const z of [SOUTH-.19,NORTH+.19])
          p("ramp-tactile-"+row+"-"+i+"-"+z,x0+.27+i*.221,ISLAND+.006,z,.126,.012,.123,OCHRE,paint);
      }
      for(const q of BAYS){
        const sign=q.side;
        for(const t of [-1,1])p("end-"+q.id+"-"+t,q.x,Y+.005,q.z+t*2.89,2.57,.01,.059,BONE,paint);
        p("entry-"+q.id,q.x+sign*1.253,Y+.005,q.z,.061,.01,5.37,BONE,paint);
        p("idle-slot-"+q.id,q.x+sign*.97,Y+.004,q.z-.95,.13,.008,1.29,GLASS,paint);
      }
      for(const z of [-905.3,-902.36,-899.42,-896.48,-893.54,-890.6]){
        p("aisle-centreline-"+z,2154,Y+.004,z,.09,.008,1.22,IVORY,paint);
      }
      for(let i=0;i<4;i++){
        p("exit-walk-"+i,2154.00+i*.49,Y+.005,-880.38,.259,.01,1.62,IVORY,paint);
        p("north-walk-"+i,2154.00+i*.49,Y+.005,-908.57,.259,.01,1.48,IVORY,paint);
      }
    }
    function stencil(id,mark,x,y,z,side,c){
      const z0=z-.134,plane=x+side*.021;
      const paths=mark[0]==="G"?[[[-.104,-.010],[-.064,.061],[0,.020],[.062,.052],[.107,-.011]]]:
        mark[0]==="A"?[[[-.108,-.062],[-.108,.020],[-.064,.063],[.064,.063],[.108,.020],[.108,-.062]]]:
        [[[-.077,.062],[.071,.062],[.105,.018],[.072,-.064],[-.071,-.064],[-.105,-.016],[-.077,.062]],
          [[-.048,.002],[.045,.013]]];
      paths.forEach((line,n)=>line.slice(1).forEach(([u,v],j)=>rod(id+"-"+n+"-"+j,
        [plane,y+line[j][1],z0+line[j][0]],[plane,y+v,z0+u],.013,c,warm)));
    }
    function plate(q){
      const id="reading-"+q.id,{x,y,z}=q.post,sign=-q.side,tint=q.row==="west"?OCHRE:BEAM;
      register(id,"bay-reading-post",x,ISLAND+.044,z,()=>{
        p(id+"-foot",x,ISLAND+.044,z,.22,.088,.20,STEEL);
        post(id+"-base",x,(ISLAND+.89)/2,z,.058,.891-ISLAND,GREEN);
        p(id+"-stem",x,.915,z,.114,.085,.086,GREEN);
        p(id+"-back",x,y,z,.066,.204,.462,INK,placard);
        p(id+"-paper",x+sign*.04,y,z,.023,.174,.432,IVORY,ink);
        stencil(id+"-mark",q.tag,x+sign*.039,y,z,sign,GLASS);
        text(id+"-tag",q.tag,x+sign*.061,y,z+.082,INK,.115,sign*Math.PI*.5);
        p(id+"-cap",x,y+.107,z,.082,.043,.478,tint,metal);
      });
    }
    function bench(id,x,z){
      register(id,"parking-wait-seat",x,ISLAND+.477,z,()=>{
        for(const v of [-1,1]){
          p(id+"-shoe"+v,x,ISLAND+.046,z+v*.66,.49,.092,.194,STEEL);
          p(id+"-leg"+v,x,ISLAND+.257,z+v*.66,.131,.347,.168,GREEN);
          p(id+"-cross"+v,x,ISLAND+.405,z+v*.66,.447,.067,.149,GREEN);
          p(id+"-brace"+v,x-.148,ISLAND+.647,z+v*.66,.089,.412,.107,GREEN);
        }
        for(const k of [-1,0,1])p(id+"-seat"+k,x+k*.151,ISLAND+.474,z,.14,.103,1.66,TAN,woods);
        p(id+"-back",x-.159,ISLAND+.800,z,.088,.154,1.63,BRASS,woods);
      });
    }
    function lamp(id,x,z){
      register(id,"parking-wait-lamp",x,ISLAND+.066,z,()=>{
        p(id+"-sole",x,ISLAND+.066,z,.33,.132,.33,STEEL);
        post(id+"-pole",x,ISLAND+1.541,z,.052,2.84,GREEN);
        rod(id+"-arm",[x,ISLAND+2.925,z],[x+.216,ISLAND+2.925,z],.049,GREEN);
        p(id+"-cap",x+.19,ISLAND+2.901,z,.296,.116,.262,INK);
        p(id+"-shield",x+.21,ISLAND+2.847,z,.235,.05,.205,STEEL);
        p(id+"-bulb",x+.21,ISLAND+2.81,z,.185,.059,.154,BEAM,{material:6,emission:2.45,parameter:13.4,solid:false});
      });
    }
    function returns(){
      const x=2163.14,z=-884.75,id="handoff-board";
      register(id,"parking-handoff-board",x,ISLAND+.063,z,()=>{
        p(id+"-foot",x,ISLAND+.063,z,.247,.126,1.13,STEEL);
        for(const s of [-1,1])post(id+"-staff-"+s,x,ISLAND+.869,z+s*.478,.058,1.555,GREEN);
        p(id+"-case",x,ISLAND+1.59,z,.182,.684,1.184,GLASS,placard);
        p(id+"-back",x-.102,ISLAND+1.59,z,.044,.59,1.107,IVORY,ink);
        p(id+"-info-rail",x-.136,ISLAND+1.36,z,.044,.124,1.070,GREEN,ink);
        text(id+"-glass-name","WAIT",x-.14,ISLAND+1.67,z,INK,.234,-Math.PI/2);
        text(id+"-glass-small","06 BAYS",x-.163,ISLAND+1.36,z,BONE,.107,-Math.PI/2);
        p(id+"-notch",x-.082,ISLAND+1.25,z,.206,.098,1.08,STEEL,metal);
        for(const s of [-1,1])p(id+"-slip-"+s,x-.153,ISLAND+1.309,z+s*.151,.111,.023,.172,OCHRE,ink);
      });
    }
    b.site(ID,"东港 · 轮班临停队",0,0,"北侧原广场的场内等候车位；旧公路和人行保持联通，不新开主路车口。",()=>{
      aisles();
      BAYS.forEach(plate);
      returns();
      bench("west-wait-bench",2145.18,-887.53);
      bench("east-wait-bench",2162.68,-888.15);
      lamp("west-wait-light",2145.10,-895.53);
      lamp("east-wait-light",2162.61,-896.54);
    },{kind:"lot-parking",bounds:BOUNDS,streetObjects});
    BAYS.forEach(q=>addCar(b,q));
    return streetObjects;
  }
  return Object.freeze({PREFIX,ID,BOUNDS,AISLE,WALK,PAD,NORTH,SOUTH,END_N,END_S,author});
});
