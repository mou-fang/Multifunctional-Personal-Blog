/* A farm hamlet on the east slope of 青岬 valley, aligned with the surveyed contours. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-westland.js"):root.CityShuttleWestland);
  if(node)module.exports=api;
  if(root)root.CityShuttleMountainVillage=api;
})(typeof window!=="undefined"?window:globalThis,function(Westland){
  "use strict";
  var ID="qing-cape-terraces",NAME="青岬山谷 · 石坎村",X=-2982,Z=-1269;
  var YAW=Math.atan2(.61,.79),C=Math.cos(YAW),S=Math.sin(YAW);
  var BANK=[.406,.376,.319],MORTAR=[.505,.488,.424],LIME=[.719,.696,.568],WOOD=[.479,.324,.203],IRON=[.291,.343,.320];
  var STONE={material:23,detail:1,wx:.62,wy:.27},PAVING={material:27,wx:.76,wy:.94};
  var SOIL={material:7,wx:.74,wy:1.21},TIMBER={material:26,wx:.52,wy:.401},METAL={material:21},LEAF={material:4,detail:6,solid:false};
  var LEVELS=[
    {id:"rice",inlet:0,outlet:7.0,left:-15.9,right:16.4,y:8.83,tint:[.369,.387,.247]},
    {id:"tea",inlet:7.0,outlet:13.9,left:-16.6,right:16.2,y:10.01,tint:[.401,.345,.228]},
    {id:"greens",inlet:13.9,outlet:21.0,left:-16.0,right:15.6,y:11.76,tint:[.412,.327,.202]},
    {id:"beans",inlet:21.0,outlet:28.0,left:-15.6,right:16.2,y:13.74,tint:[.399,.319,.208]},
    {id:"houses",inlet:28.0,outlet:35.0,left:-16.2,right:16.1,y:16.04,tint:[.488,.451,.343]},
    {id:"apiary",inlet:35.0,outlet:41.3,left:-14.8,right:15.3,y:18.39,tint:[.413,.436,.285]}
  ];
  var ASCENT=[[-4.60,7.21,-14.55],[-9.90,7.45,-7.85],[-15.57,7.77,-3.30],[-18.22,7.89,-2.30],[-18.22,8.83,3.60],[-18.11,10.01,10.35],
    [-18.03,11.76,17.54],[-17.93,13.74,24.58],[-18.03,16.04,29.95],[-17.23,18.39,37.22],[-13.63,18.39,37.22]];
  var BOUNDS=[-3027,-2948,-1314,-1240];

  // u follows the contour. v points upslope. Rooms and terraces use the same transform as the footpath.
  function at(u,y,v){return [X+u*C-v*S,y,Z-u*S-v*C];}
  function local(x,z){return [(x-X)*C-(z-Z)*S,-(x-X)*S-(z-Z)*C];}
  function extent(b,id,u0,u1,v0,v1,y0,y1,tint,finish){
    b.part(id,...at((u0+u1)*.5,(y0+y1)*.5,(v0+v1)*.5),u1-u0,y1-y0,v1-v0,tint,Object.assign({yaw:YAW},finish));
  }
  function part(b,id,u,y,v,w,h,d,tint,finish){b.part(id,...at(u,y,v),w,h,d,tint,Object.assign({yaw:YAW},finish));}
  function beam(b,id,a,c,width,tint,finish){b.beam(id,at(...a),at(...c),width,tint,finish);}
  function floorAt(u,v){var p=at(u,0,v);return Westland.heightAt(p[0],p[2]);}
  function stonePath(b,id,line,width){
    var edges=line.map(function(p,i){
      var a=line[Math.max(0,i-1)],c=line[Math.min(i+1,line.length-1)],dx=c[0]-a[0],dz=c[2]-a[2],scale=width*.5/Math.hypot(dx,dz);
      return [[p[0]-dz*scale,p[1],p[2]+dx*scale],[p[0]+dz*scale,p[1],p[2]-dx*scale]];
    });
    for(var i=1;i<edges.length;i++){
      var [a,b0]=edges[i-1],[c,d]=edges[i];
      b.triangle(id+"-left-"+i,[a,c,b0],MORTAR,PAVING);
      b.triangle(id+"-right-"+i,[b0,c,d],MORTAR,PAVING);
      for(var side of [0,1]){
        var p=edges[i-1][side],q=edges[i][side];
        var foot=p.slice(),next=q.slice();
        foot[1]=Math.min(p[1]-.09,Westland.heightAt(p[0],p[2])-.18);
        next[1]=Math.min(q[1]-.09,Westland.heightAt(q[0],q[2])-.18);
        b.triangle(id+"-retaining-a-"+i+"-"+side,[p,foot,q],BANK,STONE);
        b.triangle(id+"-retaining-b-"+i+"-"+side,[q,foot,next],BANK,STONE);
      }
    }
  }

  function terrace(b,level){
    var {id,inlet,outlet,left,right,y,tint}=level;
    var bedBottom=Math.min(floorAt(left,inlet),floorAt(right,inlet),floorAt(0,inlet))-.35;
    extent(b,id+"-earth-fill",left,right,inlet,outlet,bedBottom,y,tint,SOIL);
    var span=right-left;
    for(var course=0;course<Math.ceil((y-bedBottom)/.39);course++){
      var h0=y-(course+1)*.39,h1=h0+.373;
      var seam=course%2?.86:0;
      for(var block=0;block<Math.ceil((span+seam)/2.05);block++){
        var u0=Math.max(left,left+block*2.05-seam)+.008,u1=Math.min(right,left+(block+1)*2.05-seam)-.013;
        if(h1<=floorAt((u0+u1)/2,inlet)-.12||u1-u0<.04)continue;
        var shade=.88+(Math.sin(block*5.62+course*2.41)+1)*.135;
        extent(b,id+"-dry-stone-"+course+"-"+block,u0,u1,inlet-.11,inlet+.11,h0,h1,
          BANK.map(function(v){return shade*v;}),STONE);
      }
    }
    if(id!=="houses"&&id!=="apiary"){
      extent(b,id+"-lip",left+.13,right-.14,inlet+.05,inlet+.34,y,y+.117,MORTAR,PAVING);
      part(b,id+"-culvert",right-1.04,y-.22,inlet-.138,.213,.193,.065,[.154,.184,.152],METAL);
    }
  }
  function fields(b){
    var rice=LEVELS[0],tea=LEVELS[1],greens=LEVELS[2],beans=LEVELS[3];
    extent(b,"fed-rice-water",-14.45,11.26,.85,6.18,rice.y-.001,rice.y+.082,[.263,.387,.241],{material:3,solid:false});
    extent(b,"rice-bund-side",11.24,11.73,.77,6.39,rice.y,rice.y+.161,[.412,.388,.263],SOIL);
    for(var row=0;row<5;row++)for(var i=0;i<13;i++){
      var u=-13.5+i*1.84+(row%2)*.17,v=1.19+row*1.075,y=rice.y+.025,id="rice-shoot-"+row+"-"+i;
      for(var j=0;j<3;j++){
        var sway=(j-1)*.155,h=.43+(1+Math.sin(i*1.86+row*.7+j))*.10;
        b.triangle(id+"-"+j,[at(u-.028,y,v),at(u+.026,y,v+.066),at(u+sway,y+h,v+.21- j*.126)],
          j===1?[.394,.492,.229]:[.289,.408,.196],LEAF);
      }
    }
    for(var row=0;row<3;row++){
      var v=8.15+row*1.77;
      extent(b,"tea-raised-row-"+row,-13.98,12.92,v-.57,v+.57,tea.y,tea.y+.084,[.427,.357,.231],SOIL);
      for(var i=0;i<15;i++)b.ball("tea-bush-"+row+"-"+i,...at(-13.05+i*1.802,tea.y+.371,v+.087*Math.sin(i*2.4)),
        .77+(i%2)*.12,.385+(i%3)*.041,.56,[.185+row*.027,.332+i%4*.018,.172],Object.assign({yaw:YAW},LEAF));
    }
    for(var row=0;row<4;row++){
      var v=15.04+row*1.42;
      extent(b,"greens-bed-"+row,-13.6,12.55,v-.46,v+.46,greens.y,greens.y+.111,[.452,.348,.231],SOIL);
      for(var i=0;i<13;i++){
        var u=-12.87+i*1.98+(row%2)*.25;
        b.ball("greens-rosette-"+row+"-"+i,...at(u,greens.y+.209,v),.37,.139,.318,[.275,.433,.231],LEAF);
        b.ball("greens-heart-"+row+"-"+i,...at(u,greens.y+.278,v),.163,.133,.171,[.437,.514,.242],LEAF);
      }
    }
    for(var row=0;row<2;row++){
      var v=22.55+row*2.6,y=beans.y;
      for(var i=0;i<7;i++){
        var u=-12.85+i*3.71;
        beam(b,"bean-cane-"+row+"-"+i,[u,y,v-.38],[u,y+1.36,v+.16],.055,[.533,.451,.289],TIMBER);
        b.ball("bean-leaves-"+row+"-"+i,...at(u+.27,y+.87,v-.04),.73,.54,.39,[.244,.390,.207],LEAF);
      }
      beam(b,"bean-row-crosspiece-"+row,[-13.17,y+1.23,v+.14],[9.89,y+1.23,v+.14],.046,[.553,.455,.284],TIMBER);
    }
  }
  function farmhouse(b,id,u,v,w,d,tint,roof){
    var y=LEVELS[4].y,left=u-w/2,right=u+w/2,front=v-d/2,back=v+d/2,eave=y+2.84,apex=y+4.14;
    extent(b,id+"-footing",left-.18,right+.18,front-.27,back+.11,y,y+.143,MORTAR,STONE);
    extent(b,id+"-rear",left,right,back-.22,back,y+.14,eave,tint,STONE);
    extent(b,id+"-west",left,left+.23,front,back,y+.14,eave,tint,STONE);
    extent(b,id+"-east",right-.23,right,front,back,y+.14,eave,tint,STONE);
    extent(b,id+"-door-west",left,u-.82,front,front+.26,y+.143,eave,tint,STONE);
    extent(b,id+"-front-east-support",right-.38,right,front,front+.26,y+.143,eave,tint,STONE);
    extent(b,id+"-window-low-wall",u+.81,right-.38,front,front+.26,y+.143,y+1.21,tint,STONE);
    extent(b,id+"-window-top-wall",u+.81,right-.38,front,front+.26,y+2.14,eave,tint,STONE);
    extent(b,id+"-door-lintel",u-.82,u+.81,front,front+.28,y+2.31,eave,WOOD,TIMBER);
    extent(b,id+"-open-door",u-.82,u-.726,front+.22,front+1.62,y+.151,y+2.25,WOOD,TIMBER);
    extent(b,id+"-stone-step",u-1.03,u+1.01,front-.61,front-.18,y,y+.082,MORTAR,STONE);
    extent(b,id+"-stone-sill",u+.74,right-.32,front-.145,front+.26,y+1.178,y+1.258,MORTAR,STONE);
    var windowWidth=right-u-1.19;
    part(b,id+"-casement",u+.81+windowWidth*.5,y+1.68,front+.10,windowWidth,.872,.059,[.349,.440,.393],{material:16,solid:false});
    for(var i=0;i<5;i++)part(b,id+"-window-lattice-"+i,u+.82+windowWidth*i/4.0,y+1.68,front+.071,.038,.88,.047,WOOD,TIMBER);
    for(var z of [front-.35,back+.34]){
      b.triangle(id+"-gable-"+z,[at(left,eave,z),at(right,eave,z),at(u,apex,z)],tint,STONE);
    }
    // Two pitches with distinct overhangs, rounded ridge and eave ties.
    var clay={material:22,wx:.281,wy:.223};
    for(var side of [-1,1]){
      var a=[u,apex+.085,front-.61],c=[u,apex+.085,back+.48];
      var p=[u+side*(w*.5+.48),eave-.052,front-.61],q=[u+side*(w*.5+.48),eave-.052,back+.48];
      b.triangle(id+"-roof-a-"+side,[at(...a),at(...p),at(...c)],roof,clay);
      b.triangle(id+"-roof-b-"+side,[at(...p),at(...q),at(...c)],roof,clay);
      beam(b,id+"-gutter-"+side,p,q,.141,IRON,METAL);
      beam(b,id+"-diagonal-ridge-rail-"+side,[u,apex-.024,front-.48],[p[0],p[1]-.062,front-.48],.087,WOOD,TIMBER);
    }
    beam(b,id+"-ridge-cap",[u,apex+.114,front-.68],[u,apex+.114,back+.57],.168,roof,clay);
    part(b,id+"-stoop-seat",left+.87,y+.462,front-.47,1.49,.118,.37,WOOD,TIMBER);
    for(var side of [-1,1])part(b,id+"-seat-foot-"+side,left+.87+side*.55,y+.22,front-.47,.117,.44,.269,MORTAR,STONE);
  }
  function apiary(b){
    var y=LEVELS[5].y,hives=[[-10.15,[.458,.605,.538]],[-7.63,[.607,.581,.317]],[-4.72,[.397,.519,.572]],
      [-1.84,[.655,.627,.474]],[1.1,[.513,.438,.314]]];
    for(var [i,[u,tint]] of hives.entries()){
      var v=39.63,id="apiary-hive-"+i;
      for(var side of [-1,1]){
        part(b,id+"-ant-cup-"+side,u+side*.38,y+.066,v,.23,.127,.69,[.374,.388,.343],METAL);
        part(b,id+"-trestle-"+side,u+side*.38,y+.282,v,.079,.408,.49,WOOD,TIMBER);
      }
      part(b,id+"-landing-board",u,y+.517,v-.105,1.14,.071,.96,WOOD,TIMBER);
      part(b,id+"-brood-box",u,y+.726,v,.964,.383,.722,tint,TIMBER);
      part(b,id+"-super",u,y+.989,v,.990,.136,.759,tint.map(function(c){return c*1.12;}),TIMBER);
      part(b,id+"-entrance-slot",u,y+.587,v-.366,.252,.031,.026,[.133,.152,.127],METAL);
      part(b,id+"-tin-roof",u,y+1.078,v,1.09,.066,.873,[.483,.503,.453],{material:22,wx:.11,wy:.11});
      part(b,id+"-roof-stone",u+.18,y+1.134,v-.035,.177,.069,.188,MORTAR,STONE);
    }
    part(b,"apiary-inspection-tray",-4.72,y+1.034,39.115,.687,.047,.390,[.581,.403,.229],{material:26,solid:false});
    part(b,"apiary-tray-pull",-4.72,y+1.038,38.908,.173,.043,.045,IRON,{material:21,solid:false});
    part(b,"apiary-tray-worktop",5.87,y+.976,39.32,2.66,.124,.922,WOOD,TIMBER);
    for(var side of [-1,1])part(b,"apiary-tray-trestle-"+side,5.87+side*1.07,y+.447,39.32,.103,.895,.716,WOOD,TIMBER);
    for(var i=0;i<4;i++){
      var v=39.11+i*.111;
      part(b,"apiary-spare-frame-"+i,6.23,y+1.206,v,.991,.338,.067,[.585,.379,.204],TIMBER);
      part(b,"apiary-spare-frame-grip-"+i,6.23,y+1.389,v,1.113,.048,.087,WOOD,TIMBER);
    }
    b.cylinder("apiary-enamel-pot",...at(5.02,y+1.133,39.09),.168,.206,.165,[.459,.509,.408],METAL);
    b.cylinder("apiary-enamel-pot-lid",...at(5.02,y+1.246,39.09),.185,.041,.187,[.541,.561,.460],METAL);
  }

  function create(trailJunction){
    var steps=ASCENT.map(function(p){return at(...p);});
    var route=[trailJunction].concat(steps);
    function walk(id,line,count,phase,extra){return Object.assign({id:ID+"-"+id,points:line,people:count,speed:1.02,
      corridor:.61,spread:.36,phase:phase,appendRoster:true},extra);}
    function passage(id,line){return {id:ID+"-"+id,site:"metro/"+ID,precise:true,
      points:line.map(function(p){return [p[0],p[1]+1.78,p[2]];})};}
    function spawn(id,title,p,yaw,pitch){var [x,y,z]=p;return {id:ID+"-"+id,name:NAME+" · "+title,x:x,y:y,z:z,yaw:yaw,pitch:pitch};}
    var courtyard=[at(-18.03,16.04,29.95),at(-11,16.04,29.95),at(13.6,16.04,29.95)];
    var apiaryWalk=steps.slice(-3).concat([at(-12.73,18.39,37.62),at(-4.72,18.39,37.69),at(-4.72,18.39,38.585)]);
    var walks=[walk("field-ascent",route.slice(0,-1),5,.48,{profiles:[19,11,7,21,20]}),
      walk("house-forecourt",courtyard,2,.51,{profiles:[20,4]}),walk("beekeeper",apiaryWalk,1,.58,
        {profiles:[18],appearance:{bag:false,top:[.632,.587,.438],bottom:[.338,.376,.317]},visit:{mode:"collect",seconds:5.5}})];
    var forecourtFlight=[at(-16.04,16.045,29.29),at(13.6,16.045,29.29)];
    var passages=[passage("field-ascent",route),passage("house-forecourt",forecourtFlight)];
    var spawns=[spawn("overlook","层层梯田",at(24.5,44.7,-34.2),-.99,-.446),
      spawn("footpath","山脚石径",at(-18.22,9.67,-2.30),-YAW,-.085),
      spawn("houses","白墙瓦农舍",at(-9.5,17.82,29.95),-YAW,-.027),
      spawn("apiary","林缘蜂箱",at(-1.83,20.17,36.48),-1.36,-.19)];
    function author(b){b.site(ID,NAME,0,0,"六级石坎接上现有沿溪上山步道，农舍庭院后方有杉木蜂箱、整备桌和蜂场访客路线。",function(b){
      LEVELS.forEach(function(level){terrace(b,level);});
      stonePath(b,"ascending-stone-path",route,2.73);
      extent(b,"forecourt-path",-16.35,14.3,28.85,31.07,15.92,16.045,MORTAR,PAVING);
      stonePath(b,"forecourt-landing-slope",[at(-18.05,15.58,28.85),at(-18.05,16.045,29.95)],3.66);
      extent(b,"forecourt-landing",-19.88,-16.22,29.95,31.05,15.92,16.045,MORTAR,PAVING);
      fields(b);
      for(var i=0;i<10;i++){
        var v=24.50+i*.35,y=13.74+(i+1)*.23;
        extent(b,"short-stone-stair-"+i,13.15,15.57,v,v+.352,13.68,y,MORTAR,STONE);
      }
      farmhouse(b,"plaster-house",-8.77,33.14,7.98,3.68,LIME,[.325,.377,.350]);
      farmhouse(b,"mud-brick-house",5.91,33.06,8.93,3.60,[.652,.573,.441],[.415,.351,.283]);
      apiary(b);
      for(var i=0;i<7;i++){
        var u=3.05+i*1.47,y=18.39;
        part(b,"apiary-back-fence-post-"+i,u,y+.523,40.93,.113,1.046,.128,WOOD,TIMBER);
      }
      for(var y of [18.79,19.24])beam(b,"apiary-backing-rail-"+y,[2.85,y,40.89],[12.1,y,40.89],.087,WOOD,TIMBER);
    },{kind:"mountain-village",bounds:BOUNDS});}
    function occupied(x,z){var [u,v]=local(x,z);return (u>=-22.1&&u<=20.3&&v>=-17.1&&v<=46.2)||Westland.distanceToLine(x,z,route)<4.6;}
    return {district:{id:ID,name:NAME,bounds:BOUNDS},walks:walks,passages:passages,spawns:spawns,author:author,occupied:occupied};
  }
  return Object.freeze({ID:ID,LEVELS:LEVELS,YAW:YAW,at:at,create:create});
});
