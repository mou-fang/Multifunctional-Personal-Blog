/* Live, non-colliding objects for the parcel register and the Mist Bell trials.
 * All vertices use the same transforms as the city's articulated actors. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-arena"):root.CityShuttleArena);
  if(node)module.exports=api;
  if(root)root.CityShuttleArenaProps=api;
})(typeof window!=="undefined"?window:globalThis,function(Arena){
  "use strict";
  var metal={material:21,solid:false},glass={material:16,solid:false},lit={material:6,emission:.85,solid:false};
  var ink=[.07,.11,.16],honey=[.97,.62,.14],gold=[1,.83,.36],bronze=[.63,.29,.075],
    ivory=[.95,.90,.70],cyan=[.22,.96,.86],blue=[.18,.50,1],berry=[.88,.18,.19];
  var TAU=Math.PI*2;
  function norm(v){var n=Math.max(.00001,Math.hypot(...v));return v.map(function(k){return k/n;});}
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function circle(x,y,z,r,n){
    return Array.from({length:n},function(_,i){var a=TAU*i/n;return [x+r*Math.cos(a),y,z+r*Math.sin(a)];});
  }
  function parcel(b,s,rest,d,time){
    var brass=s.type==="plunger",tone=rest?cyan:brass?gold:blue;
    var y=.31+Math.sin(time*2.9+s.x)*.046;
    b.site("parcel-"+s.id,rest?"搋子驿站":s.name,s.x,s.z,s.note,function(){
      b.atElevation(s.y,function(){
        if(d>24){
          b.ball("pin",0,.98,0,.15,.31,.15,tone,lit);
          b.cylinder("foot",0,.058,0,.32,.09,.32,tone,lit);
          return;
        }
        if(rest){
          b.cylinder("stove",0,.072,0,.37,.144,.37,ink,metal);
          b.cylinder("pit",0,.164,0,.29,.055,.29,bronze,metal);
          b.beam("shaft",[0,.14,0],[0,1.15,0],.073,honey,metal);
          b.ball("cup",0,1.18,0,.19,.16,.19,bronze,metal);
          b.cylinder("lip",0,1.30,0,.257,.071,.257,honey,metal);
          b.cylinder("mirror",0,1.341,0,.211,.024,.211,cyan,lit);
          for(var i=0;i<13;i++){
            var v=time*1.85+i*.68,r=.21-i*.008;
            b.ball("coal-"+i,Math.sin(v)*r,.22+i*.078,Math.cos(v)*r,.055,.073,.055,i%3?honey:cyan,lit);
          }
        }else if(brass){
          b.ball("cup",0,y+.059,0,.193,.155,.193,honey,metal);
          b.cylinder("lip",0,y-.025,0,.255,.066,.255,bronze,metal);
          b.cylinder("brim",0,y+.004,0,.263,.022,.263,gold,lit);
          b.cylinder("handle",0,y+.54,0,.039,.76,.039,honey,metal);
          b.cylinder("cuff",0,y+.242,0,.073,.103,.073,bronze,metal);
          b.ball("finial",0,y+.93,0,.075,.076,.075,gold,lit);
        }else{
          var yaw=time*.87+s.x;
          function point(p,q,r){return [p*Math.cos(yaw)+r*Math.sin(yaw),y+q,-p*Math.sin(yaw)+r*Math.cos(yaw)];}
          b.part("board",...point(0,.42,0),.82,.36,.12,ink,{...metal,yaw:yaw});
          b.part("bus",...point(0,.218,0),.63,.062,.062,honey,{...metal,yaw:yaw});
          b.part("backplate",...point(0,.414,-.071),.70,.232,.018,blue,{...lit,yaw:yaw,emission:.28});
          for(var j=-1;j<=1;j++){
            var x=.259*j;
            b.ball("cooler-"+j,...point(x,.425,.065),.122,.122,.037,blue,{...lit,yaw:yaw});
            b.ball("rotor-"+j,...point(x,.425,.075),.106,.106,.035,ink,{...metal,yaw:yaw});
            if(d<12)for(var k=0;k<4;k++){
              var a=time*3+k*TAU/4;
              b.beam("blade-"+j+"-"+k,point(x,.425,.11),point(x+.089*Math.cos(a),.425+.089*Math.sin(a),.11),
                .018,cyan,metal);
            }
          }
          b.part("strip",...point(0,.615,0),.75,.035,.13,cyan,{...lit,yaw:yaw});
        }
        b.ring("seat",circle(0,.037,0,.424,12),.021,tone,lit);
        var h=1.62+.073*Math.sin(2*time);
        b.beam("arrow-left",[-.113,h,0],[0,h-.108,0],.039,tone,lit);
        b.beam("arrow-right",[.113,h,0],[0,h-.108,0],.039,tone,lit);
        b.beam("arrow-back",[0,h,-.112],[0,h-.108,0],.039,tone,lit);
        b.beam("arrow-front",[0,h,.112],[0,h-.108,0],.039,tone,lit);
      });
    });
  }
  function city(b,shelf,camera,time){
    shelf.eachVisible(camera,function(s,rest,d){parcel(b,s,rest,d,time);});
  }
  function relic(b,pose,space,actor,time){
    var id=actor.relic,size=space.size;
    if(!id||id==="standard")return false;
    // The handle lives in the wrist frame. Neither the head nor the controls are HUD sprites.
    function frame(grip,edge){
      var side=norm(cross(edge,Math.abs(edge[2])>.9?[0,1,0]:[0,0,1]));
      var front=cross(side,edge);
      return function(x,y,z){
        var v=space.point(grip.map(function(n,i){return n+x*edge[i]+(y||0)*side[i]+(z||0)*front[i];}));
        v[1]=Math.max(.035,v[1]);return v;
      };
    }
    var p=frame(pose.wrists[1],pose.edge);
    function shaft(label,a,c,w,tint,material){b.beam(label,a,c,w*size,tint,material||metal);}
    function dot(name,pt,r,tint,material){b.ball(name,...pt,r*size,r*size,r*size,tint,material||metal);}
    if(id==="tuna"){
      // A filleted-poly tuna: perimeter rings are deliberately asymmetric in profile.
      var ice=[.44,.89,1],back=[.13,.37,.61];
      var sections=[[-.10,.044,.035],[.2,.079,.047],[.67,.243,.165],[1.11,.261,.19],[1.4,.136,.103],[1.51,.024,.017]];
      var last;
      sections.forEach(function(d,i){
        var v=Array.from({length:6},function(_,j){return p(d[0],d[1]*Math.cos(j*TAU/6),d[2]*Math.sin(j*TAU/6));});
        if(last)for(var j=0;j<6;j++){
          var k=(j+1)%6,c=j===5||j===0?back:j===2||j===3?ivory:ice;
          b.triangle("tuna-"+i+"-"+j+"a",[last[j],last[k],v[k]],c,glass);
          b.triangle("tuna-"+i+"-"+j+"b",[v[k],v[j],last[j]],c,glass);
        }
        last=v;
      });
      for(var f of [-1,1]){
        b.triangle("tail-"+f,[p(.02),p(-.39,.265*f),p(-.22,.02*f)],back,metal);
        b.triangle("fin-"+f,[p(1.02,0,.16*f),p(.64,-.12,.29*f),p(.77,.03,.14*f)],back,metal);
        dot("eye-"+f,p(1.29,.044,.15*f),.046,ivory);
        dot("pupil-"+f,p(1.30,.045,.181*f),.024,ink);
      }
      b.triangle("crest",[p(.51,.14),p(.66,.408),p(.96,.215)],ice,glass);
      shaft("frost",p(.08),p(.58),.044,ice,lit);
    }else if(id==="signal"){
      shaft("post",p(-.25),p(1.45),.083,[.42,.51,.49]);
      shaft("case",p(.75),p(1.49),.313,ink);
      for(var i=0;i<3;i++){
        var colour=[berry,honey,cyan][i],active=i===(Arena.red(time)?0:time%4.5<3.85?2:1);
        for(var f of [-1,1])dot("lamp-"+i+"-"+f,p(1.36-i*.245,0,.136*f),.108,
          active?colour:colour.map(function(c){return c*.21;}),active?lit:metal);
      }
      shaft("root-left",p(-.27),p(-.22,.17),.048,bronze);
      shaft("root-right",p(-.21),p(-.30,-.19),.052,bronze);
    }else if(id==="keys"){
      shaft("cord",p(-.27),p(.72),.077,berry);
      for(var row=-2;row<=2;row++){
        shaft("deck-"+row,p(.30,row*.097),p(1.46,row*.097),.121,ink);
        for(var col=0;col<10;col++){
          var pos=.379+.109*col;
          shaft("cap-"+row+"-"+col,p(pos,row*.097,.054),p(pos+.073,row*.097,.054),
            .069,col===0||col===8&&row===1?berry:row%2?cyan:ivory,row===2?lit:metal);
        }
      }
      shaft("led",p(.32,-.245),p(1.43,-.245),.034,blue,lit);
    }else if(id==="twins"){
      for(var hand of [0,1]){
        if(!hand&&pose.item)continue;
        var q=hand?p:frame(pose.wrists[0],norm([-.59,.66,.48]));
        shaft("brass-"+hand,q(-.16),q(.83),.067,honey);
        shaft("band-"+hand,q(.62),q(.74),.104,ink);
        dot("bell-"+hand,q(.84),.168,honey);
        var rim=Array.from({length:10},function(_,j){return q(.96,.223*Math.cos(j*TAU/10),.223*Math.sin(j*TAU/10));});
        b.ring("rim-"+hand,rim,.04,gold,lit);
      }
    }
    return true;
  }
  function contest(b,snapshot,origin){
    var ticket=snapshot.ticket;
    if(!ticket)return;
    b.site("ticket","雾钟抢章处",origin[0]+ticket.x,origin[2]+ticket.z,"钟响时站在圈内，双方都在时防住才算数。",function(){
      b.atElevation(origin[1],function(){
        var c=ticket.inside?cyan:gold;
        b.ring("rim",circle(0,.052,0,ticket.radius,32),.069,c,lit);
        var complete=Math.ceil(24*ticket.remaining/5.8);
        var ticks=circle(0,.064,0,ticket.radius-.16,24);
        for(var i=0;i<complete;i++)b.beam("time-"+i,ticks[i],ticks[(i+1)%24],.064,c,lit);
        // The diagonals and paper outline are a sealed municipal envelope.
        b.ring("paper",[[-.68,.047,-.39],[.68,.047,-.39],[.68,.047,.39],[-.68,.047,.39]],.047,c,lit);
        b.beam("left",[-.68,.047,-.39],[0,.047,.09],.044,c,lit);
        b.beam("right",[.68,.047,-.39],[0,.047,.09],.044,c,lit);
        b.cylinder("seal",0,.068,.09,.148,.036,.148,berry,metal);
        for(var f of [-1,1]){
          var mark=1.64*f,h=.82+Math.sin(snapshot.time*5)*.069;
          b.beam("pin-"+f,[mark-.16,h,0],[mark,h-.23,0],.062,c,lit);
          b.beam("pin2-"+f,[mark+.16,h,0],[mark,h-.23,0],.062,c,lit);
        }
      });
    });
  }
  function burst(b,e,i,age){
    var tint={parry:ivory,bluescreen:blue,splash:cyan,red:berry,suction:gold,signed:cyan,late:berry}[e.kind];
    if(!tint)return false;
    var f=Math.min(1,age/.54);
    if(f>=.99)return true;
    var r=e.kind==="bluescreen"?Math.min(4.75,.25+f*7):.2+f*1.12;
    var y=e.kind==="red"?1.98:e.kind==="bluescreen"?.21:e.y+.14*f;
    b.ring("receipt-"+i,circle(e.x,y,e.z,r,18),.025+.045*(1-f),tint,{...lit,emission:1-f});
    if(e.kind==="splash"||e.kind==="parry"||e.kind==="red"){
      for(var k=0;k<9;k++){
        var a=TAU*k/9+f,lift=e.kind==="red"?0:Math.sin(f*Math.PI)*(.58+(k%3)*.25);
        b.ball("drop-"+i+"-"+k,e.x+Math.sin(a)*r,y+lift,e.z+Math.cos(a)*r,.038,.099,.038,tint,lit);
      }
    }
    return true;
  }
  return Object.freeze({city:city,relic:relic,contest:contest,burst:burst});
});
