/* Street-facing reception and lounge at the east end of Shift Lane. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleShiftFront=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var ID="shift-bronze-court",NAME="铜庭会客厅";
  var FACE=-3.12, TABLE=.75;
  var FRONT=Object.freeze({desk:[14.5,0,-6.15,0],visitor:[14.5,0,-4],receipt:[14.5,1.005,-5.06],
    seats:[[4.8,.48,-8.04,0],[4.8,.48,-6.44,Math.PI]],laptop:[4.8,TABLE,-7.48],cup:[5.08,TABLE,-7]});
  var IVORY=[.71,.699,.642],PEARL=[.79,.777,.704],BONE=[.590,.598,.554],BRONZE=[.554,.414,.255],
    DARK=[.182,.224,.220],WOOD=[.409,.330,.247],JADE=[.191,.376,.352],TEAL=[.286,.454,.430],
    STONE={material:41,wx:.91,wy:.65},METAL={material:21},VENEER={material:26,wx:.37,wy:1.57},
    GLASS={material:16},TRIM={material:21,solid:false},CLOTH={material:13};
  var LOBBY_PANELS=[[-1.26,2.30],[7.3,12.1],[17.2,26.22]];

  function slab(b,id,x,z,w,d,top,colour,options){
    b.part(id,x,top-.097,z,w,.194,d,colour,options||STONE);
  }
  function face(b,id,x,z,span,base,top,tint,options){
    b.part(id,x,(base+top)/2,z,span,top-base,.074,tint,options);
  }
  function frontPanel(b,side,end,index){
    var count=Math.ceil((end-side)/1.47),width=(end-side)/count;
    for(var i=0;i<count;i++){
      var x=side+(i+.5)*width;
      face(b,"glazing-"+index+"-"+i,x,FACE,width-.055,.08,3.53,[.375,.572,.552],GLASS);
      face(b,"glaze-frame-"+index+"-"+i,x-width/2+.02,FACE+.013,.052,.015,3.57,BRONZE,METAL);
      face(b,"glass-sill-"+index+"-"+i,x,FACE+.016,width+.019,.02,.156,BONE,STONE);
    }
    face(b,"end-frame-"+index,end-.019,FACE+.015,.051,.015,3.57,DARK,METAL);
  }
  function portal(b,id,x,span){
    for(var side of [-1,1]){
      var at=x+side*(span/2-.05);
      face(b,id+"-bronze-jamb-"+side,at,FACE,.114,0,3.49,BRONZE,METAL);
      face(b,id+"-glass-pocket-"+side,at-side*.21,FACE-.115,.25,.058,3.15,[.348,.535,.515],GLASS);
      b.beam(id+"-door-pull-"+side,[at-side*.33,.83,FACE-.046],[at-side*.33,1.37,FACE-.046],.028,BRONZE,TRIM);
    }
    face(b,id+"-transom",x,FACE+.004,span,3.17,3.55,DARK,METAL);
    b.part(id+"-threshold",x,.008,FACE-.09,span-.18,.014,.32,BRONZE,{material:21,solid:false});
  }
  function pavilion(b){
    slab(b,"flush-forecourt",12.42,-2.535,28.24,1.13,.012,PEARL);
    slab(b,"lobby-floor",12.42,-9.05,27.58,11.90,.012,IVORY);
    for(var [index,[from,to]] of LOBBY_PANELS.entries())frontPanel(b,from,to,index);
    portal(b,"lounge-portal",4.8,5);
    portal(b,"reception-portal",14.65,5.1);
    b.part("west-return",-1.40,1.81,-9.02,.20,3.62,11.91,[.436,.577,.540],{...GLASS,solid:true});
    b.part("east-return",26.35,1.81,-9.02,.22,3.62,11.91,BONE,STONE);
    b.part("stone-gallery-wall",12.46,1.85,-14.91,27.60,3.70,.36,IVORY,STONE);
    b.part("lobby-ceiling",12.43,3.63,-9.07,27.91,.245,11.90,BONE,STONE);
    b.part("slim-bronze-canopy",12.49,3.53,-3.23,28.83,.168,2.43,BRONZE,METAL);
    b.part("canopy-stone-edge",12.49,3.665,-2.07,28.83,.124,.214,PEARL,STONE);
    for(var i=0;i<19;i++){
      var x=-1.04+1.50*i;
      b.part("floating-soffit-slat-"+i,x,3.431,-3.29,.080,.049,2.33,WOOD,VENEER);
      b.part("apron-joint-"+i,x,.014,-2.48,.007,.004,.99,[.417,.423,.399],TRIM);
    }
    for(var [index,x] of [9.42,19.46,25.18].entries()){
      b.part("recessed-pier-base-"+index,x,.085,-4.22,.64,.17,.73,BRONZE,METAL);
      b.part("honed-stone-column-"+index,x,1.80,-4.22,.49,3.54,.57,PEARL,STONE);
      b.part("column-bronze-reveal-"+index,x+.24,1.82,-3.924,.026,3.20,.027,BRONZE,TRIM);
    }
    b.part("sign-backplate",4.8,3.43,-2.03,4.30,.263,.081,DARK,METAL);
    b.text("brass-building-name","BRONZE COURT",4.8,3.43,-1.97,PEARL,.165);
  }
  function upperBand(b,id,y,z,span,x,height){
    b.part(id+"-main-volume",x,y+height/2,z-3.53,span,height,7.18,BONE,STONE);
    b.part(id+"-ribbon-sill",x,y+.16,z+.16,span+.18,.32,.40,IVORY,STONE);
    b.part(id+"-ribbon-spandrel",x,y+height-.27,z+.14,span+.18,.54,.41,BRONZE,METAL);
    var total=Math.ceil(span/1.19),stride=span/total;
    for(var i=0;i<total;i++){
      var at=x-span*.5+(i+.5)*stride, recess=i%7===6?.048:.0;
      b.part(id+"-glass-"+i,at,y+height*.49,z+.097-recess,stride-.098,height-.87,.069,
        i%4===1?[.294,.430,.412]:TEAL,{...GLASS,solid:false});
      b.part(id+"-vertical-baffle-"+i,at-stride*.5+.053,y+height*.51,z+.127,.063,height-.51,.24,
        i%4===1?DARK:BRONZE,TRIM);
      if(i%5===2)b.part(id+"-vent-"+i,at,y+height*.29,z+.153,stride-.17,.16,.067,DARK,
        {material:22,wx:.034,wy:.032,solid:false});
    }
  }
  function upper(b){
    upperBand(b,"low-ribbon",3.76,-5.21,27.73,12.42,3.24);
    b.part("wraparound-cornice",12.42,7.018,-8.76,28.02,.266,7.43,PEARL,STONE);
    upperBand(b,"upper-setback",7.12,-7.40,24.78,13.18,2.75);
    b.part("loft-top",13.18,9.934,-10.85,24.99,.181,7.28,PEARL,STONE);
    b.part("roof-core",18.05,10.77,-11.86,9.31,1.55,7.08,DARK,STONE);
    b.part("stone-coping",18.05,11.591,-11.86,9.53,.126,7.28,IVORY,STONE);
    for(var i=0;i<9;i++){
      b.part("roof-core-privacy-louver-"+i,14.02+i*.98,10.79,-8.303,.055,1.26,.089,BRONZE,TRIM);
      b.part("roof-screen-anchored-foot-"+i,14.02+i*.98,9.989,-7.55,.13,.112,.13,DARK,METAL);
    }
  }
  function chair(b,id,x,z,yaw){
    var direction=Math.cos(yaw);
    for(var side of [-1,1])for(var end of [-1,1])
      b.beam(id+"-tapered-leg-"+side+"-"+end,[x+side*.23,.025,z+end*.22],[x+side*.206,.409,z+end*.21],.038,BRONZE,METAL);
    b.part(id+"-shell",x,.414,z,.573,.102,.542,WOOD,VENEER);
    b.part(id+"-seat",x,.468,z,.552,.080,.509,JADE,CLOTH);
    b.part(id+"-curved-back",x,.732,z-direction*.239,.54,.455,.081,JADE,{...CLOTH,pitch:.10*direction});
    for(var side of [-1,1]){
      b.beam(id+"-arm-stile-"+side,[x+side*.282,.408,z],[x+side*.304,.625,z+direction*.038],.030,BRONZE,METAL);
      b.part(id+"-armrest-"+side,x+side*.301,.635,z,.061,.041,.387,WOOD,VENEER);
    }
  }
  function planter(b,id,x,z,h,spread){
    b.cylinder(id+"-fluted-pot",x,.245,z,.38,.49,.38,[.429,.477,.422],{material:22,parameter:.78,wx:.092,wy:.113});
    b.cylinder(id+"-soil",x,.496,z,.305,.021,.305,[.267,.220,.169],{material:7,solid:false});
    b.tree(id+"-laurel",x,z,[[0,0,0,.04,h,-.04,.058],[.03,h*.46,-.02,.27,h*.77,.135,.026]],
      [[.07,h*.97,-.03,spread,h*.24,spread*.80],[-.21,h*.75,.082,spread*.67,h*.18,spread*.58]],JADE,.49);
  }
  function mug(b,id,x,z){
    b.cylinder(id+"-coaster",x,TABLE+.010,z,.078,.016,.078,BRONZE,TRIM);
    b.cylinder(id+"-cup",x,TABLE+.060,z,.053,.087,.053,PEARL,{...TRIM,parameter:.79});
    b.cylinder(id+"-tea",x,TABLE+.104,z,.041,.005,.041,[.42,.26,.145],TRIM);
    b.ring(id+"-handle",[[x+.044,TABLE+.079,z],[x+.078,TABLE+.083,z],
      [x+.086,TABLE+.05,z],[x+.051,TABLE+.045,z]],.010,PEARL,TRIM);
  }
  function lounge(b){
    b.part("fine-woven-rug",4.84,.012,-7.240,3.67,.020,4.05,[.287,.358,.334],{material:13,wx:.19,wy:.23,solid:false});
    b.cylinder("table-base",4.8,.058,-7.24,.315,.116,.285,BRONZE,METAL);
    b.cylinder("table-stem",4.8,.384,-7.24,.086,.665,.086,DARK,METAL);
    b.cylinder("table-polished-edge",4.8,.696,-7.24,.665,.059,.498,BRONZE,METAL);
    b.cylinder("table-stone-top",4.8,.729,-7.24,.657,.042,.49,PEARL,STONE);
    chair(b,"work-chair",4.8,-8.04,0);
    chair(b,"guest-chair",4.8,-6.44,Math.PI);
    mug(b,"table-visitor-tea",5.08,-7);
    b.part("back-banquette-cushion",4.42,.47,-12.90,4.28,.216,.79,JADE,CLOTH);
    b.part("back-banquette-back",4.42,.84,-13.19,4.28,.628,.31,TEAL,CLOTH);
    b.part("back-banquette-plinth",4.42,.222,-12.91,4.1,.405,.699,WOOD,VENEER);
    b.part("reading-gallery-wood",7.94,1.65,-14.68,7.36,3.13,.109,WOOD,VENEER);
    for(var i=0;i<21;i++)
      b.part("reading-wall-fins-"+i,4.48+i*.34,1.65,-14.596,.109,3.08,.15,i%3===1?BRONZE:WOOD,VENEER);
    planter(b,"lounge-laurel",.46,-5.40,1.91,.57);
    planter(b,"gallery-laurel",9.41,-12.29,1.67,.54);
    planter(b,"entrance-laurel",23.73,-4.01,2.03,.58);
  }
  function reception(b){
    b.part("desk-shadow-base",14.5,.105,-5.10,2.84,.210,.50,DARK,METAL);
    b.part("desk-stone-body",14.5,.514,-5.12,3.04,.894,.62,IVORY,STONE);
    b.part("desk-front-travertine",14.5,.573,-4.791,3.10,.756,.062,PEARL,STONE);
    b.part("desk-brass-reveal",14.5,.343,-4.756,3.10,.049,.020,BRONZE,TRIM);
    b.part("desk-countertop",14.5,.976,-5.10,3.19,.050,.705,PEARL,STONE);
    b.part("desk-parcel-tray",14.55,1.008,-5.05,.676,.014,.276,WOOD,{...VENEER,solid:false});
    b.part("desk-parcel-tray-edge",14.55,1.029,-5.18,.679,.025,.022,BRONZE,TRIM);
    b.part("desk-screen-plinth",15.46,1.021,-5.258,.311,.034,.203,DARK,METAL);
    b.part("desk-screen-arm",15.46,1.156,-5.293,.058,.256,.041,DARK,METAL);
    b.part("desk-screen-case",15.46,1.270,-5.298,.479,.285,.069,DARK,{...METAL,pitch:-.14});
    b.cylinder("concierge-bell",13.32,1.034,-5.004,.078,.065,.078,BRONZE,METAL);
    b.cylinder("concierge-bell-plunger",13.32,1.075,-5.004,.016,.026,.016,PEARL,METAL);
    b.part("staff-closet-stone-reveal",14.61,1.88,-14.659,4.10,3.45,.334,BONE,STONE);
    b.part("flush-staff-door",14.61,1.179,-14.465,1.99,2.31,.078,WOOD,VENEER);
    b.part("flush-staff-door-joint",14.61,1.180,-14.420,.013,2.29,.010,DARK,TRIM);
    for(var x of [14.47,14.75])b.beam("staff-pull-"+x,[x,1.03,-14.389],[x,1.27,-14.390],.021,BRONZE,TRIM);
    b.text("desk-fixed-sign","RECEPTION",14.49,2.94,-14.416,PEARL,.224);
    b.part("air-register",14.49,3.481,-7.89,4.81,.041,.251,DARK,{material:22,wx:.061,wy:.078,solid:false});
  }
  function sculpture(b){
    var x=20.61,z=-10.61;
    b.cylinder("art-stone-base",x,.245,z,1.02,.49,.83,BONE,STONE);
    var curves=[[-.64,.53,.14],[-.84,.89,-.13],[-.67,1.36,-.31],[-.28,1.71,-.35],[.16,1.90,-.13],
      [.62,1.79,.13],[.85,1.44,.28],[.80,1.04,.37],[.52,.77,.30],[.06,.65,.12],[-.36,.73,-.068]];
    for(var i=1;i<curves.length;i++){
      var a=curves[i-1],c=curves[i],width=.12+.073*Math.sin(i/curves.length*Math.PI);
      b.beam("bronze-ribbon-"+i,[x+a[0],a[1],z+a[2]],[x+c[0],c[1],z+c[2]],width,BRONZE,METAL);
      b.ball("ribbon-curved-joint-"+i,x+c[0],c[1],z+c[2],width*.48,width*.48,width*.48,BRONZE,TRIM);
    }
    b.part("artist-plinth-card",x+.41,.496,z+.40,.265,.012,.149,PEARL,TRIM);
  }
  function author(b,site){
    b.site(ID,NAME,site.x,site.z,"层层退台的铜石会客厅，两个平层入口通往沿街办公座和收件台。",function(){
      b.atElevation(site.y,function(){
        pavilion(b);upper(b);lounge(b);reception(b);sculpture(b);
      });
    },{kind:"landmark"});
  }

  function lamp(b,id,x,y,z,width,colour,emission,radius){
    b.part(id+"-opal-strip",x,y,z,width,.024,.075,colour,{material:6,emission:emission*.63,solid:false});
    b.part(id+"-light-source",x,y-.019,z,.041,.025,.041,colour,{material:6,emission:emission,parameter:radius,solid:false});
  }
  function notebook(b){
    var x=4.8,z=-7.48,screen=[.22,.462,.480];
    b.part("computer-case",x,TABLE+.019,z,.344,.032,.233,DARK,TRIM);
    b.part("keyboard-tray",x,TABLE+.033,z+.018,.316,.011,.122,BRONZE,TRIM);
    for(var row=0;row<4;row++)for(var key=0;key<11;key++)
      b.part("key-"+row+"-"+key,x+(key-5)*.0264,TABLE+.042,z-.030+row*.027,.022,.008,.021,DARK,TRIM);
    b.part("trackpad",x,TABLE+.037,z-.075,.117,.011,.066,[.34,.372,.354],TRIM);
    b.part("computer-screen-bezel",x,TABLE+.144,z+.106,.347,.237,.019,DARK,{...TRIM,pitch:.14});
    b.part("display",x,TABLE+.147,z+.093,.312,.203,.013,screen,{material:6,emission:.43,pitch:.14,solid:false});
    for(var i=0;i<4;i++)
      b.part("work-row-"+i,x-.045,TABLE+.208-i*.032,z+.083-i*.004,.146+i*.013,.004,.003,
        i===0?[.69,.83,.74]:[.43,.66,.62],{material:6,emission:.43,solid:false});
  }
  function draw(b,site,view){
    var phase=view.phase,day=phase==="day",late=phase==="night"||phase==="late";
    var power=Math.min(1,Math.max(0,view.frontLight||0));
    b.site(ID+"-daily",NAME+"的值班灯与会客桌",site.x,site.z,"午间办公，入夜后大厅只留门厅与接待灯。",function(){
      b.atElevation(site.y,function(){
        var neutral=[.932,.857,.677],amber=[.968,.764,.498],cool=[.737,.815,.818];
        if(day)notebook(b);
        b.part("desk-monitor-screen",15.46,1.276,-5.340,.426,.241,.010,late?[.17,.236,.235]:[.313,.496,.473],
          {material:6,emission:late?.17:.55,pitch:-.14,solid:false});
        b.text("visible-reception-status",late?"NIGHT SHIFT":"ON DUTY",14.52,2.427,-4.956,late?amber:PEARL,.134);
        if(power>.005){
          lamp(b,"street-wash-west",2.31,3.398,-2.369,2.05,neutral,.35+power*1.78,7.0);
          lamp(b,"street-wash-east",17.51,3.398,-2.369,2.10,neutral,.37+power*1.78,7.0);
          lamp(b,"desk-wash",14.50,3.491,-5.553,2.49,amber,.42+power*(late?1.01:1.66),8.7);
          lamp(b,"lounge-pendant",4.80,2.83,-7.21,.73,neutral,.36+power*(late?.18:1.77),late?3:7);
          lamp(b,"gallery",20.04,3.481,-10.24,1.88,cool,.29+power*(late?.17:1.39),late?2.6:6.5);
          for(var i=0;i<4;i++){
            var x=2.72+i*4.72;
            b.part("recessed-walk-light-"+i,x,.139,-3.039,.40,.024,.063,neutral,
              {material:6,emission:power*.74,parameter:1.51,solid:false});
          }
          for(var i=0;i<(late?3:8);i++){
            var x=2.44+i*2.86;
            b.part("ribbon-lit-inner-blinds-"+i,x,5.19,-5.093,1.008,1.94,.032,late?[.383,.361,.290]:PEARL,
              {material:6,emission:power*(late?.10:.26),solid:false});
          }
        }
      });
    });
  }
  return Object.freeze({ID:ID,NAME:NAME,FRONT:FRONT,author:author,draw:draw});
});
