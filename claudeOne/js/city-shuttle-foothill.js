/* Streets and occupied terraces in the cut at the eastern foot of Qing Cape. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-westland.js"):root.CityShuttleWestland);
  if(node)module.exports=api;
  if(root)root.CityShuttleFoothill=api;
})(typeof window!=="undefined"?window:globalThis,function(Westland){
  "use strict";
  var ID="qing-cape-foothill",NAME="青岬坡脚里",site=Westland.FOOTHILL;
  var [lower,middle,upper]=site.shelves;
  var BOUNDS=[-2696,-2624,-1096,-937];
  var STONE={material:23,detail:1,wx:.85,wy:.46},CONCRETE={material:23,detail:0,wx:1.52,wy:1.02};
  var PAVING={material:24,wx:.73,wy:.49},TARMAC={material:11,wx:2.4,wy:.81};
  var WOOD={material:26,wx:.37,wy:.66},METAL={material:21,wx:.29,wy:.62};
  var SLATE=[.257,.315,.308],CEMENT=[.546,.552,.483],STONE_GREY=[.432,.428,.376],MORTAR=[.602,.577,.501];
  var BRASS=[.569,.447,.274],JADE=[.289,.415,.367],CREAM=[.737,.699,.588],RUST=[.516,.334,.245];

  function box(b,id,x0,x1,y0,y1,z0,z1,tint,finish){
    b.part(id,(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,x1-x0,y1-y0,z1-z0,tint,finish);
  }
  function face(b,id,a,c,d,tint,finish){
    var normal=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
    b.triangle(id,normal>0?[a,c,d]:[a,d,c],tint,finish);
  }
  function strip(b,id,points,width,tint,finish){
    var edges=points.map(function(p,i){
      var a=points[Math.max(0,i-1)],c=points[Math.min(points.length-1,i+1)];
      var dx=c[0]-a[0],dz=c[2]-a[2],scale=width*.5/Math.hypot(dx,dz);
      return [[p[0]-dz*scale,p[1],p[2]+dx*scale],[p[0]+dz*scale,p[1],p[2]-dx*scale]];
    });
    for(var i=1;i<edges.length;i++){
      var [a,b0]=edges[i-1],[c,d]=edges[i];
      face(b,id+"-deck-a-"+i,a,c,b0,tint,finish);
      face(b,id+"-deck-b-"+i,b0,c,d,tint,finish);
      for(var side of [0,1]){
        var p=edges[i-1][side],q=edges[i][side];
        var f=[p[0],Math.min(p[1]-.23,Westland.heightAt(p[0],p[2])-.20),p[2]];
        var g=[q[0],Math.min(q[1]-.23,Westland.heightAt(q[0],q[2])-.20),q[2]];
        b.triangle(id+"-plinth-a-"+i+"-"+side,[p,q,f],STONE_GREY,STONE);
        b.triangle(id+"-plinth-b-"+i+"-"+side,[f,q,g],STONE_GREY,STONE);
      }
    }
  }
  function retainingWall(b,id,x,north,south,top,bottom){
    box(b,id+"-core",x-.45,x-.06,bottom,top-.11,north,south,[.385,.392,.341],CONCRETE);
    for(var y=top-.18,course=0;y>bottom+.12;y-=.42,course++){
      var shift=course%2?.82:0;
      for(var z=north-shift,block=0;z<south;z+=1.86,block++){
        var a=Math.max(north,z)+.019,c=Math.min(south,z+1.86)-.018;
        if(c-a<.045)continue;
        var tone=.85+(.5+.5*Math.sin(course*4.2+block*5.68))*.27;
        box(b,id+"-masonry-"+course+"-"+block,x-.11,x+.02,Math.max(bottom,y-.378),y,a,c,
          STONE_GREY.map(function(v){return v*tone;}),STONE);
      }
    }
    box(b,id+"-cap",x-.47,x+.08,top-.12,top+.057,north,south,MORTAR,CONCRETE);
    for(var z=north+4.18,i=0;z<south-1;z+=9.68,i++){
      var y=top-.8;
      b.cylinder(id+"-drain-mouth-"+i,x+.046,y,z,.078,.11,.078,[.213,.241,.211],
        {pitch:Math.PI*.5,yaw:Math.PI*.5,material:21});
    }
  }
  function parapet(b,id,x,y,north,south){
    box(b,id+"-kerb",x-.16,x+.13,y,y+.18,north,south,STONE_GREY,STONE);
    b.beam(id+"-handrail",[x,y+.98,north],[x,y+.98,south],.068,SLATE,METAL);
    b.beam(id+"-lower-rail",[x,y+.53,north],[x,y+.53,south],.046,SLATE,METAL);
    for(var z=north+.08,i=0;z<south;z+=2.65,i++)b.beam(id+"-post-"+i,[x,y+.16,z],[x,y+.99,z],.068,SLATE,METAL);
  }
  var SHOP_ROW=[
    {z:-1037,w:17.8,h:10.9,tint:[.644,.524,.408],trim:[.470,.341,.254],name:"REPAIR",style:"repair"},
    {z:-1005,w:21.6,h:13.5,tint:[.523,.607,.500],trim:[.333,.457,.373],name:"LAUNDRY",style:"laundry"},
    {z:-972,w:16.7,h:9.2,tint:[.606,.559,.468],trim:[.373,.408,.365],name:"MARKET",style:"produce"}
  ];
  var COURT_ROW=[
    {z:-1045,w:18.9,h:12.2,tint:[.687,.637,.509],trim:[.480,.516,.412],name:"PARCELS",style:"parcels"},
    {z:-1006,w:17.6,h:15.7,tint:[.565,.595,.559],trim:[.423,.473,.407],name:"32",style:"homes"},
    {z:-974,w:15.9,h:12.7,tint:[.624,.575,.474],trim:[.488,.380,.305],name:"36",style:"homes"}
  ];
  var RIDGE_ROW=[
    {z:-1044,w:19.6,h:16.1,tint:[.692,.641,.531],trim:[.455,.494,.446],name:"41",style:"homes"},
    {z:-1005,w:17.2,h:12.3,tint:[.520,.586,.538],trim:[.345,.416,.376],name:"TEA",style:"tea"},
    {z:-971,w:16.5,h:10.8,tint:[.676,.632,.531],trim:[.464,.365,.302],name:"49",style:"homes"}
  ];

  function serviceBay(b,id,x,y,z,style){
    box(b,id+"-recess-floor",x-4.5,x+.42,y-.06,y+.022,z-2.07,z+2.07,[.471,.459,.401],PAVING);
    b.part(id+"-power-bulkhead",x-1.88,y+2.83,z,.46,.09,1.36,CREAM,{material:6,emission:1.22,solid:false});
    if(style==="homes"){
      for(var i=0;i<6;i++){
        b.part(id+"-mailbox-"+i,x-2,y+.87+(i%3)*.26,z+1.62-Math.floor(i/3)*.32,.192,.19,.25,SLATE,METAL);
        b.part(id+"-mailbox-slot-"+i,x-1.895,y+.89+(i%3)*.26,z+1.62-Math.floor(i/3)*.32,.02,.018,.147,CEMENT,METAL);
      }
      b.part(id+"-shoe-bench",x-1.14,y+.42,z-1.34,1.58,.16,.42,BRASS,WOOD);
      return;
    }
    b.part(id+"-counter",x-3.32,y+.47,z,.69,.94,2.82,style==="produce"?JADE:BRASS,WOOD);
    b.part(id+"-worktop",x-3.28,y+.983,z,.86,.083,2.94,CREAM,WOOD);
    for(var i=0;i<3;i++){
      var offset=(i-1)*.83;
      if(style==="laundry"){
        b.part(id+"-washer-case-"+i,x-3.99,y+.45,z+offset,.62,.84,.72,CEMENT,CONCRETE);
        b.cylinder(id+"-washer-drum-"+i,x-3.65,y+.46,z+offset,.226,.08,.226,SLATE,{yaw:Math.PI*.5,pitch:Math.PI*.5,material:16,solid:false});
      }else{
        b.part(id+"-shelf-box-"+i,x-3.4,y+1.102,z+offset,.38,.157,.49,i%2?JADE:RUST,WOOD);
        b.part(id+"-box-label-"+i,x-3.198,y+1.121,z+offset,.025,.06,.13,CREAM,CONCRETE);
      }
    }
    box(b,id+"-rear-shelf",x-4.34,x-4.02,y+1.29,y+1.40,z-1.68,z+1.68,BRASS,WOOD);
    box(b,id+"-side-bench",x-2.55,x-1.09,y+.35,y+.51,z+1.37,z+1.82,CEMENT,CONCRETE);
  }
  function building(b,level,spec,index){
    var id=level.id+"-frontage-"+index;
    var {z,w,h,tint,trim,name,style}=spec,y=level.y;
    var x=level.x-3.88,back=level.west+.47,north=z-w*.5,south=z+w*.5,split=y+3.12,roof=y+h;
    box(b,id+"-back",back,back+.36,y,split,north,south,tint,CONCRETE);
    box(b,id+"-side-north",back,x,y,split,north,north+.28,tint,CONCRETE);
    box(b,id+"-side-south",back,x,y,split,south-.28,south,tint,CONCRETE);
    box(b,id+"-front-north",x-.30,x,y,split,north,z-2.03,tint,STONE);
    box(b,id+"-front-south",x-.30,x,y,split,z+2.03,south,tint,STONE);
    box(b,id+"-lintel",x-.31,x+.082,y+2.88,split,z-2.04,z+2.04,trim,CONCRETE);
    box(b,id+"-plinth-north",x-.14,x+.045,y,y+.52,north,z-2.08,trim,STONE);
    box(b,id+"-plinth-south",x-.14,x+.045,y,y+.52,z+2.08,south,trim,STONE);
    serviceBay(b,id,x,y,z,style);

    var wall={material:30,wx:3.2,wy:2.78,detail:.76,phase:.58,parameter:.28,mask:18+index*4,trim:trim};
    box(b,id+"-housing-upper",back,x-.21,split,roof,north,south,tint,wall);
    box(b,id+"-roof-slab",back-.13,x+.17,roof-.11,roof+.08,north-.25,south+.25,CEMENT,CONCRETE);
    box(b,id+"-roof-upstand",x-.092,x+.09,roof+.05,roof+.43,north-.21,south+.22,trim,STONE);
    box(b,id+"-roof-stair",back+.57,back+2.51,roof+.04,roof+2.13,z-1.40,z+.69,trim,CONCRETE);
    box(b,id+"-roof-stair-cover",back+.35,back+2.72,roof+1.99,roof+2.23,z-1.54,z+.90,CREAM,CONCRETE);
    b.cylinder(id+"-roof-water",x-1.87,roof+.65,z+w*.28,.67,1.09,.67,SLATE,{material:21});

    for(var floor=0;floor<Math.floor((h-3.14)/2.78);floor++){
      var fy=split+floor*2.78,run=Math.min(w*.66,8.4);
      box(b,id+"-floor-line-"+floor,x-.23,x+.125,fy+.035,fy+.187,north+.09,south-.09,trim,CONCRETE);
      if((floor+index)%2===0){
        box(b,id+"-balcony-floor-"+floor,x-.12,x+1.12,fy+.31,fy+.49,z-run*.5,z+run*.5,CREAM,CONCRETE);
        parapet(b,id+"-balcony-"+floor,x+1.055,fy+.47,z-run*.5+.06,z+run*.5-.06);
        for(var edge of [-1,1])b.beam(id+"-balcony-side-"+floor+"-"+edge,
          [x+.06,fy+1.45,z+edge*(run*.5-.07)],[x+1.055,fy+1.45,z+edge*(run*.5-.07)],.061,SLATE,METAL);
      }
    }
    box(b,id+"-sign-frame",x+.03,x+.21,y+2.58,y+3.04,z-2.86,z+2.86,trim,WOOD);
    b.text(id+"-sign",name,x+.233,y+2.814,z,CREAM,.295,{yaw:Math.PI*.5});
    if(style!=="homes"){
      box(b,id+"-awning",x+.02,x+1.43,y+3.209,y+3.36,z-3.10,z+3.10,style==="tea"?JADE:RUST,WOOD);
      b.beam(id+"-awning-trim",[x+1.42,y+3.239,z-3.09],[x+1.42,y+3.239,z+3.09],.123,CREAM,WOOD);
    }
    var spout=z+w*.39;
    b.beam(id+"-rainwater-pipe",[x+.19,y+.39,spout],[x+.19,roof-.1,spout],.092,SLATE,METAL);
    for(var i=0;i<3;i++){
      b.part(id+"-pipe-bracket-"+i,x+.091,y+1.48+i*2.97,spout,.236,.074,.18,CEMENT,METAL);
    }
  }

  function plaza(b,level,index){
    var {id,west,east,y,x}=level,n=site.north,s=site.south;
    box(b,id+"-slab",west,east,y-.335,y,n,s,CEMENT,CONCRETE);
    var base=index===0?-.93:site.shelves[index-1].y-.41;
    box(b,id+"-fill",west+.08,east-.38,base,y-.16,n+.09,s-.09,[.429,.407,.332],{material:7});
    box(b,id+"-chip-paving",x-2.49,x+2.49,y,y+.018,n,s,[.438,.440,.386],index===0?TARMAC:PAVING);
    // Continuous roof-water drain on the view side of the street.
    box(b,id+"-drain-rim",east-1.78,east-1.61,y+.005,y+.112,n+.5,s-.5,MORTAR,STONE);
    box(b,id+"-storm-channel",east-1.58,east-1.31,y+.011,y+.043,n+.5,s-.5,[.252,.281,.245],METAL);
    for(var z=n+3,i=0;z<s-2;z+=7.6,i++){
      box(b,id+"-channel-grate-"+i,east-1.61,east-1.28,y+.042,y+.101,z,z+.44,SLATE,METAL);
      for(var bar=0;bar<3;bar++)b.part(id+"-grate-stripe-"+i+"-"+bar,east-1.446,y+.108,z+.102+bar*.108,.26,.018,.039,CEMENT,METAL);
    }
    retainingWall(b,id+"-front-wall",east,n,s,y,base);
    parapet(b,id+"-view-edge",east-.22,y,n+.60,s-.60);
    for(var z of [-1055,-1022,-990,-957]){
      var tx=x+4.83;
      b.beam(id+"-lamp-post-"+z,[tx,y+.17,z],[tx,y+3.75,z],.125,SLATE,METAL);
      b.beam(id+"-lamp-arm-"+z,[tx,y+3.62,z],[tx-.74,y+3.62,z],.067,SLATE,METAL);
      b.part(id+"-lamp-lens-"+z,tx-.78,y+3.57,z,.41,.08,.22,CREAM,{material:6,emission:1.29,solid:false});
    }
    for(var i=0;i<2;i++){
      var z=-989.8-i*28.48,tx=x+4.43;
      box(b,id+"-bench-seat-"+i,tx-.30,tx+.32,y+.385,y+.49,z-1.11,z+1.11,index===2?BRASS:CREAM,WOOD);
      for(var leg of [-1,1])b.part(id+"-bench-leg-"+i+"-"+leg,tx,y+.21,z+leg*.78,.42,.42,.15,SLATE,METAL);
    }
  }

  function rampRails(b,id,a,c,width){
    var dx=c[0]-a[0],dz=c[2]-a[2],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
    for(var side of [-1,1]){
      var offset=(width*.5-.14)*side;
      var p=[a[0]+nx*offset,a[1],a[2]+nz*offset],q=[c[0]+nx*offset,c[1],c[2]+nz*offset];
      b.beam(id+"-ramp-rail-"+side,[p[0],p[1]+.97,p[2]],[q[0],q[1]+.97,q[2]],.063,SLATE,METAL);
      for(var i=1;i<Math.ceil(length/2.7);i++){
        var f=i/Math.ceil(length/2.7),v=p.map(function(value,k){return value+(q[k]-value)*f;});
        b.beam(id+"-ramp-post-"+side+"-"+i,v,[v[0],v[1]+.97,v[2]],.067,SLATE,METAL);
      }
    }
  }

  function switchback(b,id,points,width){
    for(var i=1;i<points.length;i++)strip(b,id+"-leg-"+i,points.slice(i-1,i+1),width,CEMENT,PAVING);
    for(var turn of [1,4]){
      var [x,y,z]=points[turn],half=width*.5;
      box(b,id+"-turn-pad-"+turn,x-half,x+half,y-.32,y,z-half,z+half,CEMENT,PAVING);
    }
    rampRails(b,id,points[2],points[3],width);
  }

  function create(junction){
    var first=[lower.x,lower.y,-947],southRamp=[first,[lower.x,lower.y,-942],
      [lower.x-2.56,lower.y,-942],[middle.x+2.56,middle.y,-942],[middle.x,middle.y,-942],[middle.x,middle.y,-951]];
    var northRamp=[[middle.x,middle.y,-1074.9],[middle.x,middle.y,-1083],
      [middle.x-2.56,middle.y,-1083],[upper.x+2.56,upper.y,-1083],[upper.x,upper.y,-1083],[upper.x,upper.y,-1074.9]];
    var access=[junction,[-2628.6,.59,-764.5],[-2628.0,.63,-805],[-2628.35,.76,-848],
      [-2630.85,.92,-886],[-2634.45,1.16,-925],[-2636.50,lower.y,-937],first];
    var shopLink=[first,[lower.x,lower.y,-955]];
    function walk(id,points,people,speed,profiles,extra){
      return Object.assign({id:ID+"-"+id,points:points,people:people,speed:speed,profiles:profiles,
        appendRoster:true,phase:.22,spread:.48,corridor:1.06},extra);
    }
    var walks=[walk("gateway",access.concat([shopLink[1]]),4,1.19,[3,5,17,19]),
      walk("cross-level",southRamp.concat(northRamp,[ [upper.x,upper.y,-952] ]),5,1.15,[12,18,6,17,7]),
      ...site.shelves.map(function(level,i){return walk(level.id+"-shops",[[level.x,level.y,-956],[level.x,level.y,-1070]],3,1.07,[i+3,i+12,i+17]);}),
      walk("parcel-stop",[[middle.x,middle.y,-1025],[middle.x-.12,middle.y,-1045],
        [middle.x-5.26,middle.y+.02,-1045]],1,1.13,[18],
        {phase:.62,spread:.35,corridor:.55,appearance:{bag:true,top:[.45,.523,.486]},visit:{mode:"collect",seconds:4.8}})];
    function passage(id,points){return {id:ID+"-"+id,site:"metro/"+ID,precise:true,
      points:points.map(function(p){return [p[0],p[1]+1.72,p[2]];})};}
    var passages=[passage("gateway",access.concat([shopLink[1]])),passage("south-cut-ramp",southRamp),passage("north-cut-ramp",northRamp),
      ...site.shelves.map(function(level){return passage(level.id+"-lane",[[level.x,level.y,-956],[level.x,level.y,-1070]]);}),
      passage("parcel-recess",[[middle.x,middle.y,-1045],[middle.x-5.31,middle.y+.02,-1045]])];
    function spawn(id,title,x,y,z,yaw,pitch){return {id:ID+"-"+id,name:NAME+" · "+title,x:x,y:y,z:z,yaw:yaw,pitch:pitch};}
    var spawns=[spawn("overview","三层坡城",-2620.2,58,-914,-.457,-.395),
      spawn("lower-shops","坡脚修造街",lower.x,lower.y+1.72,-956,0,0),
      spawn("mid-court","中层收件间",middle.x,middle.y+1.72,-1045,-Math.PI*.5,0),
      spawn("upper-walk","上层回望",upper.x+2.4,upper.y+1.8,-987,1.53,-.118),
      spawn("slope-link","进山缓坡",-2628.35,.76+1.72,-848,-.066,.0042)];
    function occupied(x,z){return x>=BOUNDS[0]&&x<=BOUNDS[1]&&z>=BOUNDS[2]&&z<=BOUNDS[3];}
    function author(b){
      b.site(ID,NAME,0,0,"砌石护土支撑三层街面，底层修造街经坡道与山腰住宅、收件间及西城旧路相通",function(){
        for(var [i,level] of site.shelves.entries()){
          plaza(b,level,i);
          for(var [j,spec] of [SHOP_ROW,COURT_ROW,RIDGE_ROW][i].entries())building(b,level,spec,j);
        }
        strip(b,"gateway",access,4.68,[.473,.469,.402],PAVING);
        strip(b,"shop-street-link",shopLink,4.68,[.473,.469,.402],PAVING);
        switchback(b,"south-ramp",southRamp,3.86);
        switchback(b,"north-ramp",northRamp,3.86);
        var end=northRamp[4];
        b.part("hill-route-signpost",end[0]-2.13,end[1]+1.12,end[2]-.45,.109,2.24,.11,SLATE,METAL);
        b.part("hill-route-plate",end[0]-2.13,end[1]+1.72,end[2]-.35,1.21,.34,.096,JADE,METAL);
        b.text("hill-route-word","HILL WAY",end[0]-2.13,end[1]+1.72,end[2]-.27,CREAM,.125);
      },{kind:"neighbourhood",bounds:BOUNDS});
    }
    return Object.freeze({district:{id:ID,name:NAME,bounds:BOUNDS},walks:walks,passages:passages,spawns:spawns,
      access:access,author:author,occupied:occupied});
  }
  return Object.freeze({ID:ID,create:create});
});
