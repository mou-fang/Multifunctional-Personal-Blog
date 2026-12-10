/* Two walk-on landings share the deck level of the short river crossing. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleFerrySites=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var ID="short-crossing", X=-1038.5, DECK=.96, STREET=.37, SIZE=21.6, CHANNEL_HALF=30;
  var NORTH={id:"financial-quay",name:"金融區渡口",shore:657.25,apron:672.50,edge:711.42,berth:721.04,sign:34,
    counter:{x:7.32,z:704.48,y:DECK+.87},finish:[.588,.635,.593],frame:[.353,.478,.455],fresh:true};
  var SOUTH={id:"oldtown-quay",name:"老城渡口",shore:1046.20,apron:1030.40,edge:987.90,berth:978.28,sign:33,
    counter:{x:-6.72,z:1000.02,y:DECK+.74},finish:[.439,.437,.371],frame:[.390,.456,.365],fresh:false};
  var DAMP={material:24,wx:1.04,wy:.95}, SLAB={material:24,wx:1.72,wy:.94};
  var STEEL={material:21}, WOOD={material:26}, TIN={material:22,wx:.235,wy:.195};
  var SHEEN={material:16,solid:false}, PAINT={material:21,solid:false}, BRASS=[.575,.480,.303];
  function p(x,y,z){return [X+x,y,z];}
  function spawn(id,name,x,y,z,yaw,pitch){return {id:ID+"-"+id,name:"過江小輪 · "+name,x:X+x,y:y,z:z,yaw:yaw,pitch:pitch};}
  var SPAWNS=[
    spawn("fruit-stand","老城果籃攤",-2.72,2.84,1005.15,-.607,-.133),
    spawn("boarding","老城上船口",3.71,2.93,995.1,-.39,-.117),
    spawn("river","江心水道",-24.0,9.65,854.0,1.61,-.22),
    spawn("dock","金融區下船口",-4.66,2.76,704.05,2.64,-.08),
    spawn("cafe","江岸咖啡窗口",3.11,2.82,697.42,2.62,-.155)
  ];
  function walkway(bank,id,x,d){
    return {id:bank.id+"-"+id,precise:true,site:"metro/"+bank.id,points:[p(x,2.07,bank.shore-d*4),
      p(x,2.065,bank.shore),p(x,2.72,bank.apron),p(x,2.72,bank.edge-d*13.0),p(x,2.71,bank.edge-d*4.4)]};
  }
  var PASSAGES=[walkway(NORTH,"promenade",-4.65,1),walkway(SOUTH,"promenade",4.55,-1)];
  function walk(bank,x,d,profiles){
    return {id:bank.id+"-walk",people:3,points:[p(x+d*4,STREET,bank.shore-d*4.5),p(x,STREET,bank.shore-d*4.5),
      p(x,STREET,bank.shore),p(x,DECK,bank.apron),p(x,DECK,bank.edge-d*17)],
      speed:1.02,corridor:.48,spread:.27,profiles:profiles};
  }
  var WALKS=[walk(NORTH,-4.70,1,[17,19,3]),walk(SOUTH,4.46,-1,[6,20,23])];
  function passengerPort(bank,shoreWalk,direction,key,name){
    var boarding=Object.freeze(p(0,DECK,bank.edge-direction*1.70));
    var start=Object.freeze(spawn(key+"-passenger",name,0,DECK,bank.edge-direction*5.20,direction>0?Math.PI:0,-.045));
    var crew=Object.freeze(spawn(key+"-helm",(bank.fresh?"金融區":"老城")+"駕駛交班",-direction*1.76,DECK,
      bank.edge-direction*3.78,direction>0?Math.PI:0,-.055));
    var corner=bank.edge-direction*21;
    var points=shoreWalk.points.slice(0,4).map(function(point){return Object.freeze(point.slice());});
    points.push(Object.freeze([points[3][0],DECK,corner]),Object.freeze(p(0,DECK,corner)),
      Object.freeze([start.x,start.y,start.z]),boarding);
    var approach=Object.freeze({id:bank.id+"-boarding-walk",type:"walk",width:bank.fresh?1.48:1.66,points:Object.freeze(points)});
    return Object.freeze({bank:bank,spawn:start,crew:crew,boarding:boarding,walk:approach});
  }
  var PASSENGER_PORTS=Object.freeze([
    passengerPort(SOUTH,WALKS[1],-1,"south","老城候船口"),
    passengerPort(NORTH,WALKS[0],1,"north","金融區候船口")
  ]);
  var PASSENGER_LINK=Object.freeze({id:ID+"-passenger-link",type:"ferry",width:2.12,
    points:Object.freeze(PASSENGER_PORTS.map(function(port){return port.boarding;}))});
  function bounds(bank){return [X-SIZE/2,X+SIZE/2,Math.min(bank.shore,bank.edge),Math.max(bank.shore,bank.edge)];}
  var DISTRICTS=[{id:NORTH.id,name:NORTH.name,bounds:bounds(NORTH)},{id:SOUTH.id,name:SOUTH.name,bounds:bounds(SOUTH)},
    {id:ID,name:"榕橋江心水道",bounds:[X-42,X+42,NORTH.edge,SOUTH.edge]}];

  function paving(b,bank){
    var d=Math.sign(bank.edge-bank.shore),extent=Math.abs(bank.edge-bank.apron);
    var start=Math.min(bank.shore,bank.apron),end=Math.max(bank.shore,bank.apron);
    Alley.approach(b,{id:"shore-grade",axis:"z",start:start,end:end,low:d>0?STREET:DECK,high:d>0?DECK:STREET,cross:0,width:SIZE});
    b.part("pier-bed",0,DECK-.38,(bank.apron+bank.edge)/2,SIZE,.76,extent,bank.finish,bank.fresh?SLAB:DAMP);
    // The flat coping overlaps both slabs so a foot ray cannot fall into the seam at the top of the grade.
    b.part("approach-joint-cover",0,DECK-.032,bank.apron,SIZE-.28,.064,.22,bank.frame,STEEL);
    for(var side of [-1,1]){
      var x=side*(SIZE/2-.15),near=bank.apron-d*.028,far=bank.edge-d*.31;
      b.part("deck-perimeter-"+side,x,DECK-.18,(near+far)/2,.34,.40,extent-.28,bank.frame,STEEL);
      b.beam("continuous-handrail-"+side,[x,DECK+1.07,near],[x,DECK+1.07,far],.109,bank.frame,STEEL);
      b.beam("lower-handrail-"+side,[x,DECK+.60,near],[x,DECK+.60,far],.061,bank.frame,STEEL);
      b.beam("grade-handrail-"+side,[x,STREET+1.07,bank.shore],[x,DECK+1.07,near],.109,bank.frame,STEEL);
      for(var j=0;j<13;j++){
        var z=near+(far-near)*j/12;
        b.part("baluster-"+side+"-"+j,x,DECK+.54,z,.13,1.075,.13,bank.frame,STEEL);
      }
      for(var j=1;j<=6;j++){
        var z=bank.apron+d*j*(extent-3)/7;
        b.cylinder("foundation-"+side+"-"+j,side*8.61,-1.72,z,.32,4.29,.32,bank.frame,{material:23});
        b.part("pile-cap-"+side+"-"+j,side*8.61,.28,z,3.44,.36,.78,bank.finish,DAMP);
      }
      b.part("dock-rail-base-"+side,side*6.0,DECK+.078,bank.edge-d*.24,9.36,.156,.29,bank.frame,STEEL);
      for(var h of [.57,1.06])b.beam("head-rail-"+side+"-"+h,[side*1.32,DECK+h,bank.edge-d*.25],
        [side*10.6,DECK+h,bank.edge-d*.25],h>.9?.113:.074,bank.frame,STEEL);
      for(var x of [1.33,4.45,7.57,10.60])b.part("head-post-"+side+"-"+x,side*x,DECK+.54,bank.edge-d*.25,.128,1.08,.15,bank.frame,STEEL);
      b.cylinder("guide-pile-"+side,side*3.15,-.65,bank.edge+d*.34,.25,4.22,.28,[.277,.317,.278],WOOD);
      b.part("rubber-fender-"+side,side*3.08,.054,bank.edge+d*.67,.43,1.19,.29,[.225,.264,.236],STEEL);
      b.cylinder("bollard-"+side,side*2.66,DECK+.34,bank.edge-d*1.05,.16,.65,.16,[.251,.309,.278],STEEL);
      b.cylinder("bollard-head-"+side,side*2.66,DECK+.67,bank.edge-d*1.05,.209,.082,.209,bank.frame,STEEL);
    }
    for(var i=0;i<12;i++){
      var x=(i-5.5)*.212;
      b.part("boarding-warning-"+i,x,DECK+.009,bank.edge-d*1.17,.201,.018,.36,[.702,.586,.306],
        {material:24,wx:.081,wy:.083,solid:false});
    }
    for(var i=0;i<3;i++){
      var z=bank.edge-d*(2.52+i*1.18);
      for(var s of [-1,1])b.part("queue-line-"+i+"-"+s,s*1.05,DECK+.005,z,.065,.010,.77,[.710,.649,.406],PAINT);
    }
  }

  function passengerWayfinding(b,port){
    var bank=port.bank,d=Math.sign(bank.edge-bank.shore),front=-d,face=d>0?Math.PI:0;
    var trim=bank.fresh?BRASS:[.454,.37,.28],ink=bank.fresh?[.217,.375,.36]:[.367,.408,.347];
    var letters=bank.fresh?[.818,.855,.758]:[.822,.766,.551];
    var corner=port.walk.points[4],pier=port.spawn.z;
    for(var marker of [
      {id:"shore-ferry-guide",x:corner[0]-X-d*1.95,z:corner[2],turn:true},
      {id:"pier-boarding-guide",x:d*2.09,z:pier+d*.31,turn:false}
    ]){
      var x=marker.x,z=marker.z,id=marker.id,h=DECK+1.83;
      b.part(id+"-foot",x,DECK+.065,z,.25,.13,.28,bank.finish,SLAB);
      b.part(id+"-post",x,DECK+.914,z,.093,1.79,.093,bank.frame,STEEL);
      b.part(id+"-backplate",x,DECK+1.53,z,1.32,.30,.094,ink,STEEL);
      Alley.chineseSign(b,id+"-destination",x,h,z,1.28,.31,face,bank.sign,bank.frame);
      b.text(id+"-number","07",x-d*.34,DECK+1.53,z+front*.086,letters,.114,{yaw:face});
      var cx=x+d*.275,y=DECK+1.53,zz=z+front*.069;
      var start=marker.turn?[cx-d*.16,y,zz]:[cx,y-.092,zz];
      var tip=marker.turn?[cx+d*.14,y,zz]:[cx,y+.094,zz];
      b.beam(id+"-arrow",start,tip,.025,letters,PAINT);
      for(var side of [-1,1]){
        var wing=marker.turn?[cx+d*.044,y+side*.072,zz]:[cx+side*.075,y+.019,zz];
        b.beam(id+"-arrowhead-"+side,wing,tip,.025,letters,PAINT);
        b.cylinder(id+"-rivet-"+side,x+side*.578,DECK+1.53,z+front*.057,.026,.019,.026,trim,
          {material:21,solid:false,pitch:Math.PI/2});
      }
      if(!bank.fresh)b.part(id+"-patched-collar",x,DECK+.364,z,.112,.21,.112,trim,TIN);
    }
    var y=DECK+.019,z=pier-d*.83;
    b.beam("painted-route-shaft",[0,y,z-d*.37],[0,y,z+d*.41],.053,letters,PAINT);
    for(var side of [-1,1])b.beam("painted-route-arrow-"+side,[side*.31,y,z+d*.108],[0,y,z+d*.41],.053,letters,PAINT);
  }

  function bench(b,id,x,z,bank){
    b.part(id+"-seat",x,DECK+.457,z,.55,.102,3.7,bank.fresh?[.489,.390,.277]:[.381,.394,.316],WOOD);
    b.part(id+"-back",x-.29,DECK+.746,z,.085,.378,3.7,bank.frame,bank.fresh?WOOD:STEEL);
    for(var s of [-1,1]){
      b.part(id+"-foot-"+s,x,DECK+.23,z+s*1.34,.39,.47,.13,bank.frame,STEEL);
      b.beam(id+"-arm-"+s,[x-.24,DECK+.69,z+s*1.57],[x+.24,DECK+.69,z+s*1.57],.071,bank.frame,STEEL);
    }
  }
  function shelter(b,bank){
    var d=Math.sign(bank.edge-bank.shore),z=bank.edge-d*(bank.fresh?18:19),peak=bank.fresh?4.27:4.31;
    var skin=bank.fresh?SHEEN:TIN,tint=bank.fresh?[.498,.672,.633]:[.471,.499,.391];
    for(var s of [-1,1]){
      b.part("waiting-column-"+s,-9.35,(DECK+3.94)/2,z+s*4.31,.21,3.94-DECK,.27,bank.frame,STEEL);
      b.part("waiting-column-inner-"+s,-5.84,(DECK+3.92)/2,z+s*4.31,.149,3.92-DECK,.18,bank.frame,STEEL);
      b.beam("roof-purlin-"+s,[-9.37,3.91,z+s*4.38],[-5.84,3.91,z+s*4.38],.121,bank.frame,STEEL);
    }
    for(var i=0;i<8;i++){
      var a=z-5.12+i*1.28,c=a+1.28,drip=bank.fresh?3.96:3.90;
      var high=[-7.94,peak,a],ridge=[-7.94,peak,c],left=[-9.89,drip,a],leftEnd=[-9.89,drip,c];
      var right=[-5.48,drip-.14,a],rightEnd=[-5.48,drip-.14,c];
      b.triangle("weather-panel-west-"+i+"a",[left,leftEnd,ridge],tint,skin);
      b.triangle("weather-panel-west-"+i+"b",[left,ridge,high],tint,skin);
      b.triangle("weather-panel-east-"+i+"a",[high,ridge,rightEnd],tint,skin);
      b.triangle("weather-panel-east-"+i+"b",[high,rightEnd,right],tint,skin);
      b.beam("weather-rib-west-"+i,left,high,.067,bank.frame,STEEL);
      b.beam("weather-rib-east-"+i,high,right,.067,bank.frame,STEEL);
    }
    b.beam("rain-gutter",[-5.47,3.77,z-5.18],[-5.47,3.77,z+5.18],.133,bank.frame,STEEL);
    b.beam("downpipe",[-5.79,3.78,z-4.3],[-5.79,DECK+.078,z-4.3],.093,bank.frame,STEEL);
    b.part("shelter-screen",-9.32,2.31,z,.108,1.73,8.06,bank.fresh?[.431,.603,.573]:[.421,.429,.346],bank.fresh?SHEEN:TIN);
    b.part("shelter-kickplate",-9.33,DECK+.25,z,.128,.50,8.64,bank.frame,STEEL);
    bench(b,"shelter-seat-1",-8.48,z-2.35,bank);
    bench(b,"shelter-seat-2",-8.48,z+2.35,bank);
    var leg=bank.fresh?BRASS:bank.frame,face=bank.fresh?[.814,.809,.687]:[.721,.685,.520];
    b.part("fare-panel",-5.79,2.25,z+d*4.3,.10,1.04,.79,leg,STEEL);
    for(var i=0;i<6;i++)b.part("fare-panel-row-"+i,-5.731,2.57-i*.118,z+d*4.3,.019,.021,.52-(i%3)*.085,face,PAINT);
    Alley.chineseSign(b,"landing-name",-7.72,3.58,z-d*4.88,3.36,.69,d>0?Math.PI:0,bank.sign,bank.frame,true);
    b.part("shelter-lamp",-7.35,3.81,z,1.35,.051,.18,[.918,.852,.631],{material:6,emission:1.7,parameter:8,solid:false});
  }

  function stalls(b,bank){
    var a=bank.counter,x=a.x,z=a.z;
    if(bank.fresh){
      b.part("cafe-stone-base",x+.03,(DECK+a.y)/2-.033,z,.802,a.y-DECK-.066,2.84,[.486,.537,.475],SLAB);
      b.part("delivery-worktop",x,a.y-.061,z,1.02,.122,3.03,[.647,.674,.593],SLAB);
      b.part("cafe-rear-screen",10.23,2.37,z,.115,2.51,4.48,[.445,.591,.541],SHEEN);
      b.part("cafe-copper-skirting",10.2,1.23,z,.18,.535,4.49,BRASS,STEEL);
      for(var i of [-1,1]){
        b.part("cafe-roof-post-"+i,9.95,2.52,z+i*2.20,.133,3.14,.145,BRASS,STEEL);
        b.part("cafe-return-glass-"+i,9.18,2.40,z+i*2.2,1.49,2.6,.096,[.505,.641,.578],SHEEN);
      }
      b.part("cafe-folded-roof",8.61,4.13,z,4.11,.17,4.64,[.582,.635,.558],{material:21,roll:-.045});
      b.part("cafe-edge-flashing",6.55,4.233,z,.131,.147,4.63,BRASS,STEEL);
      b.part("cafe-louver",6.65,3.75,z,.091,.58,4.38,[.386,.446,.382],TIN);
      Alley.chineseSign(b,"cafe-name",6.551,3.57,z,2.45,.507,-Math.PI/2,8,bank.frame);
      b.part("espresso-housing",x+.291,a.y+.26,z-.87,.54,.513,.83,[.286,.355,.316],STEEL);
      b.part("espresso-warm-plate",x+.26,a.y+.525,z-.87,.55,.042,.83,BRASS,STEEL);
      b.beam("espresso-handle",[x+.12,a.y+.36,z-.56],[x-.265,a.y+.36,z-.52],.059,[.288,.317,.279],STEEL);
      for(var j=0;j<4;j++)b.cylinder("saucer-stack-"+j,x-.145,a.y+.032+j*.024,z+.99,.116,.024,.116,[.883,.849,.709],SLAB);
      b.part("delivery-ledger",x+.138,a.y+.023,z+.62,.32,.046,.445,[.415,.357,.248],WOOD);
      b.part("delivery-ledger-paper",x+.132,a.y+.047,z+.621,.284,.014,.405,[.836,.788,.613],PAINT);
      b.part("cafe-counter-light",7.03,3.91,z,.125,.072,2.78,[.944,.835,.584],{material:6,emission:2.06,parameter:10,solid:false});
    }else{
      b.part("delivery-worktop",x,a.y-.056,z,.925,.112,1.86,[.436,.369,.269],WOOD);
      for(var i of [-1,1]){
        b.part("fruit-stand-trestle-"+i,x,DECK+.327,z+i*.72,.74,.654,.105,bank.frame,STEEL);
        b.part("fruit-awning-post-"+i,x-.91,2.52,z+i*1.64,.129,3.12,.134,bank.frame,STEEL);
      }
      b.part("fruit-lower-shelf",x,DECK+.243,z,.818,.076,1.62,[.384,.348,.265],WOOD);
      b.part("fruit-shed-back",x-1.16,2.22,z,.133,2.49,3.49,[.452,.422,.319],TIN);
      b.part("fruit-canopy",x-.113,4.095,z,2.93,.109,3.95,[.605,.521,.381],{material:22,wx:.178,wy:.219,roll:-.106});
      b.part("patched-corner-sheet",x+.49,4.064,z+.96,1.22,.066,1.31,[.513,.520,.414],{material:22,wx:.144,wy:.231,roll:-.106});
      b.part("fruit-front-fascia",x+1.37,3.811,z,.144,.425,3.99,[.537,.461,.335],WOOD);
      Alley.chineseSign(b,"fruit-name",x+1.462,3.71,z-.15,2.44,.44,Math.PI/2,25,bank.frame);
      b.part("picking-basket",x-.94,DECK+.25,z+1.13,.55,.46,.59,[.478,.368,.231],{material:22,wx:.069,wy:.083});
      b.part("folded-tarpaulin",x+.013,a.y+.049,z+.59,.59,.098,.428,[.436,.464,.338],WOOD);
      b.part("tin-counter-light",x+.42,3.77,z,.147,.051,.84,[.907,.833,.637],{material:6,emission:1.46,parameter:6,solid:false});
    }
  }

  function crewMark(b,port){
    var bank=port.bank,x=port.crew.x-X,z=port.crew.z,d=Math.sign(bank.edge-bank.berth);
    var trim=bank.fresh?[.640,.557,.291]:[.668,.534,.268],ink=[.293,.382,.328];
    for(var side of [-1,1]){
      b.part("crew-pad-side-"+side,x+side*.55,DECK+.011,z,.065,.022,1.12,trim,PAINT);
      b.part("crew-pad-end-"+side,x,DECK+.012,z+side*.53,1.15,.024,.071,trim,PAINT);
    }
    var sign=x+Math.sign(x)*.89,back=z+d*.40;
    b.part("crew-sign-foot",sign,DECK+.058,back,.251,.116,.241,bank.finish,SLAB);
    b.cylinder("crew-sign-post",sign,DECK+.716,back,.043,1.33,.043,bank.frame,STEEL);
    b.part("crew-sign-plate",sign,DECK+1.355,back,.791,.279,.062,ink,STEEL);
    b.text("crew-sign-letters","CREW 07",sign,DECK+1.364,back+d*.036,[.868,.819,.647],.113,{yaw:d<0?Math.PI:0});
  }

  function channelBuoys(b){
    b.site(ID+"-channel","小輪航道浮標",X,0,"兩列浮標標記橫渡小輪的可行水域。",function(){
      for(var side of [-1,1])for(var z of [752,839,916,955]){
        var x=side*CHANNEL_HALF,mark="buoy-"+side+"-"+z+"-";
        var paint=side<0?[.684,.336,.216]:[.273,.520,.405];
        b.cylinder(mark+"float",x,-.434,z,.64,.365,.64,paint,PAINT);
        b.cylinder(mark+"float-band",x,-.305,z,.652,.077,.652,[.793,.751,.600],PAINT);
        b.cylinder(mark+"lamp-post",x,.149,z,.049,.723,.049,paint,PAINT);
        b.part(mark+"light-cage",x,.592,z,.233,.185,.235,paint,PAINT);
        b.ball(mark+"light-lens",x,.692,z,.096,.067,.096,paint,{material:6,emission:1.15,solid:false});
      }
    },{kind:"ferry-navigation"});
  }

  function author(b){
    for(var port of PASSENGER_PORTS.slice().reverse()){
      var bank=port.bank;
      b.site(bank.id,bank.name,X,0,bank.fresh?"向江面敞开的玻璃候船亭、接货咖啡窗口和连续滨江步道":
        "旧铁皮候船棚、果篮交接台和接到滨江步道的低坡引道",function(){
        paving(b,bank);shelter(b,bank);stalls(b,bank);passengerWayfinding(b,port);crewMark(b,port);
      },
        {kind:"river-landing",bounds:bounds(bank)});
    }
    channelBuoys(b);
  }
  return Object.freeze({ID:ID,X:X,DECK:DECK,CHANNEL_HALF:CHANNEL_HALF,NORTH:NORTH,SOUTH:SOUTH,SPAWNS:SPAWNS,WALKS:WALKS,DISTRICTS:DISTRICTS,
    PASSAGES:PASSAGES,PASSENGER_PORTS:PASSENGER_PORTS,PASSENGER_LINK:PASSENGER_LINK,author:author});
});
