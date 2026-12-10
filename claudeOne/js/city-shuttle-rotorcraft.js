/* The flight poses drive the same hollow cabin, glass and rotors seen from the pad. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleRotorcraft=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var METAL={material:21}, SKIN={material:21,solid:true}, GLASS={material:16}, LIGHT={material:6,emission:1.4};
  var WHITE=[.82,.85,.80], DARK=[.067,.093,.103], SILVER=[.49,.56,.58];
  var SEA_GLASS=[.21,.41,.44], RESCUE=[.90,.43,.16], TRAINING=[.13,.44,.48], STRIPE=[.91,.66,.24];
  var EYE=Object.freeze([-.68,2.43,1.76]), ENTRY=Object.freeze([-2.48,0,1.87]), SKID_Y=.039;
  var HUB=Object.freeze([0,4.27,-.18]), ROTOR_RADIUS=8.85, TAIL_Z=-9.30;
  var SHELL=[[-3.6,.68,.87,1.17,1.93,1.04,2.68],[-2.41,1.38,.55,1.63,1.54,1.43,3.11],
    [-.14,1.51,.48,1.72,1.42,1.54,3.16],[1.84,1.43,.52,1.69,1.32,1.52,3.15],
    [3.40,1.08,.66,1.51,1.43,1.23,2.95],[4.59,.53,.99,.78,1.80,.61,1.95]];

  function face(b,e,id,a,c,d,tint,material){
    b.triangle(id,[a,c,d].map(function(p){return e.point(p);}),tint,{solid:false,...material});
  }
  function quad(b,e,id,a,c,d,f,tint,material){
    face(b,e,id+"-a",a,c,d,tint,material);
    face(b,e,id+"-b",a,d,f,tint,material);
  }
  function stripe(b,e,side,paint){
    var path=[[-3.53,1.18,1.78],[-2.4,1.64,1.75],[-.11,1.73,1.68],[.87,1.73,1.60]];
    for(var i=1;i<path.length;i++){
      var a=path[i-1],c=path[i],low=.19;
      quad(b,e,"belt-"+side+"-"+i,[side*a[1],a[2],a[0]],[side*c[1],c[2],c[0]],
        [side*c[1],c[2]-low,c[0]],[side*a[1],a[2]-low,a[0]],paint,METAL);
    }
  }
  function fuselage(b,e,paint,accent,near){
    for(var i=1;i<SHELL.length;i++){
      var [az,ab,ay,am,aw,at,ah]=SHELL[i-1], [cz,cb,cy,cm,cw,ct,ch]=SHELL[i];
      quad(b,e,"keel-"+i,[-ab,ay,az],[ab,ay,az],[cb,cy,cz],[-cb,cy,cz],DARK,SKIN);
      for(var side of [-1,1]){
        quad(b,e,"lower-skin-"+side+"-"+i,[ab*side,ay,az],[cb*side,cy,cz],[cm*side,cw,cz],[am*side,aw,az],paint,SKIN);
      }
      if(i<5){
        var ar=ah+.18,cr=ch+.18;
        quad(b,e,"roof-panel-"+i,[-at,ah,az],[at,ah,az],[ct,ch,cz],[-ct,ch,cz],WHITE,METAL);
        for(var side of [-1,1]){
          quad(b,e,"roof-break-"+side+"-"+i,[side*at,ah,az],[side*at*.76,ar,az],[side*ct*.76,cr,cz],[side*ct,ch,cz],WHITE,METAL);
        }
        quad(b,e,"roof-spine-"+i,[-at*.76,ar,az],[at*.76,ar,az],[ct*.76,cr,cz],[-ct*.76,cr,cz],WHITE,METAL);
      }
    }
    quad(b,e,"back-luggage",[-.68,.87,-3.60],[.68,.87,-3.60],[1.04,2.68,-3.60],[-1.04,2.68,-3.60],paint,SKIN);
    quad(b,e,"nose-cap",[-.53,.99,4.59],[.53,.99,4.59],[.78,1.80,4.59],[-.78,1.80,4.59],paint,SKIN);
    for(var side of [-1,1]){
      var aft=[side*1.17,1.93,-3.59],wide=[side*1.64,1.54,-2.41],top=[side*1.43,3.11,-2.41];
      quad(b,e,"rear-quarter-"+side,aft,wide,top,[side*1.04,2.69,-3.59],paint,METAL);
      e.part("window-rail-"+side,[side*1.62,1.49,-.81],[.14,.21,3.05],paint,METAL);
      e.part("window-upper-"+side,[side*1.50,2.95,-.81],[.11,.25,3.25],WHITE,METAL);
      e.part("rear-glass-"+side,[side*1.577,2.248,-.80],[.047,1.30,2.81],SEA_GLASS,{...GLASS,roll:-side*.07});
      e.beam("center-pillar-"+side,[side*1.68,1.35,.91],[side*1.48,3.15,.91],.124,DARK,METAL);
      e.beam("windscreen-pillar-"+side,[side*.78,1.80,4.58],[side*1.23,2.96,3.38],.105,WHITE,METAL);
      quad(b,e,"windscreen-"+side,[0,1.86,4.62],[side*.78,1.80,4.58],[side*1.23,2.96,3.38],[0,3.14,3.38],SEA_GLASS,GLASS);
      quad(b,e,"windshield-header-"+side,[0,3.14,3.38],[side*1.23,2.96,3.38],[side*.93,3.19,3.10],[0,3.38,3.10],WHITE,METAL);
      quad(b,e,"windscreen-return-"+side,[side*.78,1.80,4.58],[side*1.50,1.43,3.39],
        [side*1.55,1.86,2.86],[side*1.23,2.96,3.38],SEA_GLASS,GLASS);
      e.beam("windscreen-sill-"+side,[side*.78,1.80,4.58],[side*1.57,1.52,2.84],.104,DARK,METAL);
      if(near)stripe(b,e,side,accent);
    }
    e.beam("center-glass-spar",[0,1.84,4.62],[0,3.17,3.40],.092,DARK,METAL);
    e.part("nose-antiskid",[0,1.66,3.95],[.89,.12,.62],DARK,METAL);
    e.ball("search-lamp",[0,.92,3.57],[.27,.21,.16],SILVER,METAL);
    e.part("search-lamp-glass",[0,.91,3.715],[.35,.25,.048],WHITE,GLASS);
  }

  function doors(e,paint,door){
    for(var side of [-1,1]){
      var d=side<0?door:0;
      // The port door first clears the jamb, then slides back along the cabin.
      var x=side*(1.598+.176*Math.min(1,d*3.4)), z=1.89-2.01*d;
      e.part("door-belt-"+side,[x,1.29,z],[.157,.35,1.87],paint,METAL);
      e.part("door-header-"+side,[x-side*.113,3.07,z],[.114,.16,1.87],WHITE,METAL);
      e.part("door-glass-"+side,[x-side*.064,2.24,z],[.052,1.49,1.782],SEA_GLASS,{...GLASS,roll:-side*.074});
      for(var end of [-1,1])e.beam("door-stile-"+side+"-"+end,[x,1.45,z+end*.915],
        [x-side*.112,3.12,z+end*.915],.09,WHITE,METAL);
      e.part("door-latch-"+side,[x+side*.086,1.55,z+.51],[.046,.073,.29],SILVER,METAL);
      e.part("boarding-step-"+side,[side*1.79,.488,1.83],[.51,.091,1.13],DARK,METAL);
      e.part("door-track-"+side,[side*1.72,3.03,.21],[.13,.055,3.52],SILVER,METAL);
    }
    e.part("cabin-floor",[0,1.05,.14],[3.06,.124,6.22],DARK,SKIN);
    e.part("rear-bulkhead",[0,1.92,-2.95],[2.59,1.54,.17],WHITE,METAL);
    e.part("aft-kit-frame",[.91,1.21,-2.12],[1.02,.29,1.46],DARK,METAL);
    e.part("aft-kit",[.90,1.44,-2.12],[.93,.33,1.31],[.58,.26,.125],METAL);
    e.part("kit-latch",[.90,1.53,-1.47],[.26,.14,.046],SILVER,METAL);
    e.part("rear-bracket",[0,2.78,-2.80],[2.25,.11,.33],SILVER,METAL);
  }

  function instruments(e,pose){
    e.part("panel-hood",[0,1.99,3.18],[2.58,.21,.60],DARK,METAL);
    e.part("panel-frame",[0,1.80,3.09],[2.45,.49,.34],DARK,METAL);
    for(var side of [-1,1]){
      e.part("seat-rail-"+side,[side*.71,1.13,1.32],[.48,.08,.92],SILVER,METAL);
      e.part("seat-cushion-"+side,[side*.69,1.31,1.50],[.65,.27,.74],[.18,.20,.20],METAL);
      e.part("seat-back-"+side,[side*.69,1.78,1.05],[.63,.94,.19],[.15,.18,.18],{...METAL,pitch:.09});
      e.part("seat-headrest-"+side,[side*.69,2.25,1.015],[.39,.26,.21],DARK,METAL);
      e.part("pedal-"+side,[side*.23-.68,1.15,2.85],[.20,.105,.22],SILVER,{...METAL,pitch:.18});
    }
    var values=[Math.abs(pose.speed||0)/58,(pose.spool??1),(pose.y||0)/1000];
    for(var i=0;i<3;i++){
      var x=-.99+i*.34, dial=values[i], angle=-2.05+4.1*Math.min(1,Math.max(0,dial));
      e.part("dial-"+i,[x,1.865,2.902],[.264,.264,.024],[.028,.043,.047],METAL);
      for(var t=0;t<7;t++){
        var a=-2.05+t*.683;
        e.beam("dial-mark-"+i+"-"+t,[x+Math.sin(a)*.101,1.865+Math.cos(a)*.101,2.885],
          [x+Math.sin(a)*.119,1.865+Math.cos(a)*.119,2.885],.011,WHITE,METAL);
      }
      e.beam("dial-needle-"+i,[x,1.865,2.876],[x+Math.sin(angle)*.090,1.865+Math.cos(angle)*.090,2.876],.014,STRIPE,LIGHT);
    }
    e.part("radio-unit",[.57,1.84,2.88],[.93,.28,.048],[.13,.18,.18],METAL);
    e.part("radio-display",[.58,1.889,2.849],[.49,.085,.016],[.28,.65,.57],LIGHT);
    for(var j=0;j<6;j++)e.part("radio-key-"+j,[.30+j*.108,1.788,2.842],[.052,.035,.018],SILVER,METAL);
    var grip=[-.68+(pose.roll||0)*.9,1.70,2.35-(pose.pitch||0)*1.5];
    e.beam("cyclic-stem",[-.68,1.11,2.47],grip,.071,DARK,METAL);
    e.part("cyclic-grip",grip,[.128,.17,.119],DARK,METAL);
    var collective=[-1.17,1.37+Math.max(-.06,Math.min(.12,(pose.vertical||0)*.019)),1.84];
    e.beam("collective-arm",[-1.18,1.24,1.28],collective,.074,SILVER,METAL);
    e.part("collective-grip",collective,[.117,.117,.222],DARK,METAL);
  }

  function runningGear(b,e,pose,time,detail,paint,accent){
    e.beam("tail-boom",[0,2.12,-3.16],[0,2.83,TAIL_Z],.87,paint,METAL);
    e.part("tail-cone",[0,2.67,-7.56],[.67,.68,2.42],paint,{...METAL,pitch:.113});
    for(var side of [-1,1]){
      face(b,e,"tail-fin-"+side,[side*.139,2.57,TAIL_Z+.39],[side*.139,4.04,TAIL_Z-.46],[side*.139,2.67,TAIL_Z+1.88],WHITE,METAL);
      face(b,e,"tailplane-"+side,[0,2.80,-7.09],[side*1.99,2.83,-7.40],[side*2.06,2.80,-8.36],accent,METAL);
      var x=side*1.49;
      e.beam("skid-rail-"+side,[x,.13,-3.26],[x,.13,2.97],.185,DARK,METAL);
      e.beam("skid-toe-"+side,[x,.13,2.97],[x,.43,3.71],.173,SILVER,METAL);
      e.beam("skid-heel-"+side,[x,.13,-3.26],[x,.24,-3.59],.165,DARK,METAL);
      for(var z of [-1.74,1.79])e.beam("skid-strut-"+side+"-"+z,[side*1.02,.67,z],[x,.15,z+.10],.19,SILVER,METAL);
      e.ball("side-running-light-"+side,[side*1.71,1.47,-.38],[.096,.078,.131],side===1?[.32,.95,.55]:[.96,.27,.19],LIGHT);
    }
    e.part("turbo-cowl",[0,3.29,-1.28],[1.37,.49,2.30],WHITE,METAL);
    e.beam("exhaust",[.45,3.33,-1.85],[.72,3.28,-2.64],.27,DARK,METAL);
    e.beam("rotor-mast",[0,3.42,HUB[2]],HUB,.21,SILVER,METAL);
    e.ball("rotor-head",HUB,[.34,.17,.34],SILVER,METAL);
    var phase=pose.rotor??time*18.3;
    for(var i=0;i<4;i++){
      var angle=phase+i*Math.PI/2, s=Math.sin(angle),c=Math.cos(angle);
      function bladePoint(radius,edge){return [s*radius+c*edge,HUB[1]+.025*radius/ROTOR_RADIUS,HUB[2]+c*radius-s*edge];}
      quad(b,e,"rotor-blade-"+i,bladePoint(.35,-.14),bladePoint(ROTOR_RADIUS,-.21),
        bladePoint(ROTOR_RADIUS,.043),bladePoint(.58,.18),DARK,METAL);
      if(detail)quad(b,e,"rotor-tip-"+i,bladePoint(8.35,-.206),bladePoint(8.83,-.206),bladePoint(8.83,.034),bladePoint(8.35,.04),accent,LIGHT);
    }
    for(var side of [-1,1]){
      var a=phase*2.1+side*Math.PI/2;
      e.beam("tail-rotor-"+side,[.285,3.306-Math.sin(a)*1.05,TAIL_Z-Math.cos(a)*1.05],
        [.285,3.306+Math.sin(a)*1.05,TAIL_Z+Math.cos(a)*1.05],.092,DARK,METAL);
    }
    if(detail&&((pose.spool??1)>.08))e.part("anti-collision",[0,3.56,-1.00],[.123,.114,.124],[.94,.19,.16],
      {material:6,emission:Math.sin(time*4.1)>.78?1.47:.16});
  }

  function author(b,id,pose,time,distance,options){
    var training=options?.training,paint=training?TRAINING:RESCUE,accent=training?STRIPE:WHITE,near=distance<230;
    b.site(id,training?"海雀教练直升机":"滨江救援直升机",pose.x,pose.z,"实体滑橇、舱门、分片风挡和连续转动的主尾桨",function(b){
      var e=new Actors.Emitter(b,pose,"");
      fuselage(b,e,paint,accent,near);
      doors(e,paint,pose.door||0);
      runningGear(b,e,pose,time,near,paint,accent);
      if(near){
        instruments(e,pose);
        if(!options?.hidePilot&&options?.pilot)Actors.person(e,"pilot-",options.pilot,"drive",time,pose.speed||0,true,[-.69,1.03,1.45]);
        if(!training)Actors.person(e,"crew-",Actors.PROFILES[4],"ride",time,0,true,[.69,1.03,1.44]);
        for(var side of [-1,1]){
          var sign=e.point([side*1.746,1.90,-1.69]);
          b.text("hull-number-"+side,training?"H-06":"RESCUE",sign[0],sign[1],sign[2],WHITE,.131,{yaw:pose.yaw+side*Math.PI/2});
        }
      }
    });
  }

  return Object.freeze({author:author,EYE:EYE,ENTRY:ENTRY,SKID_Y:SKID_Y,HUB:HUB,ROTOR_RADIUS:ROTOR_RADIUS});
});
