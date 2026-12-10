/* Pet stops share the old courtyard paving and the public Shallow Bay boardwalk. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttlePetSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var DECK=1.42,STONE=[.67,.65,.55],OAK=[.54,.40,.25],STEEL=[.26,.39,.38],IVORY=[.84,.80,.65],RUST=[.39,.31,.24];
  var PAVING={material:41,wx:1.36,wy:.88},WOOD={material:26,wx:.34,wy:.24},METAL={material:21,glyph:"|"};
  var WALKS=[
    {id:"banyan-hound",model:"hound",floor:.36,pace:.86,profile:17,start:1.35,lead:.94,side:.55,
      points:[[-833.4,1790.15],[-829.6,1790.06],[-825.55,1790.60],[-822.5,1791.30],[-821.55,1793.12],
        [-821.66,1796.80],[-822.9,1798.38],[-825.35,1798.82],[-827.81,1798.87],[-830.8,1798.76],
        [-833.10,1797.26],[-834.03,1794.68],[-834.04,1791.9]],
      sniff:4,drink:8,bowl:[-828.18,.466,1799.30],strap:[.48,.25,.17]},
    {id:"shallow-bay-shiba",model:"shiba",floor:DECK,pace:1.03,profile:23,start:10.7,lead:1.04,side:.57,
      points:[[1538.39,2715.50],[1538.39,2713.35],[1538.62,2712.05],[1539.55,2710.96],
        [1541.1,2710.08],[1541.88,2708.57],[1541.02,2707.36],[1539.34,2707.35],[1537.48,2707.89],
        [1534.38,2708.61],[1531.54,2710.04],[1526.39,2710.75],[1524.62,2711.91],[1524.58,2714.11],
        [1524.58,2716.14],[1524.82,2716.82],[1525.56,2717.26],[1527.26,2717.37],[1536.48,2717.23],
        [1537.91,2716.96],[1538.37,2716.48]],
      sniff:5,drink:7,bowl:[1538.91,1.566,2706.91],strap:[.21,.60,.53]}
  ];
  var CLUB={id:"human-walk-club",floor:DECK,counter:[1517.69,2706.28],steward:[1517.61,2705.48],
    planter:[1525.30,2705.88],start:10,period:92};
  var SPAWNS=[
    {id:"banyan-dog-walk",name:"榕樹里 · 老樹下遛狗",x:-829.5,y:1.99,z:1796.93,yaw:-.38,pitch:-.18},
    {id:"shallow-bay-dog-deck",name:"浅湾滨海 · 宠物饮水台",x:1537.37,y:2.69,z:2710.12,yaw:.63,pitch:-.20},
    {id:"shallow-bay-human-walk",name:"浅湾滨海 · 文明养人宣传摊",x:1528.75,y:3.41,z:2710.60,yaw:-1.16,pitch:-.17}
  ];
  var RAMPS=[{id:"pet-deck-west",x:1524.58,w:3.04,low:.859},
    {id:"pet-deck-east",x:1538.38,w:3.04,low:.878}];
  var PASSAGES=RAMPS.map(function(r){
    return {id:r.id,site:"metro/pet-deck",precise:true,points:[[r.x,r.low+1.62,2716.64],
      [r.x,r.low+1.62,2716.08],[r.x,DECK+1.62,2712.95],[r.x,DECK+1.62,2710.96]]};
  });

  function bowl(b,walk,newBowl){
    var [x,y,z]=walk.bowl,r=newBowl?.204:.184,floor=newBowl?DECK:.36;
    var enamel=newBowl?[.70,.73,.66]:[.36,.52,.57],inside=newBowl?[.56,.64,.63]:[.52,.57,.53];
    b.cylinder("bowl-foot",x,floor+.023,z,r*.64,.045,r*.64,newBowl?STEEL:RUST,METAL);
    b.cylinder("bowl-bottom",x,floor+.037,z,r*.69,.072,r*.69,enamel,{material:21});
    var lip=[];
    for(var i=0;i<=16;i++){
      var t=i*Math.PI/8;
      lip.push([x+Math.sin(t)*r,y+.024,z+Math.cos(t)*r]);
    }
    for(var k=1;k<lip.length;k++){
      var a=lip[k-1],c=lip[k],lowA=[x+(a[0]-x)*.72,floor+.042,z+(a[2]-z)*.72],lowC=[x+(c[0]-x)*.72,floor+.042,z+(c[2]-z)*.72];
      b.triangle("bowl-wall-a-"+k,[a,lowA,c],enamel,METAL);
      b.triangle("bowl-wall-b-"+k,[lowA,lowC,c],inside,METAL);
      b.beam("bowl-rim-"+k,a,c,.022,newBowl?IVORY:[.36,.30,.23],METAL);
    }
    b.cylinder("bowl-water",x,y-.006,z,r*.85,.012,r*.85,[.30,.52,.54],{material:3,glyph:"~",solid:false});
  }
  function ramp(b,r){
    var west=r.x-r.w*.5,east=r.x+r.w*.5,a=2712.94,c=2716.08;
    var top=[[west,DECK,a],[west,r.low,c],[east,DECK,a],[east,r.low,c]];
    b.triangle(r.id+"-surface-a",[top[0],top[1],top[2]],OAK,WOOD);
    b.triangle(r.id+"-surface-b",[top[2],top[1],top[3]],OAK,WOOD);
    for(var i of [0,2]){
      var p=top[i],q=top[i+1],tag=r.id+"-edge-"+i;
      b.beam(tag,p,q,.062,STONE,PAVING);
      b.beam(tag+"-rail",[p[0],p[1]+.72,p[2]],[q[0],q[1]+.72,q[2]],.048,STEEL,METAL);
      for(var t of [0,.5,1]) b.part(tag+"-stile-"+t,p[0],p[1]+(q[1]-p[1])*t+.35,p[2]+(q[2]-p[2])*t,.046,.70,.043,STEEL,METAL);
    }
  }
  function planter(b){
    var [x,z]=CLUB.planter;
    b.part("rosemary-planter",x,DECK+.21,z,1.46,.42,1.01,[.48,.47,.38],PAVING);
    b.part("potting-soil",x,DECK+.426,z,1.29,.020,.85,[.29,.26,.20],{material:7});
    for(var i=0;i<8;i++){
      var turn=i*2.4,h=.28+(i%3)*.10;
      var px=x+Math.cos(turn)*.45,pz=z+Math.sin(turn)*.34,tip=[px+Math.cos(turn)*.16,DECK+.45+h,pz+Math.sin(turn)*.14];
      b.beam("herb-stem-"+i,[px,DECK+.43,pz],tip,.024,[.31,.40,.22],{solid:false});
      b.ball("herb-needle-"+i,tip[0],tip[1],tip[2],.14,.13,.16,[.39,.54,.32],{material:4,solid:false});
    }
  }
  function booth(b){
    var [x,z]=CLUB.counter,canvas=[.72,.32,.20],ink=[.17,.24,.29];
    b.part("counter-face",x,DECK+.48,z,2.72,.91,.60,ink,WOOD);
    b.part("counter-top",x,DECK+.963,z,2.87,.088,.71,OAK,WOOD);
    b.part("counter-label",x,DECK+.54,z+.314,2.51,.32,.029,IVORY,{material:21});
    b.text("counter-name","HUMAN WALK CLUB",x,DECK+.54,z+.332,ink,.204);
    for(var side of [-1,1]){
      var xx=x+side*1.92,foot=[xx,DECK,2705.14],roof=[xx,DECK+2.68,2705.14];
      b.beam("canopy-mast-"+side,foot,roof,.112,STEEL,METAL);
      b.beam("canopy-stay-"+side,[xx,DECK+1.89,2705.14],[xx,DECK+2.64,2708.09],.071,STEEL,METAL);
    }
    b.part("canopy",x,DECK+2.66,2706.55,4.55,.112,3.24,canvas,{material:13,pitch:.062,glyph:"-"});
    b.part("canopy-valance",x,DECK+2.54,2708.14,4.54,.31,.051,canvas,{material:13,glyph:"-"});
    b.text("canopy-name","WALK YOUR HUMAN",x,DECK+2.552,2708.175,IVORY,.232);
    b.part("sign-in-plate",x-.51,DECK+1.037,z+.08,.27,.034,.36,IVORY,{material:13,glyph:"-"});
    b.part("rule-leaflets",x-.74,DECK+1.013,z+.248,.228,.049,.176,[.71,.66,.48],{material:13,glyph:"-"});
    b.cylinder("stamp-handle",x+.253,DECK+1.093,z+.11,.060,.136,.050,canvas,{material:21});
    b.part("stamp-base",x+.253,DECK+1.021,z+.11,.143,.024,.127,ink,METAL);
    planter(b);
  }
  function author(b){
    b.site("banyan-pet-stop","榕樹里 · 老樹下的水碗",0,0,"树院内侧的旧搪瓷碗，菜市通道留给往来行人。",function(){
      bowl(b,WALKS[0],false);
      b.part("bowl-mat",-828.18,.365,1799.30,.51,.009,.47,[.36,.36,.29],{material:24,wx:.10,wy:.09,solid:false});
    },{kind:"street-furniture"});
    b.site("pet-deck","浅湾滨海 · 宠物休憩台",0,0,"石板平台经两条短坡接到临海栈道，有宠物饮水点、长椅与露天养人宣传摊。",function(){
      b.part("deck-plinth",1529,DECK-.23,2708.96,30,.46,8.02,STONE,PAVING);
      RAMPS.forEach(function(r){ramp(b,r);});
      for(var x=1515.3;x<1543;x+=2.4){
        b.part("north-rail-post-"+x,x,DECK+.45,2705.08,.042,.9,.044,STEEL,METAL);
      }
      b.beam("north-handrail",[1514.8,DECK+.91,2705.08],[1543.6,DECK+.91,2705.08],.062,OAK,WOOD);
      b.beam("north-cable",[1514.8,DECK+.49,2705.08],[1543.6,DECK+.49,2705.08],.031,STEEL,METAL);
      b.part("bench-seat",1533.76,DECK+.46,2705.79,2.38,.092,.51,OAK,WOOD);
      b.part("bench-back",1533.76,DECK+.74,2705.56,2.38,.35,.088,OAK,WOOD);
      for(var side of [-1,1])b.part("bench-leg-"+side,1533.76+side*.91,DECK+.218,2705.79,.090,.44,.44,STEEL,METAL);
      b.cylinder("bottle-filler",1542.91,DECK+.51,2706.02,.197,1.02,.182,STEEL,METAL);
      b.part("bottle-filler-head",1542.82,DECK+1.075,2706.06,.39,.19,.33,[.66,.72,.69],METAL);
      b.beam("bottle-nozzle",[1542.77,DECK+1.03,2706.18],[1542.77,DECK+.91,2706.24],.031,IVORY,METAL);
      b.cylinder("lined-bin",1543.03,DECK+.38,2707.14,.25,.76,.25,[.33,.43,.35],METAL);
      b.cylinder("bin-lid",1543.03,DECK+.788,2707.14,.262,.072,.262,STEEL,METAL);
      b.part("bin-mouth",1543.03,DECK+.787,2707.34,.226,.056,.066,[.16,.23,.21],{material:21,glyph:"-"});
      bowl(b,WALKS[1],true);
      booth(b);
    },{kind:"public-walk"});
  }
  return Object.freeze({WALKS:WALKS,CLUB:CLUB,SPAWNS:SPAWNS,PASSAGES:PASSAGES,author:author});
});
