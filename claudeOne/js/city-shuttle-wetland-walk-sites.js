/* Public crossings, rooted fixtures and both sides of the wetland exercise channel. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleWetlandWalkSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var STONE=[.58,.56,.47], TIMBER=[.47,.36,.23], METAL=[.32,.41,.36], CLAY=[.49,.43,.31], IVORY=[.78,.77,.66];
  var PAVE={material:41,wx:1.19,wy:.81}, WOOD={material:26,wx:.27,wy:.32}, STEEL={material:21,glyph:"|"};
  var XING={x:2095,z:2200,span:8.9,roadWidth:19,stop:7.9};
  var PAD={x:2093.51,y:1.41,z:2176.56}, BEACH={west:2060,east:2092,north:2268.0,south:2273.54,
    bottom:.17,top:1.18,water:.966,ramp:5.5};
  var ELEPHANT=[
    [2097.97,2228.3],[2095.57,2226.3],[2093.55,2222.05],[2093.55,2214.55,"hold"],
    [2093.55,2184.65,"approach-north"],[2093.55,2179.63,"stamp"],[2094.68,2178.52],
    [2096.72,2178.95],[2097.87,2180.95],[2096.55,2183.38],[2096.45,2185.45,"hold-return"],
    [2096.45,2215.44,"approach-south"],[2096.45,2222.1],[2097.91,2225.55],[2097.97,2228.3,"complete"]
  ];
  // Animal and keeper tracks stay on their own surfaces during the water leg.
  var CROC=[
    [2053.60,2276.06,2054.80,2278.24],[2053.43,2273.94,2054.88,2276.18],
    [2054.72,2272.31,2056.20,2274.68],[2057.37,2271.64,2058.43,2274.84,"inspect"],
    [2059.26,2271.67,2059.83,2274.9],[2062.0,2271.68,2061.75,2274.9],
    [2070.94,2271.74,2070.25,2274.91],[2083.6,2271.71,2082.88,2274.9],
    [2089.02,2271.67,2088.45,2274.86],[2092.41,2271.65,2092.20,2274.76],
    [2095.63,2272.00,2094.91,2274.44],[2097.88,2273.50,2097.10,2275.28],
    [2097.64,2276.17,2098.90,2277.10],[2095.72,2277.80,2097.10,2279.1],
    [2089.12,2277.86,2090.50,2279.1],[2061.8,2277.87,2063.30,2279.1],
    [2056.22,2277.83,2057.44,2279.14],[2053.60,2276.06,2054.80,2278.24]
  ];
  var BOARDWALK_LINK=[[2038.05,.369,2295.46],[2040.92,.413,2292.95],[2048.36,.90,2287.72],
    [2054.7,1.18,2283.33],[2060.11,1.18,2281.78]];
  var COMMUNITY_LINK=[[2098.0,.41,2228.29],[2098.5,.38,2234.0],[2101.0,.25,2242.0],[2100.94,.26,2254.5],
    [2099.6,.57,2263.06],[2099.0,1.18,2272.0],[2098.35,1.18,2281.90]];
  var WALKS=[
    {id:"wetland-north-side",points:[[2052,.41,2187.36],[2161,.41,2187.36]],people:7,speed:1.10,spread:.45,corridor:.87},
    {id:"wetland-south-side",points:[[2052,.41,2212.56],[2161,.41,2212.56]],people:8,speed:1.13,spread:.51,corridor:.91},
    {id:"wetland-channel-boardwalk",points:BOARDWALK_LINK.concat([[2067.0,1.18,2281.36],[2081.4,1.18,2281.36],
      [2094.5,1.18,2281.36],[2098.35,1.18,2281.90]]),people:6,speed:1.07,spread:.39,corridor:.55},
    {id:"wetland-oak-deck",points:[[2095.06,1.18,2281.91],[2098.35,1.18,2281.90],[2099.61,1.18,2280.54],
      [2099.64,1.18,2275.16]],people:2,speed:.97,spread:.29,corridor:.47}
  ];
  var SPAWNS=[
    {id:"wetland-elephant-crossing",name:"湿地社区路 · 大象过街",x:2109.1,y:6.7,z:2206.42,yaw:-1.77,pitch:-.20},
    {id:"wetland-elephant-stamp",name:"湿地社区路 · 大象盖章亭",x:2099.6,y:3.92,z:2183.1,yaw:-1.11,pitch:-.14},
    {id:"wetland-crocodile-dry",name:"芦苇湾 · 遛鳄鱼",x:2054.10,y:3.47,z:2281.03,yaw:.265,pitch:-.204},
    {id:"wetland-crocodile-channel",name:"芦苇湾 · 鳄鱼游水渠",x:2073.20,y:2.91,z:2278.72,yaw:-.28,pitch:-.225}
  ];
  var PASSAGES=[
    {id:"wetland-crosswalk",site:"metro/wetland-elephant-crossing",precise:true,
      points:[[2095,2.11,2214.8],[2095,1.976,2209.29],[2095,1.976,2190.71],[2095,2.11,2184.85]]},
    {id:"wetland-boardwalk-link",site:"metro/wetland-crocodile-canal",precise:true,
      points:BOARDWALK_LINK.map(function(p){return [p[0],p[1]+1.76,p[2]];})}
  ];

  function deck(b,id,points,width,tint,material){
    var rows=points.map(function(p,i){
      var a=points[Math.max(0,i-1)],c=points[Math.min(points.length-1,i+1)],dx=c[0]-a[0],dz=c[2]-a[2],
        s=width*.5/Math.hypot(dx,dz);
      return [[p[0]+dz*s,p[1],p[2]-dx*s],[p[0]-dz*s,p[1],p[2]+dx*s]];
    });
    for(var k=1;k<rows.length;k++){
      var a=rows[k-1],c=rows[k],tag=id+"-"+k;
      b.triangle(tag+"-surface-a",[a[0],a[1],c[0]],tint,material);
      b.triangle(tag+"-surface-b",[c[0],a[1],c[1]],tint,material);
      for(var s of [0,1]){
        var p=a[s],q=c[s];
        b.triangle(tag+"-edge-a-"+s,[p,q,[p[0],.085,p[2]]],tint,material);
        b.triangle(tag+"-edge-b-"+s,[[p[0],.085,p[2]],q,[q[0],.085,q[2]]],tint,material);
      }
    }
  }
  function slab(b,id,x,y,z,w,d,tint,material){b.part(id,x,y-.145,z,w,.29,d,tint,material);}
  function sign(b,id,word,x,y,z,w,tint){
    b.part(id+"-frame",x,y-.396,z,.084,1.88,.084,METAL,STEEL);
    b.part(id+"-panel",x,y,z,w,.44,.078,tint,{material:21,glyph:"="});
    b.text(id+"-legend",word,x,y,z+.113,[.21,.26,.24],.23);
  }
  function bench(b,id,x,y,z,length){
    b.part(id+"-seat",x,y+.448,z,length,.11,.47,TIMBER,WOOD);
    b.part(id+"-back",x,y+.73,z-.199,length,.39,.079,TIMBER,WOOD);
    for(var end of [-1,1])b.part(id+"-foot-"+end,x+end*length*.36,y+.23,z,.108,.46,.41,METAL,STEEL);
  }
  function rail(b,id,a,c,y,height){
    for(var f of [0,1])b.part(id+"-post-"+f,a[0]+(c[0]-a[0])*f,y+height*.5,a[1]+(c[1]-a[1])*f,.076,height,.076,METAL,STEEL);
    b.beam(id+"-wood",[a[0],y+height,a[1]],[c[0],y+height,c[1]],.082,TIMBER,WOOD);
    b.beam(id+"-cross-bar",[a[0],y+height*.52,a[1]],[c[0],y+height*.52,c[1]],.038,METAL,STEEL);
  }
  function cross(b){
    var x=XING.x,z=XING.z;
    slab(b,"south-landing",2095.2,.41,2221.79,13.98,17.12,STONE,PAVE);
    slab(b,"north-stamp-landing",2094.8,.41,2180.7,17.3,14.1,STONE,PAVE);
    for(var i=-6;i<=6;i++){
      b.part("zebra-"+i,x,.276,z+i*1.34,8.58,.012,.61,IVORY,{material:6,emission:.062,glyph:"=",solid:false});
    }
    for(var side of [-1,1]){
      b.part("paint-stop-"+side,x+side*XING.stop,.277,z+side*4.72,.32,.014,8.8,IVORY,{material:6,emission:.06,glyph:"-",solid:false});
      var xx=x+side*6.4,zz=z-side*11.68;
      b.cylinder("signal-mast-"+side,xx,1.661,zz,.065,2.51,.065,METAL,STEEL);
      b.part("signal-housing-"+side,xx,2.784,zz,.31,.72,.28,[.20,.27,.25],STEEL);
      b.part("control-box-"+side,xx+side*.43,.89,zz+side*.29,.43,.78,.32,METAL,STEEL);
      b.part("crossing-bumper-"+side,x+side*5.72,.54,z+side*14.53,.215,.24,1.41,[.41,.43,.35],PAVE);
    }
    sign(b,"oversize-crossing","ELEPHANT",2090.28,2.21,2214.72,2.36,[.78,.66,.30]);
    sign(b,"queue","WAIT HERE",2101.06,2.03,2184.86,2.62,[.71,.73,.61]);
    bench(b,"south-observer-seat",2090.78,.41,2225.73,2.16);
    bench(b,"north-observer-seat",2088.29,.41,2179.49,2.13);
    b.part("stamp-counter",PAD.x,.91,2176.13,2.68,1.00,.78,[.41,.45,.39],WOOD);
    b.part("counter-ledge",PAD.x,1.393,2176.23,2.96,.074,1.06,TIMBER,WOOD);
    b.part("paper-stack",PAD.x+.61,1.449,2176.56,.34,.043,.24,[.77,.73,.60],{material:13});
    b.part("ink-block",PAD.x-.36,1.46,2176.54,.25,.065,.22,[.29,.32,.29],STEEL);
    b.part("stamp-front-board",PAD.x,.98,2176.581,2.51,.37,.06,IVORY,STEEL);
    b.text("counter-title","TRUNK ID",PAD.x,.98,2176.70,[.22,.29,.25],.266);
    for(var side of [-1,1]){
      b.beam("stamp-pavilion-post-"+side,[PAD.x+side*2.46,.41,2174.45],[PAD.x+side*2.46,4.68,2174.45],.17,METAL,STEEL);
      b.beam("stamp-pavilion-stay-"+side,[PAD.x+side*2.46,3.45,2174.45],[PAD.x+side*2.46,4.63,2178.0],.089,METAL,STEEL);
    }
    b.part("stamp-shelter-roof",PAD.x,4.67,2176.04,5.72,.19,4.42,[.61,.43,.29],{material:22,pitch:-.046,wx:.36,glyph:"/"});
    b.part("stamp-shelter-mark",PAD.x,4.656,2178.20,5.43,.33,.089,[.55,.47,.34],WOOD);
    b.text("stamp-shelter-title","WALK PERMITS",PAD.x,4.654,2178.308,[.90,.85,.66],.32);
    var lamp=PAD.x+.24;
    b.part("stamp-tube-housing",lamp,4.515,2176.49,.92,.104,.158,METAL,STEEL);
    for(var end of [-1,1]) b.part("stamp-tube-bracket-"+end,lamp+end*.37,4.563,2176.49,.102,.18,.122,METAL,STEEL);
    b.part("stamp-tube",lamp,4.448,2176.49,.813,.041,.078,[.86,.81,.63],{material:6,emission:1.96,parameter:13,glyph:"-",solid:false});
    deck(b,"community-footpath",COMMUNITY_LINK,4.95,STONE,PAVE);
  }
  function canal(b){
    var {west,east,north,south,top,bottom,water,ramp}=BEACH,center=(north+south)*.5;
    slab(b,"west-basin-paving",2055.19,top,2272.39,9.66,10.32,STONE,PAVE);
    slab(b,"east-basin-paving",2096.39,top,2272.50,8.91,10.56,STONE,PAVE);
    slab(b,"south-promenade",2074.55,top,2278.07,51.08,9.17,STONE,PAVE);
    slab(b,"north-stone-berm",(west+east)*.5,top,north-.63,east-west,1.36,CLAY,PAVE);
    b.part("basin-underbed",(west+east)*.5,.131,center,east-west,.078,south-north,[.33,.32,.24],{material:7});
    var crossSections=[[west,top],[west+ramp,bottom],[east-ramp,bottom],[east,top]];
    for(var i=1;i<crossSections.length;i++){
      var a=crossSections[i-1],c=crossSections[i];
      b.triangle("silt-a-"+i,[[a[0],a[1],north],[a[0],a[1],south],[c[0],c[1],north]],CLAY,{material:7});
      b.triangle("silt-b-"+i,[[c[0],c[1],north],[a[0],a[1],south],[c[0],c[1],south]],CLAY,{material:7});
    }
    var cut=ramp*(top-water)/(top-bottom);
    b.part("canal-water",(west+east)*.5,water-.068,center,east-west-cut*2,.136,south-north-.071,[.24,.43,.42],{material:3,glyph:"~",solid:false});
    for(var wall of [north,south])
      b.part("canal-retaining-"+wall,(west+east)*.5,.67,wall,east-west,1.01,.20,[.44,.43,.33],PAVE);
    var breaks=[2060,2065.7,2071.6,2077,2082.95,2087.5,2091.88];
    for(var k=1;k<breaks.length;k++)
      rail(b,"north-water-rail-"+k,[breaks[k-1],north-.37],[breaks[k]-.06,north-.37],top,.79);
    for(var stem=0;stem<38;stem++){
      var x=2062.14+(stem%19)*1.49,z=north-.51-Math.floor(stem/19)*.43,h=.40+.14*(stem%4);
      b.beam("sedge-reed-"+stem,[x,top,z],[x+.089*(stem%3-1),top+h,z-.18],.019,[.43,.42,.22],{material:4,solid:false,glyph:"|"});
    }
    var lidX=2057.67,lidZ=2272.73;
    b.cylinder("utility-lid",lidX,top+.015,lidZ,.41,.030,.41,[.35,.40,.34],{material:22,solid:false,glyph:"="});
    for(var mark=-3;mark<=3;mark++){
      var dx=mark*.101,w=Math.sqrt(.387**2-dx*dx)*1.78;
      b.part("utility-lid-slot-"+mark,lidX+dx,top+.034,lidZ,.024,.008,w,[.20,.27,.25],{material:21,solid:false,glyph:"-"});
    }
    for(var end of [-1,1]){
      var xx=end<0?2051.55:2100.55;
      b.cylinder("stone-bollard-"+end,xx,top+.438,2280.53,.122,.88,.127,METAL,STEEL);
      b.part("bollard-mark-"+end,xx,top+.681,2280.58,.246,.081,.24,[.77,.66,.37],{material:6,emission:.08,solid:false});
    }
    bench(b,"canal-watch-bench",2076.90,top,2282.40,2.33);
    sign(b,"canal-marker","SLOW CROC",2051.46,2.71,2278.08,2.62,[.71,.64,.42]);
    deck(b,"boardwalk-return",BOARDWALK_LINK,4.44,TIMBER,WOOD);
    slab(b,"east-footpath-landing",2099.26,top,2277.20,3.54,10.42,STONE,PAVE);
  }
  function author(b){
    b.site("wetland-elephant-crossing","湿地社区路 · 象行通行处",0,0,"真实坡口、停止线和休憩亭连接湿地与社区路北侧的盖章摊。",cross,{kind:"crossing"});
    b.site("wetland-crocodile-canal","芦苇湾 · 环行浅水渠",0,0,"两头有浅坡的低水渠和可以绕行的岸上栈道。",canal,{kind:"public-walk"});
  }
  return Object.freeze({XING:XING,PAD:PAD,BEACH:BEACH,ELEPHANT:ELEPHANT,CROC:CROC,WALKS:WALKS,SPAWNS:SPAWNS,PASSAGES:PASSAGES,author:author});
});
