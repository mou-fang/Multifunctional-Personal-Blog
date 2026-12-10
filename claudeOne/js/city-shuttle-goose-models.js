/* The five birds share their anatomy, but keep individual plumage and gait. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleGooseModels=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var FEATHER={material:38,wx:.12,wy:.18},DOWN={material:38,wx:.061,wy:.086};
  var BILL=[.86,.425,.108],BILL_DARK=[.579,.237,.076],WEB=[.749,.342,.095],INK=[.044,.033,.024];
  var WHITE=[.891,.873,.809],GOSLING=[.646,.575,.392],METAL={material:21,wx:.10,wy:.15};
  var PAIL=[.328,.397,.291],RIM=[.56,.593,.486],LINING=[.241,.284,.224],RUST=[.338,.242,.156];
  var FEED_ID="flower-goose-crossing-feed",GRIP=.088,HANDLE_RADIUS=.179,HANDLE_RISE=.198,HANDLE_BASE=.228;
  var GRIP_Y=HANDLE_BASE+HANDLE_RISE*Math.sqrt(1-(GRIP/HANDLE_RADIUS)**2);

  function tint(c,f){return c.map(function(v){return Math.min(1,v*f);});}
  function clamp(x,lo,hi){return Math.min(hi,Math.max(lo,x));}
  function step(travel,speed,side){
    var stride=.47,stance=.64,lead=stride*stance*.5;
    var phase=(travel/stride+(side>0?.5:0))%1;
    var swing=clamp((phase-stance)/(1-stance),0,1);
    var z=phase<stance?lead-phase*stride:-lead+lead*2*swing*swing*(3-2*swing);
    return [z*Math.min(1,speed*2.9),Math.sin(swing*Math.PI)*.089*Math.min(1,speed*2.9)];
  }
  function goose(b,id,pose,options={}){
    var {scale=1,juvenile=false,travel=0,speed=0,honk=0,time=0,near=true}=options;
    var color=options.tint||(juvenile?GOSLING:WHITE),under=tint(color,.83),crown=tint(color,.89),pale=tint(color,1.09);
    var plumage=juvenile?DOWN:FEATHER,call=clamp(honk,0,1),moving=clamp(speed/.9,0,1),cycles=travel/(.47*scale);
    var roll=Math.sin(cycles*Math.PI*2)*.025*moving,breath=.0038*Math.sin(time*3.1);
    var bob=.014*moving*Math.cos(cycles*Math.PI*4)+breath,stretch=.059*call;
    var thrust=moving*(.016+.018*Math.cos(cycles*Math.PI*4-.7))+.052*call;
    var neckScale=juvenile?.78:1,turn=.023*Math.sin(time*1.83+(pose.x+pose.z)*.35)*(1-moving*.72);
    b.site(id,juvenile?"花城西路 · 幼鹅":"花城西路 · 家鹅",pose.x,pose.z,"鹅群随脚步摆动，叫声带动喙和长颈。",function(){
      var e=new Actors.Emitter(b,{y:pose.y,yaw:pose.yaw},"");
      function p(v){return v.map(function(n){return n*scale;});}
      function ball(label,centre,r,c,style){e.ball(label,p(centre),p(r),c,style);}
      function beam(label,a,c,width,tone,style){e.beam(label,p(a),p(c),width*scale,tone,style);}
      function face(label,points,color){b.triangle(label,points.map(function(v){return e.point(p(v));}),color,{solid:false});}

      ball("body",[roll,.355+bob,-.058],[.204,.197,.348],color,{...plumage,roll:roll*1.4});
      ball("breast",[roll*.83,.362+bob,.179],[.156,.169,.164],pale,plumage);
      ball("flanks",[roll*.63,.297+bob,-.13],[.181,.112,.264],under,plumage);
      ball("tail",[roll*1.18,.375+bob,-.374],[.120,.067,.175],pale,{...plumage,pitch:-.26,yaw:roll*1.8});

      // A wider shoulder blends into the S-bend, with the throat carried ahead of the eyes.
      var n0=[roll*.58,.413+bob,.210],n1=[roll*.4,.51+bob,.254+thrust*.39];
      var n2=[turn*.35,.413+bob+.235*neckScale+stretch*.34,.242+thrust*.7];
      var n3=[turn*.71,.413+bob+.380*neckScale+stretch*.70,.217+thrust*.81];
      var n4=[turn,.413+bob+.488*neckScale+stretch,.258+thrust];
      var neck=[n0,n1,n2,n3,n4],radii=juvenile?[.112,.091,.072,.060,.058]:[.112,.086,.067,.052,.049];
      for(var i=1;i<neck.length;i++){
        var r=radii[i];
        beam("neck-"+i,neck[i-1],neck[i],radii[i-1]*2,color,{...plumage,parameter:r/radii[i-1]});
        ball("neck-joint-"+i,neck[i],[r,r*1.06,r],color,plumage);
      }
      var head=[n4[0]+turn*.18,n4[1]+.035,n4[2]+.038];
      ball("head",head,juvenile?[.088,.086,.113]:[.074,.076,.100],color,plumage);
      ball("crown",[head[0],head[1]+.034,head[2]-.028],[.060,.046,.069],crown,plumage);
      ball("throat",[head[0],head[1]-.044,head[2]+.065],[.055,.053,.064],pale,plumage);
      var billZ=head[2]+(juvenile?.131:.149),billTilt=-.045-.18*call;
      ball("bill-root",[head[0],head[1]+.007,head[2]+.092],[.043,.043,.055],crown,plumage);
      ball("upper-bill",[head[0],head[1]-.006+.014*call,billZ],[.043,.025,juvenile?.072:.083],BILL,{pitch:billTilt});
      ball("lower-bill",[head[0],head[1]-.034-.042*call,billZ-.006],[.037,.013,.074],BILL_DARK,{pitch:.105+.24*call});
      if(call>.05)ball("mouth",[head[0],head[1]-.025-.014*call,billZ-.009],[.031,.013+.014*call,.063],INK);
      for(var side of [-1,1]){
        var tag=side<0?"left":"right",eyeX=head[0]+side*(juvenile?.078:.067);
        ball(tag+"-eye",[eyeX,head[1]+.012,head[2]+.026],[.012,.019,.016],INK);
        if(near){
          ball(tag+"-eye-catchlight",[eyeX+side*.011,head[1]+.019,head[2]+.031],[.005,.006,.006],[.83,.84,.78]);
          ball(tag+"-nostril",[head[0]+side*.035,head[1]+.005,billZ+.020],[.007,.006,.013],BILL_DARK);
        }
        ball(tag+"-scapular",[roll+side*.137,.398+bob,-.098],[.089,.093,.267],pale,
          {...plumage,yaw:side*.14,roll:side*.28,pitch:-.055});
        ball(tag+"-flight-feathers",[roll+side*.155,.352+bob,-.235],[.071,.065,.221],under,
          {...plumage,yaw:side*.15,roll:side*.23,pitch:-.13});
        if(near)for(var j=0;j<5;j++){
          ball(tag+"-covert-"+j,[roll+side*(.196-j*.005),.377+bob+j*.012,-.206-j*.024],
            [.026-j*.001,.028,.148+j*.006],tint(color,.91+j*.032),
            {...plumage,yaw:side*(.13+j*.018),pitch:-.095-j*.027,roll:side*.16});
        }
        var [forward,lift]=step(travel/scale,speed,side),legX=side*.079;
        var foot=[legX+side*.008,.023+lift,.025+forward],hock=[legX,.14+lift*.43,-.054+forward*.71];
        beam(tag+"-thigh",[legX,.270+bob,.025],hock,.063,under,plumage);
        beam(tag+"-shank",hock,foot,.038,WEB,{parameter:.79});
        if(near&&scale>=.52){
          var heel=[foot[0],foot[1],foot[2]-.032];
          var left=[foot[0]-.057,foot[1]+.001,foot[2]+.064];
          var middle=[foot[0]+side*.007,foot[1]-.003,foot[2]+.094];
          var right=[foot[0]+.058,foot[1]+.001,foot[2]+.063];
          face(tag+"-web-left",[heel,left,middle],WEB);
          face(tag+"-web-right",[heel,middle,right],tint(WEB,.91));
          for(var [i,toe] of [left,middle,right].entries())beam(tag+"-toe-"+i,foot,toe,.018,WEB,{parameter:.48});
        }else ball(tag+"-foot",[foot[0],foot[1],foot[2]+.025],[.057,.023,.083],WEB);
      }
    });
  }

  function carryHeight(player){return (player.showBody?.724:.890)-.26*(player.crouch||0)+
    .015*Math.sin((player.gaitCycles||0)*Math.PI*4)*clamp((player.speed||0)/1.1,0,1);}
  function carryReach(player){return player.showBody?.57:.79;}
  function carried(player){
    var yaw=Math.PI-((player.showBody?player.bodyYaw:player.yaw)??player.yaw??0),reach=carryReach(player);
    return {id:FEED_ID,x:player.x+Math.sin(yaw)*reach,y:player.y+carryHeight(player),
      z:player.z+Math.cos(yaw)*reach,yaw:yaw,held:true};
  }
  function carryHands(player){
    var y=carryHeight(player)+GRIP_Y,reach=carryReach(player);
    return [[-GRIP,y,reach],[GRIP,y,reach]];
  }
  function sleeves(b,player,profile){
    b.site("flower-goose-crossing-sleeves","提饲料桶的手",player.x,player.z,"袖口与手随桶把一起移动。",function(){
      var e=new Actors.Emitter(b,{y:player.y,yaw:carried(player).yaw},"");
      for(var [i,hand] of carryHands(player).entries()){
        var side=i===0?-1:1;
        var cuff=[hand[0]+side*.080,hand[1]-.044,hand[2]-.121];
        e.beam("sleeve-"+i,[hand[0]+side*.156,hand[1]-.194,hand[2]-.37],cuff,.093,profile.top,{material:13});
        e.beam("wrist-"+i,cuff,hand,.060,profile.skin,{material:28});
        e.ball("palm-"+i,hand,[.038,.030,.050],profile.skin,{material:28});
      }
    });
  }
  function bucket(b,pose,shake=0){
    b.site(pose.id||FEED_ID,"补过两处铆钉的饲料桶",pose.x,pose.z,"搪瓷桶有卷口和钢丝提手，桶底剩着碎谷粒。",function(){
      var yaw=pose.yaw??0,sway=clamp(shake,-.28,.28);
      var e=new Actors.Emitter(b,{y:pose.y,yaw:yaw},"");
      var shell=new Actors.Emitter(b,{y:pose.y+HANDLE_BASE,yaw:yaw,roll:sway},"");
      function point(a,r,y){return [Math.cos(a)*r,y-HANDLE_BASE,Math.sin(a)*r];}
      function face(label,vertices,tone){b.triangle(label,vertices.map(function(v){return shell.point(v);}),tone,{...METAL,solid:false});}
      function ringPoint(a){
        var height=Math.sin(a)*HANDLE_RISE;
        return [Math.cos(a)*HANDLE_RADIUS,HANDLE_BASE+height*(pose.held?1:.22),height*(pose.held?0:-.91)];
      }
      var count=14;
      shell.part("raised-base",[0,.014-HANDLE_BASE,0],[.238,.027,.238],RUST,{...METAL,shape:2});
      shell.part("inside-bottom",[0,.064-HANDLE_BASE,0],[.238,.035,.238],LINING,{...METAL,shape:2});
      for(var i=0;i<count;i++){
        var a=i*2*Math.PI/count,n=(i+1)*2*Math.PI/count;
        var start=point(a,.121,.022),end=point(n,.121,.022),lip=point(a,.170,.287),nextLip=point(n,.170,.287);
        var inside=point(a,.158,.279),nextInside=point(n,.158,.279),low=point(a,.114,.074),nextLow=point(n,.114,.074);
        var panel=i===9?[.351,.358,.27]:PAIL;
        face("outside-a-"+i,[start,lip,nextLip],panel);
        face("outside-b-"+i,[start,nextLip,end],panel);
        face("inside-a-"+i,[inside,low,nextLow],LINING);
        face("inside-b-"+i,[inside,nextLow,nextInside],LINING);
        shell.beam("rolled-rim-"+i,lip,nextLip,.019,RIM,METAL);
        if(i%3===0)shell.ball("enamel-chip-"+i,point(a,.156,.216),[.014,.009,.006],RUST,{yaw:-a});
      }
      for(var i=0;i<12;i++){
        var a=i*2.399963,r=.022+(i%6)*.016;
        shell.ball("grain-"+i,point(a,r,.086+(i%3)*.003),[.007,.005,.004],i%3===0?[.749,.581,.301]:[.572,.416,.224],{yaw:a});
      }
      for(var side of [-1,1]){
        shell.ball("lug-"+side,[side*.169,0,0],[.025,.032,.020],RUST,METAL);
        shell.ball("lug-rivet-"+side,[side*.189,0,0],[.008,.014,.014],RIM,METAL);
      }
      for(var i=0;i<14;i++)e.beam("wire-handle-"+i,ringPoint(i*Math.PI/14),ringPoint((i+1)*Math.PI/14),.013,RIM,METAL);
      e.beam("handle-grip",ringPoint(Math.PI*.402),ringPoint(Math.PI*.598),.028,[.407,.268,.155],{material:30,wx:.12,wy:.132});
    });
  }
  return Object.freeze({goose:goose,bucket:bucket,carried:carried,carryHands:carryHands,sleeves:sleeves});
});
