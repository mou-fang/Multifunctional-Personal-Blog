/* Two covered work bays and two recurring errands at original river cabinets.
 * All four use original resident walks, not added people or waypoint rings. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-streets"):root.CityShuttleStreets);
  if(node)module.exports=api;else root.CityShuttleRiverDuty=api;
})(typeof globalThis==="object"?globalThis:this,function(Streets){
  "use strict";
  const PREFIX="river-duty",Y=.43,ROAD=1100;
  const PLAN=Object.freeze([
    Object.freeze({id:"ferry-board",cove:"ticket",name:"补票雨席",dx:4.53,dz:3.47,mode:"buy",
      hours:Object.freeze([360,1370]),route:"oldtown-river-shops",accent:[.18,.57,.55],mark:"FERRY"}),
    Object.freeze({id:"chess-record",cove:"chess",name:"抄谱雨席",dx:-4.72,dz:2.91,mode:"talk",
      hours:Object.freeze([360,1405]),route:"oldtown-river-east",accent:[.62,.37,.22],mark:"GAME"})
  ]);
  const TYPES=Object.freeze(PLAN.map(q=>{
    const c=Streets.RIVER_COVES.find(p=>p.key===q.cove),x=c.x+q.dx,z=c.z+q.dz;
    const point=(u,v)=>Object.freeze([x+u,Y,z+v]);
    return Object.freeze({...q,x,z,pose:point(0,.57),lowPose:point(.31,.404),
      lowTouch:Object.freeze([x+(q.id==="ferry-board"?.455:.202),Y+.681,z+.012]),
      gate:Object.freeze([x,Y,ROAD]),inbound:Object.freeze([Object.freeze([x+.91,Y,1098.45]),point(.91,1.77)]),
      outbound:Object.freeze([point(-.91,1.77),Object.freeze([x-.91,Y,1098.45])]),
      localStand:point(1.04,.69),bounds:Object.freeze([x-1.97,z-1.79,x+1.97,z+1.82])});
  }));
  // These are the two original assembled arcade cabinets, not added scenes.
  // The native proof reads their existing shelf records and rejects drift.
  const WINDOWS=Object.freeze([
    Object.freeze({id:"river-window-bun-order",cove:"river-cove-buns",kind:"order",x:-1237,z:1088.649702363752,
      facilityId:"metro/river-cove-buns/arcade-1-2",
      route:"oldtown-river-shops",hours:Object.freeze([315,1035]),seconds:9.2}),
    Object.freeze({id:"river-window-cup-return",cove:"river-cove-coffee",kind:"return",x:-122,z:1089.0479036131997,
      facilityId:"metro/river-cove-coffee/arcade-1-4",
      route:"oldtown-river-east",hours:Object.freeze([365,1415]),seconds:8.4})
  ]);
  const short=p=>(p?.profile?.height??1.77)<1.5;
  function windowAnchors(){
    return WINDOWS.map(t=>{
      const point=(x,z)=>[t.x+x,Y,z],slot={yaw:Math.PI,mode:"buy",seconds:t.seconds,covered:false,
        inbound:[point(.91,1098.45),point(.91,t.z+1.48)],
        outbound:[point(-.91,t.z+1.48),point(-.91,1098.45)]};
      return {id:t.id,facilityId:t.facilityId,group:t.cove,groupCapacity:1,capacity:2,hours:t.hours,retainHost:false,
        gate:{route:t.route,pose:point(0,ROAD),radius:1.24,northOnly:true},
        slots:[{...slot,id:t.id+"/stand",pose:point(.12,t.z+.833),accepts:p=>!short(p)},
          {...slot,id:t.id+"/low",pose:point(.12,t.z+.77),accepts:short}]};
    });
  }
  function anchors(){
    return TYPES.map(t=>{
      const slot={yaw:Math.PI,mode:t.mode,seconds:t.id==="ferry-board"?18:21.5,
        inbound:t.inbound,outbound:t.outbound,covered:true};
      return {id:"river-duty-"+t.id,facilityId:PREFIX+"/"+t.id+"/counter",group:"river-duty-"+t.id,
        groupCapacity:1,capacity:2,hours:t.hours,gate:{route:t.route,pose:t.gate,radius:1.24,northOnly:true},
        slots:[{...slot,id:"river-duty/"+t.id+"/worker",pose:t.pose,accepts:p=>!short(p)},
          {...slot,id:"river-duty/"+t.id+"/low",pose:t.lowPose,accepts:short}]};
    }).concat(windowAnchors());
  }
  const rackForHeight=h=>h<1.45?0:h<1.86?1:2;
  const wave=(clock,centre,width)=>{
    const p=Math.max(0,1-Math.abs(clock-centre)/width);
    return p*p*(3-2*p);
  };
  function decorateWindow(trip,pose,profile){
    const t=WINDOWS.find(t=>t.id===trip.anchor.id);
    if(!t)return false;
    const elapsed=trip.seconds,h=profile.height||1.77,s=h/1.77,
      gathering=t.kind==="order",tap=gathering?Math.max(wave(elapsed,2.84,.88),wave(elapsed,6.07,.78)):wave(elapsed,3.3,1.61);
    // The two signals are deliberately outside the existing glass and
    // rails: point once to request pickup, or raise both hands to register
    // a return before stepping back. Neither reaches inside the cabinet.
    const tier=rackForHeight(h),datum=[t.x-.031,1.17+tier*.24,t.z+.401],
      home=gathering?[.26*s,1.015*s,.23*s]:[.184*s,1.021*s,.325*s],
      touch=[pose.x-datum[0],datum[1]-pose.y,pose.z-datum[2]-.158*s],
      base=gathering?[-.25*s,1.04*s,.249*s]:[-.18*s,1.021*s,.341*s];
    const release=!gathering&&elapsed>3.3?Math.min(1,(elapsed-3.3)/1.61):0;
    // Both hands need room for the rendered fingers, at rest as well
    // as at the point. The supporting palm lifts without entering the rail.
    const front=Math.max(.03,pose.z-(t.z+.392)-.207*s),
      backHand=gathering?base:[base[0]+tap*.039,base[1]+tap*(touch[1]-base[1])*.46,base[2]+tap*.154],
      workHand=home.map((v,i)=>v+(touch[i]-v)*tap-(i===1?.354*release:0)*(1-tap));
    pose.handTargets=[backHand,workHand].map(hand=>[hand[0],hand[1],Math.min(hand[2],front)]);
    pose.lookYaw=gathering?-.11+.083*Math.sin(elapsed*2.35):.04;
    pose.lookPitch=.045+tap*.19;
    return true;
  }
  function decorate(trip,pose,profile){
    if(trip?.phase!=="dwell")return false;
    if(trip.anchor.id.startsWith("river-window-"))return decorateWindow(trip,pose,profile);
    if(!trip.slot.id.startsWith("river-duty/"))return false;
    const ferry=trip.anchor.id==="river-duty-ferry-board",scale=(profile.height||1.77)/1.77,
      cycle=(trip.seconds%(ferry?3.2:4.5))/(ferry?3.2:4.5),
      press=Math.max(0,1-Math.abs(cycle-.43)/.17),
      fingers=Math.sin(trip.seconds*(ferry?4.9:7.7))*.035;
    // The original skeleton stays standing. One visitor reaches for the
    // rubber stamp; the other traces rows on the scorecard with a finger.
    const hands=ferry?[[-.294,1.115-.115*press,.36+.26*press],[.267,.995,.43+fingers]]:
      [[-.247,1.092,.365],[.16+fingers*2,.99+.038*press,.51+.083*press]];
    pose.handTargets=hands.map(hand=>hand.map(x=>x*scale));
    if(trip.slot.id.endsWith("/low")){
      const t=TYPES[ferry?0:1], [x,y,z]=t.lowTouch,
        xLocal=pose.x-x,zLocal=pose.z-z,yLocal=y-pose.y,
        align=press*.92+.08;
      // Shorter visitors approach the pull-out tray and touch its own
      // contact surface. This does not enlarge the group reservation.
      pose.handTargets[ferry?0:1]=[xLocal+fingers*(ferry?.18:.43),
        yLocal+(1-align)*.112,zLocal-(1-align)*.092];
    }
    pose.lookYaw=ferry?-.11:.11;
    return true;
  }
  function author(b){
    const ink=[.11,.17,.16],steel=[.31,.37,.35],cream=[.793,.758,.568],gold=[.88,.67,.28],slat=[.36,.28,.21],
      paint={material:24,solid:false},brass={material:26,wx:.33,wy:.25},metal={material:21};
    for(const t of TYPES){
      const items=[];
      b.site(t.id,"滨江 · "+t.name,t.x,t.z,"旧绿道旁分开进出的雨棚，原路居民在实台边短暂停留再回来。",()=>{
        const stamp=t.id==="ferry-board",accent=t.accent;
        const part=(id,x,y,z,w,h,d,color,m=metal)=>b.part(id,x,Y+y,z,w,h,d,color,m);
        const rod=(id,a,c,w,col=steel)=>b.beam(id,[a[0],Y+a[1],a[2]],[c[0],Y+c[1],c[2]],w,col,metal);
        const register=(id,fixture,x,h,z,fn)=>{
          const start=b.objects.length;fn();
          items.push({id:PREFIX+"/"+t.id+"/"+id,kind:"street-prop",fixture,x:t.x+x,y:Y+h,z:t.z+z,
            groundY:Y,render:"native-webgl2-instanced",instanceRefs:b.objects.slice(start).map(q=>q.id)});
        };
        register("canopy","small-rain-cover",0,2.53,0,()=>{
          for(let i of [-1,1])for(let j of [-1,1]){
            const x=i*1.674,z=j*1.302,id="rain-foot-"+i+"-"+j;
            part(id,x,.077,z,.196,.157,.203,ink);
            part("leg-"+id,x,1.276,z,.096,2.555,.096,steel);
            rod("knee-"+id,[x,2.12,z],[x-i*.357,2.472,z],.071);
          }
          for(let j=0;j<9;j++)part("roof-stripe-"+j,(j-4)*.419,2.583,0,.421,.132,3.57,j%2?cream:accent,
            {material:22,pitch:.026});
          for(const i of [-1,1]){
            part("gutter-"+i,0,2.508,i*1.775,3.88,.166,.091,ink);
            part("wind-edge-"+i,i*1.882,2.577,0,.083,.146,3.574,ink);
          }
          part("crest",0,2.244,1.594,1.31,.309,.13,accent);
          b.text("crest-text",0,Y+2.252,1.675,t.mark,cream,.13,{material:26,solid:false});
          rod("crest-hang-1",[-.43,2.382,1.593],[-.43,2.584,1.59],.057);
          rod("crest-hang-2",[.43,2.382,1.593],[.43,2.584,1.59],.057);
        });
        register("writer","river-task-counter",0,.91,-.79,()=>{
          for(const x of [-.73,.73]){
            part("counter-shoe-"+x,x,.047,-.794,.222,.094,.463,ink);
            part("counter-leg-"+x,x,.469,-.794,.121,.889,.128,steel);
          }
          part("counter-apron",0,.66,-.961,1.51,.21,.11,accent);
          part("counter",0,.925,-.79,1.728,.125,.57,cream,brass);
          part("counter-back",0,.992,-1.06,1.64,.091,.067,slat);
          for(const d of [-1,1])rod("writing-wing-"+d,[d*.60,.788,-.705],[d*.60,.904,-.117],.081);
          part("writing-ledge",-.02,.944,-.269,1.46,.088,.65,cream,brass);
          // A separate reachable tray, borne by the east desk leg; the
          // south end stops before the common standing/walking space.
          rod("pullout-brace", [.73,.378,-.794],[.54,.601,-.205],.089);
          rod("pullout-arm", [.73,.634,-.794],[.73,.634,-.138],.085);
          part("pullout-rail",.287,.624,-.207,.49,.092,.135,steel);
          part("low-ledge",.355,.625,-.157,.755,.095,.436,cream,brass);
          if(stamp){
            part("low-stamp-pad",.455,.678,-.025,.161,.026,.115,accent);
            part("low-ink-dish",.191,.681,-.138,.167,.031,.141,ink);
            part("low-ticket",.287,.680,-.016,.132,.012,.165,gold,brass);
          }else{
            part("low-score",.245,.679,-.032,.36,.017,.17,gold,brass);
            for(let k=0;k<3;k++)part("low-score-line-"+k,.245,.690,-.073+k*.037,.27,.009,.009,slat,paint);
            part("low-marking-pencil",.46,.681,-.154,.037,.023,.218,accent,{material:26,yaw:.29});
          }
          if(stamp){
            part("ticket-tray",-.45,1.012,-.158,.545,.054,.327,ink);
            for(let j=0;j<4;j++)part("ticket-corner-"+j,-.57+j*.064,1.050+j*.012,-.158,.143,.016,.246,j%2?gold:cream,brass);
            part("stamp-base",.42,1.016,-.158,.161,.057,.155,accent);
            part("stamp-stem",.42,1.099,-.158,.054,.122,.054,ink);
            part("stamp-dial",.42,1.178,-.158,.137,.064,.137,steel);
          }else{
            part("slate",-.145,1.03,-.275,.74,.09,.478,gold,brass);
            for(let j=-2;j<=2;j++){
              part("file-"+j,-.145+j*.105,1.079,-.275,.011,.013,.402,slat,paint);
              part("rank-"+j,-.145,1.079,-.275+j*.075,.55,.013,.010,slat,paint);
            }
            for(const [i,j,d] of [[-2,1,1],[-1,1,0],[0,0,1],[1,1,0],[2,-1,1],[1,0,0]]){
              b.cylinder("record-stone-"+i+"-"+j,-.145+i*.105,Y+1.102,-.275+j*.075,.032,.033,.032,d?cream:ink,metal);
            }
            part("pencil",.467,1.016,-.208,.026,.032,.264,accent,{material:26,yaw:.3});
          }
        });
        register("light","river-reading-light",-.77,1.998,-1.103,()=>{
          rod("light-post",[-.77,.989,-1.029],[-.77,1.897,-1.029],.059);
          rod("light-head",[-.77,1.897,-1.029],[-.77,1.956,-.814],.064);
          part("light-brim",-.77,1.981,-.794,.343,.107,.269,ink);
          part("light-wick",-.77,1.907,-.794,.238,.075,.189,gold,
            {material:6,emission:3.1,parameter:8.5,solid:false});
        });
        for(let i of [-1,1])part("stand-mark-"+i,.11*i,.003,.575,.114,.008,.287,accent,paint);
      },{kind:"micro-lot",bounds:t.bounds,streetObjects:items});
    }
  }
  return Object.freeze({PREFIX,Y,ROAD,TYPES,WINDOWS,anchors,decorate,rackForHeight,author});
});
