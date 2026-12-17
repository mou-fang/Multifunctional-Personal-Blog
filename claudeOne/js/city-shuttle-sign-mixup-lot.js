/* Real lithographed letter plates, bowls and fixture art at the old noodle-shop façade. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-sign-mixup.js"):root.CityShuttleSignMixup);
  if(node)module.exports=api;
  if(root)root.CityShuttleSignMixupLot=api;
})(typeof window!=="undefined"?window:globalThis,function(M){
  "use strict";
  const F=M.FIELD,P=M.POST,N=M.N,Y=M.Y,MARK=Object.freeze({id:M.ID,name:"骑楼面馆 · 招牌误会",x:F.x,y:F.y,z:F.z});
  const JIG=Object.freeze({x:-489.55,y:Y+1.18,z:1390.79,yaw:-Math.PI/2}),
    RACK=Object.freeze({x:-489.66,z:1391.55}),COOK=Object.freeze({x:-489.41,z:1388.83}),
    DISH=Object.freeze({x:-489.52,y:Y+1.04,z:1389.13}),SERVE=Object.freeze({x:-488.91,y:Y+1.045,z:1392.42}),
    HOST=Object.freeze({x:-489.04,z:1387.57,yaw:-1.43});
  const INK=[.11,.15,.14],BONE=[.96,.88,.68],CHALK=[1,.94,.79],TEAL=[.14,.41,.45],RED=[.64,.20,.12],
    STEEL=[.51,.54,.50],WARM=[.92,.53,.19],MILK=[.92,.94,.86],NOODLE=[1,.72,.35],BROTH=[.91,.54,.19],
    PAPRIKA=[.68,.21,.17],SCALLION=[.31,.60,.23],BLACK=[.19,.23,.21],
    METAL={solid:false,material:21},ENAMEL={solid:false,material:22},PAPER={solid:false,material:17},
    WOOD={solid:false,material:26},CERAMIC={solid:false,material:10},GLOW={solid:false,material:6,emission:.46};
  const LETTER=Object.freeze({
    "汤":[[[.15,.80],[.26,.72]],[[.10,.59],[.22,.51]],[[.17,.25],[.29,.36]],
      [[.44,.80],[.83,.80],[.61,.61],[.89,.61],[.86,.26],[.78,.21]],[[.63,.57],[.49,.31]],[[.78,.56],[.63,.30]]],
    "拌":[[[.11,.61],[.38,.61]],[[.27,.78],[.27,.24],[.17,.21]],[[.11,.39],[.40,.47]],
      [[.53,.78],[.60,.67]],[[.85,.80],[.76,.68]],[[.48,.60],[.90,.60]],[[.47,.46],[.94,.46]],[[.70,.68],[.70,.22]]],
    "面":[[[.12,.82],[.87,.82]],[[.52,.80],[.42,.68]],[[.20,.68],[.81,.68],[.81,.25],[.20,.25],[.20,.68]],
      [[.38,.67],[.38,.26]],[[.63,.67],[.63,.26]],[[.38,.53],[.63,.53]],[[.38,.40],[.63,.40]]]
  });
  function point(p,u,v,d=0){
    const a=Math.sin(p.yaw),c=Math.cos(p.yaw);
    return [p.x+u*c+d*a,p.y+v,p.z-u*a+d*c];
  }
  function drawLetter(b,id,p,char,size,color){
    for(const [i,stroke] of LETTER[char].entries())for(let j=1;j<stroke.length;j++){
      const part=([u,v])=>point(p,(u-.5)*size,(v-.5)*size,.036);
      b.beam(id+"-"+i+"-"+j,part(stroke[j-1]),part(stroke[j]),size*.048,color,GLOW);
    }
  }
  function panel(b,id,p,kind,width=.435,height=.49){
    const box=(suffix,u,v,d,w,h,x,tint,opts)=>b.part(id+"-"+suffix,...point(p,u,v,d),w,h,x,tint,{...opts,yaw:p.yaw});
    const color=kind==="面"?TEAL:M.MENU[kind]?.color||RED;
    box("enamel",0,0,0,width,height,.064,color,ENAMEL);
    const char=kind==="面"?"面":M.MENU[kind].glyph;
    for(const side of [-1,1]){
      box("edge-"+side,0,height*.48*side,.014,width+.012,.025,.073,BONE,METAL);
      box("end-"+side,side*width*.49,0,.014,.024,height,.072,STEEL,METAL);
      const hole=point(p,side*width*.39,height*.324,.037);
      b.ball(id+"-brass-"+side,...hole,.018,.018,.010,WARM,METAL);
    }
    box("back-spline",0,0,-.044,.053,height*.70,.031,INK,METAL);
    box("tab",width*.31,height*.54,-.022,.065,.058,.050,WARM,METAL);
    drawLetter(b,id+"-ink",p,char,height*.78,CHALK);
  }
  function staticArt(b,ground){
    const floor=(x,z)=>{const q=ground?.(x,z,1.3,1.6);return Number.isFinite(q)?q:Y;};
    function base(id,p,h,w,a,d,t,opts=METAL){b.part(id,p.x,floor(p.x,p.z)+h,p.z,w,a,d,t,opts);}
    function shelf(id,p,w,d,h,tint){
      const floorY=floor(p.x,p.z),leg=h-.038;
      for(const along of [-1,1])for(const side of [-1,1])
        b.part(id+"-leg-"+along+"-"+side,p.x+along*w*.342,floorY+leg*.5,p.z+side*d*.39,.058,leg,.066,STEEL,METAL);
      b.part(id+"-support-rail",p.x+w*.342,floorY+h-.152,p.z,.046,.240,d*.82,STEEL,METAL);
      b.part(id+"-counter",p.x,floorY+h,p.z,w,.083,d,tint,WOOD);
    }
    const bx=P.x+.04,by=P.y,bz=P.z;
    for(const s of [-1,1]){
      b.part("mixup-board-bolt-"+s,bx+.06,by+.45*s,bz,.103,.065,1.24,STEEL,METAL);
      b.part("mixup-board-hanger-"+s,bx+.060,by,bz+s*.65,.12,.50,.054,STEEL,METAL);
    }
    b.part("mixup-board-backer",bx+.010,by,bz,.075,.61,1.18,BLACK,METAL);
    b.part("mixup-board-edge",bx-.053,by-.295,bz,.095,.045,1.20,BONE,WOOD);
    b.part("mixup-slot-cutout",bx-.044,by,bz-.276,.037,.53,.450,INK,WOOD);
    for(const side of [-1,1])b.part("mixup-slot-pin-"+side,bx-.077,by+.165,bz-.276+.156*side,.047,.045,.055,WARM,METAL);
    const fixed={...P,x:P.x-.089,z:P.z+.275};
    panel(b,"mixup-fixed-noodle",fixed,"面");
    shelf("mixup-letter-rack",RACK,.67,.86,.92,INK);
    shelf("mixup-cook-table",COOK,.73,1.158,1.0,BONE);
    shelf("mixup-serving-lip",{x:SERVE.x,z:SERVE.z},.34,.51,1.004,TEAL);
    const fj=floor(JIG.x,JIG.z);
    b.part("mixup-jig-foot",JIG.x,fj+.045,JIG.z,.51,.09,.36,INK,METAL);
    b.part("mixup-jig-upright",JIG.x,fj+.55,JIG.z,.071,1.10,.07,STEEL,METAL);
    b.part("mixup-jig-crosshead",JIG.x,fj+1.111,JIG.z,.112,.073,.544,STEEL,METAL);
    for(const side of [-1,1])b.part("mixup-jig-handle-"+side,JIG.x,fj+1.11,JIG.z+side*.242,.17,.089,.095,WARM,METAL);
    const pot={x:COOK.x+.09,z:COOK.z-.35},py=floor(pot.x,pot.z);
    b.cylinder("mixup-pot-body",pot.x,py+1.154,pot.z,.143,.225,.14,INK,METAL);
    b.cylinder("mixup-pot-lid",pot.x,py+1.269,pot.z,.153,.032,.152,STEEL,METAL);
    b.ball("mixup-pot-thumb",pot.x,py+1.302,pot.z,.035,.023,.037,WARM,WOOD);
    for(const side of [-1,1])b.part("mixup-pot-handles-"+side,pot.x,py+1.202,pot.z+side*.16,.081,.039,.084,INK,METAL);
    const sauce={x:COOK.x+.09,z:COOK.z+.329};
    base("mixup-sesame-tin",sauce,1.143,.153,.210,.16,RED,ENAMEL);
    base("mixup-sesame-cap",sauce,1.262,.173,.029,.18,TEAL,METAL);
    const receipt={x:-489.26,z:1387.66};
    base("mixup-read-fin",receipt,.66,.063,1.32,.071,STEEL);
    base("mixup-read-foot",receipt,.033,.30,.066,.265,INK);
    base("mixup-folded-order-slip",receipt,1.306,.058,.268,.425,BONE,PAPER);
    for(let j=0;j<3;j++)base("mixup-order-ink-"+j,{x:receipt.x-.033,z:receipt.z+.024},1.391-j*.066,
      .012,.013,.228-j*.03,j===2?TEAL:INK,GLOW);
    for(const q of [N.watch,N.rack,N.mount,N.cook,N.serve])
      base("mixup-floor-tick-"+q.id,{x:q.x+.29,z:q.z},.004,.19,.006,.21,q===N.mount?TEAL:RED,GLOW);
  }
  function meal(b,id,p,kind,t,reduced,cookProgress=1){
    if(kind==="soup"){
      b.cylinder(id+"-white-bowl",p.x,p.y+.028,p.z,.138,.056,.136,MILK,{...CERAMIC,parameter:.78});
      const ring=(a,r,h)=>[p.x+Math.cos(a)*r,p.y+h,p.z+Math.sin(a)*r];
      for(let i=0;i<13;i++){
        const a=i/13*Math.PI*2,c=(i+1)/13*Math.PI*2,l0=ring(a,.138,.053),l1=ring(c,.138,.053),
          h0=ring(a,.166,.111),h1=ring(c,.166,.111);
        b.triangle(id+"-open-side-a-"+i,[l0,l1,h1],MILK,ENAMEL);
        b.triangle(id+"-open-side-b-"+i,[l0,h1,h0],MILK,ENAMEL);
        b.beam(id+"-open-rim-"+i,h0,h1,.014,BONE,CERAMIC);
      }
      const level=p.y+.059+.037*cookProgress;
      b.cylinder(id+"-broth",p.x,level,p.z,.135+.015*cookProgress,.010,.134+.014*cookProgress,BROTH,ENAMEL);
      for(let j=0;j<10;j++){
        const a=j*.67,s=.037+.076*(j%4)/3,u=Math.sin(a)*s,v=Math.cos(a)*s;
        b.beam(id+"-soup-noodle-"+j,[p.x+u,level+.009,p.z+v],[p.x+u+.023*Math.sin(a+.4),level+.009,p.z+v+.023*Math.cos(a+.4)],.014,NOODLE,ENAMEL);
      }
      if(cookProgress>.7)for(let j=0;j<4;j++){
        const a=j/4*Math.PI*2,phase=reduced?.3:(t*.54+j*.23)%1,y=p.y+.146+phase*.151;
        b.beam(id+"-steam-"+j,[p.x+Math.sin(a)*.054,y,p.z+Math.cos(a)*.045],
          [p.x+Math.sin(a+phase*2.5)*.068,y+.049,p.z+Math.cos(a)*.061],.009,MILK,{...GLOW,emission:.14});
      }
    }else{
      b.part(id+"-blue-tray",p.x,p.y+.044,p.z,.346,.087,.265,TEAL,CERAMIC);
      b.part(id+"-plate-rim",p.x,p.y+.089,p.z,.322,.024,.237,BONE,CERAMIC);
      for(let j=0;j<13;j++){
        const f=1-cookProgress,a=j*.82+f*3.2,u=Math.sin(a)*.074,v=Math.cos(a)*.063;
        b.part(id+"-wide-ribbon-"+j,p.x+u,p.y+.104+j%3*.012+f*.027,p.z+v,.024,.022,.129,
          j%4===0?PAPRIKA:NOODLE,{...ENAMEL,yaw:a,pitch:Math.sin(a)*f*.61});
      }
    }
    for(let i=0;i<5;i++){
      const a=i*1.35+.2,r=.070+i*.008;
      b.part(id+"-onion-"+i,p.x+Math.cos(a)*r,p.y+.125,p.z+Math.sin(a)*r,.023,.012,.014,SCALLION,
        {...ENAMEL,yaw:a});
    }
  }
  function geometry(b,g,eye,t,mini,Actors,ground){
    const sounds=g.takeSounds();
    if(!eye||Math.hypot(eye[0]-F.x,eye[2]-F.z)>44)return {people:0,audio:[]};
    const w=g.world(),audio=[];
    b.site("sign-mixup-live","老面馆分清两块字",0,0,"挂上的确实是另一块搪瓷字，碗的形状、汤色和食客都会变",function(){
      for(const [i,kind] of ["soup","dry"].entries())if(kind!==w.chosen&&kind!==w.posted){
        panel(b,"letter-tray-"+kind,{x:RACK.x-.063,y:Y+1.136,z:RACK.z+(i-.5)*.36,yaw:-Math.PI/2+.13},kind,.32,.35);
      }
      if(w.chosen&&w.phase==="hang")panel(b,"physical-turn-letter",{...JIG,yaw:JIG.yaw+w.angle},w.chosen);
      if(w.posted)panel(b,"posted-trial-enamel",{...P,x:P.x-.089,z:P.z-.276},w.posted);
      if(w.prepared&&w.phase==="cooking"){
        const u=w.cookProgress;
        meal(b,"being-prepared",DISH,w.prepared,t,mini,u);
        if(w.prepared==="soup"&&u<.9){
          const source=[COOK.x+.04,Y+1.27,COOK.z-.285],to=[DISH.x,DISH.y+.10,DISH.z];
          const start=source.map((v,i)=>v+(to[i]-v)*Math.max(0,(u-.57)*1.6));
          if(Math.hypot(...start.map((v,i)=>v-to[i]))>.03)
            b.beam("mixup-real-broth-stream",start,to,.024,BROTH,ENAMEL);
        }
      }
      if(w.showBowl&&!w.prepared){
        const guestTable=w.kind===w.showBowl&&(w.phase==="revisit"||w.phase==="result"||w.phase==="idle");
        const lift=guestTable?w.callLift||0:0,q=guestTable?{...SERVE,y:SERVE.y+lift}:DISH;
        if(lift>.007){
          b.cylinder("mixup-invitation-lift",SERVE.x,SERVE.y+lift*.5,SERVE.z,.062,lift,.062,STEEL,METAL);
          b.cylinder("mixup-invitation-saucer",SERVE.x,q.y-.015,SERVE.z,.174,.027,.172,BONE,CERAMIC);
        }
        meal(b,"real-portion",q,w.showBowl,t,mini);
      }
    });
    if(Actors){
      const y=ground?.(HOST.x,HOST.z,1.5,1.9);
      const profile={...Actors.PROFILES[15],apron:true,top:[.32,.51,.50]};
      Actors.drawPerson(b,"sign-trial-cook",{...HOST,y:Number.isFinite(y)?y:Y,lookYaw:w.wet?-.14:.06},profile,
        w.phase==="cooking"?"vendor":"talk",t,0,12,0);
    }
    const kinds={
      read:["paper-rustle",.27],tile:["browse-bell",.30],turn:["vote-tap",.39],wrong:["vote-tap",.29],
      latch:["neon-cup",.35],order:["browse-bell",.39],pour:["puddle-step",.37],mix:["paper-rustle",.40],
      dish:["neon-cup",.31],serve:["opening-clap",.36],call:["neon-cup",.42],return:["browse-bell",.29]
    };
    for(const a of sounds){const k=kinds[a.kind];if(k)audio.push({id:a.id,kind:k[0],gain:k[1],event:a.seq,
      x:a.x,y:a.y+.65,z:a.z,radius:15,oneShot:true});}
    return {people:Actors?1:0,audio};
  }
  return Object.freeze({MARK,JIG,RACK,COOK,DISH,SERVE,HOST,LETTER,staticArt,geometry});
});
