/* A quiet pond and its public viewing terrace on the inside of Qing Cape's main walk. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-westland.js"):root.CityShuttleWestland);
  if(node)module.exports=api;
  if(root)root.CityShuttleCapybaraSites=api;
})(typeof window!=="undefined"?window:globalThis,function(W){
  "use strict";
  var ID="qing-cape-capybaras",X=-2802,Z=-1000,DECK=9.98;
  var POOL=W.POOLS.capybara;
  var STONE=[.517,.488,.409],TEAL=[.337,.427,.367],WOOD=[.43,.33,.234],SOIL=[.351,.330,.242];
  var TIMBER={material:26},IRON={material:21},PLASTER={material:24,wx:.48,wy:.39};
  var JOIN=Object.freeze([-2826.3333333333335,10.086202634900287,-985]);
  var LINK=Object.freeze({id:ID+"-walkway",name:"主步道至水豚检票廊",material:26,width:3.6,look:false,
    points:[JOIN,[-2822.55,10.079,-984.92],[-2817.65,10.055,-985.93],[-2813.75,10.014,-988.11],
      [-2811.73,9.995,-993.08],[-2810.53,DECK,-993.08]]});
  var FENCE=[[-9.5,-33.3],[.75,-42.0],[23.9,-43.7],[36.4,-37.1],[40.2,-27.1],[40.2,-7.67],
    [33.5,-2.29],[23.7,1.21],[14.1,1.21]];
  var WEST=[[-9.5,-33.3],[-10.72,-22.0],[-10.26,-11.0],[-8.63,-4.06],[-7.62,1.21],[-2.4,1.21]];
  var PAD_WIDTH=2.24,PAD_DEPTH=1.58;
  var MAT=Object.freeze([8.83,-5.29]);
  var CHECK_IN=Object.freeze([3.31,-1.16]);

  function at(x,y,z){return [X+x,y,Z+z];}
  function terrain(x,z){return W.heightAt(X+x,Z+z);}
  function spawn(id,label,x,y,z,yaw,pitch){
    return {id:ID+"-"+id,name:"青岬动物园 · "+label,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};
  }
  var SPAWNS=Object.freeze([
    spawn("pond","水豚浅池",11.50,10.43,-16.60,1.30,-.162),
    spawn("ticket","水豚检票廊",-.95,DECK+1.92,7.71,.488,-.109),
    spawn("overlook","水豚池与登岸坡",-.26,17.1,-6.55,1.01,-.253),
    spawn("nap","岸坡软垫",11.77,10.99,-.61,-.558,-.182)
  ]);
  var WALKS=[{id:ID+"-terrace-visitors",
    points:LINK.points.concat([[X-5.55,DECK,Z+7.09],[X-.80,DECK,Z+7.55],[X+8.80,DECK,Z+7.55],[X+15,DECK,Z+7.15]]),
    people:4,profiles:[5,17,4,18],speed:.94,spread:.36,corridor:.50,phase:.68}];
  var PASSAGES=[
    {id:ID+"-connection",site:"metro/"+ID,precise:true,
      points:LINK.points.slice(1).concat([[X-5.61,DECK,Z+7.09],[X+3.71,DECK,Z+7.38],[X+13.5,DECK,Z+7.38]])
        .map(function(p){return [p[0],p[1]+1.74,p[2]];})},
    {id:ID+"-canopy",site:"metro/"+ID,precise:true,
      points:[[-6.51,DECK+1.63,4.40],[-3.32,DECK+1.63,4.43],[3.23,DECK+1.63,4.43]].map(function(p){return at(...p);})}
  ];

  function fence(b,key,points){
    for(var i=1;i<points.length;i++){
      var a=points[i-1],c=points[i],dx=c[0]-a[0],dz=c[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/4.23);
      var a0=[a[0],terrain(...a),a[1]];
      for(var j=1;j<=n;j++){
        var x=a[0]+dx*j/n,z=a[1]+dz*j/n,h=terrain(x,z),id=key+"-"+i+"-"+j;
        b.cylinder(id+"-foot",a0[0],a0[1]+.06,a0[2],.157,.23,.157,STONE,PLASTER);
        b.part(id+"-upright",a0[0],a0[1]+.71,a0[2],.096,1.62,.104,TEAL,IRON);
        var yaw=Math.atan2(dx,dz);
        b.part(id+"-mesh",(x+a0[0])*.5,(h+a0[1])*.5+.724,(z+a0[2])*.5,.052,1.30,
          Math.hypot(x-a0[0],z-a0[2],h-a0[1]),TEAL,
          {material:10,wx:.216,wy:.204,detail:4,yaw:yaw,pitch:-Math.atan2(h-a0[1],Math.hypot(x-a0[0],z-a0[2]))});
        b.beam(id+"-cap",[a0[0],a0[1]+1.44,a0[2]],[x,h+1.44,z],.073,TEAL,IRON);
        a0=[x,h,z];
      }
    }
    var p=points.at(-1),y=terrain(...p);
    b.part(key+"-tip",p[0],y+.73,p[1],.119,1.61,.113,TEAL,IRON);
  }
  function moundRock(b,id,p){
    var x=p[0],z=p[1],y=terrain(x,z);
    b.ball(id,x,y+p[2]*.28,z,p[2]*1.02,p[2]*.69,p[2]*.65,p[3],
      {material:24,wx:.63,wy:1.1,yaw:p[0]*.29,roll:p[1]*.018});
  }
  function tuft(b,id,x,z,h,number,seed){
    var y=terrain(x,z),greens=[[.325,.424,.236],[.406,.462,.236],[.494,.489,.274]];
    for(var i=0;i<number;i++){
      var ang=i*2.399+seed,s=Math.sin(ang),c=Math.cos(ang),d=.26+.23*Math.sin(i*.71+seed)**2;
      var r=.039+i%3*.016,reach=d*(1+i%2*.4),base=[x+s*.08,y-.022,z+c*.08],top=[x+s*reach,y+h*(.69+.29*Math.sin(i*1.26+seed)**2),z+c*reach];
      b.triangle(id+"-blade-"+i,[[base[0]-r*c,base[1],base[2]+r*s],[base[0]+r*c,base[1],base[2]-r*s],top],
        greens[i%greens.length],{material:4,solid:false});
    }
  }
  function hide(b,id,x,z,w,d,base,hue){
    var support=base+.16,roof=base+2.22;
    for(var u of [-1,1])for(var v of [-1,1]){
      var px=x+u*w*.422,pz=z+v*d*.427,floor=terrain(px,pz)-.05;
      b.part(id+"-pad-"+u+"-"+v,px,floor+.079,pz,.34,.17,.34,STONE,PLASTER);
      b.beam(id+"-upright-"+u+"-"+v,[px,floor+.11,pz],[px,roof+u*.13,pz],.119,WOOD,TIMBER);
    }
    b.part(id+"-ridge-cap",x,roof+.152,z,w+.54,.107,d+.54,hue,{material:22,wx:.187,roll:.062});
    b.part(id+"-old-patch",x+w*.214,roof+.249,z-d*.195,w*.41,.044,d*.46,[.501,.421,.324],
      {material:22,wx:.14,roll:.062});
    b.beam(id+"-eaves",[x-w*.48,roof-.077,z-d*.52],[x-w*.48,roof-.092,z+d*.52],.099,TEAL,IRON);
    b.part(id+"-slatted-back",x,support+.616,z-d*.431,w*.83,1.265,.147,[.445,.391,.279],{material:22,wx:.133,wy:.13});
  }
  function viewingDeck(b){
    b.part("viewing-terrace",5.85,DECK-.11,5.19,28.85,.22,7.35,[.467,.374,.263],{material:26,wx:.31,wy:1.31});
    for(var [i,x] of [-7.15,-1.2,5.2,11.65,18.72].entries()){
      var base=terrain(x,7.79)-.15;
      b.part("deck-bearer-"+i,x,DECK-.21,5.27,.201,.211,7.16,WOOD,TIMBER);
      b.part("deck-leg-"+i,x,(base+DECK-.14)*.5,7.81,.18,DECK-.14-base,.20,TEAL,IRON);
    }
    for(var z of [7.70,5.88,3.15]){
      b.part("deck-flush-joint-"+z,5.87,DECK+.003,z,28.48,.007,.016,[.393,.32,.238],{material:21,solid:false});
    }
    for(var [i,[a,c]] of [[-7.71,-2.40],[-2.40,.68],[.68,4.05],[4.05,7.53],[7.53,10.74],[10.74,14.1],[14.1,20.06]].entries()){
      var mid=(a+c)*.5,barrier=DECK+.97;
      b.part("viewer-kerb-"+i,mid,DECK+.077,1.45,c-a,.154,.18,STONE,PLASTER);
      b.part("glazing-"+i,mid,DECK+.535,1.43,c-a-.063,.826,.046,[.428,.544,.500],{material:16});
      b.part("viewrail-"+i,mid,barrier,1.43,c-a+.019,.073,.103,TEAL,IRON);
      b.part("viewframe-"+i,c,DECK+.485,1.43,.087,1.032,.103,TEAL,IRON);
    }
    // Stock and visitors use opposite sides of the glazing along the check-in counter.
    var bx=5.88,bz=2.17,lip=[.550,.433,.287];
    b.part("ticket-cabinet",bx,DECK+.45,bz,2.15,.90,.76,[.376,.377,.305],TIMBER);
    b.part("countertop",bx,DECK+.958,bz,2.28,.119,.876,lip,TIMBER);
    b.part("ticket-paper-tray",bx+.48,DECK+1.04,bz+.103,.38,.051,.24,[.444,.506,.428],IRON);
    b.part("ticket-stack",bx+.50,DECK+1.079,bz+.098,.268,.048,.165,[.797,.755,.612],{material:13,solid:false});
    b.part("staff-reader",bx-.58,DECK+1.108,bz+.117,.203,.194,.187,TEAL,IRON);
    b.part("reader-slot",bx-.58,DECK+1.139,bz+.225,.114,.053,.016,[.23,.27,.23],IRON);
    b.part("ticket-number-board",bx,DECK+1.48,1.457,1.01,.27,.055,[.30,.36,.29],IRON);
    b.text("ticket-board","CHECK",bx,DECK+1.479,1.524,"ivory",.136);
    // Open-sided shed maintains a clear path in front of the glass.
    for(var [i,[x,z]] of [[-4.02,1.58],[-4.02,6.16],[9.51,1.58],[9.51,6.16]].entries()){
      b.part("canopy-base-"+i,x,DECK+.116,z,.33,.233,.333,STONE,PLASTER);
      b.part("canopy-post-"+i,x,DECK+1.55,z,.126,3.1,.141,WOOD,TIMBER);
      b.beam("canopy-knee-"+i,[x,DECK+2.42,z],[x+(i<2?.77:-.77),DECK+3.16,z],.085,TEAL,IRON);
    }
    for(var [i,x] of [-2.04,2.79,7.38].entries()){
      b.part("folded-roof-"+i,x,DECK+3.197,3.75,i===1?4.97:4.77,.092,5.44,
        i===1?[.455,.438,.319]:i===0?[.358,.439,.375]:[.307,.391,.345],{material:22,wx:.213,wy:.13,pitch:.105});
      b.beam("roof-purlin-"+i,[x-2.29,DECK+2.94,3.92],[x+2.29,DECK+2.94,3.92],.092,WOOD,TIMBER);
    }
    b.beam("rain-channel",[-4.52,DECK+2.951,6.46],[9.84,DECK+2.902,6.46],.093,TEAL,IRON);
    b.part("canopy-sign-frame",2.72,DECK+2.86,6.30,6.42,.521,.12,TEAL,IRON);
    b.text("canopy-sign","CAPYBARA POND",2.72,DECK+2.86,6.49,"ivory",.332);
    b.part("bench-seat",15.8,DECK+.471,2.12,2.86,.083,.54,WOOD,TIMBER);
    b.part("bench-back",15.8,DECK+.792,1.929,2.88,.306,.089,WOOD,TIMBER);
    for(var x of [14.7,16.89]){
      b.part("bench-base-"+x,x,DECK+.214,2.116,.135,.446,.447,TEAL,IRON);
    }
  }
  function habitat(b){
    fence(b,"far-fence",FENCE);
    fence(b,"west-fence",WEST);
    // The lower bank ends beneath the raised overlook. Other wildlife cannot walk under the rail.
    b.part("terrace-toe-wall",2.97,9.55,1.23,21.57,.91,.27,STONE,PLASTER);
    viewingDeck(b);
    hide(b,"staff-bay",-6.77,-8.90,4.83,4.21,terrain(-6.77,-8.90),[.332,.397,.341]);
    hide(b,"shade",30.4,-13.92,7.40,5.45,terrain(30.4,-13.92),[.362,.415,.330]);
    for(var [i,p] of [[6.8,-27.3,.78,[.475,.448,.338]],[7.09,-29.59,.77,[.548,.508,.399]],
      [13.15,-35.43,1.11,[.489,.447,.341]],[16.48,-37.55,.65,[.45,.444,.350]],
      [22.39,-35.47,.71,[.503,.46,.381]],[30.75,-32.65,1.0,[.480,.473,.356]],
      [33.92,-25.45,.52,[.50,.477,.375]],[34.19,-21.49,.68,[.469,.461,.358]],
      [27.25,-16.53,.59,[.506,.502,.396]],[24.91,-12.41,.42,[.544,.489,.376]]].entries())moundRock(b,"weathered-rock-"+i,p);
    for(var [i,p] of [[5,-29.6,.83,7],[7.4,-32.5,.69,6],[10.9,-33.7,.87,6],
      [16.8,-36.12,.58,7],[19.7,-35.9,1.01,7],[24.1,-35.73,.73,6],[28.21,-34.1,.94,7],
      [33.84,-28.46,.76,6],[34.27,-24.03,.86,7],[32.89,-19.32,.67,6],
      [30.17,-15.95,.60,7],[29.18,-13.52,.73,6],[-3.2,-30.6,.62,7],[-2.35,-17.4,.56,6],
      [2.17,-3.92,.27,7],[10.97,-8.39,.34,6],[13.48,-7.9,.32,7],[12.96,-10.44,.27,5]].entries()){
      tuft(b,"bank-grass-"+i,...p,i*.71);
    }
    b.beam("bleached-wood",[-1.52,terrain(-1.52,-25.72)+.14,-25.72],[3.83,terrain(3.83,-27.04)+.13,-27.04],.315,WOOD,TIMBER);
    var y=terrain(31.87,-11.04);
    b.part("forage-box",31.87,y+.29,-11.04,1.22,.51,.85,WOOD,TIMBER);
    b.part("forage-rim",31.87,y+.551,-11.04,1.28,.061,.89,[.50,.466,.31],{material:26});
  }
  function author(b,deck){
    b.site(ID+"-path","青岬动物园 · 观池支路和植被",0,0,"从已有的青岬主步道岔入检票廊，池岸树木顺地形种植",function(b){
      deck(b,LINK);
      for(var [i,p] of [[-6.1,-26.61,8.9],[.6,-35.1,9.1],[33.88,-32.31,10.1],
        [36.8,-18.76,8.7],[24.1,-9.51,7.35],[-6.12,-2.11,6.0]].entries()){
        W.tree(b,"riverbank-tree-"+i,X+p[0],Z+p[1],p[2],false);
      }
    },{kind:"trail"});
    b.site(ID,"青岬动物园 · 水豚池",X,Z,"低岸可以下水，芦苇高岸旁留出干燥草地。检票廊与动物侧由实体玻璃相隔。",
      habitat,{kind:"habitat",bounds:[X-11,X+41,Z-44,Z+9]});
  }
  return Object.freeze({ID:ID,X:X,Z:Z,DECK:DECK,POOL:POOL,LINK:LINK,MAT:MAT,CHECK_IN:CHECK_IN,
    PAD_WIDTH:PAD_WIDTH,PAD_DEPTH:PAD_DEPTH,SPAWNS:SPAWNS,WALKS:WALKS,PASSAGES:PASSAGES,author:author,at:at,terrain:terrain});
});
