/* Three ground-level shops with a shared passage and open service bays. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleIceyServiceFrontage=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var INK=[.027,.052,.090],INDIGO=[.061,.121,.236],COBALT=[.116,.282,.497],SLATE=[.221,.323,.472];
  var BLUE=[.191,.432,.720],ICE=[.350,.667,.942],CLOUD=[.668,.791,.936],WHITE=[.887,.952,1];
  var STONE=[.324,.415,.548],DUST=[.470,.554,.651];
  var FRAME={material:21,wx:.7,wy:.34},PAINT={material:21,solid:false};
  var TILE={material:24,wx:.44,wy:.45},MASONRY={material:22,wx:.22,wy:.13};
  var GLASS={material:16,emission:.08},LIGHT={material:6,emission:.46,solid:false};
  var BAYS=[
    {id:"rain",x:-5.1,opening:2.92,title:"RAIN REPAIR",number:"07",wall:COBALT,sign:ICE},
    {id:"tailor",x:0,opening:2.64,title:"BUTTON LAB",number:"08",wall:SLATE,sign:WHITE},
    {id:"return",x:5.1,opening:2.96,title:"RETURN DESK",number:"09",wall:INDIGO,sign:CLOUD}
  ];
  var LOCAL=Object.freeze({
    entry:[-5.1,0,2.88],attendant:[-5.12,0,-1.16],service:[-5.1,0,.35],
    tailoringEntry:[0,0,2.88],tailoring:[0,0,.44],
    deliveryEntry:[5.1,0,2.88],delivery:[5.1,0,.41]
  });

  function rotate(point,yaw){
    var [x,y,z]=point,cos=Math.cos(yaw),sin=Math.sin(yaw);
    return [cos*x+sin*z,y,cos*z-sin*x];
  }
  function points(placement){
    var yaw=placement.yaw??0,floor=placement.floor??0;
    return Object.fromEntries(Object.entries(LOCAL).map(function([key,p]){
      var [x,y,z]=rotate(p,yaw);
      return [key,{x:placement.x+x,y:floor+y,z:placement.z+z,yaw:yaw}];
    }));
  }
  function place(b,yaw){
    function point(x,y,z){return rotate([x,y,z],yaw);}
    return {
      part:function(id,x,y,z,w,h,d,tint,options=FRAME){
        b.part(id,...point(x,y,z),w,h,d,tint,{...options,yaw:yaw+(options.yaw??0)});
      },
      round:function(id,x,y,z,r,h,tint,options=FRAME){
        b.cylinder(id,...point(x,y,z),r,h,r,tint,{...options,yaw:yaw+(options.yaw??0)});
      },
      beam:function(id,a,bp,width,tint,options=FRAME){
        b.beam(id,rotate(a,yaw),rotate(bp,yaw),width,tint,options);
      },
      text:function(id,label,x,y,z,tint,size){
        b.text(id,label,...point(x,y,z),tint,size,{yaw:yaw});
      },
      triangle:function(id,vertices,tint,options=PAINT){
        b.triangle(id,vertices.map(function(v){return rotate(v,yaw);}),tint,options);
      },
      light:function(id,x,y,z,tint,radius){
        b.light(id,...point(x,y,z),tint,radius,{emission:1.1});
      }
    };
  }
  function shell(a){
    a.part("shared-slab",0,-.108,.49,15.52,.216,6.48,STONE,TILE);
    a.part("indoor-tiles",0,.006,-.16,15.23,.012,4.56,DUST,{...TILE,solid:false});
    a.part("rear-partition",0,1.506,-2.513,15.52,3.025,.272,STONE,MASONRY);
    a.part("rear-dado",0,.51,-2.36,15.22,1.02,.055,INDIGO,TILE);
    for(var x of [-7.63,-2.55,2.55,7.63]){
      a.part("wall-"+x,x,1.478,-.126,.24,2.962,4.78,STONE,MASONRY);
      a.part("outside-post-"+x,x,1.52,2.26,.256,3.04,.32,INDIGO);
      a.part("column-base-"+x,x,.157,2.275,.313,.314,.366,INK);
      a.part("column-divider-"+x,x,1.552,2.430,.22,.052,.028,ICE,LIGHT);
      a.part("column-sill-"+x,x,2.415,2.450,.292,.097,.056,CLOUD,PAINT);
    }
    a.part("ceiling",0,3.071,-.142,15.52,.194,5.036,INDIGO);
    a.part("awning",0,2.901,2.95,15.56,.104,1.196,SLATE,{...FRAME,pitch:.085});
    a.part("gutter",0,2.836,3.582,15.58,.127,.137,INK);
    a.part("gutter-lit-edge",0,2.878,3.651,15.52,.019,.024,ICE,PAINT);
    for(var end of [-1,1]){
      var x=end*7.63;
      a.beam("downpipe-"+end,[x,.17,2.90],[x,2.84,3.015],.105,COBALT);
      for(var h of [.44,1.44,2.45]){
        a.part("downpipe-bracket-"+end+"-"+h,x,h,2.993,.168,.063,.174,CLOUD,PAINT);
      }
    }
    a.part("arcade-joint",0,.013,3.06,15.47,.012,.027,INK,PAINT);
    a.part("arcade-guide",0,.016,3.614,15.42,.008,.052,CLOUD,PAINT);
    for(var n=0;n<21;n++){
      var x=(n-10)*.731;
      a.part("paving-joint-"+n,x,.011,3.40,.018,.008,.598,SLATE,PAINT);
      if(n%2===0)a.part("paving-inlay-"+n,x+.31,.015,3.601,.179,.008,.049,ICE,PAINT);
    }
    for(var x of [-5.1,0,5.1]){
      a.beam("awning-brace-"+x,[x-.7,2.64,2.26],[x-.7,2.865,3.405],.048,INDIGO);
      a.beam("awning-brace-alt-"+x,[x+.7,2.64,2.26],[x+.7,2.865,3.405],.048,INDIGO);
    }
  }
  function front(a,bay){
    var {id,x,opening,title,number,wall,sign}=bay,half=opening*.5;
    var sideWidth=2.451-half;
    for(var side of [-1,1]){
      var wing=x+side*(half+sideWidth*.5);
      a.part(id+"-lower-"+side,wing,.41,2.236,sideWidth,.82,.231,wall,TILE);
      a.part(id+"-frame-"+side,x+side*half,1.252,2.237,.096,2.504,.221,CLOUD);
      a.part(id+"-gasket-"+side,x+side*(half-.047),1.33,2.369,.018,2.22,.019,INDIGO,PAINT);
      a.part(id+"-window-"+side,wing,1.548,2.24,sideWidth-.06,1.48,.064,SLATE,GLASS);
      a.part(id+"-sill-"+side,wing,.86,2.278,sideWidth+.023,.077,.34,INK);
      a.part(id+"-transom-"+side,wing,1.486,2.292,sideWidth-.034,.045,.075,COBALT,PAINT);
      a.part(id+"-sticker-"+side,wing,1.755,2.292,.301,.158,.02,side>0?ICE:CLOUD,PAINT);
      a.part(id+"-mark-"+side,wing,1.755,2.307,.19,.029,.004,INDIGO,{...PAINT,roll:side*.51});
      var tooth=wing-side*.31;
      a.triangle(id+"-wall-mark-"+side,[[tooth,.193,2.355],[tooth+side*.616,.414,2.355],[tooth,.650,2.355]],sign);
      a.triangle(id+"-wall-shadow-"+side,[[tooth,.193,2.359],[tooth+side*.616,.414,2.359],[tooth+side*.119,.401,2.359]],BLUE);
    }
    a.part(id+"-lintel",x,2.734,2.241,4.885,.49,.244,INDIGO);
    a.part(id+"-enamel-sign",x,2.744,2.384,3.77,.365,.065,bay.wall,PAINT);
    a.text(id+"-title",title,x-.19,2.751,2.479,WHITE,.161);
    a.part(id+"-number-plate",x+1.418,2.744,2.437,.658,.272,.028,sign,PAINT);
    a.text(id+"-number",number,x+1.418,2.746,2.527,INK,.127);
    a.part(id+"-hanger",x,2.505,2.314,opening-.131,.09,.218,SLATE);
    a.part(id+"-lintel-strip",x,2.45,2.369,opening-.17,.037,.069,sign,LIGHT);
    a.part(id+"-flush-track",x,.009,2.269,opening-.079,.017,.107,INDIGO);
    for(var line=0;line<4;line++){
      a.part(id+"-threshold-tick-"+line,x+(line-1.5)*.389,.015,2.643,.207,.007,.053,sign,PAINT);
    }
    a.part(id+"-ceiling-rail",x,2.949,.407,2.17,.041,.191,INK);
    a.part(id+"-interior-strip",x,2.915,.401,2.03,.031,.129,sign,LIGHT);
    a.light(id+"-interior-wash",x,2.784,.43,[.64,.79,1],5.6);
  }
  function umbrella(a,id,x,y,z,radius,tint){
    var ring=[],peak=[x,y+.277,z];
    for(var n=0;n<8;n++){
      var angle=n*Math.PI/4;
      ring.push([x+Math.cos(angle)*radius,y+(n%2)*.023,z+Math.sin(angle)*radius]);
    }
    for(var n=0;n<8;n++){
      var next=(n+1)%8;
      a.triangle(id+"-cloth-"+n,[peak,ring[n],ring[next]],n%2?tint:SLATE,{material:13,solid:false});
      a.beam(id+"-rib-"+n,[x,y+.192,z],ring[n],.017,ICE,PAINT);
    }
    a.beam(id+"-shaft",[x,y+.26,z],[x,y-.485,z],.045,INDIGO);
    a.beam(id+"-grip-low",[x,y-.485,z],[x+.133,y-.534,z],.050,CLOUD,PAINT);
    a.beam(id+"-grip-return",[x+.133,y-.534,z],[x+.188,y-.44,z],.050,CLOUD,PAINT);
  }
  function rainRepair(a){
    a.part("rain-workbench",-6.617,.416,.15,1.276,.828,2.655,INDIGO);
    a.part("rain-worktop",-6.58,.883,.15,1.43,.106,2.825,SLATE);
    a.part("rain-rib-tray",-6.60,.947,.626,.947,.028,.711,BLUE,PAINT);
    for(var i=0;i<7;i++){
      var z=-.74+i*.18;
      a.beam("rain-spare-rib-"+i,[-7.119,.960,z],[-6.076,1.009,z+.124],.019,i%2?CLOUD:ICE,PAINT);
    }
    for(var n=0;n<3;n++){
      var z=.495+n*.305;
      a.part("rain-drawer-"+n,-5.973,.534,z,.041,.404,.268,n%2?COBALT:SLATE,PAINT);
      a.part("rain-drawer-lever-"+n,-5.928,.572,z,.053,.039,.113,CLOUD,PAINT);
    }
    a.part("rain-rack",-5.385,1.97,-2.263,3.711,1.06,.154,INDIGO);
    for(var i=0;i<6;i++){
      var x=-7.03+i*.574, z=-2.113;
      a.beam("rain-hook-"+i,[x,2.397,z],[x+.086,2.181,z+.079],.026,CLOUD,PAINT);
      a.beam("rain-sleeve-"+i,[x+.063,2.13,z+.064],[x+.139,1.49,z+.106],.104,i%3===0?ICE:BLUE,PAINT);
      a.part("rain-hook-tab-"+i,x+.085,1.6,z+.192,.119,.078,.013,CLOUD,PAINT);
    }
    a.part("rain-drip-tray",-6.603,.043,-1.704,1.657,.086,1.044,INK);
    for(var n=0;n<7;n++){
      a.part("rain-grate-"+n,-7.296+n*.219,.091,-1.71,.05,.022,.773,SLATE,PAINT);
    }
    umbrella(a,"rain-open-sample",-6.61,1.668,-1.59,.557,ICE);
    a.part("rain-calibration-panel",-4.85,1.19,-2.163,.959,.357,.048,COBALT,PAINT);
    a.text("rain-calibration-reading","DRY",-4.85,1.193,-2.089,WHITE,.119);
  }
  function buttonLab(a){
    a.part("tailor-seat",1.522,.20,-.451,.792,.40,.782,INK);
    a.part("tailor-counter",1.684,.465,.757,1.337,.93,.889,SLATE);
    a.part("tailor-counter-top",1.625,.979,.757,1.53,.106,1.006,CLOUD);
    a.part("sewing-foot",1.566,1.037,.754,.932,.038,.436,INDIGO);
    a.part("sewing-neck",1.795,1.216,.722,.263,.36,.278,COBALT);
    a.part("sewing-arm",1.585,1.389,.723,.636,.137,.279,COBALT);
    a.part("sewing-stitch-head",1.309,1.307,.728,.132,.202,.218,SLATE);
    a.beam("sewing-needle",[1.285,1.213,.761],[1.285,1.078,.761],.019,CLOUD,PAINT);
    a.round("sewing-reel",1.723,1.51,.721,.09,.115,ICE);
    a.beam("sewing-thread",[1.723,1.561,.721],[1.307,1.451,.761],.012,WHITE,PAINT);
    a.part("sewing-swatch",1.31,1.061,.796,.59,.025,.55,BLUE,PAINT);
    a.beam("tailor-hanging-rail",[-2.22,2.313,-1.938],[2.21,2.313,-1.938],.052,ICE);
    for(var i=0;i<5;i++){
      var x=-1.795+i*.879,z=-1.874,hem=i%2===0?1.165:.941,cloth=i%2===0?ICE:CLOUD;
      a.beam("tailor-hanger-"+i,[x,2.276,z],[x+.076,2.152,z],.025,CLOUD,PAINT);
      a.triangle("tailor-left-fold-"+i,[[x-.38,2.06,z-.019],[x,2.139,z],[x-.315,hem,z+.046]],cloth,{material:13,solid:false});
      a.triangle("tailor-centre-fold-"+i,[[x,2.139,z],[x+.37,2.06,z-.023],[x-.315,hem,z+.046]],BLUE,{material:13,solid:false});
      a.triangle("tailor-right-fold-"+i,[[x+.37,2.06,z-.023],[x+.312,hem,z+.039],[x-.315,hem,z+.046]],cloth,{material:13,solid:false});
      for(var n=0;n<3;n++){
        a.part("tailor-sample-button-"+i+"-"+n,x+.091,1.815-n*.163,z+.058,.038,.042,.023,n%2?INDIGO:WHITE,PAINT);
      }
    }
    a.part("tailor-button-cabinet",-1.632,.44,-.64,1.075,.879,1.65,INDIGO);
    a.part("tailor-button-shelf",-1.633,.894,-.65,1.138,.071,1.79,CLOUD);
    for(var n=0;n<4;n++){
      var z=-1.174+n*.338;
      a.part("tailor-button-card-"+n,-1.61,.963,z,.57,.081,.224,n%2?BLUE:SLATE,{...PAINT,roll:-.091});
      for(var k=0;k<3;k++){
        a.round("tailor-loose-button-"+n+"-"+k,-1.787+k*.146,1.017,z,.036,.023,n%2?WHITE:ICE,PAINT);
      }
    }
  }
  function returnDesk(a){
    a.part("delivery-counter",6.465,.45,.93,1.761,.90,.811,COBALT);
    a.part("delivery-worktop",6.462,.951,.93,1.862,.103,.939,CLOUD);
    a.part("delivery-in-tray",6.187,1.019,.986,.657,.043,.477,INDIGO);
    a.part("delivery-slip",6.175,1.053,1.017,.334,.021,.231,WHITE,PAINT);
    a.part("delivery-slip-ink",6.172,1.067,1.016,.238,.010,.029,BLUE,PAINT);
    a.part("delivery-scale-base",6.852,1.033,.816,.514,.071,.375,SLATE);
    a.part("delivery-weighing-pan",6.85,1.086,.818,.412,.044,.312,COBALT);
    a.part("delivery-scale-display",6.847,1.081,1.011,.207,.072,.027,INK);
    a.part("delivery-scale-light",6.848,1.086,1.030,.155,.039,.009,ICE,LIGHT);
    a.part("delivery-wait-seat",3.921,.481,-.521,1.478,.101,.486,SLATE);
    for(var x of [3.376,4.467]){
      a.part("delivery-wait-leg-"+x,x,.241,-.521,.107,.479,.396,INK);
    }
    a.part("delivery-notice",4.025,1.603,-2.322,1.914,.824,.092,INDIGO);
    a.text("delivery-notice-key","SORT",4.01,1.705,-2.207,CLOUD,.18);
    for(var row=0;row<3;row++){
      var y=.38+row*.596;
      a.part("delivery-mail-shelf-"+row,6.399,y,-1.983,2.087,.085,.674,SLATE);
      for(var n=0;n<4;n++){
        var x=5.687+n*.46,h=.22+(n+row)%3*.071,z=-1.977;
        a.part("delivery-carton-"+row+"-"+n,x,y+.042+h*.5,z,.396,h,.462,n%2?COBALT:DUST);
        a.part("delivery-routing-label-"+row+"-"+n,x+.055,y+.056+h*.57,z+.236,.241,.072,.019,CLOUD,PAINT);
        a.part("delivery-routing-ink-"+row+"-"+n,x+.007,y+.057+h*.57,z+.249,.103,.029,.013,INDIGO,PAINT);
      }
    }
    for(var x of [5.366,7.433]){
      a.part("delivery-shelf-upright-"+x,x,1.016,-1.705,.071,2.032,.078,INK);
    }
  }
  function author(b,placement){
    return b.site(placement.id,"艾希城 · 三间铺",placement.x,placement.z,"修伞工作台、扣子实验室与退件柜台共用一条门前步廊。",function(){
      b.atElevation(placement.floor??0,function(){
        var a=place(b,placement.yaw??0);
        shell(a);
        for(var bay of BAYS)front(a,bay);
        rainRepair(a);
        buttonLab(a);
        returnDesk(a);
      });
    },{kind:"icey-street-frontage"});
  }
  return Object.freeze({author:author,points:points});
});
