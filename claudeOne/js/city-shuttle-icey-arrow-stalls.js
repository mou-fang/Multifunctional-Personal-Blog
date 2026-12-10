/* Three secondhand market stalls, with a covered aisle and open ends. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleIceyArrowStalls=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var ID="icey-arrow-stalls",NAME="艾希城 · 二手箭头市集";
  var BLACK=[.027,.052,.090],NAVY=[.061,.121,.236],COBALT=[.116,.282,.497],SLATE=[.221,.323,.472];
  var BLUE=[.191,.432,.720],ICE=[.350,.667,.942],CLOUD=[.668,.791,.936],WHITE=[.887,.952,1];
  var GALLERY={material:24,wx:.64,wy:.64},FRAME={material:21,wx:.38,wy:.31};
  var PAINT={material:21,solid:false},GLASS={material:16,emission:.055,solid:false};
  var STRIP={material:6,emission:.32,solid:false};

  var STALLS=[
    {id:"spares",x:-5.45,label:"SPARE PARTS",accent:ICE,roof:COBALT,alternating:BLUE},
    {id:"swap",x:0,label:"ARROW SWAP",accent:WHITE,roof:SLATE,alternating:CLOUD},
    {id:"returns",x:5.45,label:"ODD LOTS",accent:CLOUD,roof:NAVY,alternating:SLATE}
  ];
  var ANCHORS=Object.freeze({
    entrance:[0,0,3.80],aisle:[0,0,2.56],
    aisleWest:[-8.25,0,2.56],aisleEast:[8.25,0,2.56],
    frontWest:[-2.725,0,2.56],frontEast:[2.725,0,2.56],
    passageWest:[-2.725,0,.26],passageEast:[2.725,0,.26],
    rearWest:[-2.725,0,-2.55],rearEast:[2.725,0,-2.55],
    sparesCustomer:[-5.45,0,1.32],sparesStaff:[-5.45,0,-1.18],
    swapCustomer:[0,0,1.32],swapStaff:[0,0,-1.18],
    returnsCustomer:[5.45,0,1.32],returnsStaff:[5.45,0,-1.18]
  });
  var BOUNDS=Object.freeze([-8.48,8.48,-3,4]);

  function rotate(x,y,z,yaw){
    var cos=Math.cos(yaw),sin=Math.sin(yaw);
    return [cos*x+sin*z,y,cos*z-sin*x];
  }
  function points(placement){
    var yaw=placement.yaw??0,floor=placement.floor??0;
    return Object.fromEntries(Object.entries(ANCHORS).map(function([key,point]){
      var [x,y,z]=rotate(...point,yaw);
      return [key,{x:placement.x+x,y:floor+y,z:placement.z+z,yaw:yaw}];
    }));
  }
  function drawing(b,yaw){
    function at(p){return rotate(...p,yaw);}
    return {
      box:function(id,x,y,z,w,h,d,tint,options=FRAME){
        b.part(id,...rotate(x,y,z,yaw),w,h,d,tint,{...options,yaw:yaw+(options.yaw??0)});
      },
      beam:function(id,a,c,width,tint,options=FRAME){b.beam(id,at(a),at(c),width,tint,options);},
      face:function(id,vertices,tint,options=PAINT){b.triangle(id,vertices.map(at),tint,options);},
      text:function(id,label,x,y,z,tint,size){b.text(id,label,...rotate(x,y,z,yaw),tint,size,{yaw:yaw});},
      light:function(id,x,y,z,tint){b.light(id,...rotate(x,y,z,yaw),tint,4.3,{emission:.44});}
    };
  }

  function ground(d){
    d.box("market-slab",0,-.096,.50,16.96,.192,7,[.261,.339,.461],GALLERY);
    d.box("covered-aisle",0,.005,2.41,16.90,.010,2.77,SLATE,{...GALLERY,solid:false});
    d.box("back-access",0,.005,-2.52,16.88,.010,.88,NAVY,{...GALLERY,solid:false});
    for(var n=0;n<28;n++){
      var x=-8.23+n*.610;
      d.box("aisle-joint-"+n,x,.012,2.37,.021,.006,2.67,BLACK,PAINT);
      d.box("front-paver-"+n,x,.016,3.64,.425,.008,.168,n%4===1?ICE:CLOUD,PAINT);
      if(n%2===0){
        d.box("back-grate-"+n,x,.012,-2.76,.443,.018,.17,BLACK,PAINT);
        for(var k=0;k<4;k++)d.box("back-grate-rib-"+n+"-"+k,x+(k-1.5)*.105,.022,-2.76,.024,.008,.148,SLATE,PAINT);
      }
    }
    for(var side of [-1,1]){
      var x=side*2.725;
      d.box("crossing-"+side,x,.010,-.124,1.26,.014,4.68,COBALT,{...GALLERY,solid:false});
      for(var i=0;i<5;i++)d.box("crossing-seam-"+side+"-"+i,x,.02,-1.51+i*.881,1.20,.007,.022,BLACK,PAINT);
    }
  }

  function canopy(d,stall){
    var {id,x,label,accent,roof,alternating}=stall;
    for(var side of [-1,1]){
      var u=x+side*1.941;
      for(var z of [-2.08,.77]){
        var key=id+"-pier-"+side+"-"+z;
        d.box(key,u,1.49,z,.145,2.98,.169,BLACK);
        d.box(key+"-shoe",u,.085,z,.198,.170,.218,SLATE);
        d.box(key+"-marker",u,1.04,z+.09,.135,.088,.023,accent,PAINT);
      }
      d.beam(id+"-drain-pipe-"+side,[u,.18,-2.224],[u,3.24,-2.224],.066,NAVY,PAINT);
      d.beam(id+"-awning-stay-"+side,[u,2.51,.79],[u,2.974,2.47],.050,CLOUD,PAINT);
    }
    d.box(id+"-awning-core",x,3.174,.526,4.32,.146,5.76,roof,{...FRAME,pitch:.046,solid:false});
    for(var p=0;p<15;p++){
      var u=x+(p-7)*.279;
      d.box(id+"-roof-seam-"+p,u,3.255,.526,.027,.023,5.63,p%3===1?alternating:CLOUD,{...PAINT,pitch:.046});
    }
    d.box(id+"-street-fascia",x,3.001,3.306,4.382,.325,.206,roof);
    d.box(id+"-fascia-seam",x,2.854,3.418,4.385,.055,.108,BLACK,PAINT);
    d.box(id+"-street-sign",x,3.023,3.427,2.72,.252,.042,NAVY,PAINT);
    d.text(id+"-title",label,x,3.025,3.492,accent,.19);
    for(var side of [-1,1]){
      d.box(id+"-fascia-inlay-"+side,x+side*1.746,3.021,3.447,.406,.042,.026,accent,{...STRIP,roll:side*.25});
    }
    d.box(id+"-gutter",x,3.244,-2.389,4.40,.16,.157,BLACK,PAINT);
    d.box(id+"-under-canopy-rail",x,3.028,1.65,3.98,.057,.173,NAVY,PAINT);
    d.box(id+"-under-canopy-light",x,2.984,1.65,3.44,.033,.125,accent,STRIP);
    d.light(id+"-counter-light",x,2.74,.51,accent);
  }

  function counters(d,stall){
    var {id,x,accent}=stall;
    d.box(id+"-counter-frame",x,.462,-.11,3.45,.89,.76,SLATE);
    d.box(id+"-counter-bottom",x,.155,-.11,3.54,.155,.85,BLACK);
    d.box(id+"-counter-panel",x,.49,.278,3.32,.49,.042,NAVY,PAINT);
    for(var n=0;n<6;n++){
      var u=x+(n-2.5)*.51;
      d.box(id+"-counter-seam-"+n,u,.47,.309,.016,.48,.024,COBALT,PAINT);
      d.box(id+"-counter-rivet-"+n,u,.692,.329,.037,.031,.018,accent,PAINT);
    }
    d.box(id+"-counter-worktop",x,.970,-.11,3.61,.122,.928,CLOUD);
    d.box(id+"-worktop-wear-edge",x,1.034,.351,3.55,.018,.046,SLATE,PAINT);
    d.box(id+"-roll-rack-frame",x,1.466,-2.011,3.55,1.33,.132,BLACK);
    for(var n=0;n<11;n++)d.box(id+"-screen-slat-"+n,x+(n-5)*.307,1.466,-1.921,.238,1.16,.044,n%3===0?BLUE:NAVY,PAINT);
    for(var y of [.898,1.445,1.985])d.box(id+"-screen-crossbar-"+y,x,y,-1.887,3.41,.038,.056,COBALT,PAINT);
  }

  function token(d,id,x,y,z,scale,tint,direction){
    var tip=x+direction*.39*scale,base=x-direction*.038*scale;
    d.box(id+"-stem",x-direction*.17*scale,y,z,.43*scale,.083*scale,.056*scale,tint,PAINT);
    d.face(id+"-head",[[base,y-.204*scale,z+.031],[tip,y,z+.031],[base,y+.204*scale,z+.031]],tint);
    d.beam(id+"-metal-edge",[base,y+.204*scale,z+.034],[tip,y,z+.034],.018*scale,CLOUD,PAINT);
  }

  function tray(d,id,x,z,tint){
    d.box(id+"-floor",x,1.06,z,.62,.042,.55,NAVY,PAINT);
    for(var s of [-1,1]){
      d.box(id+"-long-lip-"+s,x,1.13,z+s*.249,.62,.121,.046,tint,PAINT);
      d.box(id+"-side-lip-"+s,x+s*.285,1.13,z,.047,.121,.497,tint,PAINT);
    }
  }

  function spares(d,x){
    for(var i=0;i<3;i++){
      var u=x+(i-1)*.91;
      tray(d,"spare-tray-"+i,u,-.105,i%2?CLOUD:COBALT);
      d.box("spare-bin-label-"+i,u,1.125,.178,.248,.057,.016,i%2?NAVY:WHITE,PAINT);
      for(var part=0;part<3;part++){
        var px=u+(part-1)*.102;
        d.beam("spare-sorted-shank-"+i+"-"+part,[px,1.103,-.290],[px+.165,1.162,.034],.029,CLOUD,PAINT);
        d.box("spare-sorted-tip-"+i+"-"+part,px+.168,1.161,.032,.101,.042,.105,part%2?ICE:BLUE,{...PAINT,yaw:i*.12});
      }
      token(d,"spare-wall-sample-"+i,u,1.56+(i%2)*.24,-1.840,.87,i%2?WHITE:ICE,i===1?-1:1);
    }
    d.box("spare-call-bell-foot",x+1.475,1.058,.217,.228,.058,.202,NAVY,PAINT);
    d.box("spare-call-bell",x+1.475,1.121,.217,.162,.077,.152,CLOUD,PAINT);
  }

  function exchange(d){
    for(var side of [-1,1]){
      var x=side*1.33;
      tray(d,"swap-tray-"+side,x,-.11,side<0?BLUE:SLATE);
      for(var i=0;i<3;i++){
        d.box("swap-bundle-"+side+"-"+i,x+(i-1)*.131,1.133+i*.032,-.137,.072,.045,.368,side<0?CLOUD:ICE,{...PAINT,yaw:i*.17});
      }
    }
    d.box("swap-lot-pad",0,1.038,-.13,1.22,.019,.54,COBALT,PAINT);
    d.box("swap-lot-rim",0,1.050,.16,1.22,.031,.064,BLACK,PAINT);
    d.box("swap-roof-riser",0,3.32,-.41,2.87,.164,1.63,NAVY,PAINT);
    d.box("swap-raised-ridge",0,3.425,-.41,3.04,.072,1.72,COBALT,{...PAINT,pitch:.098});
    d.box("swap-daylight-clerestory",0,3.354,.388,2.77,.124,.027,CLOUD,GLASS);
    for(var i=0;i<5;i++)d.box("swap-light-mullion-"+i,(i-2)*.541,3.354,.405,.038,.134,.034,BLACK,PAINT);
  }

  function odds(d,x){
    for(var i=0;i<3;i++){
      var u=x+(i-1)*.90;
      d.box("odd-lot-tray-"+i,u,1.060,-.108,.67,.054,.578,BLUE,PAINT);
      d.box("odd-lot-back-"+i,u,1.266,-.363,.66,.386,.066,NAVY,PAINT);
      d.box("odd-lot-lid-"+i,u,1.408,-.109,.64,.027,.45,SLATE,PAINT);
      d.box("odd-lot-glass-"+i,u,1.252,.148,.63,.318,.025,CLOUD,GLASS);
      d.box("odd-lot-sill-"+i,u,1.097,.150,.66,.048,.058,BLACK,PAINT);
      for(var side of [-1,1])d.box("odd-lot-upright-"+i+"-"+side,u+side*.306,1.247,.16,.051,.326,.057,BLACK,PAINT);
      token(d,"odd-lot-arrow-"+i,u,1.258,.091,.64,i%2?ICE:WHITE,i%2?-1:1);
    }
    d.box("odds-stack-low",x+1.30,1.119,-.136,.355,.163,.439,COBALT,PAINT);
    d.box("odds-stack-middle",x+1.26,1.285,-.129,.337,.162,.409,NAVY,{...PAINT,yaw:.15});
    d.box("odds-stack-top",x+1.33,1.431,-.119,.311,.121,.373,SLATE,{...PAINT,yaw:-.13});
    // Reclaimed metal sheets are bolted together into the display backing.
    for(var i=0;i<4;i++){
      var u=x+(i-1.5)*.513,y=1.598+(i%2)*.16,angle=(i-1.5)*.11;
      d.box("odds-reclaimed-plate-"+i,u,y,-1.82,.49,.41,.031,i%2?BLUE:SLATE,{...PAINT,roll:angle});
      d.box("odds-reclaimed-plate-tape-"+i,u,y-.110,-1.796,.36,.062,.026,i%2?ICE:CLOUD,{...PAINT,roll:angle});
    }
  }

  function author(b,placement){
    var id=placement.id??ID,name=placement.name??NAME,yaw=placement.yaw??0,floor=placement.floor??0;
    b.site(id,name,placement.x,placement.z,"可从街上或两端走进的二手箭头棚，摆着替换件、退件和寄售货。",function(){
      b.atElevation(floor,function(){
        var d=drawing(b,yaw);
        ground(d);
        STALLS.forEach(function(stall){canopy(d,stall);counters(d,stall);});
        spares(d,STALLS[0].x);
        exchange(d);
        odds(d,STALLS[2].x);
      });
    },{kind:"market",district:placement.district??id});
  }
  return Object.freeze({ID:ID,NAME:NAME,BOUNDS:BOUNDS,points:points,author:author});
});
