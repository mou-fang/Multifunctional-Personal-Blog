/* A small touring cast. Uses the city's actual people, articulated animals, light
   materials and positional sound. All stage dressing is dynamic, nonsolid geometry. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-dog-models.js"):root.CityShuttleDogModels,
    node?require("./city-shuttle-goose-models.js"):root.CityShuttleGooseModels,
    node?require("./city-shuttle-pigeon.js"):root.CityShuttlePigeon);
  if(node)module.exports=api;
  if(root)root.CityShuttleStreetActors=api;
})(typeof window!=="undefined"?window:globalThis,function(A,Dogs,Geese,Pigeon){
  "use strict";
  const orange=[1,.275,.028],lemon=[1,.78,.036],honey=[.96,.56,.053],white=[.98,.985,.98],
    mint=[.27,.94,.61],corp=[.045,.058,.09],cyan=[.24,.85,.94],magenta=[.92,.034,.78],
    red=[.91,.132,.119],brass=[.76,.43,.14],pink=[1,.51,.68],rubber=[.11,.107,.133],
    steel={material:21,trim:"ink"},shine={material:21,emission:.4},glow={emission:.9},cloth={material:13};
  const TAU=Math.PI*2,osc=(t)=>Math.sin(t*TAU)*.5+.5;
  const distance=(q,c)=>Math.hypot(q.x-c[0],q.y-c[1],q.z-c[2]);
  const look=(q,p)=>Math.atan2(p.x-q.x,p.z-q.z);
  const recipes=[
    ["guard","罗叔 · 平衡车物业","ward",12,"talk","horn"],
    ["inspector","谷师傅 · 巡查员","ward",6,"talk","cap"],
    ["marshal","圆锥路队长","cone",6,"taichi","cone"],
    ["agent","谢专员 · 复印处","ward",13,"talk","shades"],
    ["singer","岚姐 · 广场舞领队","ward",2,"taichi","bangle"],
    ["vendor","旺记 · 最后一根肠","vendor",11,"vendor","dog"],
    ["hawker","冼叔 · 过秤的","vendor",21,"vendor","tray"],
    ["believer","圆锥互助会 · 老冯","cone",17,"taichi","cone"],
    ["usher","圆锥互助会 · 小方","cone",1,"wait","cone"],
    ["stream","竖屏探店团 · 姜小鱼","live",19,"photograph","heart"],
    ["fan","竖屏探店团 · 反光板","live",10,"photograph","star"],
    ["cat","猫耳阿灿","live",5,"photograph","cat"],
    ["chain","镀金阿连","live",23,"phone","chain"],
    ["physicist","范工 · 地心试验班","lab",15,"talk","orbit"],
    ["repair","袁工 · 机房钥匙","lab",20,"phone","bars"],
    ["oracle","浏览器里的先知","lab",7,"wait","sign"],
    ["slide","没批到步行动画的小何","lab",4,"wait","tpose"],
    ["checker","巴黎限量贴图失踪款","live",22,"wait","checker"],
    ["broker","钟经理 · 横着赶车","live",13,"walk","crab"],
    ["lid","梁叔 · 锅盖方阵","ward",18,"wait","pot"],
    ["foam","唐姐 · 洗车顺便洗街","vendor",14,"talk","soap"],
    ["egg","荔姨 · 柏油煎蛋","vendor",16,"wait","egg"],
    ["snow","阿文 · 一点也不冷","live",1,"wait","ice"],
    ["aurora","夜班天文台 · 阿晞","lab",0,"photograph","halo"],
    ["gull","胸肌鸽 · 阿哑","pigeon",null,"flex","bird"]
  ];
  const NPCRecipeRegistry=Object.freeze(Object.fromEntries(recipes.map(([id,name,faction,base,mode,prop])=>
    [id,Object.freeze({id,name,faction,base,mode,prop})])));
  const lines={
    marshal:"别拽鸭脖，那儿接的是喇叭！",singer:"不是我踩错，音箱那头在称荔枝。",
    vendor:"面包我能再烤一份。肠是我自己的午饭！",hawker:"来，跟我数，一二三四，抹个零。",
    believer:"从前这里有车位。我们每周来纪念一次。",usher:"尖朝上的叫雪糕筒，朝下的得加两块钱。",
    stream:"家人们快看！啊？刚才没开播？",fan:"借个光，我举了半天反光板。",
    cat:"耳朵今天罢工，尾巴还在上班。",chain:"金链子出租，掉色按小时算。",
    physicist:"早知道先拿保温杯试一次。",repair:"都先退出测速软件，给我留一格。",
    oracle:"别看旁边，说的就是屏幕外那个你。",slide:"策划只批了我站着的预算。",
    checker:"贴图没丢，这是巴黎限量款。",broker:"横着走，考勤只扣我半天。",
    lid:"锅盖你举稳，排骨一会儿就熟。",foam:"洗一台车，顺带洗了半条街。",
    egg:"要几分熟？斑马线的白条不够烫。",snow:"我没哆嗦。这是手机在振。",
    aurora:"对焦别对到我的头发上。",gull:"咕。咕咕。加酱。"
  };
  function line(code){
    return NPCRecipeRegistry[code].name.split(" · ")[0]+"：『"+lines[code]+"』";
  }
  const animated={duck:["marshal","stream"],flock:["vendor","gull"],blackout:["repair","stream"],
    gravity:["slide","physicist"],cone:["believer","cat"],dance:["singer","hawker"],fans:["stream","fan"]};
  function cast(kind,env,salt){
    const oneOff={rain:"foam",heat:"egg",snow:"snow",hail:"lid",aurora:"aurora"}[env.mood]||
      (env.rush?"broker":["oracle","chain","checker","usher","cat","fan","oracle","stream"][salt%8]);
    const main=animated[kind];
    return [...main,main.includes(oneOff)?"oracle":oneOff];
  }
  function local(q,x,z,y=0){
    const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
    return {x:q.x+x*c+z*s,y:q.y+y,z:q.z-x*s+z*c,yaw:q.yaw};
  }
  function group(b,id,q,draw){
    b.site("street-"+id,"街坊临时舞台",q.x,q.z,"事件结束后，本地物件随演员一起撤离。",()=>{
      draw(new A.Emitter(b,q,""));
    });
  }
  function ding(out,id,kind,p,event,gain=.34,pitch=1){
    out.audio.push({id:"street-"+id,kind,x:p.x,y:p.y+.9,z:p.z,gain,pitch,radius:21,oneShot:true,event});
  }
  function ring(e,id,x,y,z,r,width,color,count=14,amount=1){
    for(let i=0;i<Math.ceil(count*amount);i++){
      const a=TAU*i/count,h=TAU*(i+.9)/count;
      e.beam(id+i,[x+r*Math.sin(a),y,z+r*Math.cos(a)],[x+r*Math.sin(h),y,z+r*Math.cos(h)],width,color,glow);
    }
  }
  function cone(e,id,x,y,z,k){
    const taper=(s,h,r,u,color)=>e.part(id+s,[x,y+h*k,z],[r*k,u*k,r*k],color,{shape:2,parameter:s==="tip"?.23:.68,material:21});
    e.part(id+"-pad",[x,y+.036*k,z],[.65*k,.072*k,.65*k],rubber);
    taper("foot",.227,.48,.33,orange);taper("stripe",.465,.343,.176,white);taper("tip",.698,.239,.32,orange);
  }
  function snack(e,id,x,y,z,scale,roll=0){
    e.ball(id+"-bun",[x,y,z],[.34*scale,.105*scale,.095*scale],honey,{roll});
    e.ball(id+"-sausage",[x,y+.03*scale,z+.045*scale],[.381*scale,.076*scale,.069*scale],red,{roll});
    for(let i=-2;i<3;i++)e.part(id+"-mustard"+i,[x+.113*i*scale,y+.046*scale,z+.11*scale],
      [.139*scale,.022*scale,.022*scale],lemon,{roll:i%2?.41:-.41});
  }
  function duck(e,x,y,z,s,detail){
    const vinyl={material:21,trim:honey};
    function body(key,u,v,w,a,c,d,color,opts=vinyl){e.ball(key,[x+u*s,y+v*s,z+w*s],[a*s,c*s,d*s],color,opts);}
    body("belly",0,.50,0,.89,.54,.97,lemon);
    body("neck",0,.884,.33,.49,.46,.45,lemon);
    body("head",0,1.166,.38,.602,.574,.55,lemon);
    body("bill",0,1.065,.914,.413,.099,.335,orange);
    body("chin",0,.984,.915,.34,.068,.284,[.93,.235,.018]);
    body("tail",0,.652,-.76,.27,.21,.37,lemon,{...vinyl,pitch:.46});
    for(const a of [-1,1]){
      body("wing"+a,.756*a,.55,-.135,.219,.307,.585,[1,.686,.051],{...vinyl,pitch:.13});
      body("eye"+a,.266*a,1.291,.855,.076,.088,.05,corp);
      if(!detail)continue;
      body("glint"+a,.25*a,1.32,.893,.022,.02,.012,white,glow);
      body("cheek"+a,.38*a,1.123,.775,.092,.052,.036,pink);
      body("naris"+a,.143*a,1.156,1.037,.021,.011,.045,brass);
      for(let i=0;i<3;i++)body("pinion"+a+"-"+i,(.894-i*.014)*a,.54-i*.051,-.185+.14*i,.086,.049,.235,honey,{...vinyl,pitch:.25});
    }
    if(detail)e.part("valve",[x,y+.757*s,z+.86*s],[.15*s,.126*s,.092*s],"ink",{shape:2,pitch:Math.PI/2});
  }
  function router(e,a,g,t){
    const open=g.open,bars=1+Math.floor(Math.min(3,g.value/.56*3));
    e.part("base",[0,.16,0],[1.48,.29,.96],corp,{...steel,shape:2});
    e.part("box",[0,.61,0],[1.35,.68,.81],brass,steel);
    e.part("lid",[0,1,0],[1.5,.13,.897],lemon,shine);
    e.part("leds",[0,.664,.412],[1.196,.305,.043],corp,steel);
    for(let i=0;i<3;i++){
      e.ball("ok"+i,[i*.24-.228,.67,.448],[.072,.072,.02],i<a.progress?mint:brass,i<a.progress?glow:steel);
    }
    for(const side of [-1,1]){
      e.beam("rod"+side,[side*.52,.91,-.24],[side*.86,2.02,-.29],.082,lemon,shine);
      e.ball("beacon"+side,[side*.86,2.02,-.29],[.088,.088,.088],open?mint:orange,glow);
    }
    for(let i=0;i<4;i++){
      const h=.21+i*.21,on=i<bars;
      e.part("bar"+i,[(i-1.5)*.231,1.159+h*.5+.025*Math.sin(t*2),.13],[.159,h,.132],
        on?(open?mint:lemon):"asphalt",on?glow:undefined);
    }
    if(a.chaos)e.part("note",[.5,.441,.426],[.211,.173,.019],pink,{roll:.13});
  }
  function bird(b,q,a,time,near,out){
    q={...q,yaw:look(q,a.site)};
    group(b,a.id+"-lifter",q,e=>{
      const flex=.09+Math.cos(time*3.8)*.076;
      e.ball("base",[0,.45,0],[.34,.36,.29],"blue");
      e.ball("chest",[0,.77,.058],[.408,.378,.313],"silver");
      e.ball("crop",[0,1.05,.121],[.225,.203,.196],"teal",shine);
      e.ball("head",[0,1.24,.146],[.205,.221,.195],"blue");
      e.ball("beak",[0,1.18,.351],[.059,.043,.112],honey);
      e.ball("band",[0,1.33,.14],[.205,.048,.21],red,cloth);
      for(const side of [-1,1]){
        const x=.177*side;
        e.ball("eye"+side,[x*.65,1.252,.3],[.034,.043,.03],corp);
        e.ball("pectoral"+side,[x,.802,.281],[.22,.167,.132],"ivory");
        e.ball("bicep"+side,[x*2.43,.854+flex,.02],[.163,.258,.169],"blue",{roll:side*.58});
        e.beam("forearm"+side,[x*3.13,.916+flex,.06],[x*2.79,1.173+flex,.123],.179,"silver");
        e.ball("fist"+side,[x*2.73,1.206+flex,.148],[.098,.123,.098],"roof");
        e.beam("leg"+side,[x,.29,0],[x,.052,.036],.043,"warm");
        for(let i=-1;i<=1;i++)e.beam("toes"+side+i,[x,.052,.036],[x+.076*i,.032,.205-.02*Math.abs(i)],.031,"warm");
      }
      if(a.chaos)snack(e,"loot",0,1.18,.426,.85);
    });
    out.animals++;out.visibleAnimals++;
    if(!near)return;
    const spot=local(q,.464,-.21);
    Pigeon.draw(b,"street-"+a.id+"-spotter",{...spot,walk:0,dip:osc(time*.5),spread:0},time,24);
    out.animals++;out.visibleAnimals++;
  }
  function accessory(e,prop,h,t,near,hot){
    const s=h/1.77;
    if(prop==="cone")cone(e,"hat",0,h-.048,0,.63);
    if(prop==="shades"){
      for(const side of [-1,1])e.part("lens"+side,[side*.061,h-.132,.123],[.111,.047,.041],corp,steel);
      e.part("rim",[0,h-.121,.132],[.245,.018,.024],"ink");
      e.beam("earpiece",[.111,h-.159,.016],[.215,h-.36,-.143],.017,"ivory");
      e.part("dossier",[.24,.97,.11],[.04,.36,.28],corp,steel);
    }
    if(prop==="cat"||prop==="heart"||prop==="star"||prop==="cap"){
      for(const side of [-1,1]){
        if(prop==="cat")e.part("ear"+side,[side*.103,h+.048,-.013],[.11,.171,.117],pink,{shape:2,parameter:.025,roll:-side*.39});
        else if(prop==="heart")e.ball("love"+side,[side*.046,h+.084,0],[.059,.086,.024],pink,{roll:-side*.58,emission:.45});
        else if(prop==="star")e.part("star"+side,[0,h+.104,0],[.17,.17,.035],lemon,{roll:side*.39,emission:.42});
        else e.part("chevron"+side,[side*.057,h-.034,.131],[.105,.023,.017],cyan,{roll:side*.25});
      }
    }
    if(prop==="horn"){
      e.part("platform",[0,-.073,0],[.61,.092,.25],corp,steel);
      for(const side of [-1,1])e.part("wheel"+side,[.319*side,-.071,0],[.255,.079,.255],rubber,{shape:2,roll:Math.PI/2});
      e.beam("grip",[.16,1.31,.32],[.16,1.52,.32],.056,"blue");
      e.part("bell",[.16,1.506,.409],[.249,.33,.249],white,{shape:2,parameter:.39,pitch:-Math.PI/2});
      e.ball("mouth",[.16,1.506,.579],[.108,.108,.012],"blue");
    }
    if(prop==="bars")for(let i=0;i<4;i++)e.part("meter"+i,[(i-1.5)*.073,h+.04+.047*i,0],[.048,.121+.087*i,.049],mint,glow);
    if(prop==="orbit"||prop==="halo"){
      ring(e,"halo",0,h+.119,0,.251,.022,cyan,9);
      if(prop==="orbit")e.ball("moon",[.251*Math.sin(t),h+.119,.251*Math.cos(t)],[.061,.061,.061],magenta,shine);
    }
    if(prop==="dog"||prop==="tray"||prop==="egg"){
      e.part("tray",[0,1.069*s,.317],[.601,.032,.289],prop==="egg"?corp:"silver",steel);
      if(prop==="dog")snack(e,"stock",0,1.147*s,.309,.674);
      else if(prop==="tray")for(const i of [-1,0,1])e.ball("fruit"+i,[i*.142,1.139*s,.304],[.071,.073,.074],i?red:"green");
      else{
        e.ball("egg",[0,1.107*s,.32],[.179,.022,.128],white);
        e.ball("yolk",[.031,1.133*s,.324],[.071,.035,.068],lemon);
      }
    }
    if(prop==="checker")for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      e.part("tile"+i+"-"+j,[(i-1.5)*.106,s*(.968+.112*j),.136],[.104,.112*s,.054],(i+j)%2?magenta:corp);
    }
    if(prop==="pot"){
      e.part("lid",[0,h+.05,0],[.709,.057,.709],"silver",{...steel,shape:2});
      e.part("knob",[0,h+.122,0],[.136,.12,.136],corp,{shape:2});
    }
    if(prop==="sign"){
      e.part("card",[0,1.203,.341],[.922,.457,.041],hot?lemon:"ivory",{...steel,roll:.04});
      // Angle brackets around an eye: a tiny paper reminder that this world is a web page.
      for(const a of [-1,1])for(const j of [-1,1])e.beam("angle"+a+j,[.378*a,1.204,.371],[.241*a,1.204+.104*j,.371],.037,corp);
      e.ball("eye",[0,1.204,.369],[.16,.104,.026],white);
      e.ball("pupil",[.018,1.204,.386],[.069,.069,.025],corp);
    }
    if(prop==="bangle")for(const side of [-1,1])e.ball("ear"+side,[.142*side,h-.197,.028],[.026,.049,.026],lemon,shine);
    if(prop==="chain")for(let j=-3;j<=3;j++)e.ball("gold"+j,[j*.047,1.177+.026*Math.abs(j),.148],[.035,.034,.026],lemon,shine);
    if(prop==="crab")e.part("briefcase",[.283,.711,.078],[.115,.298,.41],"roof",steel);
    if(prop==="soap"){
      e.part("bucket",[.32,.195,.127],[.388,.385,.388],cyan,{shape:2,parameter:1.24});
      for(let i=0;i<(near?13:4);i++){
        const y=(t*.34+i*.398)%1.7,r=.025+i*.007;
        e.ball("bubble"+i,[.325+.17*Math.sin(i+t*1.8),.323+y,.267+.119*Math.sin(i*t*.1)],
          [r,r,r],[pink,cyan,mint,honey][i%4],shine);
      }
    }
    if(prop==="ice")for(let j=0;j<5;j++)e.part("icicle"+j,[(j-2)*.137,.31,.167],[.163,.635,.179],cyan,{shape:2,parameter:.1});
  }
  function resident(b,id,q,code,s,near,out){
    const recipe=NPCRecipeRegistry[code],{prop,base,name}=recipe;
    let mode=recipe.mode;
    const profile={...A.PROFILES[base]},t=s.reduced?0:s.t;
    const pose={...q,name,lookYaw:0};
    const h=profile.height,k=h/1.77;
    if(code==="agent")profile.top=corp;
    if(code==="cat"){profile.cat=true;profile.top=[.51,.25,.62];}
    if(code==="chain")profile.jewelry=true;
    if(prop==="tpose"){
      pose.y+=.064+.014*Math.sin(t*1.4);
      pose.handTargets=[[-.784*k,1.378*k,0],[.784*k,1.378*k,0]];
    }
    if(prop==="cone"||prop==="bangle"){
      pose.handTargets=[[-.427,1.32+.346*Math.sin(t*3),.222],[.427,1.32-.346*Math.sin(t*3),.222]];
    }
    if(prop==="horn"){pose.y+=.202;pose.handTargets=[[-.296,1.032,.15],[.16,1.35,.319]];}
    if(prop==="dog"||prop==="tray"||prop==="sign"||prop==="egg"){
      pose.handTargets=[[-.249,1.066*k,.29],[.249,1.066*k,.29]];
    }
    if(prop==="ice")pose.roll=.033*Math.sin(t*13);
    if(prop==="pot")pose.handTargets=[[-.277,h-.015,.092],[.277,h-.015,.092]];
    if(s.active?.kind==="gravity"&&s.goal.value===3&&code==="physicist"){
      pose.crouch=.85;mode="wait";
    }
    if(prop==="sign"&&s.active?.shot)pose.yaw=look(pose,s.player);
    const walking=mode==="walk",speed=walking?.83:0;
    A.drawPerson(b,"street-"+id,pose,profile,mode,t,speed,near?9:55,t*speed);
    out.people++;out.visiblePeople++;
    if(prop!=="tpose")group(b,id+"-costume",pose,e=>accessory(e,prop,h,t,near,s.active?.shot));
  }
  function stageActors(b,a,s,near,out){
    const site=a.site,t=s.reduced?0:a.age;
    for(let i=0;i<a.cast.length;i++){
      const code=a.cast[i],here=site.cast[i],id=a.id+"-"+i;
      if(i===2&&!near)continue;
      if(code==="gull"){bird(b,here,a,t,near,out);continue;}
      const moving=code==="slide"||code==="broker",bobbing=code==="singer"||code==="believer"||code==="usher";
      const inward=i===2?0:(osc(t*.29+i*.5)-.5)*.14;
      let pose=local(here,i===0?inward:-inward,moving?Math.sin(t*1.35)*.42:0);
      pose.yaw=look(pose,a.kind==="fans"?s.player:site);
      if(bobbing)pose.yaw+=.45*Math.sin(t*3.5);
      if(code==="slide"&&s.goal.value===.1)pose.y+=.53+.147*Math.sin(t);
      if(code==="broker")pose.yaw=site.yaw+Math.PI/2;
      resident(b,id,pose,code,s,near,out);
    }
  }
  function stageProps(b,s,near,out){
    const {active:a,goal:g}=s,site=a.site,t=s.reduced?0:a.age;
    const fixed=a.kind==="duck"||a.kind==="cone"||a.kind==="gravity",focus=a.order[a.progress];
    const pulse=g.open?mint:honey;
    if(fixed){
      for(let i=0;i<3;i++){
        const done=a.order.indexOf(i)<a.progress,peg=site.pegs[i];
        if(done&&a.kind==="gravity")continue;
        group(b,a.id+"-anchor-"+i,peg,e=>{
          if(a.kind==="duck"){
            e.part("cleat",[0,.081,0],[.331,.161,.296],"silver",steel);
            e.beam("post",[0,.08,0],[0,.46,0],.101,"ink");
            e.part("catch",[0,.45,0],[.319,.119,.129],done?mint:orange,shine);
          }else if(a.kind==="gravity"){
            const high=g.value===.1,y=high?1.585+.163*Math.sin(t*2+i):.189;
            const k=high?.31*Math.sin(t+i):0;
            e.part("parcel",[0,y,0],[.46,.365,.448],i===focus?lemon:"violet",{...steel,roll:k});
            e.part("strap",[0,y,0],[.091,.39,.475],corp,{roll:k});
            e.ball("shadow",[0,.015,0],[.25,.006,.256],"ink",{material:25});
          }else{
            const top=new A.Emitter(b,{...peg,y:peg.y+(done?0:.253),roll:done?0:(i===1?.5:-.5)*Math.PI},"");
            cone(top,"tipped",0,0,0,.86);
          }
        });
      }
    }
    group(b,a.id+"-target",g.target,e=>{
      const r=fixed?.498:.658;
      ring(e,"guide",0,.042,0,r,.062,white,near?15:8);
      const y=.728+.043*Math.sin(t*3);
      if(g.open||!fixed){
        for(const side of [-1,1])e.beam("down"+side,[side*.139,y+.201,0],[0,y+.045,0],.065,pulse,glow);
      }
      if(a.kind==="dance")ring(e,"beat",0,.071,0,.27+.7*g.value,.054,lemon,12);
      if(a.kind==="fans")for(const side of [-1,1])e.ball("shoe"+side,[.179*side,.049,0],[.093,.021,.21],mint,shine);
    });
    group(b,a.id+"-prop",site,e=>{
      if(a.kind==="duck"){
        const k=site.r*(.56+.046*Math.min(a.chaos,3)-a.progress*.054);
        const z=-.07,x=.23*Math.sin(t*1.43)/(a.progress+1),y=.27+.334*osc(t*.247)*(1-a.progress*.3);
        duck(e,x,y,z,k,near);
        for(let i=0;i<3;i++){
          const u=i*TAU/3,peg=site.pegs[i],px=Math.sin(u)*site.r,pz=Math.cos(u)*site.r;
          const done=a.order.indexOf(i)<a.progress;
          const center=[x+px*.47,y+.264*k,z+pz*.47];
          const tip=[px,peg.y-site.y+.48,pz];
          const loose=[px*.778+.105*Math.sin(t*2+i),y+.53+.12*Math.cos(t*2+i),pz*.778];
          e.beam("rope"+i,center,done?tip:loose,.029,done?mint:white);
          if(!done)e.ball("tag"+i,loose,[.066,.081,.046],red);
        }
      }else if(a.kind==="blackout")router(e,a,g,t);
      else if(a.kind==="flock"){
        const f=s.reduced?.5:g.value;
        const x=(1-2*f)*site.r*.87,y=.98+.879*Math.sin(f*Math.PI);
        snack(e,"arc",x,y,Math.sin(f*Math.PI)*site.r*.65,1.11);
      }else if(a.kind==="gravity"){
        e.part("cart",[0,.291,0],[.847,.439,.699],corp,steel);
        for(const side of [-1,1])e.part("wheel"+side,[side*.401,.127,0],[.24,.1,.24],"silver",{shape:2,roll:Math.PI/2});
        e.part("tray",[0,.54,0],[.895,.074,.745],honey);
        for(let i=0;i<a.progress;i++)e.part("saved"+i,[(i-.5)*.327,.736,0],[.311,.319,.317],mint);
        ring(e,"field",0,.67,0,.491,.032,cyan,10);
      }else if(a.kind==="cone"){
        cone(e,"grand",0,0,0,1.69);
        ring(e,"crown",0,1.581+.037*Math.sin(t),0,.294,.05,honey,10);
      }else if(a.kind==="dance"){
        e.part("speaker",[0,.653,0],[.784,1.277,.69],corp,steel);
        for(let i=0;i<2;i++){
          const y=.357+.555*i;
          e.part("speaker-ring"+i,[0,y,.348],[.517,.045,.517],orange,{shape:2,pitch:Math.PI/2});
          e.part("speaker-face"+i,[0,y,.377],[.461,.037,.461],"roof",{shape:2,pitch:Math.PI/2});
          e.ball("speaker-cap"+i,[0,y,.401],[.16,.16,.086],g.open?lemon:"ink");
        }
        if(!s.reduced)ring(e,"echo",0,.15,0,.43+g.value*site.r,.048,honey,12);
      }else{
        e.beam("stand",[0,.065,0],[0,1.44,0],.055,corp);
        for(let i=0;i<3;i++)e.beam("leg"+i,[0,.584,0],[.321*Math.sin(i*TAU/3),.035,.321*Math.cos(i*TAU/3)],.041,corp);
        e.part("phone",[0,1.48,0],[.225,.356,.059],corp,steel);
        e.ball("camera",[.044,1.596,.035],[.044,.044,.011],cyan,glow);
      }
    });
    const sound={flock:"pigeon-coo",dance:"vote-tap",duck:"goose-honk",blackout:"browse-bell",
      fans:"opening-clap",cone:"paper-rustle",gravity:"vote-tap"}[a.kind];
    if(a.age<.25||a.kind==="dance"&&g.open||a.kind==="flock"&&g.open)
      ding(out,"case-"+a.kind,sound,site,a.salt*100+g.beat,.27,a.kind==="duck"?.71:1);
    if(a.progress)ding(out,"success","browse-bell",site,a.salt*100+a.progress,.26,1+a.progress*.1);
  }
  function bot(e,t){
    const rock=Math.sin(t*3.6)*.038;
    for(const side of [-1,1]){
      e.part("tread"+side,[side*.391,.233,0],[.294,.43,.807],corp,steel);
      for(let i=0;i<3;i++)e.part("hub"+side+"-"+i,[side*.532,.232,(i-1)*.253],
        [.22,.059,.22],orange,{shape:2,roll:Math.PI/2});
      e.beam("piston"+side,[side*.39,.366,0],[side*.253,.947,0],.166,"silver",steel);
      e.beam("clerk"+side,[side*.475,1.151,0],[side*.72,.993+rock,.219],.179,lemon,steel);
      e.part("stamp"+side,[side*.72,.827+rock,.215],[.365,.176,.366],red,{shape:2});
    }
    e.part("chest",[0,1.082+rock,0],[.971,.536,.461],lemon,steel);
    e.part("printer",[0,1.131+rock,.237],[.559,.092,.06],"ink");
    e.part("ticket",[0,1.021+rock,.29],[.296,.217,.024],white,{pitch:-.35});
    e.part("screen",[0,1.567+rock,0],[.768,.376,.437],corp,steel);
    for(const side of [-1,1])e.part("eye"+side,[side*.157,1.571+rock,.237],[.145,.071,.025],mint,glow);
    cone(e,"hat",0,1.763+rock,0,.426);
  }
  function admin(b,o,s){
    const c=o.cursor,f=Math.min(1,c.age/4.5),q={...c,yaw:-(s.player.yaw||0)};
    group(b,o.id+"-select",q,e=>{
      // A ring is consistent with the actual hit test and the map's circular marker.
      ring(e,"capture",0,.065,0,c.bound,.072,white,24);
      ring(e,"timer",0,.067,0,c.bound+.138,.065,red,24,f);
      for(let i=0;i<4;i++){
        const h=i*Math.PI/2+.25;
        e.part("handle"+i,[c.bound*Math.sin(h),.099,c.bound*Math.cos(h)],[.23,.133,.23],white,glow);
      }
    });
    const hover=s.reduced?2.4:2.65+4.6*(1-f)**2;
    const arrow=local(q,.15,-1.05,hover);
    group(b,o.id+"-cursor",arrow,e=>{
      const pts=[[0,0],[.094,1.698],[.443,1.322],[.851,2.053],[1.17,1.884],[.765,1.16],[1.271,1.09]];
      const tris=[[0,1,2],[0,2,5],[0,5,6],[2,3,4],[2,4,5]];
      for(let i=0;i<tris.length;i++){
        const tri=tris[i].map(j=>e.point([pts[j][0],pts[j][1],0]));
        b.triangle("cursor-"+i,tri,white,{solid:false,emission:.75});
        b.triangle("back-"+i,[tri[0],tri[2],tri[1]],white,{solid:false,emission:.75});
      }
      for(let i=0;i<pts.length;i++){
        const j=(i+1)%pts.length;
        e.beam("ink"+i,[...pts[i],0],[...pts[j],0],.077,corp);
      }
    });
    const drop=s.reduced?.2:Math.max(0,2.9-4*f);
    group(b,o.id+"-airdrop",local(c,0,-3.65,drop),e=>{
      cone(e,"road",1.26,0,0,1.945);
      duck(e,-1.23,.084,0,.88,false);
    });
  }
  function pursuit(b,s,out,camera){
    const o=s.order,q=o.deputy,rank=o.rank,time=s.reduced?0:o.age;
    if(s.t-o.honk<.28)ding(out,"honking","horn",s.player,o.honk,.35,1.21);
    const near=distance(q,camera)<20;
    if(o.cursor){
      admin(b,o,s);ding(out,"select","vote-tap",o.cursor,o.id+"-"+Math.floor(o.cursor.age),.36,.85);
      return;
    }
    if(distance(o.site,camera)<48){
      group(b,o.id+"-fines",o.site,e=>{
        for(let i=0;i<o.rank;i++)cone(e,"ticket-"+i,(i-(o.rank-1)*.5)*.61,.01,-1.57,.74);
      });
    }
    if(distance(q,camera)>39)return;
    if(rank===5)group(b,o.id+"-machine",q,e=>bot(e,time));
    else{
      resident(b,o.id+"-deputy",q,["","guard","inspector","marshal","agent"][rank],s,near,out);
      if(rank===2){
        const pup=local(q,.692,.447);
        if(o.goose)Geese.goose(b,"street-"+o.id+"-goose",pup,{time,speed:o.pace,travel:o.travel,honk:osc(time),near});
        else Dogs.draw(b,{id:"street-"+o.id+"-dog",pose:pup,model:"shiba",age:time,speed:o.pace,travel:o.travel,bark:time%3<.4},null,near);
        out.animals++;out.visibleAnimals++;
      }
    }
    ding(out,"warning",rank===2?o.goose?"goose-honk":"dog-bark":rank===5?"vote-tap":"paper-rustle",
      q,o.id+"-"+o.rank+"-"+Math.floor(o.age/5),.24,.91);
  }
  function draw(b,camera,aspect,s){
    const out={people:0,visiblePeople:0,animals:0,visibleAnimals:0,audio:[]};
    if(!s.player||s.disaster)return out;
    if(s.active){
      const d=distance(s.active.site,camera),near=d<22;
      if(d<51){
        stageProps(b,s,near,out);
        stageActors(b,s.active,s,near,out);
      }
    }
    if(s.order)pursuit(b,s,out,camera);
    return out;
  }
  return Object.freeze({NPCRecipeRegistry,cast,line,draw});
});
