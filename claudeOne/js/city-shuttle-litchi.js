/* 荔枝围: measured parcels around a dogleg market, with real gaps and passages. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley,
    node?require("./city-shuttle-litchi-court.js"):root.CityShuttleLitchiCourt);
  if(node)module.exports=api;if(root)root.CityShuttleLitchi=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley,LitchiCourt){
  "use strict";
  var X=373.8,Z=2185.6,FLOOR=.3775,ID="litchi-lanes",NAME="荔枝围";
  var BOUNDS=[X,X+427.2,Z,Z+241.4],STONE=[.48,.46,.39],STEEL=[.36,.42,.40];
  var STYLES={
    j:{wall:[.43,.54,.46],trim:[.66,.70,.54],roof:[.32,.42,.40],pitch:2.84,floor:3.08},
    r:{wall:[.54,.37,.31],trim:[.66,.53,.44],roof:[.43,.29,.22],pitch:2.94,floor:3.23},
    w:{wall:[.64,.61,.50],trim:[.78,.74,.59],roof:[.48,.50,.43],pitch:3.11,floor:3.0},
    b:{wall:[.40,.48,.54],trim:[.64,.69,.69],roof:[.28,.40,.46],pitch:3.35,floor:3.16},
    c:{wall:[.62,.48,.34],trim:[.76,.66,.50],roof:[.43,.37,.28],pitch:2.77,floor:3.24},
    v:{wall:[.49,.44,.49],trim:[.66,.57,.61],roof:[.39,.34,.42],pitch:2.96,floor:3.12}
  };
  // Each token describes a facade, frontage weight and exact height. Rows vary in
  // depth as well as frontage so the narrow cross alleys break from row to row.
  var BANDS=[
    {west:0,east:140.8,mid:109.6,rows:[
      [1.8,24.8,"j16/27 w19/31 r13/24 b21/43 c17/36 j15/29 v18/39"],
      [27,49.5,"c22/35 r13/25 j18/32 w16/27 v16/42 b20/40 j13/30"],
      [51.7,76,"w20/28 j15/36 c18/40 v15/32 r19/26 b21/47 c17/31"],
      [78.3,106.9,"b19/47 w18/36 j13/32 c19/40 r16/28 j17/38 v18/43"],
      [112.3,140.5,"r14/31 c23/43 j18/33 w15/38 b17/48 v19/34 r14/28"],
      [142.8,169.9,"j17/36 v20/45 b17/46 r13/30 w20/35 c21/41 w16/33"],
      [172.2,203.1,"v19/42 w15/32 c22/39 j17/31 r13/27 b21/44 c17/38"],
      [205.4,236.8,"b19/39 c18/29 w15/24 j20/32 r14/24 v21/34 j16/26"]]},
    {west:145.2,east:292.8,mid:117.4,rows:[
      [2.8,29.8,"r14/26 c17/33 v20/41 w16/29 j16/37 b20/44 r15/27 c18/38"],
      [32.1,57.6,"b21/48 j13/35 w14/30 c20/40 j17/34 r15/29 b21/46 v17/36"],
      [60,84.6,"v17/42 r14/29 j18/35 b19/50 c17/39 w16/36 v19/43 j17/32"],
      [86.9,114.7,"w20/43 b20/50 v16/39 c17/34 r13/28 j18/38 w15/33 c18/41"],
      [120.1,146.4,"j16/34 r18/28 b21/48 w16/35 c18/43 v16/39 b18/44 r14/30"],
      [148.7,174.8,"c18/40 w16/38 r15/31 j17/38 b22/52 w15/33 j17/35 v18/44"],
      [177.1,203.8,"r15/30 b20/47 c18/43 v18/40 j15/32 c20/41 w18/33 j15/37"],
      [206.1,238.4,"w17/30 c20/35 b21/43 j15/27 r14/25 v17/37 w16/32 c17/33"]]},
    {west:297.5,east:427.2,mid:114.8,rows:[
      [2.3,27.7,"c17/38 r14/28 w18/32 j15/33 v19/44 r14/27 b19/39"],
      [30,54.9,"b18/49 j17/38 r15/29 c21/44 w16/31 v18/42 j15/34"],
      [57.2,82.1,"w15/35 v21/48 c17/39 j15/35 b20/47 r15/31 c17/42"],
      [84.4,112.1,"j16/36 c22/48 w17/34 v18/43 r14/27 b20/45 w14/33"],
      [117.5,145.9,"r14/32 j18/37 b21/47 c19/41 v17/43 w16/36 r15/29"],
      [148.2,177.5,"v18/44 b21/49 j15/36 w16/35 r15/28 c19/45 j17/39"],
      [179.8,208,"c20/46 r14/30 w17/39 b20/48 j16/36 r15/32 v17/40"],
      [210.3,237.6,"j15/28 v18/34 c18/40 r14/30 w17/36 b20/41 j16/31"]]}
  ];
  var MARKETS=[[[1,"BUN"],[3,"WOK"],[6,"TEA"]],[[0,"SEW"],[4,"SOUP"],[7,"RICE"]],[[1,"FIX"],[3,"TOFU"],[5,"SOAP"]]];
  var LOTS=[],LANES=[],WALKS=[],VENDORS=[],PORTALS=[];
  function lane(tag,axis,cross,start,end,width,kind){
    var road={id:ID+"-"+tag,axis:axis,cross:cross+(axis==="z"?X:Z),start:start+(axis==="z"?Z:X),end:end+(axis==="z"?Z:X),width:width,kind:kind||"street"};
    LANES.push(road);return road;
  }
  function point(x,z,y){return [X+x,y==null?FLOOR:y,Z+z];}
  function passage(id,points){PORTALS.push({id:"litchi-"+id,site:"metro/"+ID,precise:true,points:points});}
  function walk(id,points,people,width){WALKS.push({id:ID+"-"+id,points:points,people:people,speed:1.03,spread:width>.8?.62:.42,corridor:width});}
  var NORTH_ENTRY;
  BANDS.forEach(function(band,bi){
    var first=band.rows[0],last=band.rows[band.rows.length-1];
    var crosses=[first[0]-1.1];
    band.rows.forEach(function(row,ri){
      crosses.push(ri===band.rows.length-1?last[1]+1.25:(row[1]+band.rows[ri+1][0])/2);
    });
    for(var ci=0;ci<crosses.length;ci++){
      var nearEdge=ci===0||ci===crosses.length-1,width=nearEdge?2.15:ci===4?5.35:band.rows[ci][0]-band.rows[ci-1][1];
      var from=band.west-(bi===0?.85:2.1),to=band.east+(bi===2?.9:2.2),tag="cross-"+bi+"-"+ci;
      lane(tag,"x",crosses[ci],from,to,width);
      if(ci!==4)walk(tag,[point(from+.66,crosses[ci]),point(to-.66,crosses[ci])],ci%3===0?4:3,.72);
    }
    band.rows.forEach(function(row,ri){
      var parcels=row[2].split(" ").map(function(token){var p=token.slice(1).split("/").map(Number);return {type:token[0],weight:p[0],height:p[1]};});
      var weights=parcels.reduce(function(total,p){return total+p.weight;},0),gaps=[];
      for(var pi=0;pi<parcels.length-1;pi++)gaps.push([2.08,2.27,2.42,2.18,2.32,2.22][(bi+ri*2+pi)%6]);
      var available=band.east-band.west-gaps.reduce(function(sum,gap){return sum+gap;},0),left=band.west;
      parcels.forEach(function(p,pi){
        var w=available*p.weight/weights,idx=bi+"-"+ri+"-"+pi,id="unit-"+idx;
        var x=left+w*.5,north=row[0],south=row[1],z=(north+south)*.5,d=south-north;
        var side=ri===3?1:ri===4?-1:(pi+ri)%2?1:-1,front=side>0?south:north;
        var gate=bi===0&&ri===3&&pi===4||bi===2&&ri===4&&pi===2;
        var market=ri===3?MARKETS[bi].find(function(shop){return shop[0]===pi;}):null;
        var lot={id:id,x:X+x,z:Z+z,w:w,d:d,h:p.height,type:p.type,style:STYLES[p.type],side:side,front:Z+front,market:market&&market[1],gate:gate,
          bridgeSide:bi===0&&ri===3&&pi===6?1:bi===1&&ri===3&&pi===0?-1:0};
        LOTS.push(lot);
        if(gate){
          var ends=[point(x,crosses[ri]),point(x,crosses[ri+1])];
          walk("gate-"+idx,ends,4,.70);
          passage("gate-"+bi,ends.map(function(p){return [p[0],2.13,p[2]];}));
        }
        if(lot.market){
          VENDORS.push({id:ID+"-"+lot.market.toLowerCase(),x:lot.x+1.03,y:.38,z:lot.front-lot.side*1.46,yaw:lot.side>0?0:Math.PI,profile:[11,16,21][pi%3],mode:"vendor"});
        }
        left+=w;
        if(pi<gaps.length){
          var gap=gaps[pi],alley=left+gap*.5,tag="side-alley-"+idx;
          lane(tag,"z",alley,crosses[ri],crosses[ri+1],gap,"side");
          walk(tag,[point(alley,crosses[ri]+.25),point(alley,crosses[ri+1]-.25)],(pi+ri)%3===1?1:0,.62);
          if(bi===0&&ri===0&&pi===2)NORTH_ENTRY=alley;
          if(bi===0&&ri===4&&pi===3){
            passage("tight-turn",[point(alley,136.8,2.13),point(alley,band.mid,2.13),point(alley+9.6,band.mid,2.13)]);
          }
          left+=gap;
        }
      });
    });
  });
  var WEST_BEND=143,EAST_BEND=295.15;
  lane("turn-west","z",WEST_BEND,.4,240,4.34);
  lane("turn-east","z",EAST_BEND,.9,240,4.63);
  lane("west-door","x",109.6,-11.55,.48,5.0);
  lane("east-door","x",114.8,426.6,439.15,4.7);
  lane("north-door","z",NORTH_ENTRY,-2.35,2.4,2.38);
  lane("west-rim","z",-.93,.7,238.5,1.86);
  lane("east-rim","z",428.25,1.2,239.7,2.04);
  var MARKET=[[-11.28,109.6],[WEST_BEND,109.6],[WEST_BEND,117.4],[EAST_BEND,117.4],[EAST_BEND,114.8],[438.6,114.8]];
  walk("market",MARKET.map(function(p){return point(p[0],p[1]);}),30,1.36);
  walk("wok-row",[point(39.8,109.6),point(107.6,109.6)],9,1.17);
  walk("west-spine",[point(WEST_BEND,2.5),point(WEST_BEND,238.3)],9,1.08);
  walk("east-spine",[point(EAST_BEND,3.8),point(EAST_BEND,237.2)],8,1.02);
  walk("north-entry",[point(NORTH_ENTRY,-2.12,.406),point(NORTH_ENTRY,.83),point(NORTH_ENTRY,25.9)],3,.63);
  passage("market-dogleg",MARKET.map(function(p){return point(p[0],p[1],2.18);}));
  var BRIDGE={id:"upper-crossing",x0:X+140.65,x1:X+145.35,y0:43.8,y1:43.8,z:Z+96.55,tint:STEEL};
  passage("roof-link",[[BRIDGE.x0-.7,45.55,BRIDGE.z],[BRIDGE.x1+.7,45.55,BRIDGE.z]]);
  var marketCourt=LitchiCourt.create(LOTS,LANES);
  PORTALS.push(marketCourt.passage);

  function roof(b,lot,top){
    var id=lot.id,x=lot.x,z=lot.z,w=lot.w,d=lot.d,style=lot.style,type=lot.type;
    var stock=Math.floor(x*.897+z*1.981),deck=Alley.villageDeck(style.roof,stock);
    b.part(id+"-roof",x,top+.22,z,w+.20,.44,d+.20,deck,{material:27,wx:1.18,wy:1.4});
    b.part(id+"-front-parapet",x-w*.08,top+.71,z+lot.side*(d*.5-.15),w*.77,.54,.18,style.trim,{material:23,glyph:":"});
    var rim=lot.bridgeSide===1?-1:1;
    b.part(id+"-side-parapet",x+rim*(w*.5-.17),top+.72,z-d*.075,.18,.56,d*.77,style.wall,{material:23,glyph:":"});
    if(type==="r"){
      var inset=lot.bridgeSide?-.055*lot.bridgeSide:-.025;
      Alley.villageGable(b,id+"-gable",x+w*inset,z+d*.02,w*(lot.bridgeSide?.88:.96),d*.89,top+.44,style.roof,stock);
      b.part(id+"-chimney",x+w*.21,top+2.24,z+d*.13,.88,3.61,.92,style.trim,{material:23,glyph:"|"});
    }else if(type==="c"||type==="w"){
      b.part(id+"-plinth",x-w*.20,top+.62,z-d*.17,3.7,.37,3.4,STONE,{material:27});
      b.cylinder(id+"-water-tank",x-w*.20,top+1.73,z-d*.17,1.47,1.90,1.31,"silver",{material:21,glyph:"o",wy:.31});
      b.part(id+"-wash-shed",x+w*.16,top+1.53,z+d*.19,w*.30,2.18,d*.36,style.wall,{material:22,glyph:"-"});
      Alley.villageSheet(b,id+"-wash-shed-top",[x+w*.16,top+2.68,z+d*.19],
        [w*.35,d*.42],stock%2?.033:-.027,style.trim,stock);
    }else{
      var raise=type==="b"?4.20:type==="v"?2.74:2.31,side=lot.bridgeSide===1?-1:1;
      b.part(id+"-stair-turret",x+side*w*.19,top+.44+raise*.5,z-d*.20,w*.32,raise,d*.32,style.wall,{material:30,detail:.51,phase:.64,parameter:.15,wx:2.6,wy:3.12,trim:style.trim});
      Alley.villageSheet(b,id+"-stair-turret-cap",[x+side*w*.19,top+.52+raise,z-d*.20],
        [w*.37,d*.39],type==="j"?(stock%2?.043:-.046):0,style.roof,stock);
      var mastX=x-side*w*.19,mastZ=z+d*.21;
      b.beam(id+"-aerial",[mastX,top+.44,mastZ],[mastX+.16,top+4.62,mastZ],.11,style.trim,{material:21,glyph:"|"});
      b.beam(id+"-aerial-crossbar",[mastX-1.64,top+3.92,mastZ],[mastX+1.84,top+3.92,mastZ+.20],.085,style.trim,{material:21,glyph:"-"});
    }
  }

  function house(b,lot){
    var id=lot.id,x=lot.x,z=lot.z,w=lot.w,d=lot.d,side=lot.side,front=lot.front,style=lot.style,top=.36+lot.h;
    var plinth=lot.gate?3.78:lot.market?4.25:3.60,opening=lot.gate?2.68:lot.market?5.55:1.72,back=lot.gate?d:lot.market?2.5:1.23;
    if(b.indexLitchi)b.indexLitchi(lot,opening,back);
    marketCourt.mass(b,lot,id+"-wall",x,(plinth+top)*.5,z,w,top-plinth,d,style.wall,
      {material:30,wx:style.pitch,wy:style.floor,mask:lot.type==="w"?1:2,detail:.68,phase:.60,parameter:.20,trim:style.trim});
    for(var s of [-1,1]){
      marketCourt.mass(b,lot,id+"-pier-"+s,x+s*(w+opening)*.25,(plinth+.36)*.5,z,(w-opening)*.5,plinth-.36,d,style.wall,{material:23,wx:.34,wy:.19,glyph:":"});
      b.part(id+"-jamb-"+s,x+s*(opening*.5+.045),1.87,front-side*.12,.13,2.97,.29,style.trim,{material:21,glyph:"|"});
      var edge=x+s*(w*.5-.20),pipeX=x+s*(w*.5+.074),pipeZ=z+d*.27;
      b.beam(id+"-pipe-"+s,[pipeX,3.26,pipeZ],[pipeX,top-.7,pipeZ+.08],.11,STEEL,{material:21,glyph:"|"});
      b.part(id+"-pipe-clip-"+s,pipeX-s*.027,3.63,pipeZ,.15,.10,.26,style.trim,{material:21,glyph:"-"});
      b.part(id+"-meter-"+s,x+s*(w*.5+.054),1.73,pipeZ-.42,.11,.34,.31,STEEL,{material:21,glyph:"["});
      b.part(id+"-ac-tray-"+s,edge+s*.22,6.23,z-d*.21,.53,.14,1.15,STEEL,{material:21,glyph:"-"});
      b.part(id+"-ac-unit-"+s,edge+s*.20,6.58,z-d*.21,.43,.53,.96,[.56,.57,.48],{material:21,detail:s<0?61:62,glyph:":"});
    }
    if(!lot.gate){
      marketCourt.mass(b,lot,id+"-inner-wall",x,(plinth+.36)*.5,front-side*(d+back)*.5,opening+.02,plinth-.36,d-back,style.wall,{material:23,glyph:":"});
      b.part(id+"-sill",x,.37,front-side*back*.50,opening,.02,back+.02,STONE,{material:24,wx:.43,wy:.61});
    }
    b.part(id+"-cornice",x,plinth+.12,front,w+.12,.27,.31,style.trim,{material:21,glyph:"-"});
    if(lot.gate){
      b.part(id+"-gate-floor",x,.36,z,opening,.04,d+.25,STONE,{material:24,wx:.66,wy:.54});
      for(var offset of [-d*.32,0,d*.32]){
        b.part(id+"-lamp-"+offset,x,3.64,z+offset,.35,.1,1.12,[.83,.72,.47],{material:6,glyph:"-",emission:.43,solid:false});
      }
      b.part(id+"-gate-header",x,3.96,front+side*.30,3.12,.49,.22,STEEL,{material:21,glyph:"-"});
      b.text(id+"-gate-sign","LANE",x,3.96,front+side*.43,[.84,.79,.60],.28);
    }else if(lot.market){
      b.part(id+"-board",x,3.99,front+side*.21,5.65,.66,.26,style.roof,{material:21,glyph:"-"});
      b.text(id+"-trade",side>0?lot.market:lot.market.split("").reverse().join(""),x,3.98,front+side*.36,[.86,.78,.58],.38);
      b.part(id+"-awning",x,3.50,front+side*.60,5.88,.16,1.62,style.trim,{material:22,pitch:side*.12,glyph:"/"});
      b.part(id+"-counter",x-.81,.93,front-side*.55,2.55,1.10,.60,style.roof,{material:26,glyph:"="});
      b.part(id+"-counter-top",x-.81,1.52,front-side*.55,2.66,.10,.71,style.trim,{material:26,glyph:"-"});
      for(var k=0;k<4;k++)b.part(id+"-display-"+k,x-1.64+k*.43,1.66,front-side*.52,.29,.17,.39,k%2?style.trim:[.57,.46,.28],{material:26,glyph:"o"});
      b.part(id+"-menu",x+2.12,1.66,front-side*.05,.46,1.11,.10,style.roof,{material:23,glyph:":"});
      b.light(id+"-porch-lamp",x,3.37,front-side*.40,"warm",7);
    }else{
      b.part(id+"-entry-lintel",x,2.66,front-side*.10,opening+.17,.24,.43,style.trim,{material:21,glyph:"-"});
      b.part(id+"-door",x,1.50,front-side*1.203,opening-.20,2.15,.043,style.roof,{material:13,detail:13,glyph:"|"});
    }
    roof(b,lot,top);
  }

  function sharedDetails(b){
    var cloth=[[.53,.57,.48],[.68,.56,.39],[.49,.49,.61],[.67,.67,.57]];
    [51.7,84.2,129.4,165.7,206.1,261.1,312.7,361.9,406.3].forEach(function(x,i){
      var band=x<140.8?BANDS[0]:x<292.8?BANDS[1]:BANDS[2],mid=Z+band.mid,px=X+x,height=6.8+i%3*.68,id="laundry-"+i;
      var a=[px-.6,height+.17,mid-2.78],m=[px,height-.32,mid],c=[px+.8,height+.34,mid+2.78];
      b.beam(id+"-north",a,m,.055,STEEL,{material:21,solid:false});
      b.beam(id+"-south",m,c,.055,STEEL,{material:21,solid:false});
      for(var j=0;j<4;j++)b.part(id+"-cloth-"+j,px+(j-1.4)*.30,height-.48-(j%2)*.22,mid+(j-1.55)*.91,.08,.69+(j%3)*.19,.65,cloth[(i+j)%4],{material:13,glyph:"~",solid:false});
    });
    marketCourt.author(b);
    Alley.roofBridge(b,BRIDGE);
  }

  function author(b){
    b.site(ID,NAME,0,0,"老城与花城之间的密集握手楼、折线市集、窄侧弄和可穿行的楼底门洞",function(){
      b.part("foundation",(BOUNDS[0]+BOUNDS[1])*.5,.175,(BOUNDS[2]+BOUNDS[3])*.5,427.2,.35,241.4,[.40,.39,.35],{material:24,wx:2.2,wy:1.8});
      Alley.pavement(b,LANES);
      LOTS.forEach(function(lot){house(b,lot);});
      sharedDetails(b);
    },{kind:"urban-village",bounds:BOUNDS});
  }
  function spawn(id,name,x,y,z,yaw,pitch){return {id:"litchi-"+id,name:NAME+" · "+name,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};}
  var turn=PORTALS.find(function(p){return p.id==="litchi-tight-turn";}).points[0];
  var gate=PORTALS.find(function(p){return p.id==="litchi-gate-0";}).points[1];
  var SPAWNS=[
    spawn("roofs","握手楼俯瞰",318,117,235.4,-.61,-.40),
    spawn("market","拐弯市集",51.0,2.23,109.6,1.58,.055),
    spawn("tight-lane","两米夹巷",turn[0]-X,2.13,turn[2]-Z,0,.07),
    spawn("underpass","楼底门洞",gate[0]-X,2.13,gate[2]-Z,0,.015)
  ].concat(marketCourt.spawns);
  return Object.freeze({author:author,DISTRICT:{id:ID,name:NAME,bounds:BOUNDS},SPAWNS:SPAWNS,LANES:LANES,WALK_PATHS:WALKS,
    COURT_WALK:marketCourt.access,VENDORS:VENDORS,PASSAGES:PORTALS});
});
