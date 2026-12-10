/* Physical handling of the fictional 701 resin along the viewing gallery. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttle701Machine=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var PRESS=[1,0,-4],SAMPLE=[29.6,1.166,8.91],GLASS_LINE=4.74;
  var MARKS=Object.freeze({press:[1,1.27,9.29],separate:[15,1.27,9.29],fill:[27,1.27,9.29],
    sample:[29.6,1.27,8.91]});
  var STANCES=Object.freeze({press:[1,.03,10.30],separate:[15,.03,10.30],fill:[27,.03,10.30],
    sample:[29.6,.03,10.27]});
  var CONCRETE=[.404,.429,.404],INK=[.116,.154,.149],IRON=[.288,.343,.323],ZINC=[.536,.574,.535],
    BRASS=[.548,.401,.185],YELLOW=[.776,.617,.274],CERAMIC=[.723,.741,.645],WINDOW=[.481,.635,.532],
    HUSK=[.287,.182,.184],RIND=[.393,.241,.207],STRAND=[.584,.337,.234],SLURRY=[.380,.250,.111],
    AMBER=[.821,.503,.112],OIL=[.276,.325,.243],SIGNAL=[.316,.674,.527];
  var CEMENT={material:24,wx:1.02,wy:.76},FLOOR={material:41,wx:.88,wy:.63},
    METAL={material:21,wx:.42,wy:.34},GRATE={material:22,wx:.124,wy:.15},
    TRIM={...METAL,solid:false},GEL={material:36,wx:.42,wy:.35,solid:false},GLOSS={material:26,wx:.39,wy:.36,solid:false},
    LENS={material:6,solid:false},GLASS={material:16},CLEAR={...GLASS,solid:false};
  var RACK_LABELS=["PRESS","SEPARATE","FILL"];
  var JARS=[22.2,24.12,26.04,27.96,29.88,31.80];
  var WAYS=[[4.86,1.57,.15],[7.38,1.27,2.12],[9.21,.95,2.12],[11.76,.76,2.12]];
  var TAIL=[[16.66,2.03,1.80],[18.21,1.84,2.13],[20.07,1.51,2.13],[22.07,1.38,2.13]];

  function clamp(value){return Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;}
  function mix(a,b,t){return a+(b-a)*t;}
  function tint(a,b,t){return a.map(function(n,i){return mix(n,b[i],t);});}
  function phaseAt(time,offset,pace){var n=time*pace+offset;return n-Math.floor(n);}
  function glow(b,id,x,y,z,level,tint,radius){
    b.part(id,x,y,z,.084,.081,.067,tint,{...LENS,emission:level,parameter:radius||.06});
  }
  function slab(b,id,x0,x1,y0,y1,z0,z1,color,surface){
    b.part(id,(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,x1-x0,y1-y0,z1-z0,color,surface);
  }
  function stripe(b,id,x,y,z,w,h,color){
    b.part(id,x,y,z,w,h,.025,color,{...TRIM,roll:-.39});
  }
  function plate(b,id,text,x,y,z,w,tone){
    b.part(id+"-blank",x,y,z,w,.46,.049,tone||INK,TRIM);
    b.text(id,text,x,y,z+.14,CERAMIC,.142,{});
  }
  function rail(b,id,points,d,tint,surface){
    for(var i=0;i<points.length-1;i++)b.beam(id+"-"+i,points[i],points[i+1],d,tint,surface);
  }
  function pipe(b,id,points,width,colour,surface){
    rail(b,id,points,width,colour,surface);
    points.slice(1,-1).forEach(function([x,y,z],i){
      b.ball(id+"-socket-"+i,x,y,z,width*.52,width*.52,width*.52,colour,surface);
    });
  }
  function polygonStrip(b,id,left,right,tint,surface){
    for(var i=0;i<left.length-1;i++){
      b.triangle(id+"-a-"+i,[left[i],right[i],right[i+1]],tint,surface);
      b.triangle(id+"-b-"+i,[left[i],right[i+1],left[i+1]],tint,surface);
    }
  }

  function viewingFront(b){
    slab(b,"transfer-viewing-joint",-9.42,-7.84,-.11,5.16,4.36,4.68,IRON,METAL);
    slab(b,"transfer-viewing-kickplate",-9.42,-7.84,-.02,.67,4.67,4.87,CONCRETE,CEMENT);
    slab(b,"channel-edge-bund",-8.02,35.8,-.17,.58,GLASS_LINE-.34,GLASS_LINE+.14,CONCRETE,CEMENT);
    slab(b,"channel-sill",-8.02,35.8,.57,.68,GLASS_LINE-.118,GLASS_LINE+.12,ZINC,METAL);
    slab(b,"viewing-header",-8.02,35.8,4.91,5.22,GLASS_LINE-.16,GLASS_LINE+.21,IRON,METAL);
    var bays=[-7.96,-4.6,-.31,4.38,7.18,12.1,17.97,21.03,25.74,30.47,35.72];
    for(var i=0;i<bays.length;i++){
      var x=bays[i];
      b.part("glazing-post-"+i,x,2.67,GLASS_LINE,.134,4.26,.195,IRON,METAL);
      for(var y of [.75,2.01,4.73])
        b.part("bolt-"+i+"-"+y,x,y,GLASS_LINE+.114,.061,.061,.035,ZINC,TRIM);
      if(i+1<bays.length)
        slab(b,"view-glazing-"+i,x+.07,bays[i+1]-.07,.684,4.906,GLASS_LINE-.014,GLASS_LINE+.014,WINDOW,GLASS);
    }
    for(var [index,x] of [1,15,27].entries()){
      b.part("bay-light-housing-"+index,x,4.70,GLASS_LINE-.34,2.76,.157,.35,ZINC,METAL);
      b.part("bay-tube-"+index,x,4.61,GLASS_LINE-.36,2.58,.063,.222,[.851,.906,.748],
        {...LENS,emission:2.2,parameter:11.8});
      plate(b,"bay-mark-"+index,"0"+(index+2)+" / "+RACK_LABELS[index],x,4.28,GLASS_LINE+.118,3.30,INK);
    }
    for(var x of [-6.78,5.61,11.51,19.08,24.60,34.69]){
      b.part("front-gutter-"+x,x,.046,5.23,1.49,.042,.32,INK,GRATE);
      b.part("curb-wear-"+x,x,.253,GLASS_LINE+.164,.91,.139,.029,[.452,.462,.404],TRIM);
    }
  }

  function pressureFrame(b){
    slab(b,"die-footprint",-5.48,6.70,-.205,.032,-8.90,.57,CONCRETE,FLOOR);
    for(var side of [-1,1]){
      var z=side<0?-8.26:.34;
      for(var x of [-4.78,6.12]){
        b.part("press-base-"+side+"-"+x,x,.212,z,.97,.424,.96,IRON,METAL);
        b.part("press-upright-"+side+"-"+x,x,2.97,z,.58,5.52,.53,IRON,METAL);
        b.part("column-chamfer-"+side+"-"+x,x,3.11,z+.287,.15,4.56,.050,ZINC,TRIM);
        for(var i=0;i<4;i++)stripe(b,"press-hazard-"+side+"-"+x+"-"+i,x+.19,1.0+i*.27,z+.289,.19,.195,YELLOW);
      }
      b.part("press-longitudinal-"+side,.69,5.46,z,11.35,.45,.49,IRON,METAL);
      b.part("travel-rail-"+side,.69,4.215,z,10.35,.155,.30,ZINC,METAL);
      b.part("guide-night-strip-"+side,.69,4.15,z,9.86,.029,.18,[.854,.819,.594],{...LENS,emission:.58});
      for(var x of [-3.34,-.06,3.25,5.03]){
        b.cylinder("piston-flange-"+side+"-"+x,x,2.99,z,.279,.20,.279,ZINC,{...METAL,pitch:Math.PI*.50});
        b.cylinder("piston-housing-"+side+"-"+x,x,2.99,z+side*.27,.218,.63,.218,IRON,{...METAL,pitch:Math.PI*.50});
      }
    }
    for(var [i,x] of [-4.24,-1.52,1.34,4.05,5.78].entries()){
      b.part("press-overhead-"+i,x,5.59,-3.97,.348,.26,8.64,INK,METAL);
      b.part("traveler-stain-"+i,x,.048,-3.71,.15,.02,7.57,[.55,.506,.399],TRIM);
      b.part("catch-grate-"+i,x,.055,.051,2.17,.048,.393,INK,GRATE);
    }
    for(var x of [-2.9,3.9])
      b.part("press-inspection-light-"+x,x,4.86,-4.75,1.14,.058,.24,[1,.783,.500],
        {...LENS,emission:2.20,parameter:9.2});
    pipe(b,"head-fluid-hose",[[6.09,.65,1.25],[6.09,3.60,1.25],[5.81,4.62,.72],[5.15,5.15,-2.40],
      [2.94,5.16,-3.07]],.146,BRASS,TRIM);
    pipe(b,"die-return-hose",[[-4.73,1.89,-8.91],[-4.73,4.60,-8.91],[-3.45,4.95,-8.19],
      [2.42,4.95,-8.19]],.099,ZINC,TRIM);
    b.part("residue-channel",1.20,.148,.45,8.20,.258,.68,INK,METAL);
    b.part("residue-channel-front",1.20,.347,.772,8.20,.213,.078,BRASS,TRIM);
    b.part("residue-channel-back",1.20,.317,.153,8.20,.157,.064,IRON,TRIM);
  }

  function separatorFrame(b){
    slab(b,"catch-tank-base",7.62,12.32,-.11,.45,.72,3.22,IRON,METAL);
    slab(b,"catch-tank-back",7.60,12.33,.45,2.35,.69,.85,INK,METAL);
    for(var x of [7.70,12.24]){
      b.part("catch-end-"+x,x,1.37,1.95,.177,1.84,2.44,IRON,METAL);
      b.part("catch-end-bolt-"+x,x,1.68,3.215,.12,.37,.078,ZINC,TRIM);
    }
    b.part("catch-window",9.97,1.37,3.18,4.47,1.84,.060,[.644,.608,.413],CLEAR);
    b.part("catch-tank-tie",9.97,2.31,3.18,4.72,.114,.159,ZINC,TRIM);
    b.part("catch-tank-bottom-sill",9.97,.455,3.18,4.72,.114,.169,ZINC,TRIM);
    pipe(b,"clear-catch-chute",WAYS,.52,[.714,.687,.477],CLEAR);
    for(var [i,[x,y,z]] of WAYS.entries()){
      b.part("catch-chute-leg-"+i,x,y*.41,z,.099,y*.82,.105,IRON,TRIM);
      b.ball("catch-chute-union-"+i,x,y,z,.229,.249,.235,BRASS,TRIM);
    }
    slab(b,"splitter-base",12.62,18.39,.02,.52,-.13,3.35,INK,METAL);
    b.part("splitter-body",15.54,1.33,.085,5.80,1.70,.29,IRON,METAL);
    b.part("splitter-lid",15.56,2.42,1.62,5.76,.32,3.37,ZINC,METAL);
    for(var x of [12.72,18.26]){
      b.part("splitter-end-"+x,x,1.415,1.55,.197,1.94,3.20,IRON,METAL);
      b.part("splitter-ram-"+x,x,1.426,3.25,.15,1.77,.15,ZINC,TRIM);
    }
    b.part("splitter-view-glass",15.49,1.411,3.235,5.39,1.73,.044,[.552,.688,.597],CLEAR);
    for(var [i,x] of [13.39,15.46,17.53].entries()){
      b.beam("splitter-axle-"+i,[x,.65,1.65],[x,2.28,1.65],.224,IRON,METAL);
      b.cylinder("motor-collar-"+i,x,2.63,1.71,.54,.31,.39,IRON,METAL);
      b.cylinder("motor-cap-"+i,x,2.84,1.71,.43,.163,.36,ZINC,METAL);
      b.part("motor-socket-"+i,x,2.62,2.19,.312,.134,.19,BRASS,TRIM);
      b.part("motor-mark-"+i,x,2.57,2.29,.237,.07,.018,CERAMIC,TRIM);
    }
    pipe(b,"clear-fill-flume",TAIL,.422,[.682,.647,.439],CLEAR);
    for(var i=0;i<TAIL.length;i++){
      var [x,y,z]=TAIL[i];
      b.part("flume-saddle-"+i,x,y-.191,z,.144,.16,.47,BRASS,TRIM);
    }
    b.part("reclaim-waste-pan",17.39,.486,2.41,1.32,.13,1.25,INK,METAL);
  }

  function bottle(x,index,b){
    var z=1.89;
    b.cylinder("vial-glass-"+index,x,1.257,z,.336,.81,.263,[.703,.677,.471],CLEAR);
    b.cylinder("vial-foot-"+index,x,.916,z,.35,.114,.276,IRON,TRIM);
    b.cylinder("vial-top-"+index,x,1.647,z,.327,.077,.254,[.706,.699,.482],CLEAR);
    b.cylinder("vial-neck-"+index,x,1.738,z,.234,.171,.202,[.639,.627,.455],CLEAR);
    b.cylinder("vial-rim-"+index,x,1.805,z,.247,.061,.212,ZINC,TRIM);
    b.part("vial-tag-"+index,x,1.204,z+.266,.526,.266,.019,CERAMIC,TRIM);
    b.text("vial-no-"+index,"701",x,1.200,z+.399,INK,.087,{});
  }
  function fillingFrame(b){
    slab(b,"conveyor-base",20.75,34.14,-.11,.755,.69,3.21,IRON,METAL);
    b.part("conveyor-track",27.53,.763,1.91,13.37,.203,1.86,INK,METAL);
    for(var i=0;i<26;i++)b.part("conveyor-tread-"+i,21.14+i*.492,.872,1.91,.051,.034,1.714,ZINC,TRIM);
    for(var side of [-1,1]){
      var z=1.91+side*1.06;
      b.part("conveyor-guard-"+side,27.52,1.03,z,13.52,.213,.122,BRASS,TRIM);
      for(var x of [21.56,26.11,30.32,33.84])b.part("filler-upright-"+side+"-"+x,x,1.86,z,.183,2.32,.189,IRON,METAL);
      b.part("filler-bridge-"+side,27.62,3.03,z,12.39,.202,.24,ZINC,METAL);
    }
    b.part("bottling-feed-line",26.99,2.83,1.89,11.98,.285,.277,BRASS,METAL);
    for(var [i,x] of JARS.entries()){
      b.cylinder("filler-head-"+i,x,2.697,1.89,.188,.333,.168,IRON,TRIM);
      b.part("vial-locator-"+i,x,.898,1.89-.39,.38,.09,.083,BRASS,TRIM);
      bottle(x,i,b);
    }
    b.part("case-crate",32.62,.68,-.23,2.39,1.29,1.30,IRON,METAL);
    b.part("case-dark-metal",32.64,1.235,-.23,2.29,.099,1.21,INK,TRIM);
    b.part("case-ivory-tag",32.72,.626,.430,1.18,.351,.038,CERAMIC,TRIM);
    b.text("case-ivory-label","701",32.71,.631,.566,INK,.153,{});
  }

  function controlPedestal(b,key,x){
    b.part(key+"-pedestal-base",x,.084,8.52,1.13,.168,.75,INK,METAL);
    b.part(key+"-pedestal-post",x,.495,8.56,.69,.849,.48,IRON,METAL);
    b.part(key+"-pedestal-case",x,1.022,8.63,1.23,.216,.731,IRON,METAL);
    b.part(key+"-control-face",x,1.173,8.805,1.27,.489,.069,INK,{...TRIM,pitch:-.39});
    b.part(key+"-label-background",x,1.394,8.955,1.16,.177,.039,IRON,TRIM);
    b.text(key+"-label-text",key.toUpperCase(),x,1.394,9.075,CERAMIC,.078,{});
    b.part(key+"-push-ring",x,1.270,8.925,.189,.134,.103,BRASS,TRIM);
    b.part(key+"-key-cap",x,1.270,8.988,.121,.082,.039,YELLOW,TRIM);
    b.part(key+"-readout-blank",x,1.080,8.907,.86,.073,.035,IRON,TRIM);
    for(var side of [-1,1])b.part(key+"-case-bolt-"+side,x+side*.525,1.209,8.923,.052,.074,.038,ZINC,TRIM);
  }
  function sampleLedge(b){
    b.part("sample-ledge-face",29.6,.962,8.78,1.61,.056,.73,ZINC,METAL);
    b.part("sample-ledge-retainer",29.6,1.001,8.447,1.61,.099,.053,IRON,TRIM);
    for(var [i,x] of [29.02,30.18].entries()){
      b.part("sample-ledge-leg-"+i,x,.470,8.531,.076,.94,.10,IRON,METAL);
      b.beam("sample-ledge-skew-"+i,[x,.61,8.51],[x,.899,9.06],.075,IRON,METAL);
    }
    b.part("sample-tray",29.6,1.002,8.91,.55,.025,.32,INK,TRIM);
    b.text("sample-ledge-mark","SAMPLE",29.6,.897,9.254,INK,.077,{});
  }
  function author(b,site){
    b.site("701-processing-hall","701 取浆与装罐台",site.x,site.z,
      "沿观察窗能看见压合片、接浆槽、分离滚筒和装罐架。",function(){
        b.atElevation(site.y,function(){
          viewingFront(b);pressureFrame(b);separatorFrame(b);fillingFrame(b);
          controlPedestal(b,"press",MARKS.press[0]);
          controlPedestal(b,"separate",MARKS.separate[0]);
          controlPedestal(b,"fill",MARKS.fill[0]);
          sampleLedge(b);
        });
      },{kind:"landmark"});
  }

  function dieLeaves(b,load,stream,time){
    for(var side of [-1,1]){
      var outer=PRESS[2]+side*4.26,face=PRESS[2]+side*(4.07-load*1.44),front=side>0;
      b.part("pressure-traveler-"+side,1.02,4.19,outer,8.28,.28,.35,IRON,TRIM);
      for(var [i,x] of [-2.48,-.72,1.04,2.80,4.56].entries()){
        var edge=face+side*.19,tilt=(i-2)*.059,tongue=(front?.70:1.34)+.08*Math.sin(i*3);
        var y=front?2.40:3.07,top=[x,4.09,edge];
        b.beam("press-hinge-"+side+"-"+i,[x,3.32,outer],[x,y+.28,edge],.137,ZINC,TRIM);
        b.beam("press-piston-"+side+"-"+i,[x,4.18,outer],[x,4.01,edge],.133,BRASS,TRIM);
        b.beam("saddle-spine-"+side+"-"+i,[x,3.95,edge],[x+.18,y+.33,edge+.11],.109,IRON,TRIM);
        b.ball("die-back-"+side+"-"+i,x,y,edge,.64,tongue,.153,IRON,{...TRIM,roll:tilt});
        b.ball("die-leaf-"+side+"-"+i,x,y,face-side*.029,.75,tongue*.88,.170,tint(HUSK,RIND,load),
          {...GEL,roll:tilt});
        b.beam("bone-collar-"+side+"-"+i,top,[x,3.75,edge+side*.13],.134,ZINC,TRIM);
        if(load>=.14){
          var offset=front?-.62:0,bottom=2.04-.38*load+offset;
          var wet=[[x-.64,3.62+offset,face-side*.205],[x-.65,2.81+offset,face-side*.211],
            [x-.41,2.29+offset,face-side*.185],[x-.43,bottom,face-side*.159]];
          var other=[[x+.53,3.52+offset,face-side*.205],[x+.59,2.75+offset,face-side*.209],
            [x+.42,2.29+offset,face-side*.191],[x+.26,bottom+.055,face-side*.152]];
          polygonStrip(b,"pressed-film-"+side+"-"+i,other,wet,tint(RIND,STRAND,stream*.64),GEL);
          b.beam("wet-seam-"+side+"-"+i,[x-.47,3.42+offset,face-side*.243],[x+.36,2.52+offset,face-side*.234],
            .036+stream*.029,tint(HUSK,AMBER,stream*.62),GLOSS);
        }
        if(stream>.06){
          for(var j=0;j<3;j++){
            var f=phaseAt(time,i*.197+j*.321+side*.19,.68+j*.187);
            var startZ=face-side*(.209+.04*j),pulse=Math.sin(f*8.3+i*.68)*.083;
            var tip=[x+(j-1)*.42+pulse,mix(2.38,.19,f*f),mix(startZ,.42,Math.pow(f,1.4))];
            var start=[x+(j-1)*.42,Math.min(2.40,tip[1]+.29+stream*.37),mix(startZ,tip[2],.69)];
            if(Math.hypot(start[1]-tip[1],start[2]-tip[2])>.022)
              b.beam("slack-resin-"+side+"-"+i+"-"+j,start,tip,.024+stream*.056,tint(STRAND,AMBER,f*.55),GLOSS);
            b.ball("sap-drop-"+side+"-"+i+"-"+j,...tip,.056+stream*.050,.11+f*.088,.052+stream*.032,
              tint(RIND,AMBER,f*.70),GLOSS);
          }
        }
      }
    }
    if(stream>.03)
      b.part("resin-in-press-channel",1.14,.307,.45,8.08,.045+.062*stream,.417,SLURRY,GLOSS);
  }

  function follow(points,t){
    var u=clamp(t)*(points.length-1);
    var i=Math.min(points.length-2,Math.floor(u)),a=points[i],c=points[i+1];
    return a.map(function(n,j){return mix(n,c[j],u-i);});
  }
  function sluice(b,id,points,t,time,colour){
    if(t<=.005)return;
    for(var i=0;i<13;i++){
      var f=phaseAt(time,i/13,.33),p=follow(points,f),a=follow(points,Math.max(0,f-.041-t*.019));
      if(Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])>.027)
        b.beam(id+"-slug-"+i,a,p,.11+t*.13,colour,GLOSS);
      b.ball(id+"-bubble-"+i,p[0],p[1]+.039,p[2],.051+t*.031,.040,.039,CERAMIC,CLEAR);
    }
  }
  function separation(b,settling,raw,time){
    if(raw>.003){
      var h=.29+raw*.922;
      b.part("catch-gloss-pool",9.98,.456+h*.50,2.00,4.43,h,2.27,tint(SLURRY,AMBER,settling*.25),GLOSS);
      for(var i=0;i<13;i++){
        var f=phaseAt(time,i*.133,.081+i*.003),a=i*2.13+f*.83;
        var x=9.98+Math.cos(a)*2.01*f,z=2.00+Math.sin(a)*.90*f;
        b.ball("catch-blister-"+i,x,.454+h+Math.sin(f*6.28)*.015,z,.054+f*.105,.039+f*.072,.11+f*.056,
          tint(SLURRY,CERAMIC,f*.53),GLOSS);
      }
    }
    for(var [i,x] of [13.39,15.46,17.53].entries()){
      for(var j=0;j<4;j++){
        var yaw=i*.61+j*Math.PI*.50+settling*Math.PI*(i%2?-8:6);
        var px=x+Math.sin(yaw)*.478,pz=1.65+Math.cos(yaw)*.478;
        b.part("agitator-blade-"+i+"-"+j,px,1.39,pz,.284,1.149,.127,tint(IRON,BRASS,settling*.62),
          {...TRIM,yaw:yaw,roll:.19});
      }
    }
    if(settling>.01){
      b.part("splitter-settled-liquid",15.53,.60+settling*.24,1.57,5.53,.16+settling*.48,2.88,AMBER,GLOSS);
      for(var i=0;i<7;i++){
        var x=17.26+Math.sin(2.4*i)*.44,z=2.42+Math.cos(2.4*i)*.53;
        b.ball("torn-cast-"+i,x,.565+settling*.097,z,.092+(i%3)*.074,.039+settling*.045,.103,
          tint(HUSK,OIL,(i%4)*.16),GEL);
      }
    }
  }

  function bottling(b,filled,waiting,renderTime){
    for(var [i,x] of JARS.entries()){
      var portion=clamp(filled*JARS.length-i),lid=portion>.98,open=1-portion;
      if(portion>.001){
        var h=.574*portion;
        b.cylinder("bottled-resin-"+i,x,.961+h*.50,1.89,.267,h,.207,AMBER,GLOSS);
        b.cylinder("bottled-meniscus-"+i,x,.966+h,1.89,.270,.026,.211,[.899,.683,.233],GLOSS);
      }
      var y=lid?1.84:2.12+open*.18;
      b.cylinder("bottle-cap-"+i,x,y,1.89,.247,.095,.217,lid?IRON:ZINC,TRIM);
      if(!lid){
        b.cylinder("filler-ram-"+i,x,(y+2.57)*.5+.11,1.89,.058,2.57-y-.03,.058,ZINC,TRIM);
        if(waiting&&portion>.001&&portion<.98){
          b.beam("jar-fed-stream-"+i,[x,y-.012,1.89],[x,1.03+portion*.575,1.89],
            .056+Math.sin(renderTime*14.1)*.011,AMBER,GLOSS);
        }
      }
    }
  }
  function progressIndicator(b,id,active,value,target){
    var [x,y,z]=target;
    glow(b,id+"-status",x-.402,y+.002,z,active?.92:.35,active?SIGNAL:YELLOW,.10);
    if(value>.004)
      b.part(id+"-panel-progress",x-.394+value*.398,y-.179,z-.013,.794*value,.025,.027,active?SIGNAL:AMBER,
        {...LENS,emission:active?.76:.37});
  }
  function draw(b,site,view={}){
    var phase=view.phase||"idle",progress=clamp(view.progress),load=clamp(view.pressed);
    var stream=clamp(view.stream),filled=clamp(view.filled),t=Number.isFinite(view.time)?view.time:0;
    var renderTime=view.reducedMotion?0:t,settled=phase==="separate"?progress:phase==="fill"||phase==="complete"?1:0;
    var raw=phase==="press"?stream:phase==="separate"?1-progress*.77:phase==="fill"||phase==="complete"?.23:0;
    b.site("701-machine-live","取浆线的压合、分离与装罐",site.x,site.z,
      "同一批附着物在窗内流过接浆槽、分离滚筒和自动灌装架。",function(){
        b.atElevation(site.y,function(){
          dieLeaves(b,load,stream,renderTime);
          sluice(b,"catch-flume",WAYS,Math.max(stream,settled*.23),renderTime,SLURRY);
          separation(b,settled,raw,renderTime);
          sluice(b,"fill-flume",TAIL,phase==="fill"?.77:phase==="separate"?settled*.44:0,renderTime,AMBER);
          bottling(b,filled,phase==="fill",renderTime);
          progressIndicator(b,"press",phase==="press",load,MARKS.press);
          progressIndicator(b,"separate",phase==="separate",settled,MARKS.separate);
          progressIndicator(b,"fill",phase==="fill"||phase==="complete",filled,MARKS.fill);
        });
      });
  }

  return Object.freeze({MARKS:MARKS,STANCES:STANCES,PRESS:PRESS,SAMPLE:SAMPLE,author:author,draw:draw});
});
