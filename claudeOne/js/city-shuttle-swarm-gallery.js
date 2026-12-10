/* Civic shelter and inspection gallery underneath the raised embankment. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleSwarmGallery=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var MARKS=Object.freeze({
    refuge:[0,.03,-7],observe:[5.45,1.39,-3.05],relay:[-2.12,1.42,-18.7],
    flow:[7.35,1.42,-34.5],signal:[11.5,1.42,-58.1]
  });
  var STANCES=Object.freeze({
    observe:[5.45,.03,-4.67],relay:[-2.12,.03,-17.2],
    flow:[7.35,.03,-32.9],signal:[11.5,.03,-56.55]
  });
  var WALK=Object.freeze([
    [0,0,3],[0,.03,-3],MARKS.refuge,[0,.03,-14.3],STANCES.relay,
    [0,.03,-17.2],[0,.03,-22.1],[0,.03,-26.4],[3.1,.03,-29.5],STANCES.flow,
    [10.9,.03,-33.2],[11.5,.03,-41],[11.5,.03,-46.2],[11.5,.03,-52.5],STANCES.signal
  ]);
  var REFUGE=[-9.28,9.28,-12.4,0],RELAY=[-4.6,4.72,-24.82,-12.4],
    PUMP=[-3.45,15.27,-43.1,-24.82],TUBE=[7.85,15.26,-49.62,-43.1],
    CONTROL=[1.34,19.48,-66,-49.62];
  var CEILING=3.97,FLOOR=.03,PANEL_RECESS=.31;
  var BONE=[.545,.584,.562],TILE=[.392,.467,.447],CEMENT=[.468,.501,.492],
    PAVING=[.289,.337,.329],DARK=[.146,.191,.193],STEEL=[.322,.389,.391],
    ZINC=[.475,.542,.538],BLUETEAL=[.198,.389,.364],CLEAN=[.640,.737,.704],
    WHITE=[.829,.874,.835],GOLD=[.941,.644,.270],AQUA=[.411,.782,.704];
  var CONCRETE={material:24,wx:.94,wy:.83},FLOORING={material:41,wx:.84,wy:.84},
    TILING={material:23,wx:.25,wy:.125},METAL={material:21,wx:.36,wy:.29},
    GRATE={material:22,wx:.095,wy:.097},TRIM={...METAL,solid:false},
    INDICATOR={material:6,solid:false},GLASS={material:16},RESIN={material:27,wx:.39,wy:.46,solid:false};

  function box(b,id,x0,x1,y0,y1,z0,z1,tint,surface){
    b.part(id,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,tint,surface);
  }
  function shellSlab(b,id,room,colour){
    var [x0,x1,z0,z1]=room;
    box(b,id+"-slab",x0,x1,-.27,FLOOR,z0,z1,colour||PAVING,FLOORING);
    box(b,id+"-ceiling",x0-.10,x1+.10,CEILING,4.25,z0,z1,CEMENT,CONCRETE);
  }
  function side(b,id,x,z0,z1){
    box(b,id+"-wall",x-.15,x+.15,0,CEILING,z0,z1,BONE,CONCRETE);
    for(var dir of [-1,1]){
      var p=x+dir*.156;
      box(b,id+"-jacket-"+dir,p-.016,p+.016,.045,1.20,z0,z1,TILE,{...TILING,solid:false});
      box(b,id+"-skirting-"+dir,p-.023,p+.023,.051,.16,z0,z1,DARK,TRIM);
      box(b,id+"-edge-"+dir,p-.023,p+.023,1.18,1.235,z0,z1,ZINC,TRIM);
    }
  }
  function bulkhead(b,id,x0,x1,z,from,to,height,thick){
    var d=thick||.37,front=z+d/2;
    box(b,id+"-left",x0,from,0,CEILING,z-d/2,front,BONE,CONCRETE);
    box(b,id+"-right",to,x1,0,CEILING,z-d/2,front,BONE,CONCRETE);
    box(b,id+"-header",from,to,height,CEILING,z-d/2,front,BONE,CONCRETE);
    for(var [i,x] of [from,to].entries()){
      b.part(id+"-jamb-"+i,x,height/2,z,.169,height,d+.26,BLUETEAL,METAL);
      b.part(id+"-seal-"+i,x+(i?-.097:.097),height/2,front+.094,.024,height,.049,ZINC,TRIM);
    }
    b.part(id+"-lintel",(from+to)/2,height,z,to-from,.118,d+.25,BLUETEAL,METAL);
  }
  function ensign(b,id,name,x,y,z,width,yaw,tint){
    var n=Math.cos(yaw||0);
    b.part(id+"-plate",x,y,z,width,.43,.062,tint||DARK,{...TRIM,yaw:yaw||0});
    b.text(id,name,x,y+.01,z+n*.146,WHITE,.136,{yaw:yaw||0});
  }
  function rail(b,id,x0,z0,x1,z1,base){
    var length=Math.hypot(x1-x0,z1-z0),count=Math.max(1,Math.ceil(length/2.1)),y=base||0;
    for(var i=0;i<=count;i++){
      var f=i/count,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f;
      b.cylinder(id+"-post-"+i,x,y+.52,z,.039,1.04,.039,ZINC,METAL);
      b.part(id+"-shoe-"+i,x,y+.055,z,.15,.10,.15,DARK,TRIM);
    }
    for(var [i,h] of [.49,1.045].entries())
      b.beam(id+"-bar-"+i,[x0,y+h,z0],[x1,y+h,z1],.061,ZINC,METAL);
  }
  function vent(b,id,x,y,z,width,face){
    var yaw=face||0,depth=.075,t=Math.sin(yaw),n=Math.cos(yaw);
    b.part(id+"-frame",x,y,z,width+.15,.565,depth,DARK,{...TRIM,yaw:yaw});
    for(var i=0;i<8;i++)
      b.part(id+"-blade-"+i,x+t*.049,y-.209+i*.060,z+n*.049,width,.024,.10,ZINC,{...TRIM,yaw:yaw,pitch:.34});
  }
  function bench(b,id,x,z,yaw){
    var w=2.22,d=.56;
    b.part(id+"-seat",x,.465,z,w,.119,d,BLUETEAL,{...METAL,yaw:yaw});
    for(var i=0;i<5;i++)
      b.part(id+"-seat-slat-"+i,x+Math.sin(yaw)*(.21-i*.105),.535,z+Math.cos(yaw)*(.21-i*.105),
        w-.10,.019,.039,CLEAN,{...TRIM,yaw:yaw});
    for(var [i,s] of [-1,1].entries()){
      b.part(id+"-bracket-"+i,x+Math.cos(yaw)*s*.83,.222,z-Math.sin(yaw)*s*.83,.175,.348,.44,STEEL,{...METAL,yaw:yaw});
    }
  }
  function locker(b,id,x,z,w,colour){
    b.part(id+"-case",x,1.029,z,w,2.0,.576,STEEL,METAL);
    var doors=Math.round(w/.56);
    for(var i=0;i<doors;i++){
      var xx=x+(i-(doors-1)/2)*(w/doors);
      b.part(id+"-door-"+i,xx,1.052,z+.301,w/doors-.041,1.836,.027,colour,{...TRIM});
      b.part(id+"-pull-"+i,xx+.16,1.016,z+.347,.028,.178,.038,DARK,TRIM);
      b.part(id+"-door-vents-"+i,xx,1.709,z+.326,w/doors-.14,.173,.022,DARK,{...GRATE,solid:false});
    }
  }
  function conduit(b,id,points,shade,radius){
    var dia=radius||.145;
    for(var i=0;i<points.length-1;i++){
      var a=points[i],c=points[i+1];
      b.beam(id+"-leg-"+i,a,c,dia,shade,{...METAL,solid:false});
      if(i>0)b.ball(id+"-elbow-"+i,a[0],a[1],a[2],dia*.58,dia*.58,dia*.58,shade,TRIM);
    }
  }
  function overhead(b,id,x,z,width){
    b.part(id+"-canopy",x,3.79,z,width+.21,.184,.263,BLUETEAL,METAL);
    b.part(id+"-diffuser",x,3.675,z,width,.055,.193,WHITE,{...INDICATOR,emission:1.1});
    for(var [i,s] of [-1,1].entries())b.part(id+"-mount-"+i,x+s*width*.36,3.96,z,.074,.203,.128,STEEL,METAL);
  }
  function floorGuide(b,id,a,c,paint){
    var length=Math.hypot(c[0]-a[0],c[1]-a[1]),yaw=Math.atan2(c[0]-a[0],c[1]-a[1]);
    b.part(id,(a[0]+c[0])/2,FLOOR+.012,(a[1]+c[1])/2,.112,.008,length,paint||GOLD,
      {material:24,yaw:yaw,solid:false});
  }
  function station(b,id,mark,label,w,face=1){
    var [x,,z]=mark, yaw=face<0?Math.PI:0;
    function at(delta){return z-(delta+PANEL_RECESS)*face;}
    b.part(id+"-plinth",x,.131,at(.36),w+.17,.214,.91,DARK,METAL);
    b.part(id+"-body",x,.67,at(.455),w,.94,.65,BLUETEAL,METAL);
    b.part(id+"-base-cap",x,1.135,at(.435),w+.064,.107,.688,ZINC,METAL);
    b.part(id+"-console",x,1.335,at(.251),w,.409,.408,STEEL,{...METAL,pitch:-.21,yaw:yaw});
    b.part(id+"-recess",x,1.403,at(.027),w*.68,.213,.071,DARK,TRIM);
    b.part(id+"-key-wing",x-w*.40*face,1.331,at(.004),w*.11,.106,.039,GOLD,TRIM);
    b.part(id+"-detail-run",x,.341,at(.106),w*.65,.092,.029,ZINC,{...GRATE,solid:false});
    for(var i=0;i<4;i++)
      b.part(id+"-fastener-"+i,x+(i-1.5)*w*.253,.952,at(.094),.024,.026,.042,WHITE,TRIM);
    ensign(b,id+"-label",label,x,1.808,at(.259),w+1.13,yaw,BLUETEAL);
  }
  function refuge(b){
    shellSlab(b,"refuge",REFUGE,[.345,.401,.379]);
    side(b,"refuge-west",REFUGE[0],REFUGE[2],REFUGE[3]);
    side(b,"refuge-east",REFUGE[1],REFUGE[2],REFUGE[3]);
    bulkhead(b,"public-portal",REFUGE[0],REFUGE[1],-.19,-1.99,1.99,3.02,.52);
    ensign(b,"entry-guide","CIVIC REFUGE",0,3.45,.148,3.40,0,BLUETEAL);
    ensign(b,"exit-guide","EXIT",0,3.44,-.57,1.5,Math.PI,BLUETEAL);
    bulkhead(b,"refuge-to-gallery",REFUGE[0],REFUGE[1],REFUGE[2],-1.81,1.81,3.03);
    ensign(b,"first-guide","RELAY",0,3.44,-12.12,2.25);
    for(var [i,z] of [-3.90,-7.40,-10.44].entries()){
      overhead(b,"refuge-top-"+i,0,z,2.82);
      bench(b,"west-bench-"+i,-7.82,z,-Math.PI/2);
    }
    for(var [i,z] of [-6.08,-9.33].entries())bench(b,"east-bench-"+i,7.82,z,Math.PI/2);
    locker(b,"blankets",-6.55,-11.8,2.23,CLEAN);
    locker(b,"water-packs",6.81,-11.8,2.18,TILE);
    station(b,"survey",MARKS.observe,"STREET VIEW",1.67,-1);
    b.part("survey-post",5.45,1.283,-1.90,.18,1.81,.19,STEEL,METAL);
    b.part("survey-case",5.45,2.059,-1.98,1.71,.774,.19,DARK,METAL);
    b.part("survey-frame",5.45,2.059,-2.084,1.63,.685,.038,BLUETEAL,TRIM);
    b.part("survey-screen",5.45,2.059,-2.108,1.47,.572,.011,[.167,.259,.246],
      {...INDICATOR,emission:.21});
    b.part("survey-hood",5.45,2.452,-2.03,1.80,.081,.38,STEEL,METAL);
    overhead(b,"survey-low-light",5.45,-3.59,2.05);
    vent(b,"refuge-vent",8.92,2.99,-8.64,2.05,-Math.PI/2);
    floorGuide(b,"refuge-way-left",[-1.38,-.37],[-1.38,-12.27],AQUA);
    floorGuide(b,"refuge-way-right",[1.38,-.37],[1.38,-12.27],AQUA);
  }
  function relay(b){
    shellSlab(b,"relay",RELAY);
    side(b,"relay-west",RELAY[0],RELAY[2],RELAY[3]);
    side(b,"relay-east",RELAY[1],RELAY[2],RELAY[3]);
    bulkhead(b,"relay-to-flow",-4.60,15.4,RELAY[2],-1.82,1.82,2.96);
    ensign(b,"relay-guide","FLOW HALL",0,3.40,-24.54,2.42);
    for(var i=0;i<4;i++){
      var z=-14.2-i*2.79;
      overhead(b,"relay-lamp-"+i,0,z,2.42);
      b.part("relay-beam-"+i,0,3.829,z-.74,8.93,.276,.25,CEMENT,CONCRETE);
      b.part("side-sump-grid-"+i,3.778,FLOOR+.016,z,.49,.017,1.11,ZINC,{...GRATE,solid:false});
    }
    station(b,"relay-terminal",MARKS.relay,"01 / RELAY",1.33);
    locker(b,"junction-panels",-2.51,-23.48,2.64,BLUETEAL);
    for(var [i,x] of [3.93,4.16].entries())
      conduit(b,"relay-line-"+i,[[x,2.87,-12.54],[x,2.87,-20.3],[x,3.43,-20.3],[x,3.43,-24.61]],i?ZINC:BLUETEAL,.115);
    floorGuide(b,"relay-safe-paint",[-.96,-12.65],[-.96,-24.74]);
  }
  function exchanger(b,id,x,z){
    b.part(id+"-skid",x,.156,z,2.64,.249,2.53,DARK,METAL);
    b.cylinder(id+"-pod",x,1.15,z,.932,1.83,.968,BLUETEAL,{...METAL,parameter:.39});
    b.cylinder(id+"-lid",x,2.093,z,.956,.128,.983,ZINC,METAL);
    b.cylinder(id+"-collar",x,1.68,z,.956,.096,.986,ZINC,METAL);
    b.part(id+"-mount",x,.389,z+.829,1.42,.53,.248,STEEL,METAL);
    b.part(id+"-relay-label",x,1.174,z+.956,.624,.276,.055,DARK,TRIM);
    for(var i=0;i<8;i++){
      var q=i*Math.PI/4;
      b.cylinder(id+"-flange-"+i,x+Math.sin(q)*.833,2.162,z+Math.cos(q)*.852,.045,.076,.045,DARK,TRIM);
    }
    conduit(b,id+"-loop",[[x,2.11,z],[x,2.97,z],[x-.80,3.31,z],[x-1.5,3.31,z]],ZINC,.326);
  }
  function flow(b){
    shellSlab(b,"flow",PUMP,[.265,.315,.316]);
    side(b,"flow-west",PUMP[0],PUMP[2],PUMP[3]);
    side(b,"flow-east",PUMP[1],PUMP[2],PUMP[3]);
    bulkhead(b,"flow-to-inspection",PUMP[0],PUMP[1],PUMP[2],9.69,13.36,3.02);
    ensign(b,"flow-guide","OBSERVATION",11.53,3.42,-42.81,3.03);
    for(var [i,z] of [-30.19,-35.86,-40.40].entries()){
      exchanger(b,"flow-exchanger-"+i,.47,z);
      overhead(b,"flow-top-"+i,9.21,z,4.05);
    }
    rail(b,"machine-guard",2.5,-30.2,2.5,-41.72,0);
    rail(b,"machine-rear",2.5,-41.72,-3.0,-41.72,0);
    station(b,"flow-terminal",MARKS.flow,"02 / FLOW",1.49);
    for(var i=0;i<4;i++)
      b.part("damped-channel-"+i,13.98,FLOOR+.013,-29-i*3.64,.753,.016,3.31,DARK,{...GRATE,solid:false});
    for(var [i,z] of [-29.1,-38.6].entries())vent(b,"flow-vent-"+i,15.069,2.65,z,1.97,-Math.PI/2);
    floorGuide(b,"flow-way-a",[3.20,-29.97],[10.75,-31.35],GOLD);
    floorGuide(b,"flow-way-b",[10.75,-31.35],[10.75,-42.85],GOLD);
  }
  function inspection(b){
    shellSlab(b,"inspection",TUBE,[.301,.362,.350]);
    side(b,"inspection-east",TUBE[1],TUBE[2],TUBE[3]);
    box(b,"specimen-bay-floor",3.2,7.82,-.17,FLOOR,-49.62,-43.1,[.218,.273,.255],FLOORING);
    box(b,"specimen-bay-lid",3.2,7.82,CEILING,4.25,-49.62,-43.1,CEMENT,CONCRETE);
    side(b,"specimen-bay-west",3.21,-49.62,-43.10);
    box(b,"specimen-bay-front",3.21,7.86,0,CEILING,-43.34,-43.02,BONE,CONCRETE);
    box(b,"specimen-bay-back",3.21,7.86,0,CEILING,-49.77,-49.45,BONE,CONCRETE);
    b.part("inspection-sill",7.85,.339,-46.36,.58,.677,6.43,BLUETEAL,METAL);
    b.part("inspection-header",7.85,3.43,-46.36,.42,1.08,6.41,BONE,CONCRETE);
    b.part("inspection-glazing",7.855,1.823,-46.361,.094,2.305,6.365,[.437,.683,.629],GLASS);
    for(var i=0;i<5;i++){
      b.part("inspection-mullion-"+i,7.855,1.784,-43.24-i*1.56,.149,2.444,.09,BLUETEAL,METAL);
    }
    box(b,"resin-bulkhead-plinth",3.73,6.93,0,.35,-48.87,-44.26,DARK,CONCRETE);
    b.ball("resin-lens",5.09,1.20,-46.71,1.23,1.07,1.79,[.307,.361,.194],{...RESIN,detail:.68});
    for(var i=0;i<9;i++){
      var q=i*2.399963,x=5.15+Math.cos(q)*.72,z=-46.67+Math.sin(q)*1.34;
      var y=.78+i%3*.41;
      b.ball("resin-cell-"+i,x,y,z,.376,.34+i%4*.068,.57,[.424,.383,.149],{...RESIN,detail:.79});
      b.ball("resin-seed-"+i,x+.248,y+.31,z+.122,.115,.153,.132,[.641,.507,.220],
        {...INDICATOR,emission:.16+i%4*.038});
      conduit(b,"specimen-branch-"+i,[[x,.54,z],[x+Math.cos(q)*.49,1.86,z+Math.sin(q)*.62],
        [x+Math.cos(q)*.66,2.47+Math.cos(q)*.38,z+Math.sin(q)*.94]],[.347,.337,.183],.105+i%3*.026);
    }
    overhead(b,"specimen-spill",5.42,-46.9,2.35);
    overhead(b,"inspection-top",11.32,-46.53,2.49);
    bulkhead(b,"inspection-to-control",CONTROL[0],CONTROL[1],TUBE[2],9.62,13.36,3.12);
    ensign(b,"last-guide","RESONATOR",11.49,3.44,-49.34,3.02);
    floorGuide(b,"inspection-lane",[10.55,-43.18],[10.55,-49.48],GOLD);
  }
  function control(b){
    shellSlab(b,"control",CONTROL,[.328,.393,.389]);
    side(b,"control-west",CONTROL[0],CONTROL[2],CONTROL[3]);
    side(b,"control-east",CONTROL[1],CONTROL[2],CONTROL[3]);
    box(b,"control-back",CONTROL[0],CONTROL[1],0,CEILING,-66.18,-65.81,BONE,CONCRETE);
    for(var [i,z] of [-52.9,-57.8,-62.5].entries())overhead(b,"control-top-"+i,11.38,z,4.02);
    station(b,"signal-console",MARKS.signal,"03 / RESONANCE",2.24);
    locker(b,"control-cases-west",4.53,-64.29,3.44,BLUETEAL);
    locker(b,"control-cases-east",16.75,-64.28,3.3,CLEAN);
    b.part("resonator-void",11.55,1.933,-65.735,8.8,3.543,.092,DARK,TRIM);
    for(var i=0;i<12;i++){
      var x=7.8+i*.684;
      b.part("back-plate-"+i,x,1.921,-65.67,.622,2.88,.084,i%2?TILE:BLUETEAL,{...GRATE,solid:false});
    }
    rail(b,"resonator-front-guard",8.2,-61.68,14.78,-61.68,0);
    b.part("wall-reader",11.55,2.735,-65.586,5.74,.714,.074,BLUETEAL,TRIM);
    b.text("wall-reader-name","RETURN CIRCUIT",11.55,2.738,-65.432,WHITE,.194);
    floorGuide(b,"control-lane",[10.55,-49.77],[10.55,-56.03],GOLD);
  }
  function author(b,site){
    b.site("swarm-civic-gallery","堤下避护厅与观测廊",site.x,site.z,
      "由避护厅穿过继电走廊和循环泵厅，沿玻璃观察廊通向共鸣控制室。",function(){
        b.atElevation(site.y,function(){refuge(b);relay(b);flow(b);inspection(b);control(b);});
      },{kind:"landmark"});
  }

  function button(b,id,mark,value,phase,face=1){
    var [x,y,z]=mark,tint=value?AQUA:phase==="idle"?ZINC:GOLD;
    function at(delta){return z+(delta-PANEL_RECESS)*face;}
    b.part(id+"-eye",x-.33*face,y+.045,at(.034),.094,.092,.029,tint,{...INDICATOR,emission:value?.88:.49});
    b.part(id+"-panel",x+.051*face,y-.023,at(.016),.441,.126,.026,value?[.39,.69,.60]:[.422,.493,.425],
      {...INDICATOR,emission:value?.50:.19});
    b.part(id+"-underline",x+.05*face,y-.086,at(.034),.47,.013,.013,tint,{...INDICATOR,emission:.55});
  }
  function fixtureLight(b,id,x,z,radius,tint,power){
    b.part(id,x,3.59,z,.050,.072,.053,tint,{...INDICATOR,parameter:radius,emission:power});
  }
  function draw(b,site,view){
    view=view||{};
    var idle=view.phase==="idle"||!view.phase;
    var restored=Boolean(view.signal)||Boolean(view.second&&(view.phase==="withdraw"||view.phase==="clear"));
    var alert=!idle&&view.phase!=="clear"&&!restored;
    var outage=view.outage??alert;
    var time=view.time||0, pulse=view.reducedMotion?.75:.74+.14*Math.sin(time*2.15);
    var backup=[1,.716,.458],normal=[.875,.940,.875];
    b.site("swarm-gallery-systems","避护厅应急灯与状态读数",site.x,site.z,
      "灯光和读数随现场的应急过程逐步复位。",function(){
        b.atElevation(site.y,function(){
          button(b,"relay",MARKS.relay,view.first,view.phase);
          button(b,"flow",MARKS.flow,view.second,view.phase);
          button(b,"resonator",MARKS.signal,restored,view.phase);
          button(b,"street-feed",MARKS.observe,alert,view.phase,-1);
          fixtureLight(b,"refuge-gate-light",0,-2.77,5.8,alert?backup:normal,alert?pulse:1.37);
          fixtureLight(b,"refuge-hall-light",0,-8.31,7.2,normal,1.37);
          fixtureLight(b,"street-feed-light",5.48,-4.13,5.3,normal,1.23);
          fixtureLight(b,"relay-room-light",0,-18.34,6.4,outage&&!view.first?backup:normal,outage&&!view.first?pulse:1.53);
          fixtureLight(b,"relay-egress-light",0,-22.98,4.6,normal,1.1);
          fixtureLight(b,"flow-hall-light",7.11,-30.36,7.2,outage&&!view.second?backup:normal,outage&&!view.second?pulse:1.41);
          fixtureLight(b,"inspection-light",11.18,-46.76,5.1,normal,1.32);
          fixtureLight(b,"inspection-pocket-light",5.98,-47.06,4.95,[.916,.602,.316],1.41);
          fixtureLight(b,"control-entry-light",11.47,-51.78,5.7,normal,1.39);
          fixtureLight(b,"signal-console-light",11.36,-59.58,6.89,restored?AQUA:normal,1.54);
          for(var i=0;i<4;i++){
            var xx=5.02+i*.287, yy=1.99+i%2*.15;
            b.part("survey-grid-"+i,xx,2.058,-2.117,.007,.426,.005,[.266,.469,.388],
              {...INDICATOR,emission:.38});
            b.part("survey-signal-"+i,xx,yy,-2.121,.044,.026,.008,alert?GOLD:AQUA,
              {...INDICATOR,emission:alert?pulse:.51});
          }
          b.part("survey-label-strip",5.45,1.856,-2.118,1.32,.036,.007,[.276,.476,.403],
            {...INDICATOR,emission:.32});
          if(view.first)
            for(var i=0;i<9;i++)
              b.part("return-trace-"+i,11.15,FLOOR+.019,-39.95-i*1.91,.097,.011,1.43,
                AQUA,{...INDICATOR,emission:view.second?.73:.19});
          for(var i=0;i<10;i++){
            var height=.145+.163*(.5+.5*Math.sin(time*(alert?.75:.33)+i*.68));
            b.part("reader-line-"+i,8.97+i*.565,2.229+height/2,-65.548,.040,height,.023,
              restored?AQUA:alert?GOLD:WHITE,{...INDICATOR,emission:restored?.89:.43});
          }
        });
      });
  }
  function contains(x,z){
    if(z>=-1)return false;
    return [REFUGE,RELAY,PUMP,TUBE,CONTROL].some(function(room){
      return x>room[0]&&x<room[1]&&z>=room[2]&&z<=room[3];
    });
  }
  return Object.freeze({MARKS:MARKS,STANCES:STANCES,WALK:WALK,author:author,draw:draw,contains:contains});
});
