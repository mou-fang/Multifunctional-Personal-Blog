/* Short trips from the sidewalk to measured displays in the existing building plinths. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleStreetVisits=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var WINDOWS=[
    {id:"east-river-blocks",title:"金融城東岸 · 門廳指引",label:"對照樓層與手機",at:[-853.4329,.350,-566.988],person:13,wear:{role:"office",kit:0},item:"phone"},
    {id:"financial-south-blocks",title:"金融城南巷 · 金鏈貓尾通勤",label:"參會人正核對門廳地址",at:[-1702.3250,.389,-564.988],person:16,wear:{role:"office",kit:4,cat:true,chains:4},item:"phone"},
    {id:"west-river-blocks",title:"西岸臨江 · 服務處",label:"看濱江散步路線",at:[-1714.4627,.350,502.012],person:5,wear:{role:"river",kit:0},item:"paper"},
    {id:"north-courts",title:"北城槐蔭 · 街坊告示",label:"核對服務時間",at:[936.5442,.350,-1600.988],person:15,wear:{role:"civic",kit:0},item:"paper"},
    {id:"port-mixed",title:"東港後街 · 工料清單",label:"核對工料與工單",at:[2421.9244,.350,-2030.988],person:6,wear:{role:"port",kit:0},item:"paper"},
    {id:"oldtown-courts",title:"騎樓南院 · 雜貨橱窗",label:"在街坊雜貨窗前對照單子",at:[-500.3939,.350,2221.012],person:2,wear:{role:"market",kit:0},item:"paper"},
    {id:"oldtown-east-courts",title:"東榆里 · 雜貨窗下",label:"看窗格與提菜的人",at:[-139.4635,.350,2220.012],person:7,wear:{role:"market",kit:1},item:"paper"},
    {id:"oldtown-midrise",title:"老城夾街 · 雜貨與街坊",label:"站到窗前看貨",at:[-135.7004,.350,1496.012],person:22,wear:{role:"market",kit:4},item:"paper"}
  ].map(function(site){return Object.assign(site,{display:"metro/"+site.id+"/parcel-0-0-0-frontage-1-pier-west-display-glass"});});
  var WALKS=WINDOWS.map(function(site,i){
    var [x,y,z]=site.at;
    // Walk on the outer half of the sidewalk and step in beside the wall to pause.
    return {id:site.id+"-window-visitor",points:[[x+6.8,y,z+1.97],[x,y,z+1.97],[x,y,z+.93]],
      speed:[.98,1.06,1.03,1.01,1.08,.94,.88,.98][i],people:1,phase:.39,spread:0,corridor:.45,laneOffset:0,
      profiles:[site.person],wardrobe:site.wear,visit:{mode:"browse",seconds:6.8+(i%3)*.6,window:site}};
  });
  var SPAWNS=WINDOWS.map(function(site){
    var [x,y,z]=site.at,dx=-2.65,dz=2.58;
    return {id:site.id+"-window",name:site.title,x:x+dx,y:y+1.51,z:z+dz,yaw:Math.atan2(-dx,dz-1.47),pitch:.045};
  });
  return Object.freeze({WINDOWS:Object.freeze(WINDOWS),WALKS:Object.freeze(WALKS),SPAWNS:Object.freeze(SPAWNS)});
});
