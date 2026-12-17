/* Twin Wings podium infill. The original apartment blocks, plaza slab,
 * canopy, outside shop sign and enclosing podium silhouette are preserved. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-longlight-mart"):root.CityShuttleLonglightMart,
    ()=>node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  else root.CityShuttleLonglightMartLot=api;
})(typeof globalThis==="object"?globalThis:this,function(M,actors){
  "use strict";
  const {X,Y,Z,SIZE:S,NODES:N,FOOD}=M;
  const enamel={material:21}, laminate={material:26,wx:.39,wy:.31},
    silver={material:21,solid:false},paint={material:23,solid:false},
    cloth={material:13,solid:false},ice={material:16,solid:false},lit={material:6,solid:false,emission:.41};
  const brick=[.41,.32,.27],navy=[.142,.254,.281],white=[.83,.86,.77],pale=[.69,.75,.67],
    slate=[.367,.452,.43],green=[.49,.796,.57],amber=[.97,.62,.21],orange=[.887,.387,.199],
    iceTint=[.35,.675,.715],pink=[.90,.47,.62];
  const tinge=[orange,green,pink,amber,white,iceTint];
  let profiles=null,clerk=null;
  function author(b,worldX,worldZ){
    // Old structure: 670.5..789.5 / 1414..1440 / .36..7.36.
    // Only the 21.9m ground-floor bay is removed from its collision mass.
    const ox=X-worldX,oz=Z-worldZ;
    const rect=(label,left,right,a,c,bottom,top,tint,option)=>b.part(label,(left+right)*.5-worldX,
      (bottom+top)*.5,(a+c)*.5-worldZ,right-left,top-bottom,c-a,tint,option);
    const p=S.podium,old={material:1,wx:7,wy:5,trim:"ivory",emission:.12};
    rect("grocery-podium",p.left,S.left,p.back,p.front,p.bottom,p.top,"glass",old);
    rect("grocery-podium-east",S.right,p.right,p.back,p.front,p.bottom,p.top,"glass",old);
    rect("grocery-podium-rear",S.left,S.right,p.back,S.back,p.bottom,p.top,"glass",old);
    rect("grocery-podium-overhead",S.left,S.right,S.back,p.front,S.ceiling,p.top,"glass",old);
    // Existing 42m frontage retains the warm pane except for the real opening.
    const a=X-S.gap*.5,c=X+S.gap*.5,front={material:10,wx:14,wy:3.9,trim:"glass",emission:.19};
    rect("convenience-front-left",714,a,Z-.12,Z+.12,.45,4.65,"warm",front);
    rect("convenience-front-right",c,756,Z-.12,Z+.12,.45,4.65,"warm",front);
    rect("convenience-mullion-head",a,c,Z-.12,Z+.12,2.98,4.65,navy,enamel);
    const part=(id,u,y,v,w,h,d,t,opt)=>b.part("mart-"+id,ox+u,y,oz+v,w,h,d,t,opt);
    const say=(id,word,u,y,v,t,size,opt)=>b.text("mart-"+id,word,ox+u,y,oz+v,t,size,opt);
    const lamp=(id,u,y,v,t,opt)=>b.light("mart-"+id,ox+u,y,oz+v,t,8,opt);
    const post=(id,u,y,v,rx,h,rz,t,opt)=>b.cylinder("mart-"+id,ox+u,y,oz+v,rx,h,rz,t,opt);
    part("threshold",0,Y+.008,-.04,S.gap-.06,.016,.57,slate,enamel);
    for(const n of [-1,1]){
      part("jamb-"+n,n*(S.gap*.5+.055),1.673,-.04,.102,2.65,.24,navy,enamel);
      part("parked-door-"+n,n*(S.gap*.5+.49),1.64,-.16,.84,2.55,.047,iceTint,ice);
      part("handle-"+n,n*(S.gap*.5+.223),1.42,-.072,.063,.552,.12,amber,silver);
    }
    // The exact canopy and sign height of the original hard frontage.
    b.part("convenience-awning",16,4.65,-52.1,43,.28,2.2,"teal");
    b.text("convenience-sign","MART",16,5.65,-52.8,"warm",1.2);
    part("night-fascia",-.11,3.51,.248,4.47,.59,.22,navy,enamel);
    say("night-type","LONG LIGHT 24H",-.12,3.53,.402,white,.286,lit);
    part("pin-arrow-one",-.2,Y+.014,4.9,.084,.015,1.24,amber,paint);
    part("pin-arrow-two",-.2,Y+.014,5.44,.54,.015,.104,amber,paint);
    part("wet-mat",.13,Y+.013,-1.11,2.77,.026,1.36,navy,cloth);
    for(let i=0;i<5;i++)part("wet-mat-tread-"+i,.13,Y+.027,-1.65+i*.237,2.54,.008,.043,slate,cloth);
    // Floor remains the original load-bearing plaza. These strips expose the
    // real aisle division, without faking a supporting raised tile.
    part("floor-strip",.24,Y+.004,-9.97,20.86,.008,19.41,pale,{material:24,wx:.92,wy:1.37,solid:false});
    for(const u of [-9.85,9.94])part("cooled-base-"+u,u,Y+.15,-11.48,.095,.30,18.08,green,enamel);
    for(const [i,u] of [-7,-2.30,2.78,7.14].entries()){
      part("troffer-"+i,u,3.83,-9.58,.42,.13,13.64,white,{...lit,emission:.36});
      lamp("troffer-bulb-"+i,u,3.72,-9.55,i<2?iceTint:[1,.75,.48],{emission:.77});
    }
    // Staff island, real scan surface, contactless box and pending receipt.
    part("till-base",5.25,Y+.44,-4.86,3.83,.88,.84,navy,enamel);
    part("till-side",3.65,Y+.55,-4.86,.33,1.11,.94,slate,enamel);
    part("till-top",5.25,Y+.94,-4.86,3.94,.116,.96,brick,laminate);
    part("till-pad",5.28,Y+1.01,-4.76,.80,.036,.54,white,silver);
    part("till-plate",5.28,Y+1.043,-4.76,.40,.022,.19,navy,silver);
    part("scanner-lens",5.28,Y+1.063,-4.76,.31,.015,.12,green,lit);
    part("printer",6.75,Y+1.055,-4.79,.47,.221,.40,pale,silver);
    part("printer-slot",6.75,Y+1.174,-4.79,.32,.019,.065,navy,silver);
    part("weight-tray",4.02,Y+1.00,-4.94,.67,.05,.59,slate,enamel);
    part("drawer-label",5.3,Y+.594,-4.383,1.82,.27,.021,amber,paint);
    say("checkout-type","CHECK OUT",5.30,Y+.60,-4.349,navy,.158,silver);
    // Bright cold case on the west wall, narrow snacks shelves in the middle.
    part("cold-rack",-7.95,Y+1.04,-5.63,1.18,2.08,3.45,navy,enamel);
    part("cold-door",-7.33,Y+1.08,-5.63,.057,1.84,3.11,iceTint,ice);
    for(const [j,udeep] of [.00,.26].entries()){
      const x=-7.32+udeep*.21;
      for(let i=0;i<4;i++){
        const z=-6.90+i*.83;
        part("cold-strip-"+j+"-"+i,x,Y+1.86-j*.29,z,.08,.047,.66,white,lit);
        for(let k=0;k<2;k++)post("cold-bottle-"+j+"-"+i+"-"+k,x+.07,Y+1.51-j*.29,z-.16+k*.28,.059,.253,.061,i%2?green:orange,silver);
      }
    }
    for(let i=0;i<4;i++){
      const y=Y+.35+i*.43;
      part("snack-shelf-"+i,-3.24,y,-11.33,1.09,.079,4.45,slate,enamel);
      part("snack-shelf-ticket-"+i,-2.71,y+.005,-11.33,.018,.068,4.41,amber,paint);
      for(let j=0;j<9;j++)
        part("snack-pack-"+i+"-"+j,-3.18+(j%3-1)*.106,y+.19,-13.28+j*.486,.349,.306,.284,tinge[(i*3+j)%tinge.length],{...cloth,yaw:.09*(j%3-1)});
    }
    for(const z of [-13.56,-9.10])part("snacks-support-"+z,-3.24,Y+1.04,z,1.095,2.10,.075,navy,enamel);
    part("backstock-partition",-5.8,Y+1.52,-17.2,9.46,3.04,.165,slate,enamel);
    part("backstock-partition-east",5.98,Y+1.52,-17.2,9.48,3.04,.165,slate,enamel);
    say("replenishment","STOCK",2.95,2.90,-17.07,white,.347,{...lit,emission:.25});
    // Two numbered bags, reachable crates and a separate heating station.
    part("hold-bottom",9.77,Y+.4,-7.89,1.0,.8,2.19,navy,enamel);
    part("hold-table",9.77,Y+.86,-7.89,1.12,.11,2.27,brick,laminate);
    for(const [i,z] of [-8.43,-7.48].entries()){
      part("hold-bag-"+i,9.66,Y+1.098,z,.40,.39,.46,FOOD[i===0?"bag014":"bag041"].color,cloth);
      say("hold-tag-"+i,i===0?"014":"041",9.447,Y+1.069,z,white,.126,{...silver,yaw:-Math.PI/2});
    }
    part("oven-table",7.66,Y+.405,-11.29,1.40,.81,2.37,navy,enamel);
    part("oven-top",7.66,Y+.845,-11.29,1.50,.112,2.45,white,laminate);
    part("oven-case",7.75,Y+1.195,-11.39,1.09,.59,1.08,slate,enamel);
    part("oven-window",7.171,Y+1.220,-11.48,.027,.348,.71,iceTint,ice);
    part("oven-knob",7.145,Y+1.313,-11.006,.059,.166,.162,amber,silver);
    part("oven-status-base",7.151,Y+1.165,-11.026,.045,.067,.076,navy,silver);
    for(const [i,v] of [-10.37,-12.32].entries()){
      part("rice-wrap-"+i,7.4,Y+.984,v,.29,.22,.33,i?orange:green,cloth);
    }
    part("stand-fragile",9.55,Y+.44,-14.34,1.18,.88,2.18,slate,enamel);
    say("fresh-tag","ONIGIRI",7.17,Y+1.65,-11.43,amber,.157,{...lit,yaw:-Math.PI/2});
    // Three legible aisle cues are flush with the original walking surface.
    for(const [i,q] of [N.cold,N.bags,N.heat].entries()){
      part("pin-"+i,q.u,Y+.010,q.v,.48,.014,.51,tinge[i],paint);
    }
  }
  function product(b,id,item,u,y,v,angle=0){
    const food=FOOD[item];
    if(!food)return;
    if(item==="lost"){
      b.part(id,u,y,v,.29,.019,.364,white,{...silver,yaw:angle});
      b.part(id+"-void",u,y+.013,v,.154,.008,.044,pink,paint);
    }else if(item.startsWith("bag")){
      b.part(id,u,y+.12,v,.31,.24,.41,food.color,{...cloth,yaw:angle});
      b.beam(id+"-handle",[u-.12,y+.225,v],[u+.12,y+.272,v],.038,amber,silver);
    }else if(item==="soy"||item==="citrus"){
      b.cylinder(id,u,y+.145,v,.071,.29,.068,food.color,silver);
      b.cylinder(id+"-cap",u,y+.306,v,.054,.052,.051,white,silver);
    }else{
      b.part(id,u,y+.092,v,.32,.184,.29,food.color,{...cloth,yaw:angle});
    }
  }
  function grip(world,reduced){
    if(world.sip){
      const n=reduced?.95:Math.min(1,world.sip.age/.33)*Math.min(1,Math.max(0,(1.7-world.sip.age)/.38));
      return [.24-.147*n,.97+.45*n,.36-.144*n];
    }
    return world.basket?[.233,.97,.34]:null;
  }
  function draw(b,audio,game,camera,observer,t,reduced){
    const range=Math.hypot(camera[0]-X,camera[2]-Z,camera[1]-Y);
    if(range>58)return null;
    const A=actors();
    profiles??=A.PROFILES.map((p,i)=>({...p,bag:false,top:[...p.top],cloth:i%2?[3,2]:[1,2]}));
    clerk??={...profiles[4],hat:[.312,.54,.49],top:[.398,.68,.551],bottom:[.176,.26,.286],apron:true,worn:false};
    const world=game.world(),hand=grip(world,reduced),frozen=reduced?0:t;
    const checkout={x:X+7.96,y:Y,z:Z-2.69,yaw:-Math.PI*.35};
    A.drawPerson(b,"longlight-fanjie",checkout,clerk,world.phase?"vendor":"wait",frozen,0,range,0);
    let people=1;
    for(const [i,p] of [world.guest,...world.leave].entries()){
      if(!p)continue;
      const pose={...p,lookYaw:p.gift?Math.PI*.12:0};
      A.drawPerson(b,"longlight-"+i+"-"+p.id,pose,profiles[p.profile],p.mode,frozen,p.mode==="walk"?1.93:0,range,p.travel);
      people++;
    }
    b.site("longlight-live","长明便利 · 小票、冷柜与回访",X,Z,
      "扫码确认、微波计时与老客回访改变真实摆台和收据，不更换任何街口碰撞。",()=>{
      const cue=world.state;
      const read=world.oven===null?green:world.oven<1.90?iceTint:world.oven<3.25?green:amber;
      b.ball("oven-status",7.12,Y+1.166,-11.031,.033,.043,.048,read,{...lit,emission:.74});
      const scanner=cue==="wrong"?pink:cue==="right"?green:iceTint;
      b.part("scanner-spot",5.28,Y+1.076,-4.76,.29,.014,.068,scanner,{...lit,emission:.69});
      if(hand&&observer&&!observer.transport&&observer.z<Z&&observer.z>S.back&&observer.x>S.left&&observer.x<S.right){
        const yaw=Math.PI-(observer.bodyYaw??(Math.PI-observer.yaw));
        const emit=new A.Emitter(b,{x:observer.x-X,y:observer.y,z:observer.z-Z,yaw,pitch:observer.pitch},"");
        const p=emit.point([hand[0],hand[1]-.13,hand[2]]);
        product(b,"shopping-carry",world.sip?.sku||world.basket,...p,yaw);
      }
      if(world.visible){
        const old=world.visible;
        product(b,"checkout-last",old.item,5.32,Y+1.055,-4.85,.14);
        b.part("printed-paper",6.73,Y+1.191,-4.63,.16,.014,.24,white,silver);
        b.part("printed-ink",6.73,Y+1.203,-4.63,.123,.013,.023,navy,paint);
      }
      if(world.guest?.gift){
        const r=world.guest.gift;
        product(b,"gift-at-till",r==="refund"||r==="missed"?"lost":
          world.guest.id==="soda"?"soy":world.guest.id==="bag"?"bag014":"warm",4.08,Y+1.038,-4.93);
      }
      const mark=String(world.best).padStart(2,"0");
      b.text("register-total",world.receipts?mark+"/06":"OPEN",5.34,Y+1.124,-4.578,
        world.best===6?green:amber,.101,lit);
    });
    const o=game.takeSound(),sounds={
      door:["browse-bell",.42],paper:["paper-rustle",.56],bag:["paper-rustle",.66],heat:["golf-strike",.25],
      ready:["browse-bell",.63],miss:["golf-strike",.32],scan:["golf-cup",.65],return:["browse-bell",.52]};
    if(o&&sounds[o.kind]){
      const [kind,gain]=sounds[o.kind];audio.push({id:"longlight-"+o.kind,kind,gain,radius:15,
        x:o.q.x,y:o.q.y+.92,z:o.q.z,oneShot:true,event:o.event});
    }
    if(range<24)audio.push({id:"longlight-cold-hum",kind:"interior",gain:.21,radius:13,x:N.cold.x,y:Y+1.1,z:N.cold.z});
    return people;
  }
  return Object.freeze({author,draw,grip,MARK:M.MARK,SPAWN:M.SPAWN,STREET:M.STREET});
});
