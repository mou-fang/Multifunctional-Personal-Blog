/* Two real ground-floor recesses on the same narrow Loom Court passage. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleAquariumSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var ID="loom-aquarium",FLOOR=.421,STREET=.3775,HEAD=3.19,ORIGIN_Z=2044;
  var METAL={material:21},TILE={material:24,wx:.28,wy:.245},PLASTER={material:23,wx:.36,wy:.24,detail:1};
  var SHEET={material:22,wx:.135,wy:.17},WOOD={material:26},GLASS={material:16,solid:false};
  var GREEN=[.337,.470,.400],TEAL=[.326,.495,.475],OCHRE=[.547,.394,.273],IVORY=[.682,.686,.586];
  var DARK=[.249,.291,.250],STEEL=[.441,.493,.456],PINE=[.456,.367,.257],RUBBER=[.283,.323,.280];
  var START={x:-3.86,z:4.1},DOCK={x:3.32,z:-4.81},WAIT_X=-1.90,STAND={x:4.76,y:FLOOR+.712,z:DOCK.z};

  function common(b,room,p){
    var w=room.width,d=room.depth,t=room.tint;
    p("recess-floor",d/2,(FLOOR+.36)/2,0,d+.016,FLOOR-.36,w,t,TILE);
    p("threshold-edge",.071,FLOOR+.011,0,.136,.018,w-.18,STEEL,{material:21,solid:false});
    p("back-tile-band",d-.028,1.04,0,.058,1.21,w-.08,room.wash,TILE);
    p("rear-conduit",d-.066,2.56,0,.104,.061,w-.39,DARK,METAL);
    p("front-angle",-.022,HEAD+.057,0,.156,.110,w+.112,DARK,METAL);
    p("tin-drip-edge",-.105,HEAD+.66,0,.375,.102,w+.24,room.wash,SHEET);
    p("strip-light-case",1.47,HEAD-.097,0,.191,.160,1.38,GREEN,METAL);
    p("strip-light",1.47,HEAD-.190,0,.137,.045,1.24,[.88,.90,.68],
      {material:6,emission:2.32,parameter:7.0,solid:false});
    for(var side of [-1,1]){
      var lip=side*(w/2-.05);
      p("jamb-"+side,.07,1.74,lip,.18,2.64,.093,t,PLASTER);
      p("rolled-side-gate-"+side,.45,1.72,lip-side*.08,.66,2.51,.081,DARK,SHEET);
      p("toe-tile-"+side,d*.52,.62,lip,d-.17,.38,.082,room.wash,TILE);
    }
    Alley.chineseSign(b,room.id+"-sign",room.wall+room.side*.102,HEAD+.36,room.z,w*.65,.49,
      room.side*Math.PI/2,room.sign,room.wash);
  }

  function workshop(p){
    p("test-washstand-base",3.44,.756,1.51,1.32,.66,1.79,DARK,TILE);
    p("test-washstand-bed",3.44,1.147,1.51,1.40,.121,1.85,IVORY,TILE);
    for(var [i,s] of [-1,1].entries()){
      p("enamel-front-rim-"+i,3.44+s*.645,1.265,1.51,.11,.142,1.85,IVORY,TILE);
      p("enamel-end-rim-"+i,3.44,1.265,1.51+s*.865,1.40,.142,.11,IVORY,TILE);
      p("quench-ledge-"+i,2.92+s*.66,1.496,2.39,.072,.59,.094,OCHRE,METAL);
    }
    p("pressure-test-water",3.44,1.214,1.51,1.13,.015,1.55,[.26,.35,.31],{material:3,solid:false});
    p("drain-strainer",2.52,FLOOR+.009,1.48,.16,.016,1.44,DARK,{material:22,wy:.065,solid:false});
    p("frame-bench",3.62,.898,-1.93,1.41,.93,1.53,PINE,WOOD);
    p("bench-brass-edge",2.91,1.365,-1.93,.064,.056,1.53,OCHRE,METAL);
    p("clamp-board",4.277,1.935,-1.88,.063,1.12,1.52,[.392,.372,.284],SHEET);
    for(var i=0;i<7;i++){
      var v=-2.46+.17*i;
      p("hanging-clamp-"+i,4.20,2.34-(i%3)*.21,v,.125,.208+(i%3)*.074,.038,STEEL,METAL);
      p("clamp-grip-"+i,4.151,2.30-(i%3)*.21,v,.077,.066,.119,OCHRE,METAL);
    }
    for(var i=0;i<4;i++){
      var v=-2.43+i*.264;
      p("cut-glass-"+i,3.59,1.64+i*.04,v,1.02,.48+i*.08,.021,[.541,.684,.605],
        {material:16,solid:false,roll:-.055});
      p("rubber-divider-"+i,3.52,1.415,v,1.11,.063,.064,RUBBER,METAL);
    }
    p("rubber-dry-mat",1.86,FLOOR+.009,.05,.85,.017,1.39,RUBBER,{material:22,wx:.071,wy:.084,solid:false});
    p("yellow-cart-mark",1.41,FLOOR+.004,.06,.033,.008,1.37,[.65,.531,.271],{material:24,solid:false});
  }

  function aquarium(p){
    var tableReach=STAND.x-1.14;
    p("delivery-rack-worktop",tableReach-.049,STAND.y-.049,0,1.48,.098,1.30,STEEL,METAL);
    for(var u of [tableReach-.66,tableReach+.61])for(var v of [-.55,.55]){
      p("delivery-rack-leg-"+u+"-"+v,u,.751,v,.104,.655,.107,GREEN,METAL);
    }
    p("delivery-rack-brace",tableReach,.63,0,1.37,.104,.087,DARK,METAL);
    p("rubber-transfer-shelf",tableReach-.72,STAND.y-.011,0,.13,.022,1.24,RUBBER,METAL);
    p("stock-rack-foot",3.20,.749,2.24,2.35,.66,1.10,TEAL,METAL);
    p("stock-rack-shelf",3.20,1.119,2.24,2.40,.082,1.13,DARK,METAL);
    p("stock-light",3.14,2.23,2.24,2.24,.075,.29,[.71,.83,.65],
      {material:6,emission:1.96,parameter:4.3,solid:false});
    p("filter-pressure-box",4.32,1.736,-2.38,.53,.58,.75,GREEN,METAL);
    p("pressure-gauge",4.032,1.81,-2.33,.041,.21,.23,[.74,.73,.57],METAL);
    p("airline-tray",4.16,2.59,1.36,.175,.099,2.73,DARK,SHEET);
    for(var i=0;i<4;i++){
      var v=.34+i*.52;
      p("filter-jug-"+i,4.29,.75,v,.34,.54,.32,i%2?TEAL:IVORY,METAL);
      p("filter-jug-cap-"+i,4.29,1.039,v,.20,.072,.19,DARK,METAL);
    }
    p("recess-drip-mat",.63,FLOOR+.009,-.02,.81,.017,2.41,RUBBER,{material:22,wx:.083,wy:.066,solid:false});
    p("backwall-rate-card",4.76,2.06,1.39,.038,.651,.48,[.69,.66,.51],PLASTER);
  }

  function create(plan){
    var lane=plan.network.roads.find(function(r){return r.id==="loom-court-side-alley-3-0";});
    var row=plan.rows[3],origin=[lane.cross,ORIGIN_Z];
    function world(x,z){return [origin[0]+x,origin[1]+z];}
    function room(id,lot,side,z,width,depth,wash,sign,fit){
      var wall=side>0?lot.right:lot.left,inner=wall-side*depth,mid=origin[1]+z;
      var record={id:ID+"-"+id,side:side,width:width,depth:depth,wall:wall,z:mid,head:HEAD,
        tint:lot.style.wall,wash:wash,sign:sign,cut:[Math.min(wall,inner),Math.max(wall,inner),mid-width/2,mid+width/2]};
      record.author=function(b){
        function p(tag,u,y,v,w,h,d,color,material){b.part(record.id+"-"+tag,wall-side*u,y,mid+v,w,h,d,color,material);}
        common(b,record,p);fit(p);
      };
      lot.sideRoom=record;
      return record;
    }
    function spawn(id,label,x,y,z,yaw,pitch){
      var at=world(x,z);
      return {id:ID+"-"+id,name:"棉織巷 · "+label,x:at[0],y:y,z:at[1],yaw:yaw,pitch:pitch};
    }
    var shop=room("repair",row.lots[0],1,START.z,5.74,4.40,OCHRE,31,workshop);
    var store=room("store",row.lots[1],-1,DOCK.z,5.76,4.85,TEAL,32,aquarium);
    lane.junctionAt=2051.40;
    function passage(id,x0,z0,x1,z1){return {id:ID+"-"+id,site:"metro/loom-court",precise:true,
      points:[world(x0,z0),world(x1,z1)].map(function(p){return [p[0],2.11,p[1]];})};}
    return Object.freeze({id:ID,x:origin[0],z:origin[1],lane:lane.id,world:world,shop:shop,store:store,
      start:START,waitX:WAIT_X,dock:DOCK,stand:STAND,floor:FLOOR,street:STREET,
      spawns:[spawn("repair","玻璃試水間",-.27,2.05,6.13,-1.14,-.084),
        spawn("lane","側弄讓車",.028,2.045,-8.12,3.08,-.089),
        spawn("store","金魚檔接缸",2.44,2.12,-6.60,2.26,-.194)],
      passages:[passage("repair",0,START.z,-3.00,START.z),passage("alley",0,7.18,0,-8.12),
        passage("store",0,DOCK.z,2.89,DOCK.z)]});
  }
  return Object.freeze({create:create});
});
