/* The west gate is built inside the existing parcel. Coordinates are relative
   to the centre of the shop frontage projected onto the cross street. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleWestGate=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const X=-953.2,Z=1669,GROUND=.425;
  const site={id:"nancang-allnight",name:"南倉里 · 通宵士多",x:X,y:GROUND,z:Z+3.24,yaw:Math.PI,pitch:-.08};
  const isShop=(builder,lot)=>builder.current.id.endsWith("/nancang")&&lot.id==="parcel-3-1-2";
  const signs=[
    ["通宵士多","OPEN  24  HOURS","#00716e","#fff2b9"],
    ["熱辣三串","3 FOR 8   /   GRILL","#a42a18","#ffdfa5"],
    ["冰鎮快樂水","COLD DRINKS   /   $ 5","#095e95","#e6fff7"],
    ["辣條專櫃","HOT SNACKS   /   $ 3","#bd3924","#fff0ad"],
    ["誠徵夜班","NIGHT SHIFT   + $ 36","#eebb55","#571b17"],
    ["鮮果直送","LOCAL CITRUS","#137057","#ffdb86"],
    ["南倉里","WEST GATE   /   1968","#9c2418","#ffe4ae"],
    ["街市西口","MARKET   /   WEST","#164f52","#ffedb5"],
    ["冰","24 H","#df4522","#ffefd3"],
    ["找零處","CHECKOUT","#165e4d","#fff1ce"]
  ];
  const red=[.88,.123,.058],jade=[.035,.49,.42],amber=[1,.535,.158],cream=[.96,.88,.685],
    steel=[.38,.46,.47],ink=[.064,.081,.089],wood=[.51,.31,.145],brass=[.79,.476,.134];
  const rail={material:21},trim={material:21,solid:false},plank={material:26,wx:.14,wy:.32},
    enamel={material:23,wx:.17,wy:.13},light={material:6,emission:1.38,solid:false};
  const goods=[
    {id:"snack",name:"辣条",price:3,heal:12,x:-2.28,z:5.94,sign:3,color:red},
    {id:"soda",name:"快乐水",price:5,heal:20,x:2.28,z:5.94,sign:2,color:[.046,.51,.89]}
  ];
  const register={id:"register",x:-.22,z:8.81};
  function makeSign(offset,b,id,x,y,z,w,h,yaw,index){
    b.part(id+"-frame",x,y,z,w+.07,h+.079,.117,ink,{...rail,yaw});
    const dx=Math.sin(yaw)*.071,dz=Math.cos(yaw)*.071;
    b.part(id+"-print",x+dx,y,z+dz,w,h,.034,cream,
      {material:20,yaw,solid:false,detail:offset+index});
  }
  function lamp(b,id,x,y,z,power,radius,tint,width=.18){
    b.part(id,x,y,z,width,.049,.088,tint,{...light,emission:power,parameter:radius});
  }
  function packet(b,id,x,y,z,item,i){
    if(item.id==="soda"){
      b.cylinder(id,x,y,z,.056,.215,.056,i%4?item.color:jade,trim);
      b.cylinder(id+"-lid",x,y+.112,z,.052,.012,.052,steel,trim);
      b.cylinder(id+"-label",x,y+.017,z,.057,.048,.057,cream,trim);
    }else{
      b.part(id,x,y,z,.108,.23,.066,i%3?red:amber,{...trim,roll:(i%3-1)*.09});
      b.part(id+"-seal",x,y+.025,z,.113,.05,.075,cream,trim);
    }
  }
  function store(b,sign){
    const north=Math.PI;
    b.part("shop-ceiling",0,3.535,7.35,5.81,.19,6.39,cream,{material:24,wx:.71,wy:.63});
    b.part("shop-roller",0,3.09,4.33,5.66,.24,.24,steel,{material:22,wy:.05});
    b.part("back-splash",0,1.72,10.51,5.74,2.62,.08,jade,enamel);
    for(const side of [-1,1]){
      const id="bay-"+side;
      b.part(id+"-glazing",side*1.94,1.98,4.27,1.74,2.04,.05,[.675,.929,.919],{material:16});
      b.part(id+"-sill",side*1.94,.699,4.27,1.74,.56,.106,jade,enamel);
      for(const j of [-1,1])b.part(id+"-frame-"+j,side*1.94+.87*j,1.74,4.27,.061,2.71,.13,steel,rail);
      for(const h of [1.28,1.35])b.part(id+"-frost-"+h,side*1.94,h,4.229,1.76,.043,.022,h>1.3?red:cream,trim);
      b.part(id+"-handle",side*1.17,1.57,4.19,.055,.49,.074,brass,rail);
      lamp(b,id+"-batten",side*1.45,3.32,6.1,3.64,5.4,[.94,1,.92],1.83);
      lamp(b,id+"-porch",side*1.62,3.35,3.50,3.2,5.6,[.43,.98,.91],1.82);
    }
    b.part("teal-fascia",0,3.36,3.22,7.31,.71,.21,jade,rail);
    for(const h of [3.05,3.62])b.part("shop-trace-"+h,0,h,3.095,7.29,.047,.032,h<3.2?amber:[.20,1,.89],light);
    sign(b,"name",0,3.36,3.075,2.7,.683,north,0);
    b.beam("blade-brace",[2.62,3.63,3.35],[2.62,3.63,1.95],.05,ink,trim);
    sign(b,"blade",2.62,3.04,2.47,1.02,1.015,-Math.PI/2,8);
    sign(b,"job",-1.85,2.17,4.14,1.08,.655,north,4);
    for(const item of goods){
      const side=Math.sign(item.x),id=item.id;
      b.part(id+"-cabinet",2.77*side,1.64,item.z,.18,2.41,2.08,steel,rail);
      b.part(id+"-plinth",2.52*side,.67,item.z,.68,.49,2.14,ink,rail);
      sign(b,id+"-banner",2.41*side,2.68,item.z,2.03,.38,-side*Math.PI/2,item.sign);
      for(let row=0;row<4;row++){
        const h=.951+row*.419;
        b.part(id+"-tray-"+row,2.52*side,h,item.z,.68,.06,2.14,cream,rail);
        b.part(id+"-stripe-"+row,2.17*side,h,item.z,.025,.048,2.14,item.color,trim);
        for(let i=0;i<11;i++)packet(b,id+"-"+row+"-"+i,2.37*side,h+.149,item.z-.887+i*.177,item,i+row);
      }
    }
    b.part("cash-wrap",-.72,.948,8.11,4.03,1.046,.68,jade,enamel);
    b.part("countertop",-.72,1.49,8.11,4.11,.075,.79,cream,rail);
    b.part("counter-edge",-.72,1.402,7.75,4.06,.064,.04,amber,light);
    b.part("register-base",-.22,1.594,8.16,.51,.154,.39,ink,rail);
    b.part("screen",-.22,1.827,8.16,.49,.32,.068,[.05,.18,.21],{...rail,pitch:.09});
    b.part("screen-glow",-.22,1.827,8.211,.42,.25,.018,[.085,.81,.72],{...light,pitch:.09});
    b.part("scanner-pad",.34,1.539,8.037,.32,.03,.39,ink,trim);
    b.part("scanner-beam",.34,1.561,8.037,.285,.017,.016,red,light);
    sign(b,"checkout",-.55,2.74,10.34,1.83,.59,north,9);
    lamp(b,"counter-light",0,3.29,8.79,4.24,5.5,[1,.84,.56],2.38);
    b.part("notice-board",-2.28,1.96,10.38,.98,1.26,.11,wood,plank);
    for(let k=0;k<6;k++)b.part("receipts-"+k,-2.47+.386*(k%2),1.598+Math.floor(k/2)*.393,10.31,.26,.31,.024,k===2?amber:cream,{...trim,roll:.1*Math.sin(k*8.)});
  }
  function lantern(b,id,x,y,z,r){
    b.ball(id+"-silk",x,y,z,r,r*1.096,r,[.98,.115,.037],light);
    for(let i=-3;i<=3;i++){
      const radius=r*(Math.sqrt(1-i*i*.064)+.01);
      b.cylinder(id+"-rib-"+i,x,y+i*r*.278,z,radius,.012,radius,[.64,.077,.024],trim);
    }
    for(const side of [-1,1])b.cylinder(id+"-cap-"+side,x,y+side*r*1.034,z,r*.427,.068,r*.427,brass,trim);
    b.cylinder(id+"-tassel",x,y-r*1.59,z,.026,r*.99,.026,amber,{...trim,parameter:1.8});
  }
  function arcade(b,sign){
    for(let k=0;k<3;k++){
      const x=[1.12,5.74,11.48][k],z0=k===2?-5.16:-4.15,z1=-z0,top=5.11+.42*k;
      const yAt=i=>top-1.31*Math.sin(Math.PI*i/16);
      for(let i=0;i<16;i++){
        const z=z0+(z1-z0)*i/16,step=(z1-z0)/16;
        b.beam("festoon-"+k+"-"+i,[x,yAt(i),z],[x,yAt(i+1),z+step],.028,ink,trim);
        if(i%4===2){
          const tag="globe-"+k+"-"+i;
          b.beam(tag+"-cord",[x,yAt(i),z],[x,yAt(i)-.239,z],.019,ink,trim);
          lantern(b,tag,x,yAt(i)-.484,z,.237);
        }else if(i%2){
          b.ball("bulb-"+k+"-"+i,x,yAt(i)-.064,z,.055,.083,.055,[1,.729,.309],light);
        }
      }
      lamp(b,"pool-"+k,x,yAt(8)-.041,0,6.2,7.56,[1,.56,.231],.06);
    }
    for(let k=0;k<3;k++){
      const x=k===2?11.48:5.74;
      for(const side of [-1,1]){
        const z=side*(k===2?5.16:4.15);
        if(k===2)b.cylinder("pole-"+side,x,3.20,z,.086,5.69,.086,ink,rail);
        else b.part("anchor-"+k+"-"+side,k===0?1.12:x,5.11+.42*k,z,.34,.49,.33,ink,rail);
      }
    }
    for(const side of [-1,1]){
      for(let i=0;i<4;i++){
        const x=9+i*1.876,z=side*3.30;
        b.part("ditch-"+side+"-"+i,x,.401,z,1.86,.019,.206,ink,trim);
        for(let j=0;j<8;j++)b.part("grate-"+side+"-"+i+"-"+j,x-.796+j*.228,.414,z,.097,.014,.198,steel,trim);
      }
      const z=side*4.785;
      b.part("portal-"+side,14.046,2.301,z,.312,3.85,.276,jade,enamel);
      for(const edge of [-1,1])b.part("neon-"+side+"-"+edge,13.862,2.32,z+edge*.081,.032,3.52,.034,[1,.443,.126],light);
      lamp(b,"gate-wash-"+side,13.698,3.92,z*.68,8.68,8.2,[1,.643,.392],1.13);
    }
    for(const h of [4.243,5.452]){
      b.part("brass-rail-"+h,14.251,h,0,.117,.084,11.03,brass,rail);
      b.part("rim-"+h,14.166,h,0,.051,.044,10.97,amber,light);
    }
    sign(b,"west-sign",14.2,4.855,-4.02,1.98,1.01,-Math.PI/2,6);
    sign(b,"market-sign",14.2,4.855,4.02,1.98,1.01,-Math.PI/2,7);
  }
  function stall(b,sign){
    // The awning is mounted below the first sill. Clear width through the centre stays over 4 m.
    for(let i=0;i<15;i++){
      const x=-1+i*.404,tint=i%2?[.875,.744,.52]:[.81,.124,.063];
      b.part("canvas-"+i,x,3.57,-3.164,.409,.049,2.15,tint,{...trim,pitch:.205});
      b.part("valance-"+i,x,3.20,-2.105,.409,.302,.049,tint,trim);
      b.cylinder("scallop-"+i,x,3.058,-2.105,.203,.05,.132,tint,{...trim,pitch:Math.PI/2});
    }
    for(const side of [-1,1]){
      const x=1.83+side*2.76;
      b.cylinder("stall-post-"+side,x,1.884,-2.27,.038,3.07,.038,steel,rail);
      b.beam("stay-"+side,[x,2.787,-2.27],[x,3.751,-4.175],.054,steel,rail);
    }
    b.part("grill",.44,.859,-2.932,2.36,.967,.879,[.273,.329,.314],enamel);
    b.part("grill-top",.44,1.373,-2.932,2.49,.096,.96,ink,rail);
    sign(b,"stall-name",.44,.90,-2.463,1.733,.55,0,1);
    sign(b,"stall-menu",1.88,2.23,-4.027,1.6,.78,0,1);
    sign(b,"fruit-basket",4.31,2.484,-2.83,1.55,.72,-Math.PI/2,5);
    b.beam("hanger",[4.31,2.79,-2.83],[4.31,3.42,-2.83],.051,ink,trim);
    for(const x of [.08,1.12,2.76,3.8])
      b.beam("lamp-fixing-"+x,[x,2.976,-2.61],[x,3.442,-2.61],.018,steel,trim);
    lamp(b,"bulb",.59,2.968,-2.613,3.87,5.383,[1,.618,.29],1.33);
    lamp(b,"bulb-two",3.274,2.968,-2.613,3.23,5.183,[1,.767,.409],1.26);
    for(let i=0;i<19;i++){
      const x=-.626+i*.112;
      b.part("bar-"+i,x,1.446,-2.932,.031,.033,.69,steel,trim);
      if(i%2)continue;
      b.part("skewer-"+i,x,1.504,-2.837,.025,.028,.73,wood,trim);
      for(let j=0;j<3;j++)b.ball("ball-"+i+"-"+j,x,1.517,-3.110+.148*j,.074,.062,.071,(i+j)%3?[.88,.384,.114]:amber,trim);
    }
    for(let i=0;i<3;i++){
      const x=2.25+i*.83;
      b.part("box-"+i,x,.675,-2.881,.793,.55,.87,i===1?jade:wood,plank);
      for(let j=0;j<3;j++)b.part("slat-"+i+"-"+j,x,.574+.207*j,-2.431,.78,.12,.046,wood,plank);
      for(let j=0;j<18;j++){
        const a=x-.289+(j%4)*.185+.043*Math.sin(j),z=-3.173+Math.floor(j%16/4)*.177;
        const h=1.01+(j>=16?.143:.036*Math.sin(4*j));
        b.ball("citrus-"+i+"-"+j,a,h,z,.106,.10,.103,i===0?[.994,.413,.036]:i===1?[.66,.825,.112]:[.909,.12,.061],trim);
        if(j%3===1)b.ball("leaf-"+i+"-"+j,a+.039,h+.088,z,.073,.019,.044,[.153,.399,.098],{...trim,roll:.32});
      }
    }
    for(let i=0;i<2;i++){
      const x=6.012+i*.79;
      b.cylinder("pot-"+i,x,.681,-3.02,.31,.578,.31,[.58,.184,.073],{...rail,parameter:1.27});
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        b.ball("fern-"+i+"-"+j,x+Math.sin(a)*.194,1.112+.134*(j%3),-3.02+Math.cos(a)*.194,.099,.414,.066,
          [.079,.292+.058*(j%4),.124],{...trim,yaw:a,pitch:.62+.2*(j%2)});
      }
    }
    b.part("intake",5.53,6.72,-4.172,1.142,.615,.529,steel,{material:22,wy:.043});
    b.part("old-drain",5.53,3.404,-4.016,.102,6.04,.102,steel,rail);
    for(let i=0;i<4;i++){
      const h=4.31+i*.139;
      for(let j=0;j<6;j++){
        const pt=k=>[-5.78+k*2.08,h-.28*Math.sin(k*.525),-3.99+.032*i];
        b.beam("service-wire-"+i+"-"+j,pt(j),pt(j+1),.027,ink,trim);
      }
    }
    b.beam("waste-pipe",[5.53,6.393,-4.02],[5.53,6.39,-3.651],.087,steel,trim);
    b.cylinder("drip-pan",5.53,.402,-3.651,.318,.041,.318,[.15,.28,.306],trim);
  }
  function author(b,offset){
    const sign=makeSign.bind(null,offset);
    b.site(site.id,site.name,X,Z,"菜市西口的通宵便利店，隔街是串烧摊和鲜果档。",()=>{
      store(b,sign);stall(b,sign);arcade(b,sign);
    },{kind:"shop",district:"nancang",bounds:[X-5.6,X+15,Z-5.5,Z+10.6]});
  }
  function animate(b,context,Actors){
    const {camera,time,inView,still,shift}=context;
    if(!inView(site,14,84))return 0;
    const near=Math.hypot(camera[0]-X,camera[2]-Z)<41;
    const t=still?1.13:time;
    b.site("west-gate-daily","菜市西口 · 炭火",X,Z,"炭炉烟气与排水管落水",()=>{
      if(near){
        for(let i=0;i<14;i++){
          const f=(t*.654+i*.618)%1,r=.069+f*.163;
          b.ball("smoke-"+i,.353+Math.sin(23*i)*.77+f*.252,1.55+f*1.83,-2.904+.124*Math.sin(t*3+i),
            r,r*1.67,r,[.923,.791,.624],{material:32,solid:false,detail:.24*(1-f)});
        }
        for(let i=0;i<3;i++){
          const f=(t/1.12+i/3)%1;
          b.ball("drip-"+i,5.53,6.36-5.925*f*f,-3.65,.013,.024+f*.024,.013,[.68,.87,.942],{...light,emission:.46});
          b.ball("splash-"+i,5.53+.12*Math.sin(i*4),.436+.092*Math.sin(f*3.14),-3.65+.077*Math.cos(i),.012,.011,.011,cream,trim);
        }
        b.cylinder("ripple",5.53,.433,-3.651,.045+.221*(t*3%1),.008,.045+.221*(t*3%1),[.273,.395,.45],trim);
      }
      if(shift?.carried&&context.player?.showBody){
        const p=context.player;
        packet(b,"pickup",p.x-X+Math.sin(p.bodyYaw)*.442,p.y+1.023,
          p.z-Z-Math.cos(p.bodyYaw)*.442,shift.carried,1);
      }
    });
    let count=0;
    function actor(id,x,z,yaw,n,mode,speed=0,travel=0){
      const pose={x:X+x,z:Z+z,y:z>4.2?GROUND:.38,yaw};
      if(!inView(pose,1.35,58))return;
      const profile=Actors.PROFILES[n];
      Actors.drawPerson(b,"west-gate-"+id,pose,profile,mode,time,speed,Math.hypot(camera[0]-pose.x,camera[2]-pose.z),travel);
      count++;
    }
    actor("skewers",.65,-3.78,Math.sin(.61*t)*.3,11,"vendor");
    if(!shift?.active)actor("clerk",-.31,9.25,Math.PI,21,"vendor");
    else{
      const travel=Math.min(4.59,shift.age*1.5);
      actor("customer-"+shift.served,-.69,2.51+travel,0,[16,8,21][shift.served],travel<4.59?"walk":"wait",travel<4.59?1.5:0,travel);
    }
    return count;
  }
  return Object.freeze({site,signs,isShop,goods,register,author,animate,X,Z});
});
