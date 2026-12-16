/* East Port, phase one: keep the old tea yard, add only the adjacent shift row.
 * Local lots and art, not a road/vehicle/NPC override. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleEastPort=api;
})(typeof window==="undefined"?globalThis:window,function(){
  "use strict";
  const ID="east-port-scale-club",siteId="east-port/shift-row",F=-.04;
  const BOUNDS=Object.freeze([1474,-891,1538,-840]);
  const WALK={
    tea:[[1471.16,-819],[1471.16,-834.12],[1484.5,-834.12],[1484.5,-858.87],[1484.5,-868.5]],
    ridge:[[1484.5,-868.5],[1496,-873.2],[1514,-875.8],[1533.2,-878.86]],
    metals:[[1514,-875.8],[1512,-884.4],[1513,-888.1]],
    lantern:[[1484.5,-868.5],[1484.5,-869.36],[1490.8,-866.3],[1495.88,-865],[1501.6,-858.8],[1517.8,-853.7],[1534,-851]]
  };
  for(const v of Object.values(WALK)){v.forEach(Object.freeze);Object.freeze(v);}Object.freeze(WALK);
  const STOPS={
    marker:{x:1492,y:1.29,z:-869.624},
    parts:{x:1502.3,y:1.275,z:-869.86},
    scale:{x:1522.2,y:1.47,z:-863.260}
  };
  const TURN={marker:[1492,-870.88],parts:[1502.3,-871.19],scale:[1522.2,-864.08]};
  const FIXTURES=[
    ["metal-fair-2-0","stand",1479.1,-889.9,1.88,1.42,0.87,-0.28132],
    ["metal-fair-2-1","table",1488.9,-888.9,2.2,0.89,1.51,-0.20132],
    ["metal-fair-2-2","recess",1497.5,-889.2,2.24,1.85,0.49,-0.12132],
    ["metal-fair-2-4","window",1517.3,-888.5,2.9,2.12,0.95,-0.20132],
    ["metal-fair-2-6","table",1536.7,-888.5,2.2,0.89,1.51,-0.28132],
    ["tea-lantern-3-0","table",1479.1,-881.5,2.2,0.89,1.51,0.37023],
    ["tea-lantern-3-1","planter",1488.7,-880.8,1.1,1.05,0.87,0.45023],
    ["tea-lantern-3-2","rack",1498.4,-880.7,2.2,1.7,0.86,0.53023],
    ["tea-lantern-3-3","bench",1507.9,-882,2.15,1.1,0.78,0.37023],
    ["tea-lantern-3-4","side",1520.8,-882,2.7,1.49,0.27,0.45023],
    ["tea-lantern-3-5","table",1530.4,-884,2.2,0.89,1.51,0.53023],
    ["tea-lantern-4-2","counter",1502.3,-869.1,2.48,1.1,0.9,-0.46383],
    ["tea-lantern-4-3","planter",1512.6,-870.7,1.1,1.05,0.87,-0.62383],
    ["tea-lantern-4-4","bench",1522.2,-871.5,2.15,1.1,0.78,-0.54383],
    ["tea-lantern-4-5","shade",1531.1,-871.5,3.3,2.48,1.72,-0.46383],
    ["tea-lantern-5-2","bench",1511,-861.4,2.15,1.1,0.78,0.85131],
    ["tea-lantern-5-3","table",1522.2,-862.1,2.2,0.89,1.51,0.69131],
    ["tea-lantern-5-4","planter",1531.4,-861.6,1.1,1.05,0.87,0.77131],
    ["night-pot-6-0","table",1498.7,-853.4,2.2,0.89,1.51,0.16352],
    ["night-pot-6-2","bench",1517.4,-849.4,2.15,1.1,0.78,0.32352],
    ["night-pot-6-3","stock",1527.2,-848.5,2.45,1.92,1.8,0.16352],
    ["night-pot-6-4","planter",1537.2,-845.7,1.1,1.05,0.87,0.24352],
    ["night-pot-7-0","rack",1498.1,-845,2.2,1.7,0.86,0.44162],
    ["night-pot-7-1","window",1508.5,-845,2.9,2.12,0.95,0.52162],
    ["night-pot-7-2","stand",1527.8,-857.8,1.88,1.42,0.87,0.60162],
    ["joint-00-worklight","worklight",1492,-869,0.74,1.07,0.68,0],
    ["joint-12-sheet-corner","sheet-corner",1485,-871.5,0.74,1.07,0.68,0],
    ["joint-28-bench-end","bench-end",1531,-873.5,0.74,1.07,0.68,0],
    ["joint-30-standpipe","standpipe",1499.5,-876.5,0.74,1.07,0.68,0],
    ["joint-36-chair-stack","chair-stack",1517.5,-859.5,0.74,1.07,0.68,0],
    ["joint-38-shade-foot","shade-foot",1482,-866,0.74,1.07,0.68,0],
    ["joint-39-court-sign","court-sign",1491,-875.5,0.74,1.07,0.68,0],
    ["joint-40-net-post","net-post",1534.5,-856,0.74,1.07,0.68,0],
    ["joint-47-ball-rack","ball-rack",1507,-854.5,0.74,1.07,0.68,0],
    ["joint-51-scale-leg","scale-leg",1518.5,-881,0.74,1.07,0.68,0],
    ["joint-53-stool","stool",1508.5,-879.5,0.74,1.07,0.68,0],
    ["joint-55-key-box","key-box",1501,-863,0.74,1.07,0.68,0],
    ["joint-62-board-prop","board-prop",1516.5,-865.5,0.74,1.07,0.68,0]
  ];
  const C={metal:[.30,.381,.378],light:[.492,.568,.546],black:[.058,.092,.102],brick:[.47,.177,.119],
    oxide:[.425,.257,.168],green:[.167,.478,.391],jade:[.114,.34,.31],yellow:[.947,.565,.144],ink:[.086,.174,.177],
    timber:[.41,.241,.127],dry:[.68,.495,.275],paper:[.874,.832,.658],blue:[.217,.406,.547],chalk:[.725,.79,.716]};
  const zine={material:23,wx:1.43,wy:1.2},metal={material:21},tint={material:26},rubber={material:13},
    road={material:24,wx:1.64,wy:2.1},light={material:6,emission:.63,solid:false},paint={material:26,solid:false};
  const booth="eastscale-request",counter="eastscale-parts",scale="eastscale-balance";
  const pause={id:"close",label:"收起"};
  const MISSION={tasks:[{id:ID,title:"下班前把秤调平",restartAt:"scale",steps:[
    {id:"start",status:"available",targetId:booth,instruction:"从交班茶棚背后的短坡上黄漆线，找修鞋摊边的校秤牌。"},
    {id:"counter",status:"active",targetId:counter,instruction:"往旧货廊走，在 05 号蓝帘案台上看今天两盘的铜码。"},
    {id:"scale",status:"active",targetId:scale,instruction:"到小巷南边的铜秤。添到轻的一边，刚刚好就行。"},
    {id:"done",status:"complete",instruction:"铜针停在黄线，换班可以不带着亏秤回家。"}]}],
    targets:[
      {id:booth,kind:"object",label:"看修鞋摊的校秤牌",speaker:"东港 · 交班铭牌",zone:STOPS.marker,reach:2.16,
        objectId:siteId+"/joint-00-worklight-shift-plate",taskId:ID,requiresSight:true,dismissOnLeave:true,entry:{start:"eastscale-note",counter:"eastscale-toward",scale:"eastscale-scale-hint",done:"eastscale-passed"}},
      {id:counter,kind:"object",label:"对照案台的两枚铜码",speaker:"05 号旧件摊",zone:STOPS.parts,reach:2.26,
        objectId:siteId+"/tea-lantern-4-2-right-sample",taskId:ID,requiresSight:true,dismissOnLeave:true,entry:{start:"eastscale-question",counter:"eastscale-record",scale:"eastscale-scale-hint",done:"eastscale-passed"}},
      {id:scale,kind:"object",label:"扳一扳走偏的秤盘",speaker:"小巷 · 两盘铜秤",zone:STOPS.scale,reach:2.27,
        objectId:siteId+"/tea-lantern-5-3-scale-stock",taskId:ID,requiresSight:true,dismissOnLeave:true,
        entry:{start:"eastscale-question",counter:"eastscale-toward",scale:"eastscale-calibrate",done:"eastscale-replay"}}
    ],
    nodes:{
      "eastscale-note":{text:"“末班买废铜的货车就到。秤刚换过针，不要拿装满的箱子硬压。05号摊上两枚试秤铜码还没收，你能帮我校一下吗？”",
        choices:[{id:"eastscale-take",label:"校一次再下班",advance:"start",next:"eastscale-toward"},pause]},
      "eastscale-question":{text:"这套校秤铜码有人管。先看茶棚短坡旁那块留给换班人的黄牌。",choices:[pause]},
      "eastscale-toward":{text:"进旧货廊，05号蓝帘案台上是左、右两枚铜码。挑件很小的，不必搬箱子。",choices:[pause]},
      "eastscale-record":{text:"左边印着 03，右边印着 05。从旧布底下还抽出了一个小砝码盒。铜秤在这条巷的南边。",
        choices:[{id:"eastscale-pick",label:"带上小砝码盒",advance:"counter",next:"eastscale-scale-hint"},pause]},
      "eastscale-scale-hint":{text:"南边门口那台才是秤：两个盘子，中间有根薄铜针。",choices:[pause]},
      "eastscale-calibrate":{text:"左盘轻，右盘沉。左边是三，右边是五，黄线在正中。工具盒能放一、二或三格。要落在黄线上。",
        choices:[{id:"eastscale-low",label:"左盘加一格",next:"eastscale-short"},
          {id:"eastscale-right",label:"左盘加两格",advance:"scale",selection:"balanced",next:"eastscale-passed"},
          {id:"eastscale-high",label:"左盘加三格",next:"eastscale-over"},pause]},
      "eastscale-short":{text:"左边还是翘着。黄线很清楚，差的量不是一格。",choices:[{id:"eastscale-again",label:"把码拿下，重新试",next:"eastscale-calibrate"},pause]},
      "eastscale-over":{text:"这次左盘压过了，铜针越过黄线。把大的那枚拿下来。",choices:[{id:"eastscale-again",label:"把码拿下，重新试",next:"eastscale-calibrate"},pause]},
      "eastscale-passed":{text:"秤针来回摆了两次，恰好停在黄线上。“拿零钱去喝茶别用称，茶叶都是老板随手抓的。”",choices:[pause]},
      "eastscale-replay":{text:"还记得两枚铜码差多少吗？可以就地归零重秤。",choices:[
        {id:"eastscale-restart",label:"收码归零，再试",restart:"scale",next:"eastscale-calibrate"},pause]}
    }
  };
  function foot(b,id,p,q,width){
    const dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
    const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
    b.part(id+"-body",x,F-.054,z,width,.108,len+.035,C.ink,{...road,yaw});
    const cx=Math.cos(yaw),cz=-Math.sin(yaw);
    for(const edge of [-1,1]){
      b.part(id+"-lip"+edge,x+cx*(width/2-.09)*edge,F+.034,z+cz*(width/2-.09)*edge,.159,.068,len,
        edge===-1?C.dry:C.green,{...road,yaw,solid:false});
    }
    for(let i=0;i<Math.floor(len/1.95);i++){
      const t=(i+.4)*1.95/len;
      b.part(id+"-patch"+i,p[0]+dx*t+(i%2?-.47:.57)*cx,F+.002,p[1]+dz*t+(i%2?-.47:.57)*cz,
        .31,.008,.51,i%3?C.light:C.blue,{...road,yaw,solid:false});
    }
  }
  function author(b){
    const records=[];
    const stage=b.site("shift-row","东港斜码集 · 茶棚北廊",0,0,"旧机修村北面这片走廊连着路牌、日常供给、旧货棚和实际可试的两盘铜秤。",()=>{
      const a=[1483.05,.35,-860.967],c=[1485.95,.35,-860.967],d=[1483.05,F,-868.532],e=[1485.95,F,-868.532];
      b.triangle("tea-ramp-w",[a,e,d],C.blue,road);b.triangle("tea-ramp-e",[e,a,c],C.blue,road);
      for(let i=0;i<17;i++){
        const t=(i+.30)/17,z=-861.08-7.15*t,y=.35+(F-.35)*t+.012;
        b.part("ramp-mark-"+i,1484.5,y,z,.21,.013,.12,i%3?C.chalk:C.yellow,paint);
      }
      for(const [k,w] of Object.entries(WALK)){
        if(k==="tea")continue;
        for(let i=1;i<w.length;i++)foot(b,k+"-"+i,w[i-1],w[i],k==="ridge"?3.15:k==="lantern"?2.80:2.75);
      }
      for(const [id,what,x,z,w,h,d0,angle] of FIXTURES){
        const begin=b.objects.length,cos=Math.cos(angle),sin=Math.sin(angle);
        const at=(u,y,v)=>[x+u*cos-v*sin,y,z+u*sin+v*cos];
        const part=(suffix,u,y,v,a,bh,c,col,opts={})=>b.part(id+"-"+suffix,...at(u,y,v),a,bh,c,col,{yaw:-angle,...opts});
        const pole=(suffix,u,bot,top,v,r,col,opts={})=>b.cylinder(id+"-"+suffix,...at(u,(bot+top)/2,v),r,top-bot,r,col,opts);
        const rod=(suffix,a,c,col,di=.055)=>b.beam(id+"-"+suffix,at(...a),at(...c),di,col,{...metal,solid:false});
        const txt=(suffix,word,u,y,v,col,h0=.19)=>b.text(id+"-"+suffix,word,...at(u,y,v),col,h0,{yaw:-angle});
        const south=z>-863,even=(Math.round(x+z)&1)===1;
        const body=south?(even?C.jade:C.brick):(even?C.blue:C.jade);
        const yb=F-.005;
        if(["bench","stool","bench-end","chair-stack"].includes(what)){
          part("seat-core",0,.574,0,w,.111,d0,C.timber,tint);
          for(let i=1;i<=4;i++)part("floorboard-"+i,0,.636,(i-2.5)*d0*.195,w*.97,.02,d0*.175,even?C.dry:C.paper,paint);
          for(const s of [-1,1]){
            part("cast-foot-"+s,s*w*.34,.247,0,.12,.578,d0*.72,C.metal,metal);
            rod("brace-"+s,[s*w*.32,.18,-d0*.24],[s*w*.39,.807,-d0*.36],C.black,.068);
          }
          if(what!=="stool")part("back",0,.808,-d0*.42,w*.98,.313,.083,body,tint);
        }else if(what==="planter"||what==="tea-crate"){
          const radius=Math.min(w,d0)*.48;
          pole("planter-stone",0,yb,1.045,0,radius,even?C.oxide:C.dry,zine);
          pole("soil",0,1.04,1.068,0,radius*.88,C.timber,{material:7,solid:false});
          pole("stem",.045,1.067,1.522,0,.031,C.timber,{...metal,solid:false});
          for(let i=0;i<8;i++){
            const a=i*2.399,angle=i*.87;
            const r=radius*(.50+(i%3)*.10);
            b.ball(id+"-leaf-"+i,...at(Math.cos(a)*r,1.29+Math.sin(angle)*.23,Math.sin(a)*r),.192,.155,.155,
              i%2?C.green:C.jade,{material:4,detail:6,solid:false});
          }
        }else if(id==="joint-00-worklight"){
          pole("anchor",0,yb,.71,0,.31,C.ink,metal);
          pole("tube",0,.5,2.49,0,.056,C.metal,metal);
          part("shift-plate",0,1.29,-.275,.77,.44,.07,C.yellow,{...metal,yaw:0});
          part("plate-inner",0,1.29,-.319,.683,.34,.02,C.black,{...paint,yaw:0});
          b.text(id+"-shift-code","SHIFT",x,1.315,z-.347,C.paper,.128);
          b.light(id+"-warm-lamp",x,2.44,z+.035,C.yellow,8);
        }else if(id==="tea-lantern-4-2"){
          part("slab",0,.875,0,w,.157,d0,C.black,rubber);
          part("shell",0,.387,0,w*.876,.862,d0*.82,body,zine);
          for(const [i,u,v] of [[0,-.4,-.207],[1,.49,-.186]]){
            const [px,,pz]=at(u,.99,v);
            b.cylinder(id+(i?"-right-sample":"-left-sample"),px,.978,pz,.19,.182,.19,C.yellow,metal);
            b.text(id+(i?"-right-number":"-left-number"),i?"05":"03",px,1.06,pz-.18,C.black,.122);
          }
          for(const u of [-1,1])pole("leg-"+u,u*w*.433,.80,2.77,d0*.42,.05,C.metal,metal);
          part("slanted-blue-cloth",0,2.69,0,w,.184,d0,C.blue,{...rubber,pitch:.173,solid:false});
          txt("blue-cover-code","05",0,2.524,-d0*.43,C.paper,.281);
        }else if(id==="tea-lantern-5-3"){
          part("scale-cabinet",0,.42,0,w*.89,.92,d0*.73,C.jade,zine);
          part("scale-table",0,.921,0,w,.156,d0,C.timber,tint);
          part("scale-stock",0,1.151,-.245,.88,.48,.38,C.oxide,metal);
          part("scale-face",0,1.17,-.453,.69,.278,.041,C.ink,paint);
          part("scale-index",0,1.285,-.479,.034,.045,.015,C.yellow,light);
          for(const u of [-1,1]){
            part("pad-"+u,u*.69,.993,-.04,.421,.072,.281,C.black,rubber);
          }
        }else if(["table","counter","shade","scale-leg"].includes(what)){
          part("worktop",0,.836,0,w,.145,d0,even?C.timber:C.metal,even?tint:metal);
          part("apron",0,.436,d0*.10,w*.89,.84,d0*.63,body,zine);
          for(let i=0;i<3;i++){
            part("stave-"+i,(i-1)*w*.244,.433,-d0*.28,w*.227,.434,.031,i===2?C.oxide:C.paper,{...tint,solid:false});
          }
          for(let i=0;i<4;i++){
            const u=(i-1.5)*w*.19;
            pole("crock-"+i,u,.91,1.02+(i%3)*.054,0,.107,i%2?C.paper:C.oxide,{...metal,solid:false});
          }
          if(what==="shade"||what==="counter"||id==="tea-lantern-3-0"){
            for(const u of [-1,1])pole("awning-strut-"+u,u*w*.425,.892,2.63,d0*.396,.067,C.metal,metal);
            for(let i=0;i<9;i++)part("strip-"+i,(i-4)*w/9,2.589,0,w/9+.013,.09,d0*.99,
              i%2?C.paper:(even?C.oxide:C.blue),{...rubber,pitch:.154,solid:false});
            part("awning-skirt",0,2.441,-d0*.48,w,.28,.046,body,{...rubber,solid:false});
          }
        }else if(["recess","window","side","rack","stand","sheet-corner","board-prop","ball-rack"].includes(what)&&h>1.24){
          for(const u of [-1,1]){
            part("shed-rail-"+u,u*w*.443,h*.511,d0*.13,.12,h*1.04,Math.min(d0,.145),C.black,metal);
            part("footer-"+u,u*w*.41,.26,d0*.16,.21,.61,d0*.51,C.oxide,zine);
          }
          const flat=what==="side"||what==="sheet-corner"||what==="board-prop";
          if(flat)part("sheet",0,h*.58,.01,w*.88,h*.75,d0*.87,body,zine);
          else{
            part("back-wall",0,h*.516,d0*.348,w*.86,h*1.056,Math.min(.155,d0*.21),body,zine);
            part("recessed-shelf",0,.731,0,w,.122,d0,C.timber,tint);
            for(let k=0;k<7;k++){
              const u=(k-3)*w*.116;
              part("stock-"+k,u,.9+(k%2)*.089,d0*.054,w*.114,.222+(k%3)*.102,d0*.36,
                k%4===0?C.yellow:k%2?C.oxide:C.light,{...rubber,solid:false});
            }
            part("sign-strip",0,h*.936,-d0*.225,w*.854,.273,.075,C.ink,metal);
            txt("type",what==="window"?"TOOLS":what==="recess"?"USED":"FIX",0,h*.952,-d0*.278,C.paper,.139);
            if(what==="window"||what==="recess"){
              const v=d0*.38;
              b.triangle(id+"-roof-front",[at(-w*.5,h*.974,-v),at(w*.5,h*.974,-v),at(w*.3,h*1.2,v)],C.blue,{...rubber,solid:false});
              b.triangle(id+"-roof-back",[at(w*.3,h*1.2,v),at(-w*.48,h*1.1,v),at(-w*.5,h*.974,-v)],C.blue,{...rubber,solid:false});
              for(let i=0;i<4;i++)rod("roof-rib-"+i,[(i-1.5)*w*.22,h*.976,-v],[(i-1.2)*w*.22,h*1.12,v],C.light,.028);
            }
          }
        }else{
          part("bin-core",0,Math.max(.515,h*.50),0,w*.94,h,d0*.94,body,zine);
          part("cap",0,h+.010,0,w*.98,.091,d0*.98,even?C.light:C.yellow,tint);
          for(let i=0;i<3;i++)part("scuff-"+i,(i-1)*w*.25,.851+i*.07,-d0*.474,w*.132,.023,.011,C.paper,paint);
        }
        records.push({id:siteId+"/"+id,kind:"street-prop",x,z,groundY:F,y:Math.max(.61,h*.5),render:"native-webgl2-instanced",
          instanceRefs:b.objects.slice(begin).map(x=>x.id)});
      }
      // One longer hipped sheet-metal silhouette frames the old repair row.
      // Its feet are co-located with existing named rack positions, not placed across the walkway.
      const endz=-888.06,roofY=3.29;
      for(const [i,x,z] of [[0,1516.7,-888.56],[1,1521.1,-888.47],[2,1526.51,-888.25]]){
        b.cylinder("long-eave-foot-"+i,x,.242,z,.151,.572,.145,C.oxide,zine);
        b.cylinder("long-eave-tube-"+i,x,1.619,z,.052,3.318,.052,C.metal,metal);
      }
      const nose=[1527.68,roofY-.20,-889.60],near=[1515.12,roofY-.25,-890.36],
        peakA=[1515.95,roofY+.28,-888.92],peakB=[1526.73,roofY+.52,-887.98],tail=[1526.8,roofY-.24,-886.31],
        back=[1515.50,roofY-.36,-886.88];
      for(const [i,q] of [[0,[near,nose,peakB]],[1,[near,peakB,peakA]],[2,[peakA,peakB,tail]],[3,[peakA,tail,back]]]){
        b.triangle("pitched-eave-"+i,q,i%2?C.blue:C.ink,{...zine,solid:false});
      }
      b.beam("long-eave-rim",near,nose,.11,C.oxide,{...metal,solid:false});
      for(let i=0;i<6;i++)b.beam("eave-rib-"+i,
        [1516+i*1.89,roofY-.251+i*.021,-890.28+i*.104],[1516.8+i*1.9,roofY+.299+i*.041,-888.91+i*.17],.041,
        C.light,{...metal,solid:false});
      for(const [i,x,y,z] of [[0,1515.87,3.04,-887.04],[1,1519.65,3.06,-886.88],[2,1525.41,3.08,-886.51]]){
        b.part("hanging-cap-"+i,x,y+.073,z,.285,.122,.254,C.metal,{...metal,solid:false});
        b.part("eave-bulb-"+i,x,y,z,.165,.108,.146,C.yellow,{...light,parameter:5.5});
        b.beam("lamp-strap-"+i,[x,y+.084,z],[x-.035,y+.37,z-.021],.025,C.black,{...metal,solid:false});
      }
      // Unequal tapered bays share work benches but face the footway at different angles.
      // Solids are parts of the actual shelter, not hidden vacancy markers.
      const floorAt=-.059;
      const apron=(key,vertices,col)=>{
        for(let i=1;i<vertices.length-1;i++){
          const a=vertices[0],c=vertices[i],d=vertices[i+1];
          const tri=(c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]);
          b.triangle("dock-tile-"+key+"-"+i,(tri>0?[a,d,c]:[a,c,d]).map(([x,z])=>[x,floorAt,z]),col,road);
        }
      };
      apron("eave",[[1509.6,-890.60],[1528.92,-890.56],[1533.47,-885.92],[1531.31,-882.77],[1522.54,-881.33],[1510.66,-884.21]],C.light);
      apron("tea",[[1487.49,-881.93],[1503.22,-883.07],[1508.2,-879.34],[1504.24,-876.60],[1490.42,-877.44]],C.oxide);
      apron("south",[[1495.66,-854.96],[1504.83,-856.45],[1511.42,-853.28],[1510.38,-842.02],[1497.2,-843.08]],C.jade);
      for(const [j,x,z,w,a] of [[0,1520.98,-889.625,3.21,-.075],[1,1525.91,-888.98,3.65,-.195]]){
        b.part("rough-sheet-"+j,x,1.05,z,w,2.19,.19,j?C.jade:C.blue,{...zine,yaw:a});
        b.part("head-seam-"+j,x,2.132,z,w+.10,.134,.257,C.oxide,{...metal,yaw:a});
        b.part("bench-rail-"+j,x,.511,z+.155,w+.13,.111,.64,C.timber,{...tint,yaw:a});
        b.part("worktop-back-"+j,x,1.024,z+.68,w*.882,.16,.82,C.dry,{...tint,yaw:a});
        b.part("saddle-wall-"+j,x-.58,1.458,z+.155,w*.419,.485,.08,C.ink,{...zine,yaw:a});
        b.text("workshop-word-"+j,j?"PATCH":"SORT",x-.52,1.51,z+.222,C.paper,.24);
        for(let i=0;i<6;i++){
          const u=(i-2.5)*w*.12,rise=(i%3)*.09;
          b.part("sorted-box-"+j+"-"+i,x+u,1.198+rise*.61,z+.616+i*.019,.228,.24+rise,.328,
            (i%3===0)?C.yellow:i%2?C.oxide:C.light,{...rubber,yaw:a+i*.03,solid:false});
          b.part("sheet-reinforce-"+j+"-"+i,x+u*1.31,1.079,z-.083,.034,1.95,.054,C.metal,{...metal,solid:false});
        }
      }
      // A low tea stall roof changes pitch from one end to the other, leaving the rear aisle open.
      const teaBars=[[1496.48,-846.28],[1503.51,-846.87],[1508.81,-845.76]];
      for(const [i,[x,z]] of teaBars.entries()){
        b.cylinder("tea-fabric-tube-"+i,x,1.365,z,.053,2.81,.053,C.metal,metal);
        b.part("tea-shelf-stopper-"+i,x,.261,z,.218,.617,.221,C.oxide,zine);
      }
      const gableA=[[1495.66,2.54,-848.76],[1503.27,2.76,-850.12],[1503.32,3.02,-845.26],[1496.36,2.82,-844.94]];
      const gableB=[[1503.27,2.76,-850.12],[1509.61,2.61,-848.64],[1510.11,2.91,-845.64],[1503.32,3.02,-845.26]];
      for(const [i,v] of [gableA,gableB].entries()){
        b.triangle("rain-cloth-"+i+"a",[v[0],v[1],v[2]],i?C.yellow:C.oxide,{...rubber,solid:false});
        b.triangle("rain-cloth-"+i+"b",[v[2],v[3],v[0]],i?C.yellow:C.oxide,{...rubber,solid:false});
        b.beam("cloth-edge-"+i,v[0],v[1],.093,C.paper,{...metal,solid:false});
      }
      const anchors=[[1491.92,2.42,-869.02],[1502.73,2.688,-868.83],[1512.60,2.34,-870.7]];
      b.cylinder("wire-end-tube",1512.6,1.194,-870.7,.045,2.46,.045,C.metal,metal);
      for(let j=1;j<anchors.length;j++){
        const a=anchors[j-1],c=anchors[j];
        const point=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t-.88*t*(1-t),a[2]+(c[2]-a[2])*t];
        for(let i=0;i<9;i++){
          const q=point((i+.5)/9);
          b.beam("return-cable-"+j+"-"+i,point(i/9),point((i+1)/9),.039,C.black,{...metal,solid:false});
          if(i%2===1)b.part("lantern-bit-"+j+"-"+i,q[0],q[1]-.09,q[2],.121,.133,.112,
            i%3?C.yellow:C.green,{...light,parameter:3.3});
        }
      }
    },{kind:"micro-lot",bounds:BOUNDS});
    stage.streetObjects=records.map(Object.freeze);
  }
  function draw(session,eye,time,reduced){
    const x=1522.2,z=-862.1,heading=.69131;
    const cos=Math.cos(heading),sin=Math.sin(heading);
    const rot=(u,y,v)=>[u*cos-v*sin,y,u*sin+v*cos];
    if(!eye||Math.hypot(eye[0]-1510,eye[2]+866)>50)return null;
    const step=session.step(ID),t=session.seconds(ID,time);
    const live=step==="done",active=live&&t<2.2,moving=active&&!reduced;
    const angle=live?(moving?(1-t/2.2)**2*.36*Math.cos(t*11):0):-.16;
    const low=step==="start"?0:-.07;
    return function(b,audio){
      b.site("east-port-balance","东港 · 活动秤盘",x,z,"铜架两盘随选择变得平衡，合上对话后仍可走近看。",()=>{
        b.part("pointer",...rot(0,1.185,-.499),.022,.177,.027,live?C.yellow:C.paper,{...light,yaw:-heading,roll:angle});
        for(const s of [-1,1]){
          const y=1.097+angle*s*.72+(live?0:low*s);
          b.cylinder("balance-pan-"+s,...rot(s*.68,y,-.13),.252,.066,.249,C.oxide,{...metal,solid:false});
          for(let i=0;i<3;i++){
            const a=i*2.094;
            b.beam("pan-wire-"+s+"-"+i,rot(s*.68+.207*Math.cos(a),y+.043,-.13+.211*Math.sin(a)),
              rot(s*.68,1.605+s*angle*.64,-.13),.019,C.metal,{...metal,solid:false});
          }
        }
        b.beam("beam",rot(-.76,1.61-.7*angle,-.13),rot(.76,1.61+.7*angle,-.13),.052,C.oxide,{...metal,solid:false});
      });
      if(active&&t<.31)audio.push({id:"east-port-balance-ring",kind:"browse-bell",x,y:1.182,z,radius:13.2,gain:.31,pitch:1.28,oneShot:true,event:session.outcome(ID)?.run||1});
      if(!reduced&&Math.hypot(eye[0]-1498.7,eye[2]+853.4)<27){
        b.site("east-port-boiler","暖水木架",1498.7,-853.4,"旧摊保温罐的少量动态热气。",()=>{
          for(let i=0;i<4;i++){
            const f=(time*.42+i*.23)%1,v=.08+.101*f;
            b.ball("steam-"+i,.19+.088*Math.cos(i*1.7+f*6),1.01+.77*f,.07+.06*Math.sin(f*4+i),v,v*.7,v,
              C.chalk,{material:16,emission:.112,solid:false});
          }
        });
      }
    };
  }
  return Object.freeze({ID,BOUNDS,WALK,STOPS,TURN,FIXTURES,MISSION,author,draw});
});
