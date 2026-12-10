/* Mid-rise envelopes share the street footprints, with different construction by district. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports,api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleBlockBuildings=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";

  // A multiple of 4 × 19 × 11 keeps the existing sash, aperture and lit-bay seeds.
  var WINDOW_FINISH_STEP=83600;
  var FINANCE={window:1,age:.11,upkeep:.96,joints:[1.14,1.78],walk:[.59,.607,.599],lane:[.415,.444,.445],
    plinth:[.57,.592,.589],wall:[.455,.538,.556],frame:[.585,.629,.625],roof:[.246,.359,.400],rail:[.552,.624,.625]};
  var RIVER={window:2,age:.24,upkeep:.88,joints:[1.32,1.81],walk:[.596,.598,.543],lane:[.448,.457,.430],
    plinth:[.625,.625,.565],wall:[.591,.617,.562],frame:[.623,.661,.594],roof:[.358,.469,.445],rail:[.531,.617,.570]};
  var NORTH={window:3,age:.35,upkeep:.80,joints:[1.27,1.48],walk:[.536,.551,.508],lane:[.405,.426,.407],
    plinth:[.550,.578,.523],wall:[.583,.599,.539],frame:[.646,.653,.608],roof:[.328,.441,.432],rail:[.527,.585,.543]};
  var PORT={window:4,age:.90,upkeep:.49,joints:[3.46,2.73],walk:[.451,.455,.430],lane:[.346,.365,.358],
    plinth:[.482,.452,.396],wall:[.537,.511,.445],frame:[.393,.440,.435],roof:[.326,.392,.397],rail:[.399,.458,.443]};
  var OLD={window:5,age:.90,upkeep:.41,joints:[1.39,.92],walk:[.460,.433,.382],lane:[.371,.365,.336],
    plinth:[.550,.492,.413],wall:[.637,.567,.470],frame:[.523,.514,.454],roof:[.427,.385,.324],rail:[.427,.479,.453]};
  var FINISHES=Object.freeze({
    "financial-south-blocks":FINANCE,"east-river-blocks":FINANCE,"west-river-blocks":RIVER,"north-courts":NORTH,
    "port-mixed":PORT,"oldtown-courts":OLD,"oldtown-east-courts":OLD,"oldtown-midrise":OLD
  });
  // Width, depth and offset of the shoulder, waist and crown of the glazed office types.
  var OFFICE_FORMS=[
    {sections:[[.94,.87,-.018,-.027],[.868,.804,.028,-.047],[.71,.671,.076,-.081]],breakAt:.63,
      glass:[.248,.365,.407],metal:[.675,.548,.335],equipment:[.69,.63,-.08,.065],height:4.2},
    {sections:[[.90,.86,.018,.016],[.748,.77,.092,-.010],[.75,.71,.11,-.058]],breakAt:.40,
      glass:[.29,.437,.430],metal:[.492,.617,.579],equipment:[.85,.35,-.013,-.20],height:3.05},
    {sections:[[.88,.86,-.029,-.024],[.77,.754,-.035,-.069],[.894,.73,.028,-.087]],breakAt:.74,
      glass:[.305,.393,.474],metal:[.602,.681,.743],equipment:[.47,.75,.21,.012],height:2.5},
    {sections:[[.915,.853,-.023,.031],[.89,.77,-.012,-.019],[.58,.70,-.122,-.064]],breakAt:.78,
      glass:[.389,.451,.442],metal:[.686,.648,.504],equipment:[.75,.54,-.041,.145],height:5.6}
  ];
  var SPAWNS=Object.freeze([
    {id:"block-finance-crowns",name:"金融城東岸 · 折面樓群",x:-610,y:133,z:-194,yaw:-.20,pitch:-.24},
    {id:"block-finance-street",name:"金融城東岸 · 內街鋪面",x:-856.30,y:2.17,z:-563.70,yaw:Math.PI/2,pitch:.10},
    {id:"block-oldtown-airwells",name:"老城夾街 · 天井與錯層",x:187,y:83,z:2067,yaw:-.49,pitch:-.33},
    {id:"block-oldtown-street",name:"騎樓南院 · 內街與陽台",x:-503.80,y:2.16,z:2222.30,yaw:Math.PI/2,pitch:.055},
    {id:"block-port-workshops",name:"東港後街 · 工坊採光頂",x:2435,y:73.50,z:-1698,yaw:.32,pitch:-.31},
    {id:"block-north-courts",name:"北城槐蔭 · 退台街坊",x:1002,y:82,z:-1428,yaw:.38,pitch:-.25}
  ]);
  var FLASHING={material:21,wx:.49,wy:.29,glyph:"-"};
  var CONCRETE={material:27,wx:1.26,wy:1.58,glyph:"-"};
  var GUARD={material:10,wx:.135,wy:.166,detail:4,glyph:"|"};
  var PANELS={material:22,wx:.61,wy:.37,glyph:"="};

  function mix(a,b,amount){return a.map(function(value,i){return value+(b[i]-value)*amount;});}
  function inset(rect,width,depth,offsetX,offsetZ){
    return {x:rect.x+rect.w*(offsetX||0),z:rect.z+rect.d*(offsetZ||0),w:rect.w*width,d:rect.d*depth};
  }
  function part(b,id,p,low,high,tint,options){
    b.part(id,p.x,(low+high)/2,p.z,p.w,high-low,p.d,tint,options);
  }
  function coping(b,id,p,y,tint){
    for(var side of [-1,1]){
      b.part(id+"-long-"+side,p.x,y+.31,p.z+side*(p.d/2-.19),p.w,.62,.38,tint,CONCRETE);
      b.part(id+"-end-"+side,p.x+side*(p.w/2-.19),y+.31,p.z,.38,.62,p.d-.76,tint,CONCRETE);
    }
  }
  function windows(lot,finish,key,overrides){
    var options=Alley.windowOptions(lot);
    options.mask+=finish.window*WINDOW_FINISH_STEP+key*4;
    options.trim=finish.frame;
    if(finish===FINANCE)Object.assign(options,{detail:.82,phase:.74,parameter:.18});
    if(finish===PORT)Object.assign(options,{wx:4.25,detail:.69,phase:.70,parameter:.32});
    return Object.assign(options,overrides);
  }
  function plantRoom(b,id,p,y,hand,finish){
    var core=inset(p,.29,.33,hand*.16,-.14);
    part(b,id+"-lift-head",core,y,y+2.68,finish.plinth,{material:23,wx:.58,wy:.31,detail:2,glyph:":"});
    part(b,id+"-flashing",inset(core,1.05,1.06),y+2.63,y+2.87,finish.frame,FLASHING);
    var equipment=inset(p,.30,.17,-hand*.22,.25);
    part(b,id+"-plant-equipment",equipment,y+.16,y+1.43,finish.roof,PANELS);
    var face=equipment.z+equipment.d*.5;
    b.part(id+"-intake",equipment.x,y+.83,face+.041,equipment.w*.84,.71,.082,finish.frame,PANELS);
    b.beam(id+"-access-rail",[equipment.x-equipment.w*.49,y+.24,face+.31],
      [equipment.x+equipment.w*.49,y+.24,face+.31],.104,finish.rail,FLASHING);
  }
  function balcony(b,id,lot,upper,y,span,side,finish){
    var face=upper.z+side*upper.d/2,reach=Math.min(1.58,lot.d/2-Math.abs(face-lot.z)-.16);
    if(reach<.68)return;
    var w=upper.w*span,x=upper.x+upper.w*.025,edge=face+side*reach;
    b.part(id+"-slab",x,y-.12,face+side*reach*.48,w,.24,reach*1.04,finish.frame,CONCRETE);
    b.part(id+"-skirt",x,y+.19,edge-.10*side,w,.38,.19,finish.plinth,CONCRETE);
    b.part(id+"-railing",x,y+.72,edge-.099*side,w,.70,.045,finish.rail,GUARD);
    b.part(id+"-handrail",x,y+1.08,edge-.099*side,w,.073,.089,finish.frame,FLASHING);
    for(var end of [-1,1]){
      b.part(id+"-return-"+end,x+end*(w/2-.064),y+.63,face+side*(reach/2-.074),.064,.88,reach-.17,finish.rail,GUARD);
    }
  }
  function slabBands(b,id,p,bottom,top,finish){
    var count=Math.max(1,Math.floor((top-bottom)/13));
    for(var i=1;i<=count;i++){
      var y=bottom+(top-bottom)*i/(count+1);
      part(b,id+"-spandrel-"+i,inset(p,1.012,1.013),y-.22,y+.22,finish.frame,CONCRETE);
    }
  }
  function terraces(b,lot,lower,top,hand,finish,tone){
    var id=lot.id,middle=lower+(top-lower)*.59;
    var shoulder=inset(lot,.87,.77,hand*.026,-.032);
    var cap=inset(lot,finish===RIVER?.64:.71,.58,hand*.080,-.093);
    part(b,id+"-terrace-body",shoulder,lower,middle,mix(tone,finish.plinth,.24),windows(lot,finish,4));
    part(b,id+"-recessed-storeys",cap,middle,top,tone,windows(lot,finish,11));
    part(b,id+"-lower-terrace-slab",inset(lot,.99,.99),lower-.22,lower+.12,finish.frame,CONCRETE);
    part(b,id+"-upper-terrace-slab",inset(shoulder,1.025,1.024),middle-.26,middle+.12,finish.frame,CONCRETE);
    coping(b,id+"-lower-parapets",inset(lot,.97,.97),lower+.12,finish.plinth);
    coping(b,id+"-upper-parapets",shoulder,middle+.12,finish.plinth);
    coping(b,id+"-penthouse-parapets",cap,top,finish.frame);
    balcony(b,id+"-first-balcony",lot,shoulder,lower+(middle-lower)*.46,.71,1,finish);
    plantRoom(b,id+"-roof",cap,top,hand,finish);
  }
  function residentialWings(b,lot,lower,top,hand,finish,tone){
    var id=lot.id,shorter=top-Math.min(8,(top-lower)*.23);
    var a=inset(lot,.407,.852,-hand*.259,-.018),c=inset(lot,.408,.735,hand*.258,-.065);
    part(b,id+"-airwell-deck",inset(lot,.977,.986),lower-.26,lower+.185,finish.plinth,CONCRETE);
    part(b,id+"-airwell-tall-wing",a,lower+.184,top,tone,windows(lot,finish,0));
    part(b,id+"-airwell-short-wing",c,lower+.184,shorter,mix(tone,finish.frame,.36),windows(lot,finish,8));
    for(var l=1;l<=2;l++){
      var level=lower+(top-lower)*l/3;
      balcony(b,id+"-raised-balcony-"+l,lot,a,level,.80,1,finish);
    }
    balcony(b,id+"-rear-balcony",lot,c,lower+(shorter-lower)*.49,.77,-1,finish);
    coping(b,id+"-airwell-edge",inset(lot,.975,.97),lower+.184,finish.plinth);
    coping(b,id+"-tall-wing-parapets",a,top,finish.frame);
    coping(b,id+"-short-wing-parapets",c,shorter,finish.frame);
    plantRoom(b,id+"-lift-roof",a,top,-hand,finish);
    if(finish===OLD){
      var tank=inset(c,.28,.29,hand*.21,-.16),tint=mix(finish.frame,[.498,.543,.532],.53);
      part(b,id+"-tank-stand",tank,shorter,shorter+.47,finish.frame,FLASHING);
      b.cylinder(id+"-roof-water-tank",tank.x,shorter+1.14,tank.z,1.02,1.55,1.04,tint,{material:21,wy:.28,glyph:"o"});
      b.cylinder(id+"-water-tank-lid",tank.x,shorter+1.99,tank.z,1.08,.19,1.105,finish.roof,PANELS);
    }else plantRoom(b,id+"-second-lift-roof",c,shorter,hand,finish);
  }
  function cutCorners(p,cut){
    return [[-.5,-.5+cut],[-.5+cut,-.5],[.5-cut*.73,-.5],[.5,-.5+cut*.73],
      [.5,.5-cut],[.5-cut,.5],[-.5+cut*.76,.5],[-.5,.5-cut*.76]]
      .map(function(point){return [p.x+point[0]*p.w,p.z+point[1]*p.d];});
  }
  function officeCurtain(lot,finish){return {material:1,wx:lot.style.pitch*.72,wy:lot.style.floor,
    trim:finish.frame,phase:lot.address*.217,emission:.14};}
  function foldedOffice(b,lot,lower,top,hand,finish,tone){
    var id=lot.id,form=OFFICE_FORMS[Math.floor(lot.address/2)%OFFICE_FORMS.length];
    var [shoulder,waist,crown]=form.sections.map(function(p){return inset(lot,p[0],p[1],p[2]*hand,p[3]);});
    var cut=.116+(lot.address%3)*.018,levels=[
      {y:lower-.04,points:cutCorners(shoulder,cut)},
      {y:lower+(top-lower)*form.breakAt,points:cutCorners(waist,cut)},
      {y:top,points:cutCorners(crown,cut*.81)}
    ];
    b.loft(id+"-folded-curtain-wall",levels,form.glass,officeCurtain(lot,finish));
    // Dark returns and bronze corner seams catch the sun at different angles.
    for(var index of [0,3,4,5,6])for(var j=0;j+1<levels.length;j++){
      var a=levels[j],c=levels[j+1],u=a.points[index],v=c.points[index];
      b.beam(id+"-curtain-seam-"+index+"-"+j,[u[0],a.y,u[1]],[v[0],c.y,v[1]],index%2?.34:.51,
        index%2?finish.frame:mix(finish.frame,form.metal,.67),FLASHING);
    }
    var p=form.equipment,mechanical=inset(crown,p[0],p[1],p[2]*hand,p[3]),limit=top+form.height;
    part(b,id+"-upper-mechanical-level",mechanical,top-.1,limit-1.30,tone,PANELS);
    part(b,id+"-ceramic-crown",inset(mechanical,1.08,1.1),limit-1.32,limit-.92,finish.frame,CONCRETE);
    part(b,id+"-recessed-screen",inset(mechanical,.61,.35,hand*.188),limit-.95,limit,form.glass,PANELS);
  }
  function glazedOffices(b,lot,lower,top,hand,finish,tone){
    var id=lot.id,main=inset(lot,.593,.833,hand*.146,-.044);
    var wing=inset(lot,.253,.65,-hand*.325,.078),shorter=top-(top-lower)*.193;
    var glazing=officeCurtain(lot,finish);
    part(b,id+"-glazed-wing",main,lower,top,mix(tone,finish.roof,.64),glazing);
    part(b,id+"-stone-wing",wing,lower,shorter,tone,windows(lot,finish,5));
    slabBands(b,id,main,lower,top,finish);
    part(b,id+"-glazed-crown-coping",inset(main,1.039,1.037),top-.68,top+.14,finish.frame,CONCRETE);
    plantRoom(b,id+"-roof",main,top+.14,hand,finish);
    coping(b,id+"-stone-wing-edge",wing,shorter,finish.plinth);
    var fins=5+(lot.address%3),face=main.z+main.d*.5;
    for(var i=0;i<fins;i++){
      var x=main.x+main.w*((i+.50)/fins-.50),low=lower+1.2,high=top-1.1;
      b.part(id+"-anodised-fin-"+i,x,(low+high)/2,face+.09,.27,high-low,.61,finish.frame,FLASHING);
    }
  }
  function roofMonitor(b,id,p,y,rise,hand,finish){
    var a=p.x-p.w/2,c=p.x+p.w/2,down=p.z-hand*p.d/2,crest=p.z+hand*p.d/2,hi=y+rise;
    b.triangle(id+"-slope-a",[[a,y,down],[c,y,down],[c,hi,crest]],finish.roof,PANELS);
    b.triangle(id+"-slope-b",[[a,y,down],[c,hi,crest],[a,hi,crest]],finish.roof,PANELS);
    for(var [i,x] of [a,c].entries()){
      b.triangle(id+"-end-"+i,[[x,y,down],[x,y,crest],[x,hi,crest]],finish.plinth,PANELS);
    }
    b.part(id+"-northlight",p.x,y+rise*.49,crest,p.w,rise*.98,.13,[.317,.456,.459],
      {material:1,wx:1.88,wy:rise,trim:finish.frame,emission:.06});
    b.part(id+"-sill",p.x,y+.12,crest,p.w+.12,.24,.22,finish.plinth,CONCRETE);
    b.part(id+"-flashing",p.x,hi,crest,p.w+.18,.17,.28,finish.frame,FLASHING);
  }
  function portWorkshops(b,lot,lower,top,hand,finish,tone){
    var id=lot.id,shed=inset(lot,.846,.774,hand*.058,.021);
    var roof=top-(lot.h>47?3.4:2.6),tower=inset(lot,.21,.49,-hand*.375,-.104);
    part(b,id+"-workshop-upper",shed,lower,roof,tone,windows(lot,finish,10));
    part(b,id+"-stair-and-vent-shaft",tower,lower,top+.7,mix(finish.roof,finish.plinth,.35),PANELS);
    part(b,id+"-vent-shaft-head",inset(tower,1.06,1.06),top+.69,top+1.1,finish.frame,FLASHING);
    part(b,id+"-loading-floor-slab",inset(lot,.98,.98),lower-.32,lower+.19,finish.plinth,CONCRETE);
    var count=lot.address%3===0?3:2;
    for(var i=0;i<count;i++){
      var monitor=inset(shed,.884,.88/count,0,((i+.5)/count-.5)*.915);
      roofMonitor(b,id+"-sawtooth-"+i,monitor,roof,top-roof-i*.32,hand,finish);
    }
    var front=lot.z+lot.d*.5-.045;
    for(var i of [-1,1]){
      b.part(id+"-exhaust-register-"+i,lot.x+lot.w*.26*i,lower-.74,front,
        lot.w*.148,1.08,.21,finish.roof,PANELS);
    }
  }
  function draw(b,lot,base,podium,finish){
    var start=base+podium,top=base+lot.h,stories=Math.round((top-start)/lot.style.floor);
    var tall=lot.h>=39,ratio=finish===FINANCE&&tall?.30:finish===PORT?.54:.47;
    var lower=start+(top-start)*Math.round(stories*ratio)/stories;
    var hand=lot.address%4<2?-1:1;
    var tone=mix(finish.wall,lot.style.wall,finish===OLD?.56:finish===PORT?.31:.26);
    part(b,lot.id+"-wall",lot,start,lower,tone,windows(lot,finish,0));
    if(finish===PORT)portWorkshops(b,lot,lower,top,hand,finish,tone);
    else if(finish===FINANCE&&lot.type==="s")foldedOffice(b,lot,lower,top,hand,finish,tone);
    else if(finish===FINANCE&&lot.type==="g")glazedOffices(b,lot,lower,top,hand,finish,tone);
    else if((tall&&(finish===OLD||finish===NORTH)&&lot.address%3!==0)||(finish===RIVER&&lot.type==="g"))
      residentialWings(b,lot,lower,top,hand,finish,tone);
    else terraces(b,lot,lower,top,hand,finish,tone);
  }
  return Object.freeze({FINISHES:FINISHES,SPAWNS:SPAWNS,WINDOW_FINISH_STEP:WINDOW_FINISH_STEP,draw:draw});
});
