/* Side rooms occupy real cuts in the parcel plan, with their own working floor. */
(function(root,factory){var node=typeof module==="object"&&module.exports,api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);if(node)module.exports=api;if(root)root.CityShuttleAmenities=api;})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var FLOOR=.421,HEAD=3.15;
  var TAP={offset:.706,top:1.355,bottom:1.172};
  var STEEL={material:21,glyph:"|"},TILE={material:23,wx:.145,wy:.145,detail:3,glyph:":"};
  var METAL=[.49,.54,.52],PIPE=[.27,.33,.31],WOOD=[.49,.35,.24],GLAZE=[.69,.71,.64];
  var TYPES={
    water:{name:"街坊水房",width:4.64,depth:3.58,reach:1.35,sign:20,color:[.45,.60,.55],mode:"wash",seconds:4.9,profile:7},
    laundry:{name:"公用洗衣間",width:5.58,depth:4.13,reach:1.86,sign:26,color:[.50,.58,.65],mode:"collect",seconds:5.8,profile:16},
    mail:{name:"街坊收件處",width:4.66,depth:3.47,reach:1.34,sign:27,color:[.60,.53,.39],mode:"collect",seconds:3.7,profile:4},
    repair:{name:"街坊修理間",width:5.38,depth:4.04,reach:1.37,sign:28,color:[.57,.44,.37],mode:"collect",seconds:5.1,profile:20}
  };
  // District, row / strip / parcel, side, use, centre on the facade, direction of approach.
  var LOCATIONS=[
    ["rongqiao","1-0-4",1,"laundry",.58,-1],["rongqiao","3-1-2",-1,"mail",.56,1],
    ["rongqiao","4-1-5",1,"repair",.60,1],["rongqiao","7-0-2",1,"water",.47,-1],
    ["tangxi","1-0-3",1,"water",.45,1],["tangxi","3-1-2",-1,"repair",.60,-1],
    ["tangxi","4-0-5",1,"laundry",.61,1],["tangxi","6-1-5",-1,"mail",.53,-1],
    ["ferry-village","1-1-3",-1,"water",.49,1],["ferry-village","3-0-3",1,"mail",.54,-1],
    ["ferry-village","4-1-2",1,"laundry",.57,1],["ferry-village","6-0-4",-1,"repair",.48,-1],
    ["dock-village","0-0-2",1,"mail",.49,-1],["dock-village","2-1-2",1,"repair",.53,1],
    ["dock-village","4-0-1",-1,"laundry",.55,1],["dock-village","5-1-3",-1,"water",.48,-1],
    ["loom-court","1-0-1",-1,"mail",.52,-1],["loom-court","4-1-0",1,"water",.54,1],
    ["loom-court","7-1-4",-1,"repair",.56,-1],["loom-court","8-0-2",1,"laundry",.53,1],
    ["nancang","5-1-0",-1,"water",.273,-1],["nancang","5-0-2",1,"laundry",.752,1],
    ["nancang","6-0-1",-1,"mail",.47,-1],["nancang","12-1-1",1,"repair",.52,1]
  ];
  function attach(layouts,locations){
    return (locations||LOCATIONS).map(function(spec){
      var district=spec[0],plan=layouts.find(function(p){return p.district.id===district;});
      var row=plan.rows[Number(spec[1].split("-")[0])],side=spec[2],use=spec[3];
      var custom=typeof use==="object",type=custom?use:TYPES[use],key=custom?type.id:use;
      var index=row.lots.findIndex(function(lot){return lot.id==="parcel-"+spec[1];}),lot=row.lots[index];
      var laneId=district+"-side-alley-"+row.id+"-"+(index+(side<0?-1:0));
      var lane=plan.network.roads.find(function(road){return road.id===laneId;});
      if(!lot||!lane)throw new Error("Unconnected alley room: "+spec.join("/"));
      var x=side<0?lot.left:lot.right,z=lot.north+lot.d*spec[4],half=type.width/2;
      var deep=x-side*type.depth,finish=type.color.map(function(c,i){return c*.68+lot.style.wall[i]*.32;});
      var room={id:district+"-"+key+"-bay",name:plan.district.name+" · "+type.name,district:district,
        lot:lot.id,type:key,layout:type,x:x,z:z,side:side,lane:lane.cross,approach:spec[5],finish:finish,
        cut:[Math.min(x,deep),Math.max(x,deep),z-half,z+half],head:HEAD,elevation:plan.district.elevation||0};
      if(side>0)lane.junctionAt=z-spec[5]*(half+.72);
      lot.sideRoom=room;
      return room;
    });
  }
  function inward(room,depth){return room.x-room.side*depth;}
  function walk(room){
    var type=room.layout,z=room.z,s=room.approach,x=room.lane;
    var gap=Math.abs(x-room.x),curve=Math.min(.63,gap*.40);
    var visit={mode:type.mode,seconds:type.seconds};
    var height=room.elevation||0;
    if(room.type==="water")visit.tap=[inward(room,type.depth-TAP.offset),TAP.top+height,z,TAP.bottom+height];
    return {id:room.id+"-visit",points:[[x,.3775,z+s*4.50],[x,.3775,z+s*curve],
      [inward(room,-gap+curve),.3775,z],[inward(room,.32),FLOOR,z],
      [inward(room,type.depth-type.reach),FLOOR,z]].map(function(p){return [p[0],p[1]+height,p[2]];}),
      people:1,profiles:[type.profile],speed:.98,spread:.29,corridor:.46,phase:.18,
      visit:visit};
  }
  function passage(room,site){
    var eye=2.16+(room.elevation||0);
    return {id:room.id+"-flight",site:site||"metro/"+room.district,precise:true,
      points:[[room.lane,eye,room.z],[inward(room,room.layout.depth-2.30),eye,room.z]]};
  }
  function spawn(room){
    var yaw=-room.side*Math.PI/2;
    return {id:room.id,name:room.name,x:room.lane,y:2.16+(room.elevation||0),z:room.z,yaw:yaw,pitch:-.04};
  }
  function draw(b,room,fixtures){
    var data=room.layout,w=data.width,d=data.depth,tint=room.finish,id=room.lot+"-room-"+room.type;
    function part(tag,u,y,v,depth,height,width,color,options){
      b.part(id+"-"+tag,inward(room,u),y,room.z+v,depth,height,width,color,options);
    }
    function pipe(tag,a,c,width,color){
      function point(p){return [inward(room,p[0]),p[1],room.z+p[2]];}
      b.beam(id+"-"+tag,point(a),point(c),width,color,STEEL);
    }
    function disk(tag,u,y,v,radius,thickness,color,options){
      b.cylinder(id+"-"+tag,inward(room,u),y,room.z+v,radius,thickness,radius,color,
        Object.assign({roll:Math.PI/2,material:21,glyph:"o"},options));
    }
    function drain(tag,u,v,depth,width){
      part(tag,u,FLOOR+.008,v,depth,.016,width,[.25,.29,.27],{material:22,wy:.087,wx:.087,glyph:"=",solid:false});
    }
    var mouth=.042;
    part("sill-floor",d/2,(.36+FLOOR)/2,0,d+.017,FLOOR-.36,w,[.54,.53,.47],{material:24,wx:.32,wy:.32});
    part("front-wear-strip",.15,FLOOR+.008,0,.27,.015,w-.15,[.39,.44,.40],{material:21,glyph:"-",solid:false});
    part("rear-tile-band",d-.026,1.04,0,.056,1.21,w-.07,tint,TILE);
    for(var side of [-1,1]){
      var edge=side*(w*.5-.05);
      part("jamb-"+side,mouth,1.76,edge,.21,2.68,.103,tint,{material:27,glyph:"|"});
      part("skirting-"+side,d*.5,.61,edge,d-.15,.35,.095,[.39,.45,.41],TILE);
      part("gate-parked-"+side,.43,1.71,edge-side*.072,.66,2.55,.079,[.39,.45,.42],
        {material:10,wx:.18,wy:.23,glyph:"|"});
      part("gate-foot-"+side,.69,.57,edge-side*.073,.094,.235,.085,PIPE,STEEL);
      part("rear-bumper-"+side,d-.17,1.16,edge-side*.17,.31,.16,.17,METAL,STEEL);
    }
    part("ceiling-tray",d*.57,HEAD-.09,-w*.38,d*.70,.094,.18,METAL,{material:22,wy:.07,glyph:"-"});
    var glow=room.type==="laundry"?[.88,.94,.92]:[.96,.87,.65];
    part("lamp-bracket",d*.49,HEAD-.106,0,.23,.12,1.36,PIPE,STEEL);
    part("room-light",d*.49,HEAD-.199,0,.14,.069,1.19,glow,{material:6,emission:2.23,parameter:6.5,glyph:"-",solid:false});
    part("angle-iron-header",-.029,HEAD+.049,0,.17,.12,w+.18,PIPE,STEEL);
    Alley.chineseSign(b,id+"-sign",inward(room,-.058),HEAD+.348,room.z,w*.69,.46,room.side*Math.PI/2,data.sign,tint);
    // A slim wet-weather hood and power drop keep the middle of the alley clear.
    part("rain-edge",-.128,HEAD+.622,0,.44,.080,w+.30,tint,{material:22,wx:.15,wy:.135,glyph:"-"});
    pipe("service-drop",[.12,2.83,w*.44],[.12,1.34,w*.44],.041,PIPE);
    part("switch",.12,1.43,w*.426,.129,.21,.14,METAL,STEEL);

    if(fixtures){
      fixtures(part,pipe,disk,drain);
    }else if(room.type==="water"){
      var basin=d-.49,span=w-.83,copper=[.54,.37,.25];
      part("washstand",basin,.743,0,.76,.64,span-.14,tint,TILE);
      part("basin-bed",basin,1.10,0,.81,.13,span,GLAZE,TILE);
      part("basin-front-rim",basin-.38,1.194,0,.095,.126,span,GLAZE,TILE);
      part("basin-back-rim",basin+.377,1.225,0,.091,.19,span,GLAZE,TILE);
      part("standing-water",basin+.02,TAP.bottom,0,.61,.011,span-.21,[.25,.36,.34],
        {material:3,glyph:"~",solid:false});
      pipe("water-manifold",[d-.092,1.47,-span*.48],[d-.092,1.47,span*.48],.068,copper);
      for(var j of [-1,0,1]){
        var v=j*(span*.31);
        part("basin-divider-"+j,basin,1.198,v+span*.15,.69,.102,.079,GLAZE,TILE);
        pipe("tap-body-"+j,[d-.114,1.47,v],[basin-.06,1.47,v],.043,copper);
        pipe("tap-spout-"+j,[basin-.06,1.47,v],[d-TAP.offset,TAP.top,v],.039,copper);
        if(j!==room.missingTapKey)pipe("tap-key-"+j,[basin+.12,1.51,v-.071],[basin+.12,1.51,v+.071],.035,METAL);
      }
      pipe("feed-riser",[d-.11,.51,span*.48],[d-.11,1.48,span*.48],.078,copper);
      part("soap-bottle",basin+.23,1.306,-span*.35,.091,.16,.108,[.69,.66,.36],{material:21});
      part("bottle-pump",basin+.24,1.414,-span*.35,.125,.058,.053,METAL,STEEL);
      part("drying-rack",d-.59,2.14,-span*.26,.53,.055,1.48,PIPE,STEEL);
      part("work-rag",d-.84,1.91,-span*.25,.027,.43,.44,[.64,.62,.48],{material:13,glyph:"~",solid:false});
      b.cylinder(id+"-pail",inward(room,1.02),.608,room.z+w*.34,.244,.369,.244,[.46,.30,.22],
        {material:21,parameter:1.16,glyph:"o"});
      pipe("pail-handle",[1.02,.757,w*.34-.232],[1.02,.86,w*.34+.232],.033,METAL);
      drain("floor-channel",d-1.14,0,.23,span+.18);
    }else if(room.type==="laundry"){
      var machines=[-1.56,0,1.56],panel=d-.67;
      for(var i=0;i<machines.length;i++){
        var v=machines[i],tag="washer-"+i,caseTint=i===0?[.59,.67,.65]:[.70,.71,.67];
        part(tag+"-cabinet",panel,1.041,v,1.08,1.19,1.28,caseTint,{material:21});
        part(tag+"-rubber-foot",panel,.468,v,.92,.101,1.16,PIPE,{material:13});
        part(tag+"-drum-plate",panel-.552,1.008,v,.061,.80,1.01,caseTint,STEEL);
        disk(tag+"-door-rim",panel-.604,1.007,v,.365,.086,METAL);
        disk(tag+"-rubber-gasket",panel-.653,1.007,v,.318,.049,[.16,.20,.20]);
        disk(tag+"-door-glass",panel-.687,1.007,v,.286,.033,[.28,.39,.41],{material:16});
        disk(tag+"-window-edge",panel-.704,1.007,v,.25,.018,[.29,.39,.40],{material:16,solid:false});
        part(tag+"-handle",panel-.695,1.05,v+.312,.076,.128,.056,caseTint,STEEL);
        part(tag+"-hinge",panel-.65,1.03,v-.363,.12,.178,.078,METAL,STEEL);
        part(tag+"-coin-controls",panel-.566,1.48,v,.073,.194,1.14,[.30,.39,.42],STEEL);
        part(tag+"-coin-slot",panel-.616,1.506,v+.292,.025,.027,.105,GLAZE,STEEL);
        disk(tag+"-cycle-knob",panel-.632,1.48,v-.297,.062,.077,METAL);
        part(tag+"-indicator",panel-.618,1.531,v-.098,.024,.029,.053,[.47,.68,.50],{material:6,emission:.32,solid:false});
        pipe(tag+"-feed",[d-.08,1.70,v-.39],[d-.08,2.08,v-.39],.056,PIPE);
        part(tag+"-manual",d-.047,2.22,v,.059,.41,.54,[.65,.66,.57],{material:24,glyph:":"});
      }
      pipe("cold-line",[d-.085,2.08,-2.16],[d-.085,2.08,2.16],.072,METAL);
      if(["nancang","loom-court","tangxi"].includes(room.district)){
        var v=room.district==="loom-court"?1.56:-1.56;
        part("dryer-mount",panel,1.679,v,1.06,.066,1.26,PIPE,STEEL);
        part("dryer",panel+.059,2.242,v,.976,1.064,1.26,[.64,.65,.59],{material:21});
        disk("dryer-door-frame",panel-.449,2.155,v,.352,.085,[.55,.57,.52]);
        disk("dryer-window",panel-.496,2.155,v,.294,.022,[.30,.39,.42],{material:16});
        part("dryer-pull",panel-.513,2.158,v+.303,.063,.144,.066,METAL,STEEL);
        part("dryer-switchboard",panel-.449,2.635,v,.069,.168,1.05,PIPE,STEEL);
        disk("dryer-heat-knob",panel-.490,2.636,v+.36,.055,.074,GLAZE);
      }
      part("folding-shelf",.94,1.247,-w*.39,1.39,.095,.68,WOOD,{material:26});
      for(var i=0;i<3;i++){
        part("folded-towel-"+i,.95,1.326+i*.09,-w*.39,.65-i*.11,.091,.39+i*.02,
          i%2?[.66,.61,.48]:[.41,.54,.61],{material:13,glyph:"~",solid:false});
      }
      pipe("folding-shelf-brace",[.89,.84,-w*.48],[.89,1.20,-w*.31],.059,PIPE);
      drain("machine-channel",d-1.05,0,.21,w-.28);
    }else if(room.type==="mail"){
      var frame=d-.37,tag="wall-cubbies";
      part(tag+"-plinth",frame,.625,0,.62,.40,3.77,tint,TILE);
      part(tag+"-back",d-.047,1.56,0,.081,1.47,3.76,WOOD,{material:26});
      for(var i=0;i<5;i++){
        part(tag+"-upright-"+i,frame,1.56,(i-2)*.92,.65,1.48,.073,WOOD,{material:26,glyph:"|"});
      }
      for(var j=0;j<4;j++)part(tag+"-shelf-"+j,frame,.827+j*.489,0,.65,.080,3.76,WOOD,{material:26});
      [[-1.39,0,.55,.33],[-.43,0,.35,.31],[.50,0,.59,.39],[1.36,0,.41,.23],
        [-1.40,1,.67,.28],[-.53,1,.48,.32],[.43,1,.51,.38],[1.33,2,.46,.27]].forEach(function(box,i){
        var h=box[3],u=frame-.061,y=.867+box[1]*.489+h/2,v=box[0],tag="parcel-"+i;
        part(tag,u,y,v,.44,h,box[2],i%2?[.57,.43,.29]:[.69,.56,.37],{material:26,glyph:"-"});
        part(tag+"-sealing-strip",u-.226,y,v,.012,h*.88,.063,[.59,.49,.31],{material:26,solid:false});
        part(tag+"-address-slip",u-.236,y+h*.16,v-.13,.009,.079,.16,[.74,.73,.64],{material:24,glyph:":",solid:false});
      });
      part("address-board",.77,1.86,-w*.485,1.04,1.00,.074,[.38,.40,.32],{material:26});
      for(var i=0;i<4;i++){
        part("notice-sheet-"+i,.45+i*.21,1.86+(i%2)*.17,-w*.462,.16,.25,.014,
          i%2?[.69,.63,.44]:[.72,.72,.62],{material:24,glyph:":",solid:false});
      }
      part("sorting-ledge",1.19,1.24,w*.392,1.18,.093,.60,WOOD,{material:26,glyph:"-"});
      pipe("ledge-bracket",[.95,.92,w*.483],[.95,1.20,w*.19],.057,PIPE);
      part("paper-register",1.11,1.305,w*.38,.36,.044,.28,[.69,.68,.55],{material:24,glyph:"="});
      part("rubber-entry-mat",.74,FLOOR+.012,0,1.24,.020,1.49,[.25,.28,.25],
        {material:22,wx:.059,wy:.061,glyph:"=",solid:false});
    }else{
      var bench=d-.52;
      part("bench-backing",d-.08,1.99,0,.092,1.21,w-.57,[.46,.42,.32],{material:26});
      part("bench-top",bench,1.17,0,.84,.13,w-.68,WOOD,{material:26,glyph:"-"});
      part("bench-shelf",bench,.692,0,.69,.093,w-.75,WOOD,{material:26});
      for(var side of [-1,1]){
        var leg=side*(w*.5-.52);
        part("bench-leg-"+side,bench-.30,.798,leg,.116,.744,.112,PIPE,STEEL);
        part("bench-cleat-"+side,bench,.798,leg,.70,.10,.094,PIPE,STEEL);
      }
      part("vise-base",bench,1.306,-.67,.34,.143,.36,[.34,.45,.44],STEEL);
      part("vise-jaw-fixed",bench+.119,1.46,-.67,.123,.16,.27,METAL,STEEL);
      part("vise-jaw-slide",bench-.127,1.46,-.67,.095,.155,.27,PIPE,STEEL);
      pipe("vise-handle",[bench-.252,1.382,-.89],[bench-.252,1.421,-.46],.033,METAL);
      for(var i=0;i<5;i++){
        var v=(i-2)*.42;
        pipe("hanging-tool-"+i,[d-.163,1.67,v+.032],[d-.166,1.99+i*.053,v-.034],.037,METAL);
        disk("tool-end-"+i,d-.169,1.996+i*.053,v-.038,.061,.029,METAL);
      }
      part("tool-drawer",bench,.895,w*.24,.51,.30,.83,[.51,.32,.23],{material:22,wy:.10,glyph:"="});
      part("drawer-pull",bench-.285,.94,w*.24,.074,.062,.37,METAL,STEEL);
      part("parts-tin",bench-.05,1.323,w*.29,.28,.171,.34,[.51,.53,.45],STEEL);
      if(room.district==="dock-village"){
        var drill=w*-.32,iron=[.34,.44,.41];
        part("drill-base",bench,1.289,drill,.54,.10,.49,iron,STEEL);
        pipe("drill-post",[bench+.156,1.316,drill],[bench+.156,2.097,drill],.079,METAL);
        part("drill-motor",bench+.035,2.083,drill,.52,.244,.30,iron,{material:22,wy:.065});
        pipe("drill-bit",[bench-.113,1.988,drill],[bench-.113,1.67,drill],.044,METAL);
        part("drill-bed",bench-.094,1.594,drill,.385,.062,.34,iron,STEEL);
      }
      pipe("task-lamp-arm",[d-.135,2.46,-.91],[d-.82,2.34,-.81],.062,PIPE);
      part("task-lamp-shade",d-.84,2.31,-.81,.28,.111,.31,tint,STEEL);
      part("task-lamp",d-.84,2.237,-.81,.18,.039,.19,[.95,.85,.60],{material:6,emission:1.83,parameter:3.8,glyph:"-",solid:false});
      Alley.repairBike(b,id+"-parked-bicycle",inward(room,1.57),room.z+w*.5-1.0);
      part("work-mat",d-1.36,FLOOR+.012,0,.86,.018,1.37,[.27,.29,.26],
        {material:22,wx:.08,wy:.08,glyph:"=",solid:false});
    }
  }
  return Object.freeze({attach:attach,walk:walk,passage:passage,spawn:spawn,draw:draw});
});
