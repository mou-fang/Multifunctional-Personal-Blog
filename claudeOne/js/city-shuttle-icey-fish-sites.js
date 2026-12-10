/* The service window and both tables use the existing return arcade and its main walk. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleIceyFishSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var ID="icey-stone-pot-fish",Y=.427,FRONT=-1017.31;
  var SHOP=Object.freeze({id:ID+"-window",x:-589.96,z:FRONT,y:Y,reach:1.82,
    zone:Object.freeze({x:-589.96,y:1.64,z:FRONT-.53})});
  var COOK=Object.freeze({id:ID+"-cook",name:"阮汐",x:SHOP.x-.98,y:Y,z:FRONT+.70,yaw:Math.PI});
  var STOVE=Object.freeze({x:SHOP.x+.51,y:1.155,z:FRONT+.69});
  var PASS=Object.freeze({x:SHOP.x-.21,y:1.148,z:FRONT-.07});
  var SPAWN=Object.freeze({id:ID,name:"艾希城 · 石锅鱼档",x:SHOP.x-.60,y:Y,z:FRONT-2.00,yaw:Math.PI,pitch:-.04});
  function table(short,name,letter,x,z){
    return Object.freeze({id:ID+"-"+short,name:name,letter:letter,x:x,z:z,y:1.115,
      zone:Object.freeze({x:x+.12,y:1.44,z:z-.36}),
      actor:Object.freeze({x:x+(short==="ticket"?1.73:-1.74),y:Y,z:z+.68}),
      seated:Object.freeze({x:x+(short==="ticket"?-.56:.57),y:Y,z:z+.48})});
  }
  var TABLES=Object.freeze([table("ticket","唐师傅","03",-578.34,-1017.52),
    table("arrow","路棠","30",-553.29,-1017.71)]);
  var INK=[.033,.060,.095],TILE=[.225,.344,.52],SLATE=[.18,.29,.44],COBALT=[.167,.39,.727];
  var COLD=[.33,.67,.995],BONE=[.80,.889,.995],WHITE=[.904,.954,1],STEEL=[.54,.70,.877];
  var METAL={material:21},STONE={material:24,wx:.16,wy:.16},GLASS={material:16,solid:false};
  var MARK={material:21,solid:false},LAMP={material:6,emission:1.07,solid:false};
  var BLOCK={material:22,wx:.29,wy:.15};

  function sign(b,id,text,x,y,z,w,size){
    b.part(id+"-back",x,y,z,w,.54,.09,INK,METAL);
    b.part(id+"-rule",x,y-.205,z-.055,w-.072,.026,.026,COLD,LAMP);
    b.text(id+"-text",text,x,y+.017,z-.106,BONE,size,{yaw:Math.PI});
  }
  function worktop(b,id,x,y,z,w,d){
    b.part(id+"-shell",x,y-.34,z,w-.10,.596,d-.08,TILE,STONE);
    b.part(id+"-worktop",x,y-.04,z,w,.080,d,INK,STONE);
    b.part(id+"-front-skirt",x,y-.135,z-d/2+.022,w-.035,.103,.048,STEEL,METAL);
    for(var i=0;i<Math.floor(w/.44);i++){
      var u=x+(i-(Math.floor(w/.44)-1)/2)*.45;
      b.part(id+"-tile-joint-"+i,u,y-.377,z-d/2+.043,.019,.423,.036,COBALT,MARK);
    }
  }
  function windowSite(b){
    b.site(SHOP.id,"石锅鱼档 · 逆向叫号窗",SHOP.x,SHOP.z,
      "蓝白瓷砖、排烟罩、可见灶台与叫号牌构成实际营业窗口。",function(b){
        sign(b,"shop-header","STONE POT FISH",-.06,2.91,-.22,8.54,.32);
        b.part("front-sign-side",3.44,2.35,-.04,1.64,.39,.19,COBALT,METAL);
        b.text("pickup-window-lettering","PICKUP",3.44,2.35,-.162,WHITE,.185,{yaw:Math.PI});
        worktop(b,"handover",-.15,PASS.y,-.034,2.98,.69);
        worktop(b,"range",.39,STOVE.y,.90,2.12,.61);
        worktop(b,"rinse",2.22,1.06,1.60,1.39,.64);
        b.part("range-ring",.51,STOVE.y-.006,.69,.546,.04,.498,INK,{...MARK,shape:2});
        b.part("range-pilot-light",.49,1.094,.59,.131,.025,.033,COLD,LAMP);
        b.part("wash-sink-recess",2.15,1.068,1.59,.88,.027,.457,INK,MARK);
        b.beam("faucet-base",[2.30,1.06,1.82],[2.30,1.33,1.82],.063,STEEL);
        b.beam("faucet-spout",[2.30,1.33,1.82],[2.21,1.32,1.66],.044,STEEL);
        b.part("back-splash",.2,1.50,2.83,6.71,1.04,.065,BONE,STONE);
        b.part("shelf",.31,2.15,2.68,5.76,.091,.31,SLATE,METAL);
        for(var i=0;i<7;i++){
          var x=.31+(i-3)*.63;
          b.cylinder("porcelain-bowl-"+i,x,2.251,2.64,.193,.102,.166,i%2?WHITE:STEEL,MARK);
          b.cylinder("bowl-rim-"+i,x,2.302,2.64,.201,.022,.175,WHITE,MARK);
        }
        b.part("hood-back",.49,2.46,1.13,2.31,.135,.977,SLATE,METAL);
        b.part("hood-skirt",.49,2.355,.755,2.268,.173,.228,STEEL,METAL);
        b.part("hood-light",.49,2.257,.88,1.71,.043,.137,WHITE,LAMP);
        b.part("hood-duct",1.12,3.041,1.42,.42,1.24,.40,COBALT,METAL);
        for(var i=0;i<14;i++)b.part("hood-rib-"+i,.49+(i-6.5)*.139,2.342,.626,.048,.066,.043,INK,MARK);
        for(var side of [-1,1]){
          b.part("window-pier-"+side,side*1.75,1.75,.052,.145,2.65,.20,STEEL,METAL);
          b.part("side-glazing-"+side,side*3.35,1.68,.22,2.40,1.99,.041,BONE,GLASS);
          b.part("window-jamb-"+side,side*4.48,1.68,.19,.115,2.31,.125,COBALT,METAL);
          b.part("side-skirt-"+side,side*3.36,.824,.22,2.38,.638,.102,TILE,STONE);
        }
        b.part("menu-backing",-3.69,1.39,-.11,1.35,1.394,.169,INK,METAL);
        b.text("menu-item","FISH", -3.69,1.775,-.24,WHITE,.177,{yaw:Math.PI});
        b.text("menu-number","03", -3.69,1.418,-.24,COLD,.214,{yaw:Math.PI});
        b.text("menu-fee","30?", -3.69,1.105,-.24,BONE,.133,{yaw:Math.PI});
        for(var i=0;i<4;i++){
          b.part("floor-arrow-baseline-"+i,-.66+i*.42,Y+.012,-1.1,.34,.012,.052,COBALT,MARK);
        }
        b.beam("floor-arrow-l",[.76,Y+.017,-1.29],[1.00,Y+.017,-1.10],.044,COLD,MARK);
        b.beam("floor-arrow-r",[.76,Y+.017,-.91],[1.00,Y+.017,-1.10],.044,COLD,MARK);
        b.light("inside-counter",-.2,2.73,.38,COLD,11,{emission:.74});
      },{kind:"exhibit"});
  }
  function diningSite(b,table,index){
    b.site(table.id,table.name+"的 "+table.letter+" 号桌",table.x,table.z,
      index===0?"写着实际桌号的堂食桌与靠墙木座。":"面对反向箭头的拍锅气桌，桌面留着拍照定位线。",function(b){
        b.part("table-top",0,table.y-.046,0,1.59,.092,.68,index===0?BONE:SLATE,STONE);
        b.part("table-underframe",0,.943,0,1.47,.127,.570,COBALT,METAL);
        for(var x of [-.61,.61]){
          b.part("trapezoid-foot-"+x,x,.528,.019,.30,.203,.49,INK,BLOCK);
          for(var side of [-1,1]){
            b.beam("leg-"+x+"-"+side,[x+Math.sign(x)*.10,.590,side*.216],[x,.911,side*.148],.081,SLATE);
          }
        }
        b.part("seat-foot",table.seated.x-table.x,.483,.61,.53,.111,.47,INK,METAL);
        b.part("seat-post",table.seated.x-table.x,.687,.61,.119,.322,.112,SLATE,METAL);
        b.part("seat-pad",table.seated.x-table.x,.881,.61,.56,.096,.509,COBALT,METAL);
        b.part("seat-back",table.seated.x-table.x,1.09,.817,.55,.365,.091,SLATE,METAL);
        b.part("ticket-card",.59,1.30,.182,.239,.345,.054,INK,METAL);
        b.text("table-number",table.letter,.59,1.32,.073,WHITE,.101,{yaw:Math.PI});
        b.part("pad",0,table.y+.007,0,.655,.013,.550,COBALT,MARK);
        for(var side of [-1,1]){
          b.part("pad-edge-"+side,side*.296,table.y+.014,0,.019,.012,.482,STEEL,MARK);
          if(index===1)for(var tip of [-1,1]){
            b.part("viewfinder-"+side+"-"+tip,side*.371,table.y+.016,tip*.355,.095,.014,.022,COLD,MARK);
          }
          b.cylinder("cup-"+side,side*.545,table.y+.055,-.138,.054,.097,.058,WHITE,MARK);
          b.cylinder("cup-inlay-"+side,side*.545,table.y+.107,-.138,.050,.014,.052,SLATE,MARK);
        }
      },{kind:"exhibit"});
  }
  function author(b){
    windowSite(b);
    TABLES.forEach(function(table,i){diningSite(b,table,i);});
  }
  return Object.freeze({ID:ID,Y:Y,SHOP:SHOP,COOK:COOK,STOVE:STOVE,PASS:PASS,SPAWN:SPAWN,TABLES:TABLES,author:author});
});
