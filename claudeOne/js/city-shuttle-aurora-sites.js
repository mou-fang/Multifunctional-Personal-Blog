/* A low riverside railing and photo pullouts along the existing south-bank greenway. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleAuroraSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var ID="river-aurora-lookout",NAME="滨江南岸 · 候潮栏台",X=308,Y=.37,Z=1046.85;
  function path(points){return points.map(function(p){return [p[0],Y,p[1]];});}
  var site=Object.freeze({id:ID,name:NAME,x:X,y:Y,z:Z,viewYaw:Math.PI,people:[
    {name:"麦青",role:"host",profile:20,delay:.42,route:path([[313.3,1052.0],[310.6,1051],[308,1047.05]])},
    {name:"朱玫",role:"photo",profile:19,delay:1.2,orientation:"landscape",route:path([[288,1051.4],[293.1,1050.35],[294.6,1046.55]])},
    {name:"阿厚",role:"look",profile:15,delay:2.6,route:path([[292.1,1052.4],[298.8,1050.75],[299.8,1046.8]])},
    {name:"严岸",role:"camera",profile:9,delay:3.8,route:path([[323.0,1052.2],[316.2,1050.8],[315.2,1046.7]])},
    {name:"陈望",role:"photo",profile:17,delay:2,orientation:"portrait",route:path([[326.2,1051.0],[323.5,1050.1],[323.25,1046.85]])}
  ]});
  var spawn=Object.freeze({id:ID,name:NAME,x:309.45,y:Y,z:1051.6,yaw:0,pitch:.235});
  var laybySpawn=Object.freeze({id:"aurora-river-layby",name:"滨江生活街 · 观景临停位",
    x:303.1,y:.41,z:1080.67,yaw:-2.4,pitch:-.055});
  var steel=[.232,.296,.305],cap=[.472,.435,.344],stone=[.408,.442,.422],paint=[.619,.577,.442];

  function railSection(b,from,to,index){
    var z=-2.30;
    b.part("curb-"+index,(from+to)*.5,.452,z,to-from,.162,.237,stone,{material:24,wx:1.04,wy:.14});
    b.beam("brass-cap-"+index,[from,1.390,z],[to,1.390,z],.052,cap,{material:27});
    b.beam("mid-rail-"+index,[from,.883,z],[to,.883,z],.038,steel,{material:21});
    var bays=Math.ceil((to-from)/.242);
    for(var i=0;i<=bays;i++){
      if(i===0&&index)continue;
      var x=from+(to-from)*i/bays,post=i===0||i===bays||i===Math.round(bays/2);
      b.beam("picket-"+index+"-"+i,[x,.535,z],[x,1.368,z],post?.058:.022,steel,
        {material:21,solid:post});
      if(post)b.part("baseplate-"+index+"-"+i,x,.555,z,.177,.034,.159,steel,{material:21});
    }
  }
  function lamp(b,x,z,index){
    b.part("lamp-base-"+index,x,.425,z,.172,.11,.162,stone,{material:24});
    b.part("lamp-body-"+index,x,.662,z,.11,.402,.105,steel,{material:21});
    b.part("lamp-cap-"+index,x,.881,z,.162,.066,.149,steel,{material:21});
    b.part("lamp-window-"+index,x,.814,z+.057,.073,.057,.02,[.85,.741,.531],
      {material:6,emission:.9,detail:4,solid:false});
    b.part("path-light-"+index,x,.789,z+.071,.047,.031,.028,[.89,.747,.496],
      {material:6,emission:1.32,parameter:5,solid:false});
  }
  function bench(b,x){
    var z=-.48;
    for(var side of [-1,1]){
      var leg=x+side*.73;
      b.part("seat-foot-"+side,leg,.561,z,.086,.382,.37,steel,{material:21});
      b.beam("back-post-"+side,[leg,.77,z-.19],[leg,1.16,z-.248],.055,steel,{material:21});
    }
    for(var i=0;i<4;i++){
      b.part("slat-"+i,x,.803,z-.151+i*.103,1.81,.045,.091,cap,{material:26});
      b.part("back-slat-"+i,x,.941+i*.058,z-.245,1.81,.049,.042,cap,{material:26});
    }
  }
  function author(b){
    b.site(ID,NAME,X,Z,"沿南岸绿道走到栏台，望过江面看夜空。主路背后保留连续通行空间。",function(){
      for(var i=0;i<6;i++)railSection(b,-19.8+i*6.16,-19.8+(i+1)*6.16,i);
      [-17.2,-8.7,.4,8.5,16.4].forEach(function(x,index){lamp(b,x,-1.63,index);});
      bench(b,-12.25);
      var signX=3.5,signZ=-1.04;
      for(var direction of [-1,1]){
        b.beam("name-post-"+direction,[signX+direction*.56,.37,signZ],
          [signX+direction*.56,1.41,signZ],.055,steel,{material:21});
      }
      var index=Alley.SIGNS.findIndex(function(entry){return entry[0]==="候潮欄台";});
      Alley.chineseSign(b,"lookout-name",signX,1.365,signZ,1.40,.419,0,index,steel,true);
      for(var mark of [-13.2,-8.25,-4.9,0,7.2,15.25]){
        for(var side of [-1,1]){
          b.part("inlaid-view-mark-"+mark+"-"+side,mark+side*.27,.374,-.545,.041,.009,.32,paint,
            {material:24,solid:false});
        }
      }
    });
  }
  return Object.freeze({SITE:site,SPAWNS:Object.freeze([spawn,laybySpawn]),POLE:Object.freeze([0,-1]),author:author});
});
