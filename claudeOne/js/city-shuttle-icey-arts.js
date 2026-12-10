/* Original blue, white and black art galleries on the east side of the exhibit street. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleIceyArts=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var DECK=.427, FRONT=-1033.55, CENTRE=-486, PLAZA_Z=-1024;
  var MASK_HALL_X=-467, MASK_ROOF_Y=8.30;
  var BLUE=[.115,.35,.73], LIT_BLUE=[.30,.63,.99], PALE_BLUE=[.54,.73,.91];
  var BLACK=[.06,.09,.14], MIDNIGHT=[.11,.16,.25], WHITE=[.82,.88,.94], PLASTER=[.65,.72,.80];
  var TILE={material:24,wx:.67,wy:.78}, ENAMEL={material:21}, PAINT={material:21,solid:false};
  var GLASS={material:16,solid:false}, LIGHT={material:6,emission:1.62,parameter:5,solid:false};
  var BOUNDS=Object.freeze([-522,-387.6,-1039.55,-1013.58]);
  var PLAZA=Object.freeze({
    id:"icey-arts-plaza",name:"创作广场",x:CENTRE,y:DECK,z:PLAZA_Z,
    bounds:Object.freeze([-495.8,-476.3,-1034.7,-1013.58]),
    monument:Object.freeze([CENTRE,DECK,PLAZA_Z]),
    billboard:Object.freeze([MASK_HALL_X,MASK_ROOF_Y,FRONT+2.9])
  });
  var SOCIAL_PLAZA=Object.freeze({
    id:"icey-social-plaza",name:"街演广场",x:-417.8,y:DECK,z:-1025.4,
    bounds:Object.freeze([-449.89,BOUNDS[1],-1038.70,BOUNDS[3]]),
    vendors:Object.freeze([Object.freeze([-442,DECK,-1028.05]),Object.freeze([-435,DECK,-1028.05])]),
    stage:Object.freeze({x:-422,y:.867,z:-1017.15,width:12.5,depth:4.15}),
    audience:Object.freeze([-428,-416,-1026.0,-1020.55]),
    skate:Object.freeze([-406,-392,-1027,-1018.6])
  });
  var HALLS=Object.freeze([
    {id:"icey-optical-museum",name:"艾希光学美术馆",x:-504.5,width:17,depth:18.62,tint:WHITE},
    {id:"after-icey-mask-museum",name:"艾希：续面谱美术馆",x:MASK_HALL_X,width:18,depth:18.42,tint:BLACK}
  ]);
  var STATIONS=Object.freeze({
    optical:Object.freeze({id:HALLS[0].id,name:HALLS[0].name,x:HALLS[0].x,y:DECK,z:-1025.75,reach:2.30}),
    masks:Object.freeze({id:HALLS[1].id,name:HALLS[1].name,x:HALLS[1].x,y:DECK,z:-1024.3,reach:2.25})
  });

  function walk(id,width,points) {
    return Object.freeze({id:id,type:"walk",width:width,points:Object.freeze(points.map(function(p){return Object.freeze(p);}))});
  }
  var ROUTES=Object.freeze([
    walk("icey-arts-frontage",3.6,[[-522,DECK,-1036.2],[-452,DECK,-1036.2]]),
    walk("icey-arts-from-street",3.0,[[-486,.41,-1039.45],[-486,DECK,-1036.2]]),
    walk("icey-optical-entry",2.8,[[-504.5,DECK,-1036.2],[-504.5,DECK,-1017.75]]),
    walk("after-icey-mask-entry",2.8,[[-467,DECK,-1036.2],[-467,DECK,-1017.75]]),
    walk("icey-plaza-west",2.7,[[-491,DECK,-1036.2],[-491,DECK,-1017.7]]),
    walk("icey-plaza-east",2.7,[[-481,DECK,-1036.2],[-481,DECK,-1017.7]]),
    walk("icey-social-frontage",5.1,[[-452,DECK,-1036.2],[-447,DECK,-1035.8],[-390.7,DECK,-1035.8]]),
    walk("icey-social-street-entry",3.0,[[-390.7,.41,-1039.45],[-390.7,DECK,-1035.8]]),
    walk("icey-social-audience",3.6,[[-422,DECK,-1035.8],[-422,DECK,-1020.74]]),
    walk("icey-social-skate-path",3.2,[[-398.5,DECK,-1035.8],[-398.5,DECK,-1018.7]])
  ]);

  function plinth(b,id,x,y,z,w,h,d,tint) {
    b.part(id+"-foot",x,y+.067,z,w+.16,.134,d+.16,BLACK,ENAMEL);
    b.part(id+"-body",x,y+h/2,z,w,h,d,tint,ENAMEL);
    b.part(id+"-rim",x,y+h,z,w+.07,.045,d+.07,WHITE,ENAMEL);
  }
  function arrow(b,id,x,y,z,size,tint,material,direction) {
    var d=(direction||1)*size;
    b.beam(id+"-stem",[x-d*.62,y,z],[x+d*.60,y,z],size*.10,tint,material);
    for(var side of [-1,1])b.beam(id+"-barb-"+side,[x+d*.20,y+side*size*.40,z],
      [x+d*.63,y,z],size*.10,tint,material);
  }
  function lettering(b,id,word,x,y,z,w,tint,size) {
    b.part(id+"-back",x,y,z,w,.75,.13,BLACK,ENAMEL);
    b.text(id+"-type",word,x,y+.025,z-.105,tint,size,{yaw:Math.PI});
  }
  function line(b,id,x1,y1,x2,y2,z,tint,lit) {
    b.beam(id,[x1,y1,z],[x2,y2,z],.064,tint,lit?LIGHT:ENAMEL);
  }

  function plaza(b) {
    b.site(PLAZA.id,"艾希主题展街 · "+PLAZA.name,PLAZA.x,PLAZA.z,
      "两座美术馆之间的公共广场。连续青蓝色铺地接回返程骑楼和科创生活横街。",function(b){
        var west=-520.68-CENTRE,east=-449.80-CENTRE,north=-1038.70-PLAZA_Z,south=BOUNDS[3]-PLAZA_Z;
        b.part("foundation",(west+east)/2,DECK-.27,(north+south)/2,east-west,.54,south-north,PLASTER,TILE);
        b.part("entry-gutter",(west+east)/2,DECK+.008,north+2.12,east-west,.017,.072,MIDNIGHT,PAINT);
        for(var x=west+.42,i=0;x<east-.4;x+=1.68,i++){
          b.part("entry-paving-joint-"+i,x,DECK+.01,-12.15,.025,.013,2.95,WHITE,PAINT);
          b.part("entry-inlay-"+i,x+.36,DECK+.01,-11.13,.51,.012,.073,i%3===0?BLUE:BLACK,PAINT);
        }
        for(var k=0;k<6;k++)for(var side of [-1,1]) {
          b.part("plaza-border-"+k+"-"+side,side*7.31,DECK+.011,-7.48+k*2.77,.065,.013,2.55,BLUE,PAINT);
          b.part("plaza-blue-way-"+k+"-"+side,side*(7.31-.30),DECK+.01,-7.48+k*2.77,.085,.013,1.81,WHITE,PAINT);
        }
        for(var j=0;j<4;j++)b.part("street-threshold-"+j,0,DECK+.009,north+.22+j*.21,2.67,.013,.074,BLUE,PAINT);
        for(var photo of [-3.15,3.12])for(var tip of [-1,1]){
          b.part("photo-point-side-"+photo+"-"+tip,photo+tip*.42,DECK+.011,-9.03,.052,.013,.73,WHITE,PAINT);
          b.part("photo-point-end-"+photo+"-"+tip,photo,DECK+.011,-9.03+tip*.364,.79,.013,.052,BLUE,PAINT);
        }
        for(var ex of [-8.18,8.08]) {
          b.part("edge-bench-"+ex,ex,.878,-2.65,.71,.103,2.38,BLACK,ENAMEL);
          for(var foot of [-.85,.85])b.part("edge-bench-foot-"+ex+"-"+foot,ex,.653,-2.65+foot,.48,.46,.22,MIDNIGHT,ENAMEL);
          b.part("edge-bench-rail-"+ex,ex+(ex<0?-.35:.35),1.128,-2.65,.084,.25,2.27,WHITE,ENAMEL);
        }
        for(var side of [-1,1]){
          var lx=side*7.74;
          b.part("path-lamp-post-"+side,lx,1.85,-6.1,.098,2.86,.098,BLACK,ENAMEL);
          b.part("path-lamp-head-"+side,lx,3.27,-6.12,.265,.23,.38,PALE_BLUE,LIGHT);
          b.light("path-lamp-light-"+side,lx,3.2,-6.13,PALE_BLUE,11,{emission:.47});
        }
        b.part("corner-wayfinding-base",-9.2,.55,-10.75,.82,.22,.69,BLACK,ENAMEL);
        b.part("corner-wayfinding",-9.2,1.50,-10.75,.19,1.63,.68,BLUE,ENAMEL);
        b.part("corner-wayfinding-light",-9.315,1.68,-10.75,.046,.105,.59,PALE_BLUE,LIGHT);
      },{kind:"exhibit",bounds:PLAZA.bounds});
  }

  function streetSeat(b,id,x,z) {
    b.part(id+"-seat",x,.827,z,1.84,.115,.52,BLUE,ENAMEL);
    b.part(id+"-back",x,1.119,z+.234,1.82,.238,.105,MIDNIGHT,ENAMEL);
    for(var direction of [-1,1]){
      b.part(id+"-leg-"+direction,x+direction*.69,.616,z,.12,.377,.39,BLACK,ENAMEL);
      b.beam(id+"-back-post-"+direction,[x+direction*.688,.816,z+.18],
        [x+direction*.688,1.24,z+.268],.058,WHITE,ENAMEL);
    }
  }
  function streetCart(b,id,x,z,tint,tag,cartIndex) {
    b.part(id+"-body",x,DECK+.39,z,1.75,.68,.80,tint,ENAMEL);
    b.part(id+"-counter",x,1.214,z-.045,1.97,.125,.91,WHITE,ENAMEL);
    b.part(id+"-base",x,DECK+.1,z,1.72,.191,.79,BLACK,ENAMEL);
    b.part(id+"-menu",x,1.060,z-.438,1.42,.22,.074,MIDNIGHT,ENAMEL);
    b.text(id+"-menu-label",tag,x,1.07,z-.508,WHITE,.11,{yaw:Math.PI});
    for(var side of [-1,1]) {
      b.cylinder(id+"-wheel-"+side,x+side*.81,DECK+.235,z+.060,.219,.139,.219,BLACK,{...ENAMEL,roll:Math.PI/2});
      b.cylinder(id+"-hub-"+side,x+side*.89,DECK+.235,z+.060,.098,.022,.098,PALE_BLUE,{...ENAMEL,roll:Math.PI/2});
      b.part(id+"-roof-post-"+side,x+side*.83,1.816,z+.308,.052,1.08,.052,BLACK,ENAMEL);
      b.beam(id+"-side-brace-"+side,[x+side*.83,2.16,z+.31],[x+side*.83,2.36,z-.38],.056,MIDNIGHT,ENAMEL);
    }
    b.part(id+"-roof-fascia",x,2.4,z-.08,2.24,.161,1.25,BLACK,ENAMEL);
    for(var i=0;i<8;i++){
      var n=x+(i-3.5)*.262;
      b.part(id+"-canopy-stripe-"+i,n,2.51,z-.095,.236,.063,1.31,i%2?BLUE:WHITE,{...ENAMEL,pitch:.07});
      b.part(id+"-valance-"+i,n,2.397,z-.716,.235,.161,.032,i%2?BLUE:WHITE,ENAMEL);
    }
    if(cartIndex===0){
      for(var j=0;j<6;j++){
        var px=x-.64+j*.24;
        b.cylinder(id+"-cup-"+j,px,1.362,z-.184,.067,.17,.067,j%2?WHITE:PALE_BLUE,ENAMEL);
        b.cylinder(id+"-cup-lid-"+j,px,1.458,z-.184,.072,.022,.072,BLACK,ENAMEL);
      }
      b.part(id+"-urn",x+.62,1.52,z+.161,.33,.49,.29,BLACK,ENAMEL);
      b.part(id+"-urn-switch",x+.62,1.49,z-.001,.105,.052,.026,PALE_BLUE,LIGHT);
    }else{
      b.part(id+"-postcard-tray",x-.22,1.327,z-.16,1.03,.12,.28,BLACK,ENAMEL);
      for(var row=0;row<4;row++){
        var card=x-.57+row*.235;
        b.part(id+"-postcard-"+row,card,1.416,z-.186,.152,.24,.018,row%2?WHITE:PALE_BLUE,{...ENAMEL,pitch:-.22});
        b.part(id+"-postcard-arrow-"+row,card,1.465,z-.209,.104,.017,.008,BLUE,PAINT);
      }
      b.part(id+"-ticket-stack",x+.62,1.335,z-.19,.28,.14,.28,WHITE,ENAMEL);
    }
  }
  function bandshell(b,x,z) {
    var stage=SOCIAL_PLAZA.stage, front=z-stage.depth/2, back=z+stage.depth/2, half=stage.width/2;
    b.part("stage-riser",x,.647,z,stage.width,.44,stage.depth,BLACK,ENAMEL);
    b.part("stage-approach-step",x,.537,front-.54,3.12,.22,1.10,PLASTER,TILE);
    b.part("stage-step-nosing",x,.656,front-1.035,3.04,.014,.077,WHITE,PAINT);
    b.part("stage-floor-detail",x,.874,z,stage.width-.16,.011,stage.depth-.13,BLUE,PAINT);
    for(var side of [-1,1]){
      var px=x+side*(half-.32);
      b.part("column-foot-"+side,px,1.018,front+.22,.49,.31,.45,BLACK,ENAMEL);
      b.beam("bandshell-post-"+side,[px,1.17,front+.22],[px,4.59,front+.34],.22,BLACK,ENAMEL);
      b.beam("bandshell-diagonal-"+side,[px,4.44,front+.33],[x+side*4.54,4.76,front+.38],.138,BLUE,ENAMEL);
      b.part("stage-speaker-foot-"+side,x+side*5.08,1.03,front+.98,.58,.32,.48,BLACK,ENAMEL);
      b.part("stage-speaker-"+side,x+side*5.08,1.46,front+.98,.51,.66,.43,BLACK,ENAMEL);
      for(var level=0;level<2;level++)b.cylinder("stage-speaker-driver-"+side+"-"+level,
        x+side*5.08,1.32+level*.269,front+.749,.104,.06,.104,MIDNIGHT,{...ENAMEL,pitch:Math.PI/2});
    }
    b.part("stage-rear-wall",x,2.68,back-.11,stage.width,3.70,.26,MIDNIGHT,ENAMEL);
    b.part("stage-rear-panel",x,2.72,back-.288,stage.width-.66,3.28,.11,BLACK,ENAMEL);
    for(var i=0;i<6;i++){
      var u=x+(i-2.5)*1.56;
      b.part("wall-fin-"+i,u,2.52,back-.38,.075,2.66,.13,BLUE,ENAMEL);
      b.part("wall-glow-"+i,u+.14,2.19+(i%3)*.23,back-.452,.73,.046,.052,WHITE,LIGHT);
    }
    b.part("light-fascia",x,4.61,front+.28,stage.width+.35,.225,.31,BLUE,ENAMEL);
    b.part("stage-roof",x,4.74,z,stage.width+.72,.19,stage.depth+.55,WHITE,{...ENAMEL,pitch:.09});
    for(var k=0;k<5;k++){
      var lx=x+(k-2)*2.25;
      b.part("wash-fixture-"+k,lx,4.36,front+.53,.27,.27,.31,BLACK,ENAMEL);
      b.part("wash-lens-"+k,lx,4.22,front+.53,.24,.027,.23,PALE_BLUE,LIGHT);
      if(k%2===0)b.light("stage-wash-"+k,lx,4.0,front+.46,k===2?WHITE:PALE_BLUE,10,{emission:.46});
    }
    b.text("bandshell-label","OPEN STAGE",x,4.61,front+.05,WHITE,.23,{yaw:Math.PI});
  }
  function skateCourt(b,x,z) {
    var w=14, depth=8.4;
    b.part("court-tone",x,DECK+.013,z,w,.024,depth,MIDNIGHT,PAINT);
    for(var side of [-1,1]){
      b.part("court-rail-stripe-"+side,x+side*(w/2-.075),DECK+.03,z,.074,.016,depth-.03,PALE_BLUE,PAINT);
      b.part("court-line-"+side,x,DECK+.03,z+side*(depth/2-.087),w-.16,.016,.065,BLUE,PAINT);
      for(var i=0;i<6;i++)b.part("wheel-course-stitch-"+side+"-"+i,x+(i-2.5)*2.06,DECK+.03,z+side*2.91,
        .57,.016,.057,WHITE,PAINT);
    }
    for(var j=0;j<3;j++)b.part("wheel-course-turn-"+j,x-.38+j*.38,DECK+.03,z,.085,.016,1.02,BLUE,{...PAINT,yaw:(j-1)*.29});
    for(var k of [-1,1]){
      var px=x+k*8.85;
      for(var leg of [-1,1])b.part("side-rail-leg-"+k+"-"+leg,px,.58,z+leg*1.06,.077,.303,.077,BLACK,ENAMEL);
      b.part("side-skate-rail-"+k,px,.745,z,.095,.073,2.30,BLUE,ENAMEL);
    }
  }
  function socialPlaza(b) {
    var area=SOCIAL_PLAZA, x=area.x, z=area.z;
    var [west,east,north,south]=area.bounds;
    b.site(area.id,"艾希城 · "+area.name,x,z,
      "相邻美术馆外的露天活动广场，布置游艺表演台、滑板空地、临街售货车和休息凳。",function(b) {
        b.part("public-promenade-foundation",(west+east)*.5-x,DECK-.27,(north+south)*.5-z,
          east-west,.54,south-north,PLASTER,TILE);
        b.part("blue-frontage-spine",(west+east)*.5-x,DECK+.012,-1037.15-z,
          east-west-.22,.02,.142,BLUE,PAINT);
        for(var i=0;i<31;i++){
          var px=west-x+1.3+i*1.9;
          b.part("paving-joint-"+i,px,DECK+.013,-1036.01-z,.026,.019,3.12,MIDNIGHT,PAINT);
          b.part("rear-joint-"+i,px,DECK+.013,-1014.38-z,1.76,.017,.058,BLUE,PAINT);
        }
        streetCart(b,"coffee-cart",-442-x,-1029.55-z,BLUE,"BLUE COFFEE",0);
        streetCart(b,"print-cart",-435-x,-1029.55-z,MIDNIGHT,"PRINT CART",1);
        bandshell(b,area.stage.x-x,area.stage.z-z);
        skateCourt(b,-399-x,-1022.8-z);
        for(var sx of [-440.4,-434.1,-405.8,-395.2]){
          var rear=sx>-430;
          streetSeat(b,"visitor-bench-"+sx,sx-x,(rear?-1015.03:-1025.44)-z);
        }
        [[-446,-1031.9],[-431,-1031.9],[-413,-1031.9],[-389.08,-1031.9],[-408.2,-1015.8],[-392.3,-1015.8]]
          .forEach(function(p,i){
            var lx=p[0]-x, lz=p[1]-z;
            b.part("plaza-light-post-"+i,lx,1.997,lz,.081,3.14,.083,BLACK,ENAMEL);
            b.part("plaza-light-cap-"+i,lx+.02,3.70,lz-.02,.276,.23,.248,PALE_BLUE,LIGHT);
            b.light("plaza-light-"+i,lx+.02,3.59,lz-.03,PALE_BLUE,10,{emission:.34});
          });
        for(var bside of [-1,1])b.part("east-entry-bollard-"+bside,-390.7-x+bside*1.81,.879,
          -1038.19-z,.15,.90,.15,BLUE,ENAMEL);
      },{kind:"exhibit",bounds:area.bounds});
  }

  function boxWall(b,id,x,y,z,w,h,d,tint) {
    b.part(id,x,y,z,w,h,d,tint,{...ENAMEL,wx:1.16,wy:.91});
  }
  function shell(b,hall,dark) {
    var half=hall.width/2, depth=hall.depth, y=DECK, door=3.28, h=4.52;
    var shade=dark?BLACK:PLASTER, tint=hall.tint, mid=dark?MIDNIGHT:WHITE;
    var shoulder=(half-door/2)/2;
    for(var side of [-1,1]){
      boxWall(b,"front-panel-"+side,side*(door/2+shoulder),y+h/2,0,shoulder*2,h,.33,tint);
      boxWall(b,"entry-reveal-"+side,side*(door/2+.08),y+1.49,.35,.15,2.98,.85,BLACK);
      boxWall(b,"side-wall-"+side,side*(half-.21),y+h/2,depth/2,.42,h,depth,tint);
      b.part("side-rail-"+side,side*(half-.45),y+1.04,depth*.51,.18,.086,depth-1.15,BLUE,ENAMEL);
      b.part("side-coping-"+side,side*(half-.18),y+h+.07,depth/2,.72,.14,depth+.15,BLUE,ENAMEL);
      var sideSkirt=side*(half-1.05);
      for(var item=0;item<5;item++){
        var z=1.75+item*3.38, interior=side*(half-.55);
        b.part("wall-wash-support-"+side+"-"+item,interior,y+3.59,z,.26,.065,.78,BLACK,ENAMEL);
        b.part("wall-wash-"+side+"-"+item,interior,y+3.48,z,.11,.17,.62,PALE_BLUE,LIGHT);
        b.part("floor-walk-joint-"+side+"-"+item,sideSkirt,DECK+.013,z,.046,.023,3.28,BLUE,PAINT);
      }
    }
    boxWall(b,"rear-wall",0,y+h/2,depth,hall.width,h,.36,tint);
    boxWall(b,"lintel",0,y+3.71,.035,door+.26,1.67,.41,shade);
    boxWall(b,"roof",0,y+h+.22,depth/2,hall.width+.43,.43,depth+.56,shade);
    b.part("ceiling-panel",0,y+4.45,depth/2,hall.width-.87,.12,depth-.60,BLACK,ENAMEL);
    b.part("portal-header",0,3.32,-.13,door+.27,.12,.105,PALE_BLUE,LIGHT);
    b.part("portal-threshold",0,DECK+.01,-.18,door+.32,.02,.64,BLACK,PAINT);
    b.part("inner-floor-finish",0,DECK+.012,depth*.5,hall.width-.70,.022,depth-.44,mid,PAINT);
    for(var i=0;i<4;i++)b.part("centre-guide-"+i,0,DECK+.033,1.45+i*4.51,1.86,.016,.055,PALE_BLUE,PAINT);
    for(var jj=0;jj<4;jj++){
      var cz=2.71+jj*4.24;
      b.part("ceiling-truss-"+jj,0,4.55,cz,hall.width-.62,.17,.22,MIDNIGHT,ENAMEL);
      b.part("ceiling-diffuser-"+jj,0,4.30,cz,6.94,.11,.25,WHITE,LIGHT);
      if(jj%2===0)b.light("interior-fill-"+jj,0,3.94,cz,PALE_BLUE,13,{emission:1.14});
    }
    lettering(b,"exterior-name",dark?"AFTER ICEY":"ICEY",0,3.76,-.34,dark?5.18:4.56,WHITE,dark?.262:.44);
    for(var dir of [-1,1]){
      b.part("entry-case-"+dir,dir*2.32,1.67,-.20,.65,1.24,.20,BLUE,ENAMEL);
      b.part("entry-case-page-"+dir,dir*2.32,1.67,-.32,.45,.91,.023,PALE_BLUE,PAINT);
      for(var row=0;row<3;row++)b.part("entry-case-line-"+dir+"-"+row,dir*2.32,1.74-row*.127,-.337,.31-row*.04,.026,.012,BLACK,PAINT);
    }
  }

  function opticalMural(b) {
    var low=5.10, upper=8.64;
    var a=[[-8.62,-.44],[.4,-.44],[5.9,1.56],[8.37,4.20],[8.37,10.36],[-8.63,10.36]];
    var c=[[-8.62,-.44],[.4,-.44],[4.9,2.04],[7.20,4.8],[7.20,9.38],[-8.63,9.38]];
    b.loft("asymmetric-fold",[{y:low,points:a},{y:upper,points:c}],BLUE,{material:21,trim:MIDNIGHT});
    for(var j=0;j<10;j++) {
      var x=-8.40+j*.89;
      b.part("fold-seam-"+j,x,(low+upper)/2,-.477,.044,upper-low-.15,.06,MIDNIGHT,ENAMEL);
    }
    for(var k=0;k<4;k++) {
      var y=5.49+k*.81;
      line(b,"mural-run-"+k,-7.94,y,-4.03+k*.28,y,-.532,WHITE,k===2);
      line(b,"mural-bend-"+k,-4.03+k*.28,y,-1.47,y+.66,-.531,PALE_BLUE,k===2);
      line(b,"mural-return-"+k,-1.47,y+.66,1.75+k*.88,y+.66,-.529,k%2?BLACK:WHITE,false);
    }
    arrow(b,"mural-arrow",-2.8,7.33,-.58,1.46,WHITE,LIGHT);
    for(var roof=0;roof<5;roof++){
      var x=-7.45+roof*2.08;
      b.part("skylight-base-"+roof,x,8.71,3.1,1.1,.27,4.85,BLACK,ENAMEL);
      b.part("skylight-"+roof,x,8.86,3.1,.83,.08,4.55,PALE_BLUE,GLASS);
    }
  }
  function prism(b,id,x,z,s,shade) {
    b.loft(id,[{y:DECK+.8*s,points:[[x-.69*s,z-.60*s],[x+.70*s,z-.60*s],[x+.58*s,z+.64*s],[x-.51*s,z+.61*s]]},
      {y:DECK+2.52*s,points:[[x-.11*s,z-.49*s],[x+.27*s,z-.39*s],[x+.36*s,z+.41*s],[x-.30*s,z+.44*s]]}],
      shade,{material:16,solid:false,trim:WHITE});
    b.beam(id+"-blue-edge",[x-.69*s,DECK+.8*s,z-.60*s],[x-.11*s,DECK+2.52*s,z-.49*s],.047,LIT_BLUE,LIGHT);
    b.beam(id+"-white-edge",[x+.70*s,DECK+.8*s,z-.60*s],[x+.27*s,DECK+2.52*s,z-.39*s],.044,WHITE,ENAMEL);
  }
  function opticalArt(b) {
    opticalMural(b);
    for(var i=0;i<3;i++){
      var x=[3.48,4.79,3.74][i], z=5.9+i*2.02,s=[1.20,.92,1.28][i];
      plinth(b,"optical-base-"+i,x,DECK,z,1.69*s,.73*s,1.42*s,BLACK);
      prism(b,"folded-light-"+i,x,z,s,i===1?PALE_BLUE:BLUE);
    }
    for(var j=0;j<3;j++){
      var zz=4.53+j*4.4;
      b.part("diagram-frame-"+j,-7.82,2.27,zz,.20,2.36,3.03,BLACK,ENAMEL);
      b.part("diagram-sheet-"+j,-7.697,2.27,zz,.036,2.03,2.72,j===1?WHITE:BLUE,PAINT);
      for(var n=0;n<5;n++){
        b.beam("diagram-curve-"+j+"-"+n,[-7.664,1.65+n*.241,zz-1.01],
          [-7.662,1.93+n*.241,zz-.16],.051,j===1?BLACK:WHITE,ENAMEL);
        b.beam("diagram-tail-"+j+"-"+n,[-7.662,1.93+n*.241,zz-.16],
          [-7.662,1.86+n*.241,zz+1.01],.05,j===1?BLUE:PALE_BLUE,ENAMEL);
      }
    }
    b.part("optic-signal-frame",0,2.60,16.62,6.28,2.54,.26,BLACK,ENAMEL);
    b.part("optic-signal-backing",0,2.58,16.45,5.92,2.18,.11,BLUE,ENAMEL);
    b.text("optic-signal-title","LIGHT STUDIES",0,3.36,16.35,WHITE,.236,{yaw:Math.PI});
    b.part("reflector-bench",-4.35,.78,7.86,1.05,.125,2.52,BLUE,ENAMEL);
    for(var seat of [-1,1])b.part("reflector-foot-"+seat,-4.35,.59,7.86+seat*.87,.64,.34,.20,MIDNIGHT,ENAMEL);
  }

  function mask(b,id,x,y,z,s,style) {
    var pale=style%2===0, face=pale?WHITE:MIDNIGHT;
    var high=style===2?1.18:1;
    b.loft(id+"-blank",[
      {y:y-.91*s,points:[[x-.33*s,z+.19*s],[x+.33*s,z+.19*s],[x+.22*s,z-.03*s],[x,z-.08*s],[x-.22*s,z-.03*s]]},
      {y:y-.18*s,points:[[x-.60*s,z+.21*s],[x+.60*s,z+.21*s],[x+.49*s,z-.12*s],[x,z-.27*s],[x-.49*s,z-.12*s]]},
      {y:y+.68*s*high,points:[[x-.52*s,z+.18*s],[x+.52*s,z+.18*s],[x+.42*s,z-.12*s],[x,z-.19*s],[x-.42*s,z-.12*s]]}
    ],face,{material:21,trim:BLUE,solid:false});
    for(var side of [-1,1]) {
      var pitch=side*(style===1?.25:.12);
      b.part(id+"-socket-"+side,x+side*.248*s,y+.125*s,z-.23*s,.287*s,.101*s,.095*s,BLACK,{...PAINT,roll:pitch});
      b.part(id+"-eye-inlay-"+side,x+side*.251*s,y+.12*s,z-.28*s,.201*s,.021*s,.022*s,PALE_BLUE,{...LIGHT,roll:pitch});
      b.beam(id+"-cheek-"+side,[x+side*.43*s,y-.34*s,z-.128*s],[x+side*.28*s,y-.62*s,z-.154*s],.066*s,BLUE,PAINT);
      if(style===2)b.beam(id+"-spine-"+side,[x+side*.44*s,y+.47*s,z-.074*s],[x+side*.55*s,y+.89*s,z-.072*s],.084*s,WHITE,PAINT);
    }
    b.part(id+"-chin",x,y-.57*s,z-.187*s,.228*s,.061*s,.041*s,pale?MIDNIGHT:WHITE,PAINT);
    b.beam(id+"-ridge",[x,y+.39*s,z-.18*s],[x,y-.182*s,z-.32*s],.085*s,pale?BLUE:PALE_BLUE,PAINT);
  }
  function roomsOfMasks(b) {
    b.loft("stepped-dark-parapet",[
      {y:5.11,points:[[-9.18,-.30],[9.18,-.30],[9.18,11.2],[-9.18,11.2]]},
      {y:8.05,points:[[-8.04,-.30],[8.04,-.30],[8.61,10.7],[-8.61,10.7]]}
    ],MIDNIGHT,{material:21,trim:BLUE});
    b.part("tiled-crest",0,MASK_ROOF_Y-.11,4.92,16.61,.22,10.93,BLACK,ENAMEL);
    for(var i=0;i<7;i++){
      var x=(i-3)*2.11, s=.87+(i%3)*.13;
      mask(b,"mural-mask-"+i,x,6.74,-.466,s,i%3);
      b.part("mural-mask-code-"+i,x,5.57,-.43,.493,.071,.052,BLUE,LIGHT);
      b.part("mural-fin-"+i,x-.97,6.66,-.45,.056,2.47,.22,BLACK,ENAMEL);
    }
    for(var wing of [-1,1])for(var j=0;j<4;j++){
      var xx=wing*5.78, zz=3.48+j*3.56;
      b.part("mask-cabinet-"+wing+"-"+j,xx,2.32,zz,2.65,3.76,.36,j%2?BLACK:BLUE,ENAMEL);
      plinth(b,"mask-stand-"+wing+"-"+j,xx,DECK,zz-.34,1.31,.68,.76,BLACK);
      mask(b,"interior-mask-"+wing+"-"+j,xx,2.57,zz-.26,.84+j%3*.19,(j+(wing>0?1:0))%3);
      b.part("mask-cabinet-caption-"+wing+"-"+j,xx,1.25,zz-.57,.64,.098,.036,PALE_BLUE,LIGHT);
    }
    b.part("archive-panel",0,2.70,16.62,6.95,2.84,.26,BLUE,ENAMEL);
    b.text("archive-caption-detail","MASK ARRAY",0,3.64,16.43,WHITE,.27,{yaw:Math.PI});
    for(var k=0;k<3;k++)mask(b,"rear-mask-"+k,(k-1)*1.90,2.48,16.39,.70,k);
  }

  function author(b) {
    plaza(b);
    socialPlaza(b);
    HALLS.forEach(function(hall,index){
      var dark=index===1;
      b.site(hall.id,hall.name,hall.x,FRONT,
        dark?"蓝白黑面谱档案，收集不同的原创轮廓以及同一张脸的重复版次。":
          "蓝白黑光学展馆，用折射装置、导光棱镜和转向箭头展示两种可读的路线。",function(b){
          shell(b,hall,dark);
          if(dark)roomsOfMasks(b);else opticalArt(b);
        },{kind:"exhibit",bounds:[hall.x-hall.width/2,hall.x+hall.width/2,FRONT-.6,FRONT+hall.depth]});
    });
  }

  function draw(b,time,camera,selection) {
    var p=STATIONS.optical;
    if(!camera||Math.hypot(camera[0]-p.x,camera[1]-p.y,camera[2]-p.z)>47)return;
    var second=selection==="reverse"||(selection==null&&Math.floor(time/4.7)%2===1);
    var phase=time%4.7, direction=second?-1:1;
    b.site("icey-optical-live","光学信号",p.x,FRONT,"光束转向会改变展厅背面亮起的箭头。",function(b){
      var y=2.55,z=16.34;
      arrow(b,"active-sign",direction*.53,y,z,1.81,WHITE,LIGHT,direction);
      for(var i=0;i<5;i++){
        var t=(phase*.63+i*.15)%1;
        b.part("prism-emitter-"+i,3.86+Math.sin(t*Math.PI)*.71,1.65+t*.34,5.21+t*5.00,
          .057,.05,.031,LIT_BLUE,LIGHT);
      }
    });
  }

  return Object.freeze({BOUNDS:BOUNDS,PLAZA:PLAZA,SOCIAL_PLAZA:SOCIAL_PLAZA,STATIONS:STATIONS,ROUTES:ROUTES,author:author,draw:draw});
});
