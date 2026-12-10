/* An old breakfast stall and the new Golden Court share the tower square's west walkway. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-geometry.js"):root.CityShuttleGeometry);
  if(node)module.exports=api;
  if(root)root.CityShuttleOpeningSites=api;
})(typeof window!=="undefined"?window:globalThis,function(G){
  "use strict";
  var ID="golden-court-opening",NAME="花背巷口 · 金棠会客厅",X=901,Z=1359;
  var PLAZA=.36,STALL=.389,FOYER=.412;
  var GRIDDLE=Object.freeze([-7.38,1.287,-.32]);
  var DISH=Object.freeze([6.80,1.382,4.14]);
  var RIBBON=Object.freeze({x:5.42,near:1.40,far:4.38,y:1.365,sag:.083});
  var BRASS=[.69,.525,.279],PORCELAIN=[.86,.85,.76],ONYX=[.222,.332,.310],WOOD=[.37,.258,.177];
  var MORTAR=[.43,.421,.362],SOOT=[.214,.228,.201],TIN=[.342,.415,.376],OXIDE=[.57,.317,.211];
  var METAL={material:21},PAINT={material:23,wx:.33,wy:.24},STONE={material:24,wx:.49,wy:.87};
  var POLISHED={material:27,wx:1.03,wy:.83},TIMBER={material:26};
  var BOUNDS=Object.freeze([X-9.46,X+16.88,Z-2.40,Z+8.77]);

  function world(p){return [X+p[0],p[1],Z+p[2]];}
  function spawn(id,label,p,yaw,pitch){
    var at=world(p);
    return {id:ID+"-"+id,name:label,x:at[0],y:at[1],z:at[2],yaw:yaw,pitch:pitch};
  }
  var SPAWNS=Object.freeze([
    spawn("plaza","广州塔广场 · 金棠开业",[2.56,2.31,8.96],.488,-.075),
    spawn("stall","花背巷口 · 六元煎饼",[-2.35,2.065,1.39],-1.223,-.13),
    spawn("link","花背巷口 · 两边门面",[-.41,5.94,-13.2],3.067,-.265)
  ]);
  var PASSAGES=[
    {id:ID+"-connection",site:"metro/"+ID+"-stall",precise:true,
      points:[[-14.76,2.16,-5.55],[-9.91,2.16,-5.55],[-3.44,2.16,-4.67],[-3.1,2.16,2.58],[2.08,2.16,2.58]].map(world)},
    {id:ID+"-foyer",site:"metro/"+ID+"-court",precise:true,
      points:[[2.08,2.16,2.58],[5.42,2.16,2.58],[9.36,2.16,2.58],[12.04,2.16,2.58]].map(world)}
  ];

  function sign(b,id,x,y,z,w,h,index,tint,side){
    b.part(id+"-frame",x-side*.057,y,z,.093,h+.12,w+.15,tint,METAL);
    b.part(id+"-face",x,y,z,w,h,.027,tint,{material:20,detail:index,yaw:side*Math.PI/2,solid:false});
  }
  function outdoorStall(b){
    b.part("patched-apron",-6.34,.262,0,6.20,.254,4.72,MORTAR,STONE);
    b.part("rear-splash",-9.355,1.333,.11,.19,1.89,3.90,MORTAR,STONE);
    b.part("brick-toe",-9.213,.648,.12,.11,.515,3.83,[.47,.348,.265],{material:24,wx:.23,wy:.091});
    b.part("lime-plaster",-9.235,1.589,.27,.056,.881,2.97,[.624,.589,.49],PAINT);
    b.part("damp-line",-9.201,.926,-.14,.026,.192,3.11,[.335,.363,.31],PAINT);
    b.part("old-tile-turn",-8.763,.955,1.998,.927,1.143,.122,[.53,.481,.392],{material:24,wx:.215,wy:.109});
    var repairs=[[-7.71,-2.09,.91,.28],[-5.90,-1.62,1.37,.42],[-4.67,1.27,.68,.87],[-6.25,1.98,1.12,.22]];
    repairs.forEach(function(p,i){
      b.part("concrete-repair-"+i,p[0],STALL+.003,p[1],p[2],.006,p[3],[.545,.51,.422],
        {material:24,wx:.24,wy:.39,yaw:(i-1)*.16,solid:false});
    });
    b.part("channel",-5.46,STALL+.005,-1.98,2.51,.011,.22,SOOT,{material:21,solid:false});
    for(var i=0;i<22;i++)b.part("drain-slot-"+i,-6.62+i*.108,STALL+.014,-1.98,.037,.016,.213,TIN,{material:21,solid:false});
    b.part("grate-frame",-5.46,STALL+.012,-2.092,2.49,.018,.025,TIN,{material:21,solid:false});
    b.part("grate-inner-frame",-5.46,STALL+.012,-1.87,2.49,.018,.026,TIN,{material:21,solid:false});

    for(var z of [-1.857,1.865]){
      b.part("upright-shoe-"+z,-5.936,.49,z,.165,.204,.175,[.38,.40,.36],STONE);
      b.part("upright-"+z,-5.936,1.648,z,.071,2.405,.071,TIN,METAL);
      b.beam("knee-brace-"+z,[-5.937,2.448,z],[-6.50,2.816,z],.047,TIN,METAL);
    }
    b.beam("awning-rail",[-5.89,2.841,-2.12],[-5.89,2.841,2.09],.074,TIN,METAL);
    b.part("main-iron-roof",-7.71,3.053,-.08,3.50,.072,4.48,[.29,.34,.325],{roll:-.088,material:22,wx:.181});
    b.part("replacement-roof",-5.303,2.858,-.47,1.47,.057,3.31,[.411,.503,.47],{roll:-.093,material:22,wx:.144});
    b.part("overlap-rust",-6.031,2.951,-1.07,.25,.044,2.09,OXIDE,{roll:-.085,material:22,wx:.09});
    b.part("replacement-strap",-6.07,2.980,1.57,.096,.032,.68,[.67,.586,.408],{roll:-.085,material:21});
    b.beam("half-round-gutter",[-4.58,2.78,-2.14],[-4.58,2.744,1.206],.090,TIN,METAL);
    b.beam("tin-end-bend",[-4.58,2.744,1.206],[-4.71,2.64,1.257],.071,TIN,METAL);
    b.part("meter-case",-9.117,1.893,1.126,.174,.37,.31,SOOT,PAINT);
    b.part("meter-window",-9.019,1.939,1.127,.030,.142,.149,[.522,.558,.511],METAL);
    b.beam("meter-conduit",[-9.108,2.053,1.12],[-9.107,2.79,1.12],.029,TIN,METAL);
    b.part("tube-housing",-7.82,2.803,.24,.095,.091,1.11,SOOT,METAL);
    b.part("tube-diffuser",-7.82,2.754,.24,.056,.039,1.00,[.86,.823,.655],{material:6,emission:.27,solid:false});
    sign(b,"shop-sign",-5.13,2.605,-.27,2.72,.557,29,OXIDE,1);
    for(var edge of [-1,1])b.beam("sign-bracket-"+edge,[-5.12,2.94,-.27+edge*1.09],[-5.12,2.889,-.27+edge*1.09],.043,TIN,METAL);

    b.part("folded-cart-body",-7.423,.791,-.41,.79,.768,1.88,[.363,.442,.407],PAINT);
    b.part("cart-steel-top",-7.335,1.190,-.41,.97,.055,1.99,[.49,.515,.48],METAL);
    b.part("cart-front-panel",-6.997,.873,-.47,.086,.45,1.76,[.308,.359,.33],{material:22,wx:.121,wy:.16});
    b.part("cart-ledge-bank",-6.966,1.164,-.34,.43,.059,1.92,[.482,.516,.491],METAL);
    b.part("counter-pickup-edge",-6.71,1.197,-.34,.061,.054,1.94,[.648,.651,.548],METAL);
    b.part("paper-shelf",-6.962,1.209,.456,.37,.043,.321,[.74,.703,.574],{material:13,detail:20});
    for(var side of [-1,1]){
      var wheelZ=-.41+side*.72;
      b.cylinder("rubber-caster-"+side,-7.163,.477,wheelZ,.084,.06,.084,SOOT,{material:21,roll:Math.PI/2});
      b.cylinder("caster-hub-"+side,-7.126,.477,wheelZ,.025,.024,.025,[.54,.54,.46],{material:21,roll:Math.PI/2});
      b.part("bracket-"+side,-7.157,.552,wheelZ,.097,.116,.08,TIN,METAL);
    }
    b.cylinder("griddle-shell",GRIDDLE[0],1.22,GRIDDLE[2],.366,.101,.439,SOOT,METAL);
    b.cylinder("seasoned-iron",GRIDDLE[0],GRIDDLE[1]-.026,GRIDDLE[2],.337,.052,.414,[.226,.219,.179],METAL);
    b.cylinder("oil-darkening",GRIDDLE[0]+.037,GRIDDLE[1]+.002,GRIDDLE[2]-.044,.265,.004,.315,[.262,.245,.187],
      {material:21,solid:false});
    b.part("egg-holder",-7.35,1.231,-1.084,.50,.041,.423,[.461,.442,.337],{material:13,detail:20});
    for(var egg=0;egg<8;egg++){
      b.ball("egg-"+egg,-7.53+egg%2*.125,1.281,-1.239+Math.floor(egg/2)*.091,.033,.046,.032,
        egg%3===1?[.746,.593,.424]:[.791,.714,.559],{material:26,solid:false});
    }
    for(var cup of [{z:.204,color:[.61,.342,.194]},{z:.48,color:[.343,.473,.266]}]){
      b.cylinder("prep-cup-"+cup.z,-7.40,1.249,cup.z,.104,.114,.104,[.60,.634,.578],METAL);
      b.cylinder("prep-ingredient-"+cup.z,-7.40,1.307,cup.z,.081,.018,.081,cup.color,{material:26,solid:false});
    }
    b.cylinder("sauce-bottle",-7.588,1.351,.365,.04,.213,.037,[.491,.236,.151],{material:27});
    b.cylinder("sauce-cap",-7.588,1.469,.365,.026,.036,.025,[.679,.372,.197],METAL);
    b.part("stool-seat",-8.61,.836,1.21,.377,.047,.392,[.479,.357,.249],TIMBER);
    for(var x of [-8.744,-8.476])for(var z of [1.07,1.35]){
      b.beam("stool-leg-"+x+"-"+z,[x,.408,z],[x,.812,z],.031,TIN,METAL);
    }
    b.part("wash-pail",-8.79,.563,1.637,.38,.35,.34,[.316,.421,.402],PAINT);
    b.part("bucket-water",-8.79,.729,1.637,.329,.017,.298,[.216,.296,.272],{material:35,solid:false});
    b.part("towel",-9.012,1.42,-1.445,.06,.404,.281,[.638,.565,.441],{material:13,detail:20,pitch:.088});
  }

  function facade(b,id,a,c,panes){
    var dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
    var sill=.74,head=3.584,span=length/panes;
    function at(t){return [a[0]+dx*t,a[1]+dz*t];}
    var p=at(.5);
    b.part(id+"-stone-kerb",p[0],(FOYER+sill)/2,p[1],length,.74-FOYER,.22,ONYX,{material:27,yaw:yaw});
    b.part(id+"-glazing-head",p[0],head+.029,p[1],length+.04,.119,.21,BRASS,{material:21,yaw:yaw});
    for(var i=0;i<panes;i++){
      p=at((i+.5)/panes);
      b.part(id+"-glass-"+i,p[0],(sill+head)/2,p[1],span-.041,head-sill,.037,[.62,.79,.735],
        {material:35,detail:.215,yaw:yaw});
    }
    for(var j=0;j<=panes;j++){
      p=at(j/panes);
      b.part(id+"-brass-mullion-"+j,p[0],(sill+head)/2,p[1],.063,head-sill,.099,BRASS,{material:21,yaw:yaw});
    }
  }
  function stanchion(b,id,z){
    var x=RIBBON.x;
    b.cylinder(id+"-marble-foot",x,.468,z,.216,.112,.216,ONYX,POLISHED);
    b.cylinder(id+"-foot-edging",x,.526,z,.182,.034,.182,BRASS,METAL);
    b.cylinder(id+"-stem",x,.934,z,.043,.819,.043,BRASS,METAL);
    b.ball(id+"-finial",x,1.395,z,.075,.073,.075,BRASS,METAL);
    b.part(id+"-hinged-tongue",x,RIBBON.y,z,.076,.067,.142,BRASS,METAL);
  }
  function armchair(b,id,x,z,yaw){
    var s=Math.sin(yaw),c=Math.cos(yaw),leather=[.452,.324,.230];
    function part(tag,px,y,pz,w,h,d,tint,options){
      b.part(id+"-"+tag,x+px*c+pz*s,y,z-px*s+pz*c,w,h,d,tint,Object.assign({yaw:yaw},options));
    }
    part("wood-shell",0,.742,0,.823,.197,.797,WOOD,TIMBER);
    part("seat-cushion",0,.879,.01,.685,.149,.716,leather,{material:13});
    part("back-frame",0,1.094,-.364,.796,.69,.085,WOOD,{material:26,pitch:-.14});
    part("tufted-back",0,1.106,-.305,.683,.546,.122,leather,{material:13,pitch:-.14});
    for(var side of [-1,1]){
      part("arm-"+side,side*.373,1.072,.014,.109,.083,.779,WOOD,TIMBER);
      for(var end of [-1,1])part("leg-"+side+"-"+end,side*.325,.536,end*.314,.061,.238,.061,BRASS,METAL);
      part("seat-piping-"+side,side*.330,.900,.015,.026,.034,.706,[.611,.476,.331],{material:13});
    }
  }
  function pavilion(b){
    b.part("light-terrazzo-forecourt",9.18,.378,3.15,15.40,.036,11.24,[.69,.674,.605],{material:27,wx:1.18,wy:.96});
    b.part("flush-entry-threshold",6.277,.407,3.02,.66,.011,3.79,BRASS,{material:21,solid:false});
    b.part("interior-terrazzo",11.28,.396,2.95,10.26,.032,9.29,[.64,.676,.615],POLISHED);
    b.part("walkway-west-inlay",3.03,.4,3.18,.032,.008,9.94,BRASS,{material:21,solid:false});
    b.part("walkway-south-inlay",9.72,.4,8.408,13.37,.008,.028,BRASS,{material:21,solid:false});
    b.part("walkway-north-inlay",9.49,.4,-2.04,12.91,.008,.028,BRASS,{material:21,solid:false});
    for(var line=0;line<7;line++){
      b.part("terrazzo-expansion-joint-"+line,8.48+line*1.074,.415,3.02,.018,.006,8.98,[.38,.427,.398],
        {material:24,solid:false});
    }
    var edge=[[6.25,-.57],[7.50,-1.76],[14.86,-1.76],[16.32,-.27],[16.32,6.10],[14.79,7.72],[7.43,7.72],[6.25,6.48]];
    for(var i=0;i<edge.length-1;i++)facade(b,"glazed-bay-"+i,edge[i],edge[i+1],i===1||i===3||i===5?5:1);
    facade(b,"west-upper",edge[0],[6.25,1.13],1);
    facade(b,"west-lower",[6.25,4.97],edge[7],1);
    for(var z of [1.14,4.95]){
      b.part("entrance-foot-"+z,6.25,.50,z,.29,.176,.292,ONYX,POLISHED);
      b.part("entrance-jamb-"+z,6.25,2.002,z,.206,3.17,.191,BRASS,METAL);
      b.part("parked-door-"+z,6.339,2.065,z+(z<2?-.542:.542),.031,3.18,1.01,[.57,.76,.709],
        {material:35,detail:.21});
      b.beam("door-pull-"+z,[6.194,1.237,z+(z<2?-.13:.13)],[6.194,1.869,z+(z<2?-.13:.13)],.037,BRASS,METAL);
    }
    b.part("entrance-beam",6.248,3.581,3.045,.39,.191,3.99,BRASS,METAL);
    sign(b,"nameplate",6.003,3.684,3.03,2.68,.405,30,BRASS,-1);

    var roof=G.roundedRectangle(5.64,5.33,1.08);
    function tier(y,scale){return {y:y,points:roof.map(function(p){return [10.98+p[0]*scale,2.955+p[1]*scale];})};}
    b.loft("folded-brass-eave",[tier(3.669,1),tier(3.864,1),tier(3.976,.913)],BRASS,{material:21,solid:false,caps:false});
    b.loft("standing-seam-roof",[tier(3.976,.913),tier(4.169,.78),tier(4.252,.43)],[.362,.439,.384],
      {material:21,solid:false,caps:false});
    b.part("roof-oculus",10.98,4.25,2.955,5.03,.079,4.70,[.598,.722,.684],{material:35,solid:false});
    for(var s=0;s<14;s++){
      var roofX=6.402+s*.710;
      b.part("oak-ceiling-slat-"+s,roofX,3.656,2.938,.097,.107,s===0||s===13?6.88:9.37,WOOD,{material:26,solid:false});
    }
    for(var lightX of [7.78,11.14,14.34]){
      b.beam("pendant-capillary-"+lightX,[lightX,3.72,-.14],[lightX,3.16,-.14],.026,BRASS,METAL);
      b.cylinder("pendant-brass-"+lightX,lightX,3.119,-.14,.231,.108,.231,BRASS,METAL);
      b.cylinder("pendant-opal-"+lightX,lightX,3.032,-.14,.192,.104,.192,PORCELAIN,{material:6,emission:.37,solid:false});
    }

    stanchion(b,"north-stand",RIBBON.near);
    stanchion(b,"south-stand",RIBBON.far);
    b.part("display-stone-column",6.80,.863,4.285,.261,.902,.273,ONYX,POLISHED);
    b.part("display-brass-plinth",6.80,.461,4.285,.48,.098,.432,BRASS,METAL);
    b.part("display-top",6.80,1.34,4.285,.757,.084,.646,PORCELAIN,POLISHED);
    b.cylinder("pedestal-charger-rim",DISH[0],DISH[1]-.004,DISH[2],.191,.023,.185,BRASS,METAL);
    b.cylinder("pedestal-charger",DISH[0],DISH[1]+.009,DISH[2],.169,.024,.160,PORCELAIN,{material:27,solid:false});
    armchair(b,"lounge-chair-1",9.68,-.25,.47);
    armchair(b,"lounge-chair-2",13.95,1.03,-1.87);
    armchair(b,"lounge-chair-3",10.21,5.98,2.81);
    armchair(b,"lounge-chair-4",13.98,5.99,-2.15);
    b.cylinder("coffee-table-top",12.05,1.032,5.52,.661,.075,.483,PORCELAIN,POLISHED);
    b.cylinder("coffee-table-foot",12.05,.719,5.52,.211,.552,.208,ONYX,POLISHED);
    b.part("laptop-keyboard",12.01,1.086,5.71,.374,.034,.246,[.297,.339,.334],METAL);
    b.part("laptop-display",12.01,1.213,5.59,.374,.252,.028,[.219,.276,.276],{material:21,pitch:-.21});
    b.part("laptop-screen",12.01,1.213,5.606,.331,.213,.008,[.517,.663,.633],{material:6,emission:.22,pitch:-.21,solid:false});
    b.cylinder("coffee-saucer",12.413,1.076,5.45,.089,.023,.089,PORCELAIN,POLISHED);
    b.cylinder("coffee-cup",12.413,1.119,5.45,.054,.07,.051,PORCELAIN,{material:27,parameter:1.16});
    b.cylinder("coffee-surface",12.413,1.153,5.45,.041,.006,.042,[.322,.209,.140],{material:27,solid:false});
  }

  function author(b){
    b.site(ID+"-stall","花背巷口 · 街口煎饼",X,Z,"搭接铁皮、旧灰墙和煎台面向广场步道，台脚旁留着带盖排水槽。",
      outdoorStall,{kind:"amenity"});
    b.site(ID+"-court","广州塔广场 · 金棠会客厅",X,Z,"黄铜折边、转角玻璃、可通行的玄关和临街剪彩台。",pavilion,{kind:"amenity"});
  }
  return Object.freeze({ID:ID,NAME:NAME,X:X,Z:Z,PLAZA:PLAZA,STALL:STALL,FOYER:FOYER,
    GRIDDLE:GRIDDLE,DISH:DISH,RIBBON:RIBBON,BOUNDS:BOUNDS,SPAWNS:SPAWNS,PASSAGES:PASSAGES,world:world,author:author});
});
