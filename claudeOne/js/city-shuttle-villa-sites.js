/* The woodland estate, its graded lane and the ground around the house. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleVillaSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var SITE=Object.freeze({id:"qing-cape-villa",name:"青岬林间宅邸",x:-2520,y:.34,z:-835});
  var BOUNDS=Object.freeze([SITE.x-45,SITE.x+45,SITE.z-47,SITE.z+47]);
  var LEVEL=3.60,NATURAL=-.25;
  // The lower crest joins the zoo path at grade and clears the public kerb before meeting the asphalt.
  var ROAD_PROFILE=[
    [18,LEVEL,16.76],[18,LEVEL,28],[18.7,3.56,40],[20.5,3.30,51],
    [23.8,2.73,65],[31.5,1.78,83],[40.8,1.00,102],[51.7,.46,124],
    [64.5,.112,147],[76.8,.162,163],[87.6,.226,178],[92.85,.25,185],
    [95,.232,190],[95,.23,190.5],
    // The entrance bell and stone landing stay put. Finish the descent at
    // the kerb (z = -643), not across two lanes of the connector.
    [95,-.07,192],[95,-.071,205.1]
  ];
  var ROAD_WIDTH=8.4,WALK_SIDE=2.44;
  var CONCRETE={material:24,wx:.87,wy:.47},PAVERS={material:24,wx:1.26,wy:.70};
  var FAWN={material:41,wx:1.28,wy:.24},METAL={material:21,wx:.16,wy:.38};
  var STAIN={material:27,wx:1.08,wy:.67},GRASS={material:7,wx:3.6,wy:3.3};
  var DARK=[.182,.220,.211],SHALE=[.327,.347,.316],LIMESTONE=[.562,.549,.491];
  var PALE=[.656,.643,.574],COPPER=[.499,.374,.247],WALK=[.507,.538,.497];
  var DRIVE=[.246,.281,.272],FERN=[.248,.393,.271],SOIL=[.226,.270,.209];

  function world(x,y,z){return [SITE.x+x,SITE.y+y,SITE.z+z];}
  function look(suffix,name,p,aim,pitch){
    return Object.freeze({id:SITE.id+"-"+suffix,name:SITE.name+" · "+name,x:SITE.x+p[0],y:SITE.y+p[1],z:SITE.z+p[2],
      yaw:Math.atan2(aim[0]-p[0],p[2]-aim[1]),pitch:pitch});
  }
  var SPAWNS=Object.freeze([
    look("court","迎宾石庭",[-5.4,LEVEL,28.2],[0,16.1],.035),
    look("road","西城联络横街入口",[95,.23,190.5],[70,153],-.015),
    look("lookout","林谷泳池露台",[14,LEVEL,-30.7],[-13,-47],-.051)
  ]);
  var ALERT_SPAWN=SITE.id+"-road",ENTRY=Object.freeze([0,LEVEL,18.43]);
  function tangent(profile,i,axis){
    if(i===0)return (profile[1][axis]-profile[0][axis])/(profile[1][2]-profile[0][2]);
    if(i===profile.length-1)return 0;
    var a=profile[i-1],p=profile[i],c=profile[i+1];
    var before=(p[axis]-a[axis])/(p[2]-a[2]),after=(c[axis]-p[axis])/(c[2]-p[2]);
    return before*after>0?2*before*after/(before+after):0;
  }
  function interpolate(a,c,startSlope,endSlope,run,t){
    var s=t*t,h=s*t;
    return (2*h-3*s+1)*a+(h-2*s+t)*run*startSlope+(-2*h+3*s)*c+(h-s)*run*endSlope;
  }
  function grade(points){
    var output=[];
    for(var i=0;i<points.length-1;i++){
      var a=points[i],c=points[i+1],run=c[2]-a[2],n=Math.ceil(run/2.8);
      var xSlope=tangent(points,i,0),nextXSlope=tangent(points,i+1,0);
      var ySlope=tangent(points,i,1),nextYSlope=tangent(points,i+1,1);
      for(var j=0;j<n;j++){
        var t=j/n;
        output.push([interpolate(a[0],c[0],xSlope,nextXSlope,run,t),interpolate(a[1],c[1],ySlope,nextYSlope,run,t),a[2]+run*t]);
      }
    }
    output.push(points.at(-1).slice());return output;
  }
  var ROAD_LOCAL=Object.freeze(grade(ROAD_PROFILE).map(function(p){return Object.freeze(p);}));
  var ROAD=Object.freeze(ROAD_LOCAL.map(function(p){return Object.freeze(world(...p));}));
  function passage(suffix,name,points){
    return Object.freeze({id:SITE.id+"-"+suffix,name:name,site:"metro/"+SITE.id,kind:"walk",precise:true,
      points:Object.freeze(points.map(function(p){return Object.freeze(world(...p));}))});
  }
  var PASSAGES=Object.freeze([
    passage("lane","西城联络横街上山车道",ROAD_LOCAL),
    passage("court-walk","迎宾庭到主门",[[18,LEVEL,30],[0,LEVEL,30],[0,LEVEL,24],[0,LEVEL,18.2],[0,LEVEL,16.9]]),
    passage("garden","东侧回廊到林谷露台",[[26.8,LEVEL,25.2],[27.4,LEVEL,18.6],[27.4,LEVEL,10],[27.4,LEVEL,-18.8],
      [22,LEVEL,-31],[17,LEVEL,-38],[2,LEVEL,-38],[-16,LEVEL,-38],[-29.58,LEVEL,-34.2],[-29.58,LEVEL,-18.8],
      [-29.58,LEVEL,17.63],[-29.15,LEVEL,26.93],[-12,LEVEL,27.65],[0,LEVEL,28.8]])
  ]);

  function slab(b,id,x0,x1,z0,z1,top,depth,color,surface){
    b.part(id,(x0+x1)/2,top-depth/2,(z0+z1)/2,x1-x0,depth,z1-z0,color,surface);
  }
  function xyz(p,y){return [p[0],p[1]+y,p[2]];}
  function quad(b,id,a,c,d,e,color,material){
    if((c[0]-a[0])*(d[2]-a[2])-(c[2]-a[2])*(d[0]-a[0])<0){
      b.triangle(id+"-a",[a,c,d],color,material);b.triangle(id+"-b",[a,d,e],color,material);
    }else{
      b.triangle(id+"-a",[a,e,d],color,material);b.triangle(id+"-b",[a,d,c],color,material);
    }
  }
  function faded(material){return Object.assign({},material,{solid:false});}
  function marker(b,id,x,y,z,yaw){
    b.cylinder(id+"-foot",x,y+.046,z,.092,.092,.092,DARK,METAL);
    b.part(id+"-case",x,y+.363,z,.096,.615,.157,DARK,{...METAL,yaw:yaw});
    b.part(id+"-slit",x,y+.603,z,.098,.082,.162,[.831,.732,.500],
      {material:6,emission:1.05,parameter:4.3,solid:false,yaw:yaw});
  }
  function drive(b){
    for(var i=1;i<ROAD_LOCAL.length;i++){
      var a=ROAD_LOCAL[i-1],c=ROAD_LOCAL[i];
      var length=Math.hypot(c[0]-a[0],c[2]-a[2]);
      var leftA=[a[0]-ROAD_WIDTH/2,a[1],a[2]],rightA=[a[0]+ROAD_WIDTH/2,a[1],a[2]];
      var leftC=[c[0]-ROAD_WIDTH/2,c[1],c[2]],rightC=[c[0]+ROAD_WIDTH/2,c[1],c[2]];
      if(a[2]>=192)break; // the public carriageway supports the rest of the approach
      quad(b,"road-"+i,leftA,leftC,rightC,rightA,DRIVE,{...CONCRETE,wx:1.46,wy:1.42});
      for(var side of [-1,1]){
        var curb=side===1?[rightA,rightC]:[leftA,leftC],grow=Math.max(0,Math.min(1,(185-c[2])/7));
        if(grow>.05){
          b.beam("road-shoulder-"+i+"-"+side,xyz(curb[0],-.043),xyz(curb[1],-.043),.124,LIMESTONE,
            faded(PAVERS));
          if(a[1]>NATURAL+.25){
            var bottomA=[curb[0][0],NATURAL,curb[0][2]],bottomC=[curb[1][0],NATURAL,curb[1][2]];
            quad(b,"road-retaining-"+i+"-"+side,curb[0],bottomA,bottomC,curb[1],SHALE,CONCRETE);
          }
        }
        if(i%3===1&&a[2]<180){
          var y=(a[1]+c[1])/2,x=(a[0]+c[0])/2+side*WALK_SIDE;
          b.beam("track-inlay-"+i+"-"+side,[x-.14,y+.007,(a[2]+c[2])/2-.33],
            [x+.14,y+.007,(a[2]+c[2])/2+.33],.048,[.504,.513,.432],faded(PAVERS));
        }
        var atLakeWalk=a[2]>=150&&a[2]<=177;
        if(i%8===0&&a[2]<180&&!atLakeWalk)marker(b,"road-beacon-"+i+"-"+side,a[0]+side*4.66,a[1]-.06,a[2],Math.atan2(c[0]-a[0],length));
      }
    }
  }
  function retaining(b,id,x0,x1,z0,z1){
    slab(b,id+"-masonry",x0,x1,z0,z1,LEVEL-.12,LEVEL+.13,SHALE,CONCRETE);
    var length=Math.max(x1-x0,z1-z0),across=(x1-x0)>=(z1-z0);
    for(var i=0;i<Math.floor(length/2.55);i++){
      var along=2.4+i*2.55;
      b.part(id+"-seam-"+i,across?x0+along:(x0+x1)/2,1.75,across?(z0+z1)/2:z0+along,
        across?.031:x1-x0+.009,3.4,across?z1-z0+.009:.031,[.278,.311,.282],faded(CONCRETE));
    }
  }
  function rail(b,id,a,c){
    var run=Math.hypot(c[0]-a[0],c[1]-a[1]),sections=Math.ceil(run/2.35),yaw=Math.atan2(c[0]-a[0],c[1]-a[1]);
    for(var i=0;i<=sections;i++){
      var t=i/sections,x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t;
      b.part(id+"-post-"+i,x,LEVEL+.505,z,.085,1.01,.093,DARK,{...METAL,yaw:yaw});
      if(i===sections)continue;
      var u=(i+.5)/sections;
      b.part(id+"-glass-"+i,a[0]+(c[0]-a[0])*u,LEVEL+.507,a[1]+(c[1]-a[1])*u,
        .051,.858,run/sections-.085,[.514,.670,.616],{material:16,yaw:yaw});
    }
    b.beam(id+"-rail",[a[0],LEVEL+1.025,a[1]],[c[0],LEVEL+1.025,c[1]],.075,DARK,METAL);
  }
  function bed(b,id,x,z,w,d){
    slab(b,id+"-wall",x-w/2,x+w/2,z-d/2,z+d/2,LEVEL+.40,.40,LIMESTONE,CONCRETE);
    slab(b,id+"-soil",x-w/2+.118,x+w/2-.118,z-d/2+.118,z+d/2-.118,LEVEL+.426,.052,SOIL,GRASS);
    for(var i=0;i<Math.ceil(w/.58);i++){
      var u=(i+.5)/Math.ceil(w/.58),at=x-w/2+u*w;
      var skew=z+Math.sin(i*1.83)*d*.22;
      b.ball(id+"-sedge-"+i,at,LEVEL+.50+i%3*.07,skew,.281+i%2*.036,.197+i%4*.034,.23,
        i%3?[.274,.409,.253]:[.410,.489,.283],faded(GRASS));
    }
  }
  function gardenTree(b,id,x,z,y,h){
    var lean=Math.sin(x*.52+z*.63)*h*.11;
    b.beam(id+"-trunk",[x,y,z],[x+lean,y+h*.76,z-.1],h*.081,[.319,.276,.209],STAIN);
    for(var i=0;i<4;i++){
      var a=x+lean+Math.sin(i*2.14)*h*.18,k=z+Math.cos(i*2.14)*h*.17;
      var py=y+h*(.62+i*.082);
      b.beam(id+"-limb-"+i,[x+lean*.62,y+h*.49,z],[a,py,k],h*.034,[.329,.280,.218],STAIN);
      b.ball(id+"-crown-"+i,a,py,k,h*(.281-i*.025),h*.21,h*.235,
        i===1?[.313,.452,.309]:FERN,{...GRASS,solid:false});
    }
  }
  function court(b){
    slab(b,"forecourt",-30.7,32.4,17.0,34.7,LEVEL,.32,LIMESTONE,PAVERS);
    retaining(b,"front-cantilever",-30.7,11.7,34.1,34.7);
    retaining(b,"east-cantilever",24.4,32.4,34.1,34.7);
    for(var i=0;i<15;i++){
      var x=-28.4+i*3.8;
      b.part("stone-joint-x-"+i,x,LEVEL+.003,25.55,.019,.007,16.6,SHALE,faded(PAVERS));
    }
    for(var j=0;j<6;j++)
      b.part("stone-joint-z-"+j,-.85,LEVEL+.004,18.3+j*2.75,57.15,.007,.018,SHALE,faded(PAVERS));
    for(var side of [-1,1]){
      var x=side*6.35;
      bed(b,"door-grass-"+side,x,21.9,3.9,4.9);
      gardenTree(b,"door-tree-"+side,x,21.78,LEVEL+.432,3.15);
      marker(b,"entry-beacon-"+side,side*2.72,LEVEL,20.6,0);
    }
    bed(b,"arrival-hedge",-18.9,29.7,11.8,2.10);
    bed(b,"court-west-bed",-26.6,21.4,2.71,5.0);
    rail(b,"rail-court-west",[-30.63,17.0],[-30.63,34.48]);
    rail(b,"rail-court-south",[-30.63,34.48],[11.65,34.48]);
    rail(b,"rail-court-flank",[24.6,34.48],[32.32,34.48]);
    rail(b,"rail-court-east",[32.32,34.48],[32.32,24.89]);
    b.part("arrival-inlaid-apron",0,LEVEL+.006,18.56,3.31,.009,2.88,WALK,faded(PAVERS));
    b.part("arrival-pier-case",-10.2,LEVEL+.645,23.5,1.38,1.29,.44,SHALE,CONCRETE);
    b.part("arrival-pier-metal",-10.2,LEVEL+1.32,23.5,1.43,.075,.48,COPPER,METAL);
    b.text("arrival-house-sign","CAPE HOUSE",-10.2,LEVEL+.79,23.74,[.813,.773,.632],.12);
  }
  function pool(b){
    slab(b,"rear-terrace",-30.7,32.4,-40.4,-17.57,LEVEL,.31,LIMESTONE,PAVERS);
    slab(b,"east-gallery",25.67,32.4,-18.02,25.0,LEVEL,.28,PALE,PAVERS);
    slab(b,"west-gallery",-30.7,-26.67,-18.08,17.05,LEVEL,.29,PALE,PAVERS);
    retaining(b,"rear-foundation",-30.7,32.4,-40.4,-39.9);
    retaining(b,"east-foundation",31.94,32.4,-40.15,17.9);
    retaining(b,"west-foundation",-30.7,-30.22,-40.15,17.1);
    var poolLeft=-23.5,poolRight=4.0,poolFront=-22.1,poolBack=-34.9;
    // The dark overflow channel separates the raised water tray from the dry deck.
    slab(b,"dark-overflow",poolLeft-.37,poolRight+.37,poolBack-.39,poolFront+.39,LEVEL+.054,.11,DARK,CONCRETE);
    slab(b,"pool-liner",poolLeft,poolRight,poolBack,poolFront,LEVEL+.21,.27,[.296,.438,.424],FAWN);
    slab(b,"pool-water",poolLeft+.23,poolRight-.23,poolBack+.24,poolFront-.24,LEVEL+.302,.042,[.245,.595,.578],{material:3,solid:false});
    for(var p of [[poolLeft-.09,poolLeft+.21,poolBack,poolFront],[poolRight-.21,poolRight+.09,poolBack,poolFront],
      [poolLeft,poolRight,poolFront-.21,poolFront+.09],[poolLeft,poolRight,poolBack-.08,poolBack+.17]])
      slab(b,"pool-edge-"+p[0]+"-"+p[2],p[0],p[1],p[2],p[3],LEVEL+.335,.16,PALE,FAWN);
    for(var i=0;i<23;i++){
      var a=poolLeft+.31+i*1.16;
      b.part("overflow-stone-"+i,a,LEVEL+.269,poolBack+.134,.033,.019,.385,DARK,faded(PAVERS));
      b.part("overflow-channel-brass-"+i,a,LEVEL+.078,poolBack-.19,.491,.008,.114,COPPER,faded(METAL));
    }
    for(var z of [-39.12,-36.20,-21.07])
      b.part("terrace-expansion-"+z,.85,LEVEL+.004,z,61.4,.007,.021,SHALE,faded(CONCRETE));
    for(var x of [-26.58,-22.56,-18.54,-14.52,-10.5,-6.48,-2.46,1.56,5.58,9.60,13.62,17.64,21.66,25.68,29.7])
      b.part("rear-stone-joint-"+x,x,LEVEL+.006,-37.49,.022,.007,5.2,SHALE,faded(CONCRETE));
    bed(b,"east-herb-low",29.55,-11.15,1.58,6.45);
    bed(b,"lookout-fern",24.27,-36.35,10.41,1.84);
    bed(b,"back-clipped-edge",-28.2,-26.22,1.7,7.04);
    gardenTree(b,"east-tree",29.67,-12.25,LEVEL+.425,4.18);
    for(var x of [8.3,12.15,15.95]){
      var z=-27.35+(x%2)*.2;
      b.part("lounge-frame-"+x,x,LEVEL+.281,z,.77,.116,2.13,DARK,METAL);
      b.part("lounge-seat-"+x,x,LEVEL+.382,z+.31,.76,.128,1.37,[.733,.723,.646],{material:13});
      b.part("lounge-back-"+x,x,LEVEL+.555,z-.655,.76,.137,.76,[.701,.695,.618],{material:13,pitch:-.40});
      for(var t of [-1,1])b.part("lounge-leg-"+x+"-"+t,x,LEVEL+.147,z+t*.72,.68,.294,.049,DARK,METAL);
    }
    rail(b,"rail-pool-back",[-30.63,-40.30],[32.32,-40.30]);
    rail(b,"rail-pool-west",[-30.63,-40.30],[-30.63,17.0]);
    rail(b,"rail-pool-east",[32.32,-40.30],[32.32,24.89]);
  }
  function rockscape(b){
    // A low rise keeps the existing mountain skyline readable from the terrace.
    var ridges=[[-39,-24,9.8,16.4,1.42],[-40,-2,7.5,17.4,1.10],
      [-37,17,8.2,13.5,1.12],[-16,-48,12.2,9.6,1.22],[16,-47,12.1,9.2,.88],[42,2,8.6,15.4,1.04]];
    for(var i=0;i<ridges.length;i++){
      var [x,z,rx,rz,crest]=ridges[i];
      var top=[x+.12,crest,z-.62],r=[];
      for(var j=0;j<9;j++){
        var a=j*Math.PI*2/9,s=.77+.24*Math.cos(j*2.29+i);
        r.push([x+Math.cos(a)*rx*s,NATURAL-.025,z+Math.sin(a)*rz*s]);
      }
      for(var j=0;j<9;j++)
        b.triangle("wooded-rise-"+i+"-"+j,[top,r[(j+1)%9],r[j]],i%2?[.276,.358,.249]:[.301,.396,.270],GRASS);
    }
    for(var [i,point] of [[-42,-27,1.00,6.1],[-45,-13,.30,5.2],[-38,-5,.80,7.4],[-44,10,.27,5.6],
      [-32,-49,.04,6.8],[-18,-49,.98,6.0],[25,-44,.48,6.55],[46,-9,.33,5.74],[43,6,.80,4.56]].entries())
      gardenTree(b,"retained-tree-"+i,point[0],point[1],point[2],point[3]);
    for(var i=0;i<26;i++){
      var a=i*2.39996323,x=-40+Math.cos(a)*7.6,z=-5+Math.sin(a)*(9.5+i*.73);
      if(x>-31.4)continue;
      b.ball("gravel-scree-"+i,x,NATURAL+.16+(i%4)*.14,z,.38+(i%3)*.17,.28+(i%5)*.07,.76,
        i%2?LIMESTONE:SHALE,STAIN);
    }
    for(var [i,p] of [[6,51],[31,52],[9,76],[43,84],[28,105],[53,112],[63,126],
      [53,149],[78,147],[68,170],[93,163],[78,182]].entries())
      gardenTree(b,"approach-tree-"+i,p[0],p[1],NATURAL,3.6+(i%4)*.56);
  }
  function author(b){
    b.site(SITE.id,SITE.name,SITE.x,SITE.z,"青岬山口的私宅，西城联络横街有不间断的车道接到迎宾石庭，外廊连着林谷泳池。",function(){
      b.atElevation(SITE.y,function(){
        drive(b);court(b);pool(b);rockscape(b);
      });
    },{kind:"landmark",bounds:BOUNDS});
  }
  return Object.freeze({SITE:SITE,BOUNDS:BOUNDS,LEVEL:LEVEL,ENTRY:ENTRY,ALERT_SPAWN:ALERT_SPAWN,SPAWNS:SPAWNS,ROAD:ROAD,ROAD_LOCAL:ROAD_LOCAL,
    PASSAGES:PASSAGES,author:author,world:world});
});
