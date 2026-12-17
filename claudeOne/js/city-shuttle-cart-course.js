/* Surveyed natural Qing Cape descent, away from the public wooden bridge and homes. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-cart-race.js"):root.CityShuttleCartRace,
    node?require("./city-shuttle-westland.js"):root.CityShuttleWestland);
  if(node)module.exports=api;
  if(root)root.CityShuttleCartCourse=api;
})(typeof window!=="undefined"?window:globalThis,function(Race,W){
  "use strict";
  const START=[-3043.8,-1397.8],SPLIT=[-3040,-1386],FINISH=[-3014,-1317],TAIL=[-3010,-1313];
  const OPEN=Object.freeze([-3077.6,-1260]),BRIDGE_ID="qing-cape-bridge";
  const ACCESS=Object.freeze([OPEN,[-3067.8,-1278.4],[-3066,-1297],[-3063.6,-1315],[-3047.4,-1333.6],
    [-3043.8,-1352.2],[-3043.8,-1366],[-3043.8,-1367.8],[-3043.8,-1386.4],[-3043.8,-1393],START].map(Object.freeze));
  const input=[
    {id:"pine",label:"松弯",glyph:"P",caption:"绕树取整圈。连过两道圆牌且不触边会盖清洁章。",tint:[.49,.76,.43],width:3.10,drag:.53,
      raw:[START,SPLIT,[-3052,-1380],[-3062,-1369],[-3063,-1353],[-3053,-1343],[-3039,-1334],[-3030,-1323],FINISH,TAIL]},
    {id:"chute",label:"直槽",glyph:"I",caption:"直接顺坡，速度最涨。看见三角牌早点刹住，留够角度进下坡门。",tint:[.37,.73,.84],width:2.95,drag:.14,
      raw:[START,SPLIT,[-3037,-1368],[-3033,-1351],[-3024,-1339],[-3020,-1327],FINISH,TAIL]},
    {id:"gravel",label:"碎石弯",glyph:"S",caption:"跑外弧有持稳章。听滚轮过碎石时先收脚，再挑直的地方加力。",tint:[.89,.58,.31],width:3.05,drag:1.02,
      raw:[START,SPLIT,[-3021,-1385],[-3008,-1382],[-2994.7,-1386],[-2991,-1381],[-2990,-1370],[-2990,-1361],[-2993,-1350],[-3001,-1340],[-3007,-1326],FINISH,TAIL]}
  ];
  const mark=(x,z)=>W.heightAt(x,z);
  function rounds(points){
    const path=points.slice(0,2);
    for(let i=2;i<points.length-2;i++){
      const [ax,az]=points[i-1],[x,z]=points[i],[bx,bz]=points[i+1];
      const a=Math.hypot(x-ax,z-az),b=Math.hypot(bx-x,bz-z),r=Math.min(2.20,a*.26,b*.26);
      const before=[x+(ax-x)*r/a,z+(az-z)*r/a],after=[x+(bx-x)*r/b,z+(bz-z)*r/b];
      for(let k=0;k<=4;k++){
        const u=k/4,t=1-u;
        path.push([t*t*before[0]+2*u*t*x+u*u*after[0],t*t*before[1]+2*u*t*z+u*u*after[1]]);
      }
    }
    return path.concat(points.slice(-2));
  }
  const COURSE=Race.compile({branches:input.map(({raw,...it})=>{
    const points=rounds(raw);
    return {...it,points,gates:[Math.floor(points.length*.40),Math.floor(points.length*.72)]};
  })});
  const RECOVERY=Object.freeze({...COURSE.start,yaw:COURSE.lines[0].legs[0].yaw});
  const MAP=Object.freeze(COURSE.lines.map(line=>Object.freeze({id:"trolley-"+line.id,name:"青岬购物车 · "+line.label,
    type:"walk",width:line.width,points:Object.freeze(line.points.map(({x,z})=>Object.freeze([x,mark(x,z),z])))})));
  const MARK=Object.freeze({id:Race.ID,name:Race.HEADING,x:START[0],z:START[1],y:mark(...START)});
  const PAINT={material:6,emission:.19,solid:false},WOOD={material:26,solid:false},STEEL={material:21,solid:false},
    RUBBER={material:11,solid:false},ENAMEL={material:22,solid:false},BANNER=[.78,.49,.22],COAL=[.18,.21,.22],CREAM=[.84,.76,.54];
  const pose=(p,x,z)=>[p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),p.z+x*Math.sin(p.yaw)-z*Math.cos(p.yaw)];
  function peg(b,id,tip,dx,h,ink,glyph){
    const [x,z]=pose(tip,dx,0),y=mark(x,z);
    b.part(id+"-peg",x,y+h/2,z,.069,h,.069,CREAM,WOOD);
    b.part(id+"-cap",x,y+h-.02,z,.171,.116,.162,ink,Object.assign({shape:glyph==="P"?1:glyph==="S"?0:2},PAINT));
  }
  function plank(b,id,p,d,w,ink,letter){
    const [x,z]=pose(p,d,0),y=mark(x,z);
    b.part(id+"-board",x,y+1.26,z,w,.43,.076,COAL,{...WOOD,yaw:Math.PI-p.yaw});
    b.text(id+"-letter",letter,x-Math.sin(p.yaw)*.047,y+1.265,z+Math.cos(p.yaw)*.047,ink,.206,{yaw:Math.PI-p.yaw});
  }
  function art(b){
    b.site(Race.ID,Race.HEADING,0,0,"从溪桥上自然山坡，在三个有真实落差的分岔练习归还超市推车。",function(){
      const first=Race.atLength(COURSE.lines[0],0),last=Race.atLength(COURSE.lines[0],COURSE.lines[0].finish);
      for(const side of [-1,1]){
        peg(b,"launch-"+side,first,side*1.44,1.44,BANNER,"I");
        peg(b,"return-"+side,last,side*1.46,1.31,CREAM,"S");
      }
      plank(b,"trolley-launch",first,1.48,1.46,CREAM,"TROLLEY");
      plank(b,"trolley-finish",last,-1.46,1.29,BANNER,"RETURN");
      for(const [i,p] of ACCESS.slice(1,-1).entries()){
        const x=p[0]+.65,z=p[1]+.12,y=mark(x,z);
        b.part("walk-to-start-stake-"+i,x,y+.27,z,.068,.54,.068,CREAM,WOOD);
        b.part("walk-to-start-paint-"+i,x,y+.469,z,.114,.14,.115,BANNER,PAINT);
      }
      for(const line of COURSE.lines){
        plank(b,line.id+"-fork",Race.atLength(line,line.fork+7.5),1.47,.66,line.tint,line.glyph+" "+line.glyph);
        const splits=new Set(line.gates);
        for(let d=line.fork+10;d<line.finish-3;d+=7.15){
          const q=Race.atLength(line,d);
          for(const side of [-1,1])peg(b,line.id+"-side-"+d+"-"+side,q,side*(line.width/2+.18),.56,line.tint,line.glyph);
        }
        for(const d of splits){
          const q=Race.atLength(line,d);
          for(const side of [-1,1])peg(b,line.id+"-clock-"+d+"-"+side,q,side*(line.width/2+.16),1.18,line.tint,line.glyph);
        }
      }
    },{kind:"mountain-game"});
  }
  function model(b,p){
    b.site("qing-cape-shopping-trolley","归还中的超市购物车",0,0,"四只脚轮与车篮，车轮各自贴地。",function(){
      const fy=p.yaw,upper=(x,h,z)=>{
        const [X,Z]=pose(p,x,z);
        return [X,p.y+h+Math.tan(p.pitch||0)*z+Math.tan(p.roll||0)*x,Z];
      };
      const beam=(id,x,h,z,a,k,d,steel=.041,ink=[.61,.62,.58])=>
        b.beam(id,upper(x,h,z),upper(a,k,d),steel,ink,STEEL);
      for(const side of [-1,1]){
        beam("body-"+side,side*.315,.384,-.55,side*.315,.384,.51,.070);
        beam("basket-side-hem-"+side,side*.396,.822,-.44,side*.348,.814,.66,.054);
        beam("basket-mid-bar-"+side,side*.377,.659,-.45,side*.330,.651,.63,.029);
        for(let i=0;i<9;i++){
          const z=-.43+i*.132;
          beam("basket-wire-"+side+"-"+i,side*.315,.414,z,side*(.388-i*.005),.822,z,.018);
        }
        beam("handle-bar-post-"+side,side*.374,.414,-.54,side*.39,.96,-.67,.053);
      }
      beam("handle-grip",-.426,.967,-.67,.426,.967,-.67,.073,[.93,.44,.18]);
      beam("front-rail",-.344,.811,.65,.344,.811,.65,.057);
      beam("rear-rail",-.393,.822,-.45,.393,.822,-.45,.051);
      for(let i=0;i<8;i++)beam("basket-floor-"+i,-.314,.431,-.44+i*.132,.314,.431,-.44+i*.132,.026);
      b.part("return-sticker",...upper(0,.707,.658),.38,.183,.026,BANNER,{...ENAMEL,yaw:Math.PI-fy,pitch:p.pitch});
      for(const [i,w] of p.readings.entries()){
        const side=i%2===0?-1:1,axle=i<2?1:-1,ink=i===1?BANNER:COAL;
        b.cylinder("wheel-"+i,w.x,w.y+Race.CASTER.radius,w.z,.116,.073,.125,ink,
          {shape:2,material:11,roll:Math.PI/2,yaw:Math.PI-fy,solid:false});
        beam("caster-strut-"+i,side*.304,.385,axle*.532,side*.327,.217,axle*.532,.041);
      }
    });
  }
  function draw(b,audio,state,eye){
    const p=state?.pose();
    if(!p||Math.hypot(eye[0]-p.x,eye[2]-p.z)>85)return;
    model(b,p);
    if(p.speed>.20)audio.push({id:"qing-cart-wheels",kind:"cart-rattle",x:p.x,y:p.y+.25,z:p.z,
      gain:Math.min(.64,.13+p.speed*.031),pitch:.65+p.speed*.023,radius:14});
  }
  function camera(p,first,limit,reduced){
    const head={x:p.x,y:p.y+.28,z:p.z},bodyYaw=p.yaw;
    const player={...head,yaw:bodyYaw,bodyYaw,showBody:!first,mode:"ride",seatBlend:1,
      transport:"trolley-race",crouch:0,speed:p.speed};
    const centre=[head.x,head.y+1.42,head.z];
    let eye=centre,yaw=bodyYaw,pitch=p.pitch*.36;
    if(!first){
      const owner=[head.x,head.y+.92,head.z];
      const behind=pose(p,.32,-3.94),target=[behind[0],head.y+2.36-p.pitch*2.7,behind[1]];
      const room=Math.max(0,Math.min(1,limit(owner,target)));
      if(room>.24){
        eye=owner.map((v,i)=>v+(target[i]-v)*room);
        const dx=owner[0]-eye[0],dz=owner[2]-eye[2];
        yaw=Math.atan2(dx,-dz);pitch=Math.atan2(owner[1]-eye[1],Math.hypot(dx,dz));
      }else{
        eye=centre;player.showBody=false;
      }
    }
    return {player,state:[...eye,yaw,pitch,reduced?0:p.roll*.15,p.speed,0],
      vehicle:{kind:"trolley-race",id:Race.ID,speed:p.speed,pose:p,phase:"riding"}};
  }
  return Object.freeze({COURSE,ACCESS,OPEN,BRIDGE_ID,RECOVERY,MAP,MARK,art,draw,camera});
});
