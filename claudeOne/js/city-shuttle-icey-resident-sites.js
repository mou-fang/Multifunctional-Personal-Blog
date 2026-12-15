/* Clip Alley uses one surveyed footprint for building authoring, walks and the map. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-icey-resident-frontages"):root.CityShuttleIceyResidentFrontages);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyResidentSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Frontages){
  "use strict";
  var ID="icey-cut-lanes",X=-340,Z=-1035.7,FLOOR=.427,HIGH=3.31;
  var DISTRICT=Object.freeze({id:ID,name:"艾希城 · 错帧里",bounds:Object.freeze([-391.8,-313.5,-1039.1,-981.4])});
  var SPAWN=Object.freeze({id:ID,name:DISTRICT.name+" · 广场后巷",x:-379.15,y:FLOOR,z:-1027.04});
  var BOOTH={id:ID+"-repair-room",x:X+21.22,z:Z+16.72,yaw:-Math.PI*.5,floor:FLOOR};
  var REPAIRER={...Frontages.points(BOOTH).repairer,id:ID+"-repairer",profile:21,mode:"vendor"};
  var HOST={id:ID+"-keeper",name:"邵蓝",x:X+15.60,y:FLOOR,z:Z+16.69,yaw:-Math.PI*.5};
  var PANEL={id:ID+"-switch",x:X+13.73,y:1.54,z:Z+45.72,yaw:-Math.PI*.5,
    zone:{x:X+13.45,y:1.54,z:Z+45.72}};
  var LIGHTS=[19.25,23.55,28.82,38.21].map(function(z){return {x:X+10.395,y:2.32,z:Z+z,yaw:Math.PI*.5,forward:-1};});
  var ERRAND=Object.freeze({id:ID+"-mail",HOST:HOST,PANEL:PANEL,LIGHTS:LIGHTS});
  var INK=[.047,.082,.135],NAVY=[.095,.172,.295],COBALT=[.17,.345,.63],ICE=[.37,.68,.99],BONE=[.75,.83,.91],WHITE=[.891,.946,.997];
  var PAVING={material:24,wx:.84,wy:.70}, METAL={material:21,wx:.4,wy:.30}, TILE={material:22,wx:.22,wy:.104};
  var ART={material:21,solid:false}, LIT={material:6,emission:.51,solid:false}, WINDOW={material:1,solid:false};
  var ARCH=[-3.75,12.34],GATE=8.70,CROSS=16.17,SPAN=33.57;
  var UP={x1:-15.45,x2:-6.06,z:SPAN,w:2.42};
  var DOWN={x:14.64,z1:35.15,z2:44.20,w:2.38};
  var BLOCKS=[
    {id:"01",name:"折页楼",x1:-24.9,x2:-6.19,z1:1.42,z2:6.65,floors:5,tint:COBALT,mark:"shards"},
    {id:"02",name:"回线楼",x1:-24.72,x2:-6.15,z1:10.85,z2:29.85,floors:8,tint:BONE,mark:"loop"},
    {id:"03",name:"护壳楼",x1:-24.83,x2:-6.23,z1:37.02,z2:51.13,floors:6,tint:NAVY,mark:"mask"},
    {id:"04",name:"白纱楼",x1:-1.39,x2:10.3,z1:1.42,z2:13.72,floors:7,tint:BONE,mark:"loop"},
    {id:"05",name:"剪影楼",x1:-1.42,x2:10.28,z1:18.14,z2:30.58,floors:6,tint:COBALT,mark:"mask"},
    {id:"06",name:"投递楼",x1:-1.58,x2:10.29,z1:37.07,z2:51.54,floors:7,tint:BONE,mark:"shards"},
    {id:"07",name:"留白楼",x1:15.78,x2:25.52,z1:1.72,z2:12.43,floors:5,tint:NAVY,mark:"mask"},
    {id:"08",name:"译码楼",x1:17.88,x2:25.43,z1:21.42,z2:35.70,floors:6,tint:BONE,mark:"shards"},
    {id:"09",name:"翻面楼",x1:17.02,x2:25.56,z1:40.16,z2:51.22,floors:4,tint:COBALT,mark:"loop"}
  ];

  function p(x,z,y){return [X+x,y??FLOOR,Z+z];}
  var NORTH=[p(ARCH[0],-3.4,.41),p(ARCH[0],-1.4),p(ARCH[0],25.3),p(ARCH[0],52.9)];
  var WEST=[p(-51.0,GATE),p(-46.8,GATE),p(ARCH[0],GATE)];
  var EAST=[p(ARCH[0],CROSS),p(ARCH[1],CROSS),p(ARCH[1],52.9),p(ARCH[0],52.9)];
  // Centre the walking grade on each tread. A riser is at the start of the ascent and end of the descent.
  // Keep each rise below the ground clearance of the shortest walking profile.
  var TREADS=Math.ceil((HIGH-FLOOR)/.125),westHalf=(UP.x2-UP.x1)/(2*TREADS),eastHalf=(DOWN.z2-DOWN.z1)/(2*TREADS);
  var UPPER=[p(-21.8,SPAN),p(UP.x1-westHalf,SPAN),p(UP.x2-westHalf,SPAN,HIGH),p(DOWN.x,SPAN,HIGH),
    p(DOWN.x,DOWN.z1+eastHalf,HIGH),p(DOWN.x,DOWN.z2+eastHalf),p(DOWN.x,47.0),p(ARCH[1],48.65)];
  function walk(id,name,points,width,n,phase){
    return {id:ID+"-"+id,name:name,type:"walk",width:width,points:points,people:n,phase:phase,
      speed:1.08,laneOffset:.40,corridor:.69,spread:.49,appendRoster:true};
  }
  var WALKS=Object.freeze([
    walk("north","科创生活横街入口",NORTH,3.3,7,.76),
    walk("west","街演广场后巷",WEST,3.3,6,.24),
    walk("east","修理铺和投递巷",EAST,3.6,7,.47),
    {...walk("upper","二楼剪影连桥",UPPER,2.30,5,.62),corridor:.53,followTreads:true}
  ]);
  var MAP_ROUTES=Object.freeze(WALKS.slice(0,3).concat([
    {id:ID+"-stairs-west",type:"walk",width:UP.w,points:UPPER.slice(0,3)},
    {id:ID+"-bridge",type:"bridge",width:2.59,points:UPPER.slice(2,5)},
    {id:ID+"-stairs-east",type:"walk",width:DOWN.w,points:UPPER.slice(4)}
  ]));
  var MARKS=Object.freeze([{id:BOOTH.id,name:"街坊维修室 · 错帧里",...Frontages.points(BOOTH).entrance}]);

  function tint(c,f){return c.map(function(v){return Math.min(1,v*f);});}
  function floor(b,id,x1,x2,z1,z2,y,thickness,colour,material){
    b.part(id,(x1+x2)*.5,y-thickness*.5,(z1+z2)*.5,x2-x1,thickness,z2-z1,colour,material||PAVING);
  }
  function paving(b){
    floor(b,"yard-paving",-25.45,26.40,-2.40,54.2,FLOOR,.58,[.244,.326,.440]);
    floor(b,"plaza-connector",-48.12,-25.41,GATE-1.72,GATE+1.72,FLOOR,.58,[.275,.355,.465]);
    for(var z of [GATE-1.58,GATE+1.58]){
      b.part("plaza-drain-"+z,-36.95,FLOOR+.014,z,21.38,.029,.128,NAVY,ART);
      for(var i=0;i<8;i++)b.part("plaza-inlay-"+z+"-"+i,-46.2+i*2.72,FLOOR+.028,z,.63,.018,.072,ICE,LIT);
    }
    for(var x of ARCH){
      b.part("water-run-"+x,x+.89,FLOOR+.014,26.17,.114,.019,50.80,INK,ART);
      for(var i=0;i<19;i++){
        var z=1.65+i*2.72;
        b.part("joint-"+x+"-"+i,x-.23,FLOOR+.013,z,3.33,.016,.036,INK,ART);
        if(i%4===0)b.part("grid-"+x+"-"+i,x+.84,FLOOR+.021,z-.164,.25,.017,.415,WHITE,
          {material:24,wx:.045,wy:.18,solid:false});
      }
    }
    for(var i=0;i<10;i++){
      var x=-22.08+i*1.81;
      b.part("intersection-banding-"+i,x,FLOOR+.02,GATE+.75,.74,.025,.18,i%3?BONE:COBALT,ART);
    }
    b.part("north-facing-arrow-band",ARCH[0],FLOOR+.016,-.2,1.38,.012,2.83,NAVY,ART);
    faceArt(b,"north-chevron",ARCH[0],FLOOR+.022,-.07,0,1.30,.72,"loop",true);
  }
  function faceArt(b,id,x,y,z,yaw,width,height,mark,onGround){
    var shapes={
      loop:[
        [[[-1,-.70],[-.63,-.70],[.42,0],[-.63,.70],[-1,.70],[.03,0]],ICE],
        [[[.02,-.69],[.36,-.69],[.99,0],[.36,.69],[.02,.69],[.61,0]],WHITE]
      ],
      shards:[
        [[[-1,-.92],[-.73,.93],[-.19,.11]],ICE],
        [[[-.65,-.87],[.36,.82],[.23,-.60]],WHITE],
        [[[.25,-.72],[.90,.83],[.73,-.88]],BONE]
      ],
      mask:[
        [[[-.93,.84],[.93,.84],[.67,-.23],[.04,-.95],[-.66,-.23]],WHITE],
        [[[-.69,.19],[-.08,.21],[-.23,-.27]],NAVY],
        [[[.07,.21],[.69,.19],[.25,-.27]],COBALT],
        [[[-.06,-.36],[.12,-.64],[-.14,-.69]],ICE]
      ]
    };
    var offset=0;
    for(var [shape,color] of shapes[mark]){
      var vertices=shape.map(function(v){
        var a=v[0]*width*.5,h=v[1]*height*.5;
        return onGround?[x+a,y+offset,z+h]:[x+a*Math.cos(yaw)+offset*Math.sin(yaw),y+h,z-a*Math.sin(yaw)+offset*Math.cos(yaw)];
      });
      // The arrows have an inset tip, so subdivide the tail and tip separately.
      if(mark==="loop"){
        for(var [i,j,k] of [[0,1,5],[1,2,5],[2,3,5],[3,4,5]])b.triangle(id+"-"+offset+"-"+i,[vertices[i],vertices[j],vertices[k]],color,ART);
      }else for(var i=1;i<vertices.length-1;i++)b.triangle(id+"-"+offset+"-"+i,[vertices[0],vertices[i],vertices[i+1]],color,ART);
      offset+=.003;
    }
  }
  function face(q,edge){
    if(edge==="west")return [-Math.PI*.5,q.x1,(q.z1+q.z2)*.5,q.z2-q.z1];
    if(edge==="east")return [Math.PI*.5,q.x2,(q.z1+q.z2)*.5,q.z2-q.z1];
    if(edge==="south")return [0,(q.x1+q.x2)*.5,q.z2,q.x2-q.x1];
    return [Math.PI,(q.x1+q.x2)*.5,q.z1,q.x2-q.x1];
  }
  function frontage(b,q,edge,height,first,last){
    var [yaw,x,z,width]=face(q,edge),sin=Math.sin(yaw),cos=Math.cos(yaw);
    var id=q.id+"-"+edge+(first?"-upper":""),count=Math.max(2,Math.floor(width/2.52)),pitch=width/count;
    function panel(label,u,y,depth,w,h,d,colour,options){
      b.part(id+"-"+label,x+cos*u+sin*depth,y,z-sin*u+cos*depth,w,h,d,colour,{...options,yaw:yaw});
    }
    if(first===0){
      panel("ground-enamel",0,FLOOR+1.43,.038,width-.08,2.78,.078,tint(q.tint,.52),TILE);
      panel("socle-skirt",0,FLOOR+.26,.105,width+.04,.52,.15,INK,METAL);
      var door=-width*.5+Math.min(1.24,pitch*.49);
      panel("door-frame",door,FLOOR+1.11,.103,1.62,2.26,.118,COBALT,METAL);
      panel("mail-entry",door,FLOOR+1.10,.179,1.35,2.11,.037,INK,METAL);
      panel("rolled-sill",door,FLOOR+.046,.22,1.55,.09,.36,WHITE,PAVING);
      panel("pull",door+.44,FLOOR+1.11,.21,.057,.246,.035,BONE,METAL);
      panel("address",door,FLOOR+2.31,.112,.96,.24,.055,NAVY,METAL);
      var signX=x+door*cos+.147*sin,signZ=z-door*sin+.147*cos;
      b.text(id+"-number",q.id,signX,FLOOR+2.32,signZ,WHITE,.129,{yaw:yaw});

      if(width>8&&(edge==="west"||edge==="north"||edge==="east")){
        var muralU=width*.24,muralX=x+muralU*cos+.085*sin,muralZ=z-muralU*sin+.085*cos;
        panel("mural-panel",muralU,FLOOR+1.62,.076,Math.min(5.2,width*.38),1.90,.052,NAVY,METAL);
        faceArt(b,id+"-paint",muralX+.043*sin,FLOOR+1.62,muralZ+.043*cos,yaw,Math.min(4.55,width*.34),1.64,q.mark);
      }
    }
    for(var row=first;row<last;row++){
      var y=FLOOR+3.76+row*2.48;
      panel("ledge-"+row,0,y-.84,.235,width+.18,.15,.48,row%3===0?COBALT:BONE,METAL);
      if(row%2===0&&width>9)panel("shadow-channel-"+row,0,y+.91,.06,width-.1,.15,.146,INK,METAL);
      for(var col=0;col<count;col++){
        var u=(col+.50)*pitch-width*.5;
        if(row===q.floors-1&&col===count-1&&edge==="north")continue;
        var bay=row+"-"+col,w=Math.min(1.62,pitch*.70), lit=(col*7+row*3+Number(q.id)+edge.length)%11<3;
        panel("case-"+bay,u,y,.091,w+.18,1.46,.14,col%3?NAVY:COBALT,METAL);
        panel("pane-"+bay,u,y,.186,w,1.25,.037,lit?ICE:[.158,.301,.50],{...WINDOW,emission:lit?.48:.034});
        panel("rail-"+bay,u+.16,y,.217,.043,1.27,.043,BONE,ART);
        panel("blind-"+bay,u+.36,y+.14,.218,Math.min(.45,w*.33),1.01,.036,lit?WHITE:INK,ART);
        if((row+col*2)%5===1&&edge!=="south"){
          panel("metal-basket-"+bay,u,y-.56,.453,w+.16,.64,.56,NAVY,METAL);
          panel("basket-grille-"+bay,u,y-.48,.746,w+.17,.39,.037,BONE,{material:10,wx:.22,wy:.14,solid:false});
          panel("filter-box-"+bay,u-.34,y-.47,.70,.43,.35,.20,COBALT,METAL);
        }
        if((row+col*3)%8===2&&(edge==="east"||edge==="west")){
          panel("clothesline-"+bay,u,y+.52,.46,.94,.023,.035,WHITE,ART);
          panel("hanging-shirt-"+bay,u-.16,y+.22,.58,.31,.56,.04,col%2?WHITE:ICE,{...ART,material:13,roll:.058});
        }
      }
    }
    panel("roof-edge",0,height+.22,.024,width+.15,.45,.152,q.tint,METAL);
    if(first===0&&(edge==="east"||edge==="west")){
      var drain=-width*.5+.28;
      panel("drain-downpipe",drain,height*.51,.225,.091,height-.9,.10,INK,METAL);
      for(var y=2.76;y<height;y+=3.43)panel("drain-clamp-"+y,drain,y,.239,.23,.065,.18,BONE,ART);
    }
  }
  function housing(b,q){
    var w=q.x2-q.x1,d=q.z2-q.z1,x=(q.x1+q.x2)*.5,z=(q.z1+q.z2)*.5;
    var top=FLOOR+4.78+(q.floors-1)*2.48;
    var split=({"02":5,"05":4,"06":5,"08":4})[q.id]||q.floors;
    var shoulder=FLOOR+4.78+(split-1)*2.48,edges=["west","east","south","north"];
    b.part("building-"+q.id,x,(shoulder+FLOOR)*.5,z,w,shoulder-FLOOR,d,q.tint,TILE);
    for(var edge of edges)frontage(b,q,edge,shoulder,0,split);
    if(split<q.floors){
      var upper={...q,x1:q.x1+1.6,x2:q.x2-.72,z1:q.z1+1.24,z2:q.z2-.93,tint:tint(q.tint,.86)};
      var uw=upper.x2-upper.x1,ud=upper.z2-upper.z1;
      b.part("setback-"+q.id,(upper.x1+upper.x2)*.5,(top+shoulder)*.5,(upper.z1+upper.z2)*.5,uw,top-shoulder,ud,upper.tint,TILE);
      for(var edge of edges)frontage(b,upper,edge,top,split,q.floors);
      floor(b,q.id+"-terrace-cap",q.x1-.06,q.x2+.06,q.z1-.07,q.z2+.07,shoulder+.12,.15,NAVY,METAL);
      w=uw;d=ud;x=(upper.x1+upper.x2)*.5;z=(upper.z1+upper.z2)*.5;
    }
    b.part(q.id+"-roof-weathercap",x,top+.095,z,w+.26,.19,d+.24,INK,METAL);
    b.part(q.id+"-lift-overrun",x-w*.205,top+.69,z+d*.16,Math.min(w*.34,4.85),1.24,Math.min(4.31,d*.61),tint(q.tint,.73),TILE);
    b.part(q.id+"-shed-roof",x-w*.205,top+1.40,z+d*.16,Math.min(w*.34,4.85)+.22,.13,Math.min(4.31,d*.61)+.24,NAVY,{...METAL,roll:.08});
    for(var k=0;k<3;k++){
      var a=x+w*.24,c=z+(k-1)*Math.min(d*.23,2.5);
      b.part(q.id+"-fan-cage-"+k,a,top+.32,c,1.20,.51,.86,NAVY,METAL);
      b.cylinder(q.id+"-exhaust-"+k,a,top+.628,c,.292,.11,.292,BONE,METAL);
    }
    b.beam(q.id+"-aerial",[x+w*.35,top+.14,z+d*.29],[x+w*.35+.10,top+1.67,z+d*.29],.047,ICE,METAL);
  }
  function rail(b,id,a,c){
    var dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/1.68));
    for(var i=0;i<=n;i++){
      var t=i/n;
      b.part(id+"-post-"+i,a[0]+dx*t,a[1]+dy*t+.515,a[2]+dz*t,.075,1.02,.071,NAVY,METAL);
    }
    for(var h of [.32,.72,1.055])b.beam(id+"-rail-"+h,[a[0],a[1]+h,a[2]],[c[0],c[1]+h,c[2]],h===1.055?.084:.043,h===1.055?BONE:COBALT,METAL);
  }
  function elevated(b){
    var n=TREADS;
    for(var i=0;i<n;i++){
      var d=(UP.x2-UP.x1)/n,a=UP.x1+i*d,y=FLOOR+(HIGH-FLOOR)*(i+1)/n;
      floor(b,"west-step-"+i,a,a+d+.006,SPAN-UP.w*.5,SPAN+UP.w*.5,y,.31,i%3?BONE:COBALT);
      d=(DOWN.z2-DOWN.z1)/n;
      var z=DOWN.z1+i*d,y=HIGH-(HIGH-FLOOR)*i/n;
      floor(b,"east-step-"+i,DOWN.x-DOWN.w*.5,DOWN.x+DOWN.w*.5,z,z+d+.006,y,.31,i%3?BONE:COBALT);
    }
    for(var side of [-1,1]){
      var z=SPAN+side*UP.w*.5,x=DOWN.x+side*DOWN.w*.5;
      rail(b,"west-stair-"+side,[UP.x1,FLOOR,z],[UP.x2,HIGH,z]);
      rail(b,"east-stair-"+side,[x,HIGH,DOWN.z1],[x,FLOOR,DOWN.z2]);
    }
    floor(b,"bridge-practical-deck",UP.x2-.013,DOWN.x+DOWN.w*.52,SPAN-1.29,DOWN.z1+.025,HIGH,.33,NAVY);
    rail(b,"bridge-north",[UP.x2,HIGH,SPAN-1.285],[DOWN.x+DOWN.w*.52,HIGH,SPAN-1.285]);
    rail(b,"bridge-south",[UP.x2,HIGH,DOWN.z1],[DOWN.x-DOWN.w*.51,HIGH,DOWN.z1]);
    rail(b,"bridge-end",[DOWN.x+DOWN.w*.52,HIGH,SPAN-1.285],[DOWN.x+DOWN.w*.52,HIGH,DOWN.z1]);
    for(var x of [-6.04,-1.35,10.49,16.03]){
      for(var z of [SPAN-1.17,SPAN+1.22])b.part("pier-"+x+"-"+z,x,(HIGH+FLOOR)*.5,z,.20,HIGH-FLOOR,.21,INK,METAL);
    }
    for(var i=0;i<12;i++){
      var x=UP.x2+.88+i*1.69;
      b.beam("bridge-crossbar-"+i,[x,HIGH-.36,SPAN-1.26],[x,HIGH-.36,SPAN+1.32],.11,COBALT,METAL);
      b.part("underside-guide-"+i,x,HIGH-.433,SPAN-1.1,1.20,.061,.062,ICE,LIT);
      b.part("rail-fret-"+i,x,HIGH+.45,SPAN-1.274,.71,.55,.055,i%2?COBALT:BONE,{...ART,roll:i%2?.39:-.39});
    }
    b.part("bridge-fascia",3.64,HIGH-.103,SPAN-1.342,8.11,.32,.079,INK,METAL);
    b.text("bridge-title","MANUAL ROUTE / 02",3.64,HIGH-.07,SPAN-1.40,ICE,.204,{yaw:Math.PI});
  }
  function fixtures(b){
    var height=4.19;
    for(var z of [GATE,21.21,47.24]){
      var x=-6.05;
      b.part("wire-eye-"+z,x,height,z,.18,.17,.19,ICE,METAL);
      for(var [i,a] of [[0,x],[1,x+1.24],[2,x+2.48],[3,x+3.72]]){
        var h=height-.22*Math.sin(i*Math.PI/4);
        b.beam("utility-cable-"+z+"-"+i,[a,h,z],[a+1.24,height-.22*Math.sin((i+1)*Math.PI/4),z-.05*i],.034,INK,{solid:false});
      }
    }
    for(var [i,x,z] of [[0,-22.91,GATE+1.71],[1,-5.43,15.3],[2,10.89,27.71],[3,10.97,47.8],[4,-23.8,52.97]]){
      b.part("wall-lamp-"+i,x,2.78,z,.25,.12,.38,ICE,LIT);
      b.light("lamp-pool-"+i,x,2.70,z,ICE,6.2,{emission:.61});
    }
    b.part("plaza-entry-keystone",-29.2,3.28,GATE,1.20,.41,3.36,INK,METAL);
    b.text("plaza-entry-lettering","CLIP ALLEY",-29.82,3.32,GATE,WHITE,.189,{yaw:-Math.PI*.5});
    for(var x of [-6.0,-1.44]){
      b.part("north-entry-post-"+x,x,2.36,.43,.18,3.88,.24,INK,METAL);
      b.part("north-motion-strip-"+x,x,2.22,.29,.055,2.63,.043,ICE,LIT);
    }
    b.part("north-headboard",ARCH[0],3.98,.43,4.68,.57,.24,NAVY,METAL);
    b.text("north-name","ICEY / BLOCK 02",ARCH[0],3.99,.279,WHITE,.204,{yaw:Math.PI});
    b.part("letterbox-support",14.00,1.11,PANEL.z-Z,.19,1.38,.44,NAVY,METAL);
    for(var i=0;i<4;i++){
      var x=-4.67-i*.63;
      b.part("worn-bin-"+i,x,FLOOR+.538,53.7,.55,.95,.54,i%2?COBALT:NAVY,{...METAL,roll:i%2?.036:0});
      b.part("bin-handle-"+i,x,FLOOR+1.027,53.7,.31,.082,.069,BONE,METAL);
    }
  }
  function author(b){
    b.site(ID,DISTRICT.name,X,Z,"九栋贴邻的住楼、两条接入街头的巷子和一座可以走的二层连桥。",function(){
      paving(b);
      for(var q of BLOCKS)housing(b,q);
      elevated(b);
      fixtures(b);
    },{kind:"neighborhood",district:ID,bounds:DISTRICT.bounds});
    Frontages.booth(b,BOOTH);
  }
  return Object.freeze({ID:ID,DISTRICT:DISTRICT,SPAWN:SPAWN,ERRAND:ERRAND,REPAIRER:REPAIRER,WALKS:WALKS,MAP_ROUTES:MAP_ROUTES,MARKS:MARKS,author:author});
});
