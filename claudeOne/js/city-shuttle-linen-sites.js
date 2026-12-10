/* The south face of Shiqu meets the main sidewalk along the west avenue. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleLinenSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var ID="linen-lane",NAME="石渠坊 · 补衣后巷",X=780,Z=1774;
  var OLD=.416,NEW=.535,BED=.834,OLD_WALL=[.472,.473,.397],OLD_FLOOR=[.394,.403,.352];
  var TEAL=[.266,.404,.374],IRON=[.301,.343,.326],OAK=[.432,.339,.238],RUST=[.51,.333,.237];
  var CREAM=[.702,.682,.586],BRASS=[.671,.527,.293],GLASS=[.582,.674,.654];
  var DARK=[.181,.219,.205],STONE=[.552,.583,.541];
  var WORN={material:24,wx:1.34,wy:1.57,detail:70.88,phase:.29,glyph:"."};
  var NEW_PAVE={material:41,wx:.82,wy:1.48,glyph:"."};
  var BRICK={material:23,wx:.33,wy:.163,detail:2,parameter:70.78,glyph:":"};
  var CEILING={material:22,wx:.22,wy:1.18,glyph:"/"},METAL={material:21,glyph:"|"},WOOD={material:26,wx:.32,wy:.63};
  var TINTED={material:35,detail:.23,glyph:"."};
  var RACK=[-14.47,1.632,-2.645],DONATION=[20.16,1.315,-.42],BAG=[13.15,1.344,-2.375];
  var STORE_AT=[-13.78,1.281,-1.46],LOAD_AT=[21.0,NEW,1.35];
  var OLD_COT=[-16.96,BED,11.87],SECOND_COT=[-13.62,BED-.101,11.90];
  var CARGO_PATH=[[-12.48,OLD,4.87],[-8.92,OLD,4.48],[-2.38,OLD,4.23],[3.25,.444,4.18],
    [8.32,NEW,3.82],[15.0,NEW,3.54],LOAD_AT];
  var CARRY_PATH=[[-12.52,OLD,5.64],[-14.10,OLD,5.71],[-15.59,OLD,4.23],[-15.76,OLD,2.09],
    [-15.57,OLD,-.06],[-14.22,OLD,-.52]];
  var GUEST_PATH=[[30.18,.461,6.58],[25.50,.487,5.86],[21.20,NEW,5.30],[15.31,NEW,3.86],
    [13.21,NEW,2.33],[13.22,NEW,.78],[13.13,NEW,-1.733]];
  var BLOCK=[X-23.6,X+35.7,Z-28.8,Z+23.5];
  function world(p){return [p[0]+X,p[1],p[2]+Z];}
  function position(x,y,z){return [x+X,y,z+Z];}
  function spawn(id,label,x,y,z,yaw,pitch){return {id:ID+"-"+id,name:NAME+" · "+label,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};}
  var SPAWNS=[
    spawn("yard","布草交接",1.87,6.45,29.14,-.038,-.160),
    spawn("new","铜门洗衣铺",17.55,2.62,6.78,.02,-.071),
    spawn("old","檐下补衣铺",-17.58,1.77,2.94,.286,-.09),
    spawn("shelter","背巷歇脚处",-9.60,2.18,10.90,-1.61,-.16)
  ];
  var WALKS=[
    {id:ID+"-flower-verge",points:[position(35.27,.410,-65.0),position(35.27,.410,-34.0),position(35.27,.410,-9.34),
      position(35.27,.410,12.98),position(35.27,.410,35.4)],people:8,speed:1.13,spread:.34,corridor:.64,profiles:[3,4,18,10,23,20]},
    {id:ID+"-yard-frontage",points:[position(-6.53,.427,9.74),position(3.21,.427,9.82),position(17.71,.427,9.80),
      position(28.86,.427,9.83),position(32.45,.425,8.74),position(35.27,.414,8.69)],
      people:5,speed:1.07,spread:.32,corridor:.56,profiles:[7,2,16,22,18]}
  ];
  function fly(id,points){return {id:ID+"-"+id,site:"metro/"+ID,precise:true,points:points.map(world)};}
  var PASSAGES=[fly("frontage",[[-20.32,2.25,4.19],[-4.2,2.27,4.19],[3.75,2.30,4.19],[23.47,2.365,4.19],[34.69,2.25,4.19]]),
    fly("repair-shed",[[-17.93,1.77,2.68],[-17.88,1.77,-.24],[-17.79,1.77,-4.04]])];

  function slab(b,id,x0,x1,z0,z1,level,tint,options){
    b.part(id,(x0+x1)*.5,level-.173,(z0+z1)*.5,x1-x0,.346,z1-z0,tint,options);
  }
  function grade(b,id,x0,x1,z0,z1,a,c,tint,options){
    var left=[x0,a,z0],right=[x1,c,z0],ne=[x1,c,z1],nw=[x0,a,z1];
    b.triangle(id+"-south",[left,nw,ne],tint,options);
    b.triangle(id+"-north",[left,ne,right],tint,options);
  }
  function flake(b,id,x,z,y,w,d,tint){
    var a=[x-w*.57,y,z-d*.44],c=[x+w*.46,y,z-d*.62],e=[x+w*.38,y+.006,z+d*.58],f=[x-w*.44,y,z+d*.37];
    b.triangle(id+"-a",[a,f,e],tint,{material:21,solid:false,glyph:"-"});
    b.triangle(id+"-b",[a,e,c],tint,{material:21,solid:false,glyph:"-"});
  }
  function pavement(b){
    slab(b,"mixed-yard-foundation",-23.6,35.22,-28.8,23.45,.337,STONE,NEW_PAVE);
    slab(b,"old-rutted-court",-23.57,-1.33,-27.62,8.42,OLD,OLD_FLOOR,WORN);
    slab(b,"habitat-flags",-23.56,-6.92,8.21,20.86,OLD,OLD_FLOOR,WORN);
    slab(b,"new-running-bond",7.64,26.94,-25.26,5.12,NEW,[.633,.657,.609],NEW_PAVE);
    grade(b,"courtyard-transfer-ramp",-1.34,7.65,1.37,8.42,OLD,NEW,STONE,NEW_PAVE);
    grade(b,"street-entry-ramp",26.93,34.72,-3.71,7.26,NEW,.415,STONE,NEW_PAVE);
    grade(b,"sidewalk-meeting",34.71,36.0,-3.61,7.25,.415,.410,STONE,NEW_PAVE);
    slab(b,"continuous-frontage",-7.03,33.55,8.42,15.75,.427,[.598,.616,.566],NEW_PAVE);
    slab(b,"avenue-frontage-threshold",33.51,36.14,7.24,15.72,.414,[.595,.613,.566],NEW_PAVE);
    slab(b,"south-pocket",-6.82,34.65,15.75,23.41,.427,[.539,.574,.525],NEW_PAVE);
    slab(b,"shaft-verge",-1.36,7.65,-25.26,1.39,OLD,OLD_FLOOR,WORN);
    for(var [i,p] of [[-22.04,-.43,.49,.23],[-19.43,3.72,.57,.24],[-17.16,6.74,.88,.38],[-21.20,16.55,.69,.32],
      [-11.16,-8.94,.79,.33],[-4.71,-6.63,.57,.32],[-3.47,5.85,1.54,.31],[-6.21,1.29,1.36,.32]].entries())
      flake(b,"patched-asphalt-"+i,p[0],p[1],OLD+.008,p[2],p[3],i%2?[.338,.335,.296]:[.463,.445,.378]);
    for(var [i,x] of [-20.75,-18.18,-15.61,-13.03,-10.46,-7.88].entries()){
      b.part("grate-drain-tile-"+i,x,OLD+.005,1.08,1.05,.014,.193,IRON,{material:21,glyph:"=",solid:false});
      for(var j=0;j<7;j++)b.part("grate-slot-"+i+"-"+j,x+(j-3)*.145,OLD+.016,1.077,.019,.011,.158,DARK,{material:21,glyph:"|",solid:false});
    }
    for(var i=0;i<10;i++){
      var x=9.12+(i%5)*3.42,z=-6.28+Math.floor(i/5)*5.12;
      b.part("brass-paving-inlay-"+i,x,NEW+.005,z,.91,.012,.036,BRASS,{material:21,solid:false,glyph:"-"});
    }
  }
  function shelter(b){
    var roofX=-17.24,roofZ=12.30;
    b.part("scraped-block-wall",-17.44,1.717,15.83,11.4,2.56,.223,OLD_WALL,BRICK);
    b.part("salvaged-roof",roofX,3.061,roofZ,12.20,.123,7.31,[.379,.463,.452],Object.assign({pitch:.082,roll:-.032},CEILING));
    b.part("corrugated-patch",-20.43,3.147,12.06,4.25,.08,3.41,[.461,.415,.340],Object.assign({pitch:.082},CEILING));
    b.beam("shelter-front-trim",[-23.03,2.906,8.78],[-11.21,2.626,8.78],.123,RUST,METAL);
    for(var [i,x] of [-22.76,-11.53].entries()){
      b.beam("patched-stilt-"+i,[x,OLD,8.98],[x,2.832,8.98],.129,i?IRON:RUST,METAL);
      b.part("patched-shoe-"+i,x,.486,8.98,.34,.152,.32,STONE,WORN);
      b.beam("bracket-"+i,[x,2.429,9.51],[x,2.817,9.14],.059,IRON,METAL);
    }
    for(var [i,cot] of [OLD_COT,SECOND_COT].entries()){
      var [x,y,z]=cot,w=i?.923:1.083,d=2.24;
      b.part("cot-mattress-"+i,x,y-.077,z,w,.150,d,i?[.435,.428,.358]:[.471,.439,.337],{material:13,glyph:"="});
      b.part("cot-slat-"+i,x,y-.163,z,w+.076,.055,d+.07,i?TEAL:IRON,METAL);
      for(var side of [-1,1]){
        var sx=x+side*(w-.12)*.5;
        b.beam("cot-leg-a-"+i+"-"+side,[sx,OLD+.016,z-.88],[sx,y-.19,z+.83],.044,IRON,METAL);
        b.beam("cot-leg-b-"+i+"-"+side,[sx-.018,OLD+.019,z+.88],[sx-.018,y-.19,z-.83],.044,IRON,METAL);
      }
      b.ball("folded-pillow-"+i,x,y+.083,z-.86,.412,.107,.275,i?[.534,.522,.434]:[.541,.568,.468],{material:13,glyph:"="});
      b.part("mattress-repair-"+i,x+i*.09,y+.004,z+.72,.372,.013,.48,[.369,.409,.336],{material:13,solid:false});
    }
    b.part("spare-clothes-crate",-19.76,.656,14.28,.95,.467,.852,[.337,.391,.327],WOOD);
    b.part("cloth-tote",-19.68,.964,14.23,.725,.264,.62,[.483,.423,.305],{material:13,glyph:"="});
    b.cylinder("thermos-body",-18.12,.668,14.10,.119,.489,.119,[.329,.494,.446],METAL);
    b.cylinder("thermos-cap",-18.12,.944,14.10,.126,.080,.126,[.540,.564,.490],METAL);
    b.part("old-water-can",-20.32,.647,12.78,.399,.46,.303,[.421,.472,.304],METAL);
    b.part("washcloth-over-rail",-16.9,1.282,15.15,.78,.49,.063,[.448,.586,.522],{material:13,glyph:"~"});
    b.beam("drying-rail",[-18.29,1.505,15.15],[-15.56,1.48,15.15],.054,IRON,METAL);
    for(var [i,p] of [[-21.92,15.25,.29,.66],[-20.77,7.75,.31,.41],[-19.9,7.76,.29,.38],[-10.25,15.53,.49,.54]].entries()){
      var [x,z,w,d]=p;
      b.part("flattened-carton-"+i,x,.462,z,w,.082,d,[.508,.42,.283],{material:23,detail:1,yaw:i*.31,solid:false});
    }
    for(var [i,p] of [[-22.02,14.79],[-21.76,14.61],[-21.83,14.94],[-10.31,15.31],[-10.48,15.50]].entries()){
      b.cylinder("discarded-can-"+i,p[0],.484,p[1],.042,.114,.045,i%2?[.474,.388,.283]:[.44,.525,.474],
        {material:21,pitch:i%2?1.56:1.4,yaw:i*1.25,solid:false});
    }
  }
  function repair(b){
    b.part("repair-wall",-15.68,1.96,-6.52,13.48,3.09,.33,OLD_WALL,BRICK);
    b.part("repair-west",-22.47,1.97,-3.88,.22,3.1,5.09,OLD_WALL,BRICK);
    b.part("repair-annex-upstairs",-16.21,5.27,-8.11,12.5,4.39,4.26,[.464,.455,.386],
      {material:30,wx:2.37,wy:2.84,detail:.32,mask:38521,trim:[.558,.553,.462]});
    b.part("repair-tile-roof",-15.71,3.249,-3.91,14.43,.151,6.98,[.342,.405,.364],Object.assign({pitch:-.032},CEILING));
    b.part("repair-joinery-old",-15.23,2.716,-.64,13.77,.211,.235,OAK,WOOD);
    b.part("repair-lettering-plaque",-15.44,2.936,-.721,4.67,.395,.187,[.404,.355,.257],{material:23,detail:1});
    b.text("repair-lane-sign","MEND",-15.39,2.926,-.573,[.783,.691,.464],.232);
    b.beam("repair-shelter-stanchion",[-9.23,OLD,-.73],[-9.23,3.196,-.73],.174,IRON,METAL);
    b.beam("repair-west-stanchion",[-20.82,OLD,-.73],[-20.82,3.196,-.73],.147,RUST,METAL);
    b.part("repair-screen-offset",-11.24,1.754,-5.12,2.07,2.874,.228,[.425,.475,.422],{material:23,wx:.14,wy:.21,detail:3});
    b.beam("wall-feeder",[-10.04,OLD,-6.321],[-10.04,3.247,-6.321],.091,RUST,METAL);
    b.part("rusted-meter",-10.04,1.58,-6.226,.254,.381,.191,IRON,METAL);
    b.part("rusted-meter-face",-10.04,1.612,-6.117,.179,.160,.031,[.617,.639,.554],{material:21,glyph:"+"});
    for(var [i,x] of [-19.66,-16.73,-13.70,-10.44].entries()){
      var base=i%2?TEAL:IRON;
      b.part("reclaimed-spool-box-"+i,x,.762,-5.62,1.13,.676,.76,base,WOOD);
      b.part("reclaimed-box-top-"+i,x,1.125,-5.62,1.23,.071,.79,OAK,WOOD);
    }
    b.part("pressing-table-body",STORE_AT[0],.834,STORE_AT[2],2.16,.806,.582,OAK,WOOD);
    b.part("pressing-table-surface",STORE_AT[0],STORE_AT[1]-.055,STORE_AT[2],2.285,.110,.71,[.508,.423,.298],WOOD);
    for(var [i,x] of [RACK[0]-.805,RACK[0]+.805].entries()){
      b.beam("mending-stand-"+i,[x,OLD,RACK[2]],[x,RACK[1]+.129,RACK[2]],.067,IRON,METAL);
      b.beam("mending-stand-foot-"+i,[x,OLD+.072,RACK[2]-.38],[x,OLD+.072,RACK[2]+.24],.085,IRON,METAL);
    }
    b.beam("mending-stand-rod",[RACK[0]-.841,RACK[1],RACK[2]],[RACK[0]+.839,RACK[1],RACK[2]],.045,IRON,METAL);
    var sx=-11.28,sz=-3.75;
    b.part("sewing-table-support",sx,.779,sz,1.39,.68,.55,[.397,.315,.235],WOOD);
    b.part("sewing-table-top",sx,1.178,sz,1.52,.116,.665,OAK,WOOD);
    b.part("old-stitch-machine-base",sx,1.263,sz,.535,.071,.287,[.20,.247,.224],METAL);
    b.part("old-stitch-machine-pillar",sx+.174,1.424,sz,.155,.25,.228,[.247,.291,.253],METAL);
    b.beam("old-stitch-machine-arm",[sx+.17,1.543,sz],[sx-.168,1.543,sz],.137,[.225,.257,.226],METAL);
    b.beam("old-stitch-machine-needle",[sx-.164,1.497,sz],[sx-.164,1.314,sz],.016,[.66,.663,.583],METAL);
    b.cylinder("old-stitch-machine-wheel",sx+.267,1.469,sz,.088,.051,.088,IRON,Object.assign({roll:Math.PI/2},METAL));
    b.part("painted-patch-board",-20.62,1.843,-6.306,1.732,1.665,.045,[.392,.427,.389],{material:23,detail:2});
    for(var [i,p] of [[-20.76,2.097,.43,.39,.12],[-20.22,1.983,.31,.26,-.19],[-21.15,1.56,.43,.45,.23]].entries())
      b.part("repair-paper-"+i,p[0],p[1],-6.264,p[2],p[3],.026,i%2?[.634,.615,.432]:[.683,.673,.555],
        {material:13,solid:false,roll:p[4]});
  }
  function laundry(b){
    var nx=18.06,front=-3.78,back=-12.45;
    b.part("linen-lobby-rear",nx,2.759,back,21.1,4.45,.23,[.624,.651,.61],{material:23,wx:.96,wy:.48,detail:4});
    b.part("linen-lobby-east",28.47,2.746,-8.11,.23,4.42,8.52,[.661,.682,.620],NEW_PAVE);
    b.part("linen-lobby-west",7.67,2.276,-8.07,.259,3.46,8.68,[.618,.662,.620],NEW_PAVE);
    b.part("lintel-limestone",18.06,3.998,-4.02,20.92,.451,.54,[.755,.762,.682],NEW_PAVE);
    b.part("seam-metal-front-rail",18.06,3.734,-3.751,20.93,.089,.189,BRASS,METAL);
    b.part("linen-roof-main",17.92,4.287,-7.68,22.48,.319,10.5,[.504,.579,.54],Object.assign({pitch:.032},CEILING));
    b.part("raised-roof-wing",23.14,4.891,-8.86,12.356,.227,6.68,[.470,.563,.530],Object.assign({roll:.033},CEILING));
    b.part("glass-corner-return",28.45,2.112,-4.018,.073,2.98,2.99,GLASS,TINTED);
    for(var [i,x] of [7.83,10.61,15.50,17.88,23.34,25.53,28.37].entries()){
      b.part("bronze-gasket-"+i,x,2.174,front,.071,3.28,.062,BRASS,METAL);
      if(i>0&&i!==2&&i!==4){
        var prev=[7.83,10.61,15.50,17.88,23.34,25.53,28.37][i-1];
        b.part("glazing-infill-"+i,(x+prev)*.5,2.175,front,(x-prev)-.129,3.142,.04,GLASS,TINTED);
      }
    }
    b.part("walk-in-lintel",13.10,3.318,-3.731,3.71,.409,.146,TEAL,METAL);
    b.text("linen-lobby-customer-sign","VALET",13.10,3.320,-3.545,[.835,.778,.563],.221);
    b.part("service-linen-lintel",20.58,3.316,-3.703,4.39,.426,.144,TEAL,METAL);
    b.text("linen-lobby-service-sign","LINEN",20.59,3.315,-3.519,[.835,.778,.563],.221);
    for(var [i,x] of [9.26,16.68,21.60,26.98].entries()){
      b.part("bronze-wall-lamp-"+i,x,3.343,front+.065,.129,.434,.145,BRASS,METAL);
      b.part("bronze-wall-lens-"+i,x,3.274,front+.159,.093,.199,.033,[.922,.823,.579],
        {material:6,emission:1.88,parameter:8.8,solid:false,glyph:"."});
    }
    b.part("valet-island-core",BAG[0],.847,-3.14,3.89,.612,1.781,[.622,.65,.594],NEW_PAVE);
    b.part("valet-island-top",BAG[0],1.178,-3.12,4.060,.086,1.87,[.737,.742,.661],NEW_PAVE);
    b.part("valet-island-letter-rail",BAG[0],1.004,-2.217,3.17,.176,.047,BRASS,METAL);
    b.part("linen-bay-roller-table",DONATION[0],.897,DONATION[2],2.252,.719,.627,[.492,.553,.529],METAL);
    b.part("linen-bay-roller-top",DONATION[0],DONATION[1]-.065,DONATION[2],2.373,.130,.710,STONE,NEW_PAVE);
    for(var [i,x] of [11.96,14.12,17.84,23.34,25.70].entries()){
      b.part("linen-storage-frame-"+i,x,2.073,-10.75,1.73,3.1,1.479,[.429,.514,.467],NEW_PAVE);
      for(var j=0;j<3;j++){
        b.part("oak-drawer-inset-"+i+"-"+j,x,1.018+j*.804,-9.994,1.51,.615,.094,[.501,.411,.296],WOOD);
        b.beam("recessed-drawer-pull-"+i+"-"+j,[x-.18,1.105+j*.804,-9.937],[x+.18,1.105+j*.804,-9.937],.046,BRASS,METAL);
      }
    }
    for(var [i,x] of [10.34,12.23,14.06].entries()){
      b.part("washer-steel-case-"+i,x,1.366,-7.11,1.50,1.674,1.195,[.502,.587,.555],METAL);
      var gasket=Array.from({length:18},function(_,j){var a=j*Math.PI/9;return [x+Math.cos(a)*.436,1.288+Math.sin(a)*.436,-6.453];});
      b.ring("washer-gasket-"+i,gasket,.096,[.252,.306,.294],METAL);
      b.cylinder("washer-paned-door-"+i,x,1.288,-6.435,.404,.041,.404,[.382,.478,.454],{material:35,detail:.25,pitch:Math.PI/2});
      b.part("washer-label-display-"+i,x+.385,1.968,-6.498,.355,.087,.056,[.385,.607,.493],
        {material:6,emission:.57,parameter:1.8,solid:false,glyph:"="});
    }
    b.part("linen-glass-plaquette",18.42,2.61,-3.723,.537,.642,.093,[.639,.693,.618],NEW_PAVE);
    for(var i=0;i<5;i++)b.part("linen-plaquette-row-"+i,18.42,2.783-i*.071,-3.667,.351-(i%3)*.051,.012,.012,
      [i===0?.55:.306,.378,.325],{material:21,solid:false,glyph:"-"});
    for(var [i,x] of [5.62,25.68].entries()){
      var z=i?-5.34:6.59,y=i?NEW:.426;
      b.part("folded-stone-planter-box-"+i,x,y+.245,z,1.183,.490,1.29,[.657,.673,.613],NEW_PAVE);
      b.part("folded-stone-planter-cap-"+i,x,y+.50,z,1.238,.071,1.35,BRASS,METAL);
      b.tree("potted-palm-"+i,x,z,[[0,0,0,.11,1.612,.03,.109],[.055,.962,0,.42,1.608,.21,.065],
        [.06,1.3,.03,-.326,1.903,.114,.047]],[[.39,1.72,.264,.47,.27,.356],[-.277,1.94,.152,.53,.293,.432],
        [.039,1.95,-.33,.53,.279,.468]],[.283,.455,.308],y+.53);
    }
  }
  function author(b){
    b.site(ID,NAME,X,Z,"旧补衣铺、临时歇脚处和铜门洗衣铺由一条接到花城西路的步道连接，布草可用手推车从新铺运进后巷。",function(){
      pavement(b);shelter(b);repair(b);laundry(b);
    },{kind:"mixed-service-court",bounds:BLOCK});
  }
  return Object.freeze({ID:ID,NAME:NAME,X:X,Z:Z,OLD:OLD,NEW:NEW,BED:BED,BOUNDS:BLOCK,OLD_COT:OLD_COT,SECOND_COT:SECOND_COT,
    CARGO_PATH:CARGO_PATH,CARRY_PATH:CARRY_PATH,GUEST_PATH:GUEST_PATH,DONATION:DONATION,BAG:BAG,STORE_AT:STORE_AT,LOAD_AT:LOAD_AT,
    SPAWNS:SPAWNS,WALKS:WALKS,PASSAGES:PASSAGES,world:world,author:author});
});
