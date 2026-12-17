/* Three connected streets on the original .36 m CBD paving. All drawings,
 * blocking, wayfinding and stage cues share this one local metre frame. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleNightLot=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const X=1051,Z=-334,F=.36,PI=Math.PI;
  const BOUNDS=[1018,-365,1088.49,-299];
  const PT=(u,v,y=F)=>({x:X+u,y,z:Z+v});
  const SPAWN=Object.freeze({id:"neon-court",siteId:"neon/night-street",name:"霓虹不夜街 · 巨幕广场",...PT(16.6,5.7),yaw:-.8059,pitch:.195});
  const NODES=Object.freeze({
    screen:{...PT(-2,-12.15),name:"巨幕"},
    dance:{...PT(8,-1.55),name:"舞圈"},
    ring:{...PT(19.68,5),name:"杂技台"},
    tea:{...PT(-13.4,14),name:"茶摊"},
    mic:{...PT(-2.1,12.8),name:"酒馆歌台"},
    balcony:{...PT(10.8,22.6,F+.54),name:"雨棚角"}
  });
  // A standing ticket can be collected only on this floor. The ramp and
  // stairs count for the overlook, but the flat passage below does not.
  function nearby(p,clear){
    if(!p)return "";
    for(const [id,q] of Object.entries(NODES)){
      if(Math.hypot(p.x-q.x,p.z-q.z)>(id==="balcony"?1.85:2.58)||Math.abs(p.y-q.y)>.24)continue;
      if(!clear||clear({...p,y:p.y+1.2},{...q,y:q.y+1.2}))return id;
    }
    return "";
  }
  const named=[
    ["霓虹不夜街","NEON  /  02 AM","#e92a58","#ffe146"],
    ["金鱼电台","SIDE B   94.0","#3a1090","#39faff"],
    ["凌晨两点","AFTER HOURS","#fd5651","#ffed91"],
    ["鸳鸯火","SPICE   02","#9b112c","#ffe176"],
    ["纸杯酒馆","PAPER CUP","#072439","#27fddd"],
    ["反拍俱乐部","OFF BEAT","#190d35","#ff478e"],
    ["热辣夜场","LATE SHOW","#230a1b","#ff354b"],
    ["金丝杂技","AIR SPIN","#1c1372","#ffbf35"],
    ["雨棚角","COME RAIN","#072449","#64f8ff"],
    ["梅嬢茶摊","JASMINE","#09694c","#fff4b6"],
    ["一碗冰粉","SWEET  /  09","#fa6847","#ffffbb"],
    ["唱遍整条街","EVERY ALLEY","#0a6750","#ffe63a"],
    ["整座城合唱","ALL TOGETHER","#431f9f","#ffc53e"],
    ["街舞抢拍","TAKE THE BEAT","#f32855","#ffed68"],
    ["落地请鼓掌","APPLAUSE","#3a1231","#ff7a29"],
    ["末班副歌","ENCORE","#1b1636","#2cfcf9"],
    ["西口不夜街","NIGHT  <<","#220d2f","#ff4268"],
    ["一号线东口","LINE 1   >>","#072735","#70ffe1"]
  ];
  const index=Object.fromEntries(named.map(([name],i)=>[name,i]));
  // Only the five unused cells at the end of the existing texture. Do
  // not extend named: that would shift every old vertical strip in GLSL.
  const elm=[
    ["江边冰室","ICED","#082a54","#70ffff"],
    ["榆里旧书","BOOK","#4d1626","#ffed95"],
    ["风碗糖水","BOWL","#350e4e","#ff91de"],
    ["校门凉茶","TEAS","#083e37","#e2ff8c"],
    ["南巷鱼丸","FISH","#692120","#ffeca7"]
  ];
  const elmBlades=Object.freeze(elm.map(([title],i)=>Object.freeze({title,detail:named.length+i})));
  function readable(c,name,fallback){
    if(!c.measureText)return name;
    const sample=c.measureText("\uffff"),fields=["width","actualBoundingBoxLeft","actualBoundingBoxRight","actualBoundingBoxAscent","actualBoundingBoxDescent"];
    return Array.from(name).some(ch=>{
      const m=c.measureText(ch);
      return !m.width||(sample.actualBoundingBoxAscent!==undefined&&fields.every(f=>m[f]===sample[f]));
    })?fallback:name;
  }
  const PINK=[1,.038,.245],CYAN=[.046,.9,.98],GOLD=[1,.659,.105],RED=[1,.041,.071],INK=[.061,.047,.094];
  const colors=[PINK,CYAN,GOLD,RED,INK];
  // Paint to the game's sign texture, never a web overlay. Each placard has
  // its own palette and layout. Tall blades read one character per panel
  // from a dedicated copy of each tile, not a stretched landscape banner.
  function paintTile(c,i,x,y){
    const tail=i>=2*named.length;
    const [title,sub,bg,fg]=tail?elm[i-2*named.length]:named[i%named.length];
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,256,128);c.clip();
    c.fillStyle=bg;c.fillRect(0,0,256,128);
    if(i>=named.length){
      const w=256/title.length;
      c.fillStyle=fg;c.textAlign="center";c.textBaseline="middle";
      c.font="900 92px 'Noto Sans CJK SC','Microsoft YaHei',sans-serif";
      if(tail)c.font="900 92px 'Noto Sans CJK SC','Microsoft YaHei','PingFang SC',sans-serif";
      const text=tail?readable(c,title,sub):title;
      for(let j=0;j<text.length;j++)c.fillText(text[j],(j+.5)*w,64,w*.84);
      c.restore();return;
    }
    c.fillStyle=fg;c.strokeStyle=fg;
    const dot=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();};
    c.globalAlpha=.27;
    if(i%3===0){
      for(let k=0;k<15;k++){c.save();c.translate(212,71);c.rotate(k*2*PI/15);c.fillRect(0,0,165,4);c.restore();}
    }else if(i%3===1){
      c.lineWidth=4;
      for(let k=0;k<5;k++){c.beginPath();c.arc(189,55,18+k*18,0,2*PI);c.stroke();}
    }else{
      c.save();c.transform(1,0,-.28,1,0,0);
      for(let k=0;k<20;k++)c.fillRect(17*k,0,8,128);
      c.restore();
    }
    c.globalAlpha=1;
    // A hand-drawn record, goldfish and alarm clock identify the three
    // facing towers even when the text is foreshortened across the plaza.
    if(i===1||i===2||i===5){
      const shadow="#170e2b";
      c.save();c.translate(63,59);c.rotate(-.23);
      c.fillStyle=shadow;dot(3,4,48);
      if(i===1){
        c.fillStyle="#ffad30";
        c.beginPath();c.moveTo(-11,-3);c.quadraticCurveTo(-35,-35,-46,-24);
        c.quadraticCurveTo(-30,-3,-44,22);c.quadraticCurveTo(-21,28,-11,-3);c.fill();
        c.beginPath();c.moveTo(-16,-11);c.quadraticCurveTo(-17,-37,16,-36);
        c.lineTo(13,-13);c.fill();
        c.fillStyle="#fa4b38";dot(8,0,28);
        c.fillStyle="#ffdb6a";dot(19,-5,9);
        c.fillStyle=shadow;dot(21,-5,4);
        c.strokeStyle="#ffe98e";c.lineWidth=2.5;
        for(let j=0;j<3;j++){c.beginPath();c.arc(5+j*5,1,13,2.27,3.99);c.stroke();}
        c.fillStyle=fg;dot(42,-17,4);dot(47,-30,2.5);
      }else if(i===2){
        c.fillStyle=fg;dot(0,0,41);c.fillStyle=shadow;
        for(let j=0;j<12;j++){c.rotate(PI/6);c.fillRect(-1.6,-37,3.2,6);}
        c.fillRect(-2.6,-27,5.2,31);c.rotate(PI/3);c.fillRect(-3,-21,6,24);
        c.fillStyle=bg;dot(0,0,5.1);
      }else{
        c.strokeStyle="#80153b";c.lineWidth=2.5;
        for(let j=0;j<6;j++){c.beginPath();c.arc(0,0,21+j*4,.65,6.18);c.stroke();}
        c.fillStyle=fg;dot(0,0,16);c.fillStyle=shadow;dot(0,0,4);
        c.fillStyle="#5befeb";c.fillRect(31,-26,5,49);c.fillRect(23,17,9,7);
      }
      c.restore();
      c.textAlign="center";c.textBaseline="middle";
      c.save();c.translate(178,0);c.transform(1,0,-.07,1,4,0);
      for(const [j,label] of [title.slice(0,2),title.slice(2)].entries()){
        c.font="900 "+(label.length===2?43:36)+"px 'Noto Sans CJK SC','Microsoft YaHei',sans-serif";
        c.fillStyle=shadow;c.fillText(label,3,31+43*j,119);
        c.fillStyle=fg;c.fillText(label,0,28+43*j,119);
      }
      c.restore();c.fillStyle=fg;c.fillRect(98,98,150,23);
      c.fillStyle=shadow;c.font="900 15px monospace";c.fillText(sub,173,110,138);
      c.restore();return;
    }
    c.lineWidth=2;c.strokeRect(6,6,244,116);
    c.fillStyle="#110a1c";c.fillRect(9,87,238,30);
    c.fillStyle=fg;dot(22,102,5);dot(234,102,5);
    c.textAlign="center";c.textBaseline="middle";
    c.font="900 18px monospace";c.fillText(sub,128,103,194);
    c.save();c.transform(1,0,-.07,1,3,0);
    c.font="900 53px 'Noto Sans CJK SC','Microsoft YaHei',sans-serif";
    c.fillStyle="#18091c";c.fillText(title,130,51,224);
    c.fillStyle=fg;c.fillText(title,127,48,224);
    c.restore();c.restore();
  }
  const steel={material:21},brick={material:23},timber={material:26},paint={material:24,solid:false};
  const glow={material:6,emission:1.4,solid:false};
  // Local +V points out of a shop, +U along its counter.
  function frame(b,key,x,z,yaw=0){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const pos=(u,y,v)=>[x+c*u+s*v,F+y,z-s*u+c*v];
    function box(id,u,y,v,w,h,d,tint,opts=steel){
      b.part(key+"-"+id,...pos(u,y,v),w,h,d,tint,{...opts,yaw:yaw+(opts.yaw||0)});
    }
    function post(id,u,y,v,r,h,tint,opts=steel){
      b.cylinder(key+"-"+id,...pos(u,y,v),r,h,r,tint,opts);
    }
    function sign(id,title,u,y,v,w,h,tilt=0){
      if(index[title]===undefined)throw Error("Unknown placard "+title);
      box(id+"-case",u,y,v,w+.15,h+.15,.19,INK,{...steel,roll:tilt});
      box(id+"-face",u,y,v+.11,w,h,.05,"white",{material:55,phase:(x*17+z+u)*.2,detail:index[title],roll:tilt,solid:false});
    }
    return {pos,box,post,sign};
  }
  // All street-facing wings share an actual wall with their parent building.
  // Lower shop entrances recede from the edge of their canopy.
  const SHELLS=[
    ["fm",-15,-28,5,-18,42,"glass"],["fm-wing",-15,-18,-10,-11,12,"blue"],
    ["reel",7,-28,24,-20,32,"violet"],["reel-fin",19,-20,24,-16,13,"brick"],
    ["tea-house",-32,-23,-24,1,17,"brick"],["tea-wing",-24,-23,-19,-18,9,"ink"],
    ["bistro",-19,-4,-13,9,9,"roof"],["bistro-kitchen",-13,5,-10,9,6.4,"brick"],
    ["wok",-32,4,-25,27,12,"brick"],["wok-wing",-25,22,-21,27,7,"teal"],
    ["paper",-8,19,0,32,11,"brick"],["paper-wing",-8,15.8,-5,19,6,"ink"],
    ["late",16,12,28,18,12,"violet"],["late-blade",23,10.5,28,12,7,"ink"]
  ];
  const TABLES=[[-22.1,-9.5],[-22,.5],[-23,9.1],[-22.8,16.4],[-17.2,20],[-12.6,23.5],
    [-15.7,28],[-8.1,12.6],[2.15,20.45],[2.35,24.7],[2.2,29.3],[19,19.75],[24.4,19.75]];
  const STOOLS=[[-1,0],[1,0]];
  function author(b){
    const fixtures=[];
    function fixture(id,kind,u,v,draw){
      const n=b.objects.length;draw();
      fixtures.push({id:"neon/night-street/"+id,kind:"street-prop",fixture:kind,...PT(u,v,F+.87),groundY:F,
        render:"native-webgl2-instanced",instanceRefs:b.objects.slice(n).map(o=>o.id)});
    }
    const site=b.site("night-street","霓虹不夜街",X,Z,"一号线灯光秀总站西南。巨幕广场接鸳鸯火食巷，转角雨棚可以听到酒馆的副歌。",()=>{
      for(const [id,a,l,r,t,h,color] of SHELLS){
        const x=(a+r)/2,z=(l+t)/2,w=r-a,d=t-l;
        b.part(id+"-base",x,F+1.97,z,w,3.94,d,INK,brick);
        b.part(id+"-ledge",x,F+4,z,w+.21,.23,d+.21,color,steel);
        b.glass(id+"-hall",x,F+(h+4)/2,z,w,h-4,d,color,{wx:2.52,wy:2.78,trim:INK});
        if(h>15){
          b.glass(id+"-crown",x-.36,F+h+h*.22,z-.25,w*.74,h*.44,d*.8,"blue",{wx:2.01,wy:2.94});
          b.part(id+"-crown-line",x-.36,F+h*1.44,z-.25,w*.74+.08,.15,d*.8+.08,h>40?CYAN:PINK,glow);
        }else{
          b.part(id+"-hut",x,F+h+.76,z,w*.49,1.52,d*.48,"roof",steel);
          b.part(id+"-tin",x,F+h+1.6,z,w*.53,.16,d*.54,"silver",{material:22,pitch:.07});
        }
      }
      const floor=frame(b,"floor",0,0);
      function shop(id,title,x,z,yaw,w,tint,striped){
        const f=frame(b,id,x,z,yaw);
        f.box("glass",0,1.57,.074,w,3.12,.125,"glass",{material:1,wx:1.3,wy:2.8,emission:.4});
        for(const j of [-1,1]){
          f.box("jamb"+j,j*w*.481,1.62,.19,.13,3.24,.4,"gold",steel);
          f.box("window"+j,j*w*.3,.66,.19,w*.32,.1,.28,tint,glow);
          f.box("pull"+j,j*.16,1.26,.177,.044,.59,.052,"silver",steel);
        }
        f.box("lintel",0,2.91,.2,w,.24,.29,"roof");
        f.sign("name",title,0,3.49,.29,w*.77,1.04);
        if(striped){
          for(let j=-3;j<=3;j++)f.box("canvas"+j,w*j/7,2.85,1,w/7+.002,.1,1.92,j%2?"ivory":tint,{material:13,pitch:.16});
          f.box("valance",0,2.59,1.93,w,.25,.092,tint,{material:13});
        }else f.box("soffit",0,2.77,.86,w,.17,1.48,tint,steel);
        f.box("tube",0,2.63,.74,w*.73,.086,.065,tint,glow);
      }
      shop("studio","金鱼电台",-5,-18,0,8.8,CYAN);
      shop("disco","反拍俱乐部",1.9,-18,0,5.9,PINK);
      shop("glass","凌晨两点",12.7,-20,0,10.5,GOLD);
      shop("curry","鸳鸯火",-24,-10.4,PI/2,9.2,RED,true);
      shop("sugar","一碗冰粉",-24,-2.6,PI/2,6.65,CYAN,true);
      shop("jasmine","梅嬢茶摊",-25,12.6,PI/2,8.49,GOLD,true);
      shop("stove","鸳鸯火",-19,2,-PI/2,8.21,RED,true);
      shop("pub","纸杯酒馆",-12.98,.18,PI/2,7.73,PINK);
      shop("vine","纸杯酒馆",-2.48,19,PI,4.77,CYAN);
      shop("club","热辣夜场",22,18,0,11.88,RED);
      shop("circus","金丝杂技",37.2,4.17,-PI/2,11.5,GOLD);
      shop("mirror","反拍俱乐部",37.2,-9,-PI/2,10.2,PINK);
      const fm=frame(b,"fm-ad",0,-18),reel=frame(b,"reel-ad",0,-20);
      fm.sign("hero","霓虹不夜街",-2.45,10.78,.46,14.39,8.42);
      fm.sign("top","金鱼电台",-5.36,25,.57,18.9,16.86);
      fm.sign("time","凌晨两点",-5.57,38.45,.43,18.1,8.64);
      reel.sign("neon","反拍俱乐部",12.86,12.3,.41,11.74,14.05);
      reel.sign("four","凌晨两点",15.75,25.16,.5,16.93,10.25);
      const chamfer=frame(b,"corner",20.2,-16.61,.38);
      chamfer.sign("turn","街舞抢拍",0,12.1,.23,7.9,9.8,-.08);
      const west=frame(b,"west",-23.7,-10,PI/2);
      west.sign("upper","鸳鸯火",0,10.7,0,15,9.88);
      const east=frame(b,"east",36.93,-3,-PI/2);
      east.sign("head","金丝杂技",6.3,10.32,.12,12.2,8.37);
      east.sign("north","热辣夜场",-7.35,8.04,.08,13.59,6.89);
      const backstage=frame(b,"backstage",21.5,17.98);
      backstage.sign("revue","热辣夜场",0,8,.22,9.8,5.9);
      const sideStage=frame(b,"side-stage",-2,19,PI);
      sideStage.sign("song","末班副歌",0,7,.31,6.4,4.12,-.08);
      // [wall U, wall V, outward yaw, depth to panel centre, title, colour].
      // The two eastern shopfronts sit on the pre-existing retail hall. End
      // their brackets 15 mm shy of its face to avoid overlap on Float32.
      const signposts=[
        [-8.15,-18,0,1.36,"金鱼电台",CYAN],[18.2,-20,0,1.5,"凌晨两点",GOLD],
        [37.5,-4,-PI/2,1.59,"反拍俱乐部",PINK],[37.5,11,-PI/2,1.59,"热辣夜场",RED],
        [-24,-14.1,PI/2,1.5,"鸳鸯火",RED],[-25,13.3,PI/2,1.47,"梅嬢茶摊",GOLD],
        [-13,-2,PI/2,1.5,"纸杯酒馆",CYAN],[23,18,0,1.38,"热辣夜场",PINK]
      ];
      for(const [i,[u,v,a,depth,title,tint]] of signposts.entries()){
        const n=b.objects.length,normal=[Math.sin(a),Math.cos(a)],wall=[X+u,Z+v];
        const x=u+normal[0]*depth,z=v+normal[1]*depth;
        const f=frame(b,"blade"+i,x,z,a+PI/2);
        const arm=depth-(u===37.5?.015:0);
        for(let j=0;j<2;j++)f.box("arm"+j,arm*.5,4.53+j*2.67,0,arm,.129,.109,"ink");
        f.box("loop",0,5.88,0,1.55,4.52,.35,tint,glow);
        for(let j=0;j<title.length;j++){
          const h=3.99/title.length;
          f.box("char"+j,0,5.88+((title.length-1)/2-j)*h,0,1.29,h-.023,.40,"white",
            {material:56,detail:index[title],parameter:j+1,phase:title.length,solid:false});
        }
        fixtures.push({id:"neon/night-street/blade"+i,kind:"sign",mount:"projecting",
          ...PT(x,z,F+5.88),groundY:F,wall,normal,projection:depth+.775,
          render:"native-webgl2-instanced",instanceRefs:b.objects.slice(n).map(o=>o.id)});
      }
      // Individual fixed perches around bamboo-topped tables; their tops are
      // hinged. The cast opens the leaves and sets the bowls at service time.
      for(const [i,[x,z]] of TABLES.entries())fixture("table"+i,"table",x,z,()=>{
        const f=frame(b,"table"+i,x,z);
        f.post("base",0,.407,0,.094,.81,"ink");
        f.post("board",0,.803,0,.486,.097,"gold",timber);
        for(let j=0;j<2;j++){
          const [u,v]=STOOLS[j];
          f.post("seat"+j,u,.438,v,.23,.12,j?RED:"teal",steel);
          f.post("leg"+j,u,.213,v,.117,.425,"roof");
        }
      });
      function counter(id,x,z,yaw,title,tint){
        fixture(id,"street-food",x,z,()=>{
          const f=frame(b,id,x,z,yaw);
          f.box("base",0,.48,0,3.84,.96,1.14,"brick",timber);
          f.box("bar",0,1.03,0,4.03,.14,1.21,"silver");
          for(let i=-1;i<=1;i++){
            f.post("pot"+i,i*.84,1.29,0,.33,.39,"ink");
            f.post("broth"+i,i*.84,1.49,0,.275,.024,i===1?"gold":"red",paint);
          }
          for(const j of [-1,1])f.post("truss"+j,j*1.94,1.52,-.48,.063,3.04,"ink");
          f.box("awning",0,3.05,0,4.32,.14,2.21,tint,{material:13,pitch:.066});
          f.sign("ticket",title,0,2.71,.89,3.6,.61);
        });
      }
      counter("water",-16,14,PI/2,"梅嬢茶摊",GOLD);
      counter("pepper",-20,-13.7,0,"鸳鸯火",RED);
      counter("ice",-19,24.75,PI/2,"一碗冰粉",CYAN);
      // Stage-level sound consoles, cabinets and canopy columns all collide.
      function cabinet(id,u,v,w,tint){
        fixture(id,"sound-desk",u,v,()=>{
          const f=frame(b,id,u,v);
          f.box("desk",0,.624,0,w,1.248,.671,INK);
          f.box("vu",0,1.261,.08,w*.73,.055,.34,"silver",{...steel,pitch:.22});
          for(let j=-2;j<=2;j++)f.box("channel"+j,j*w*.133,1.316,.04,.076,.065,.24,j%2?tint:"ivory",glow);
          f.box("level",0,.818,.35,.79*w,.09,.043,tint,glow);
        });
      }
      cabinet("control",-2,-13.69,2.25,GOLD);
      cabinet("speaker",3.21,-8.54,1.36,PINK);
      cabinet("sub",12.6,-8.54,1.36,CYAN);
      cabinet("case",25.84,1.37,1.25,RED);
      cabinet("amp",-7.47,9.16,1.04,CYAN);
      cabinet("deck",-.7,15.9,.85,GOLD);
      cabinet("wristbands",15.6,12.87,.72,RED);
      // The mixer is reachable from both stage wings. The tea house
      // neighbours gather around a hand-wound tabletop record player.
      cabinet("monitor",18.1,-7.6,1.28,CYAN);
      // The small group at the eastern gate shares a standing snack table.
      // Keep it behind the starting camera, not in the sightline to the stage.
      fixture("welcome","street-table",22,-10,()=>{
        const f=frame(b,"welcome",22,-10);
        f.post("base",0,.044,0,.305,.088,INK);
        f.post("leg",0,.53,0,.076,1,"silver");
        f.post("table",0,1.044,0,.452,.076,"brick",timber);
        f.post("trim",0,1.029,0,.458,.024,RED,glow);
        for(const j of [-1,1]){
          f.post("bowl"+j,j*.194,1.14,.03,.131,.119,"ivory");
          f.post("ice"+j,j*.194,1.204,.03,.113,.013,j===1?"gold":"red",paint);
          f.box("stick"+j,j*.204,1.295,.085,.023,.208,.024,"ivory",{...paint,roll:j*.32});
        }
      });
      fixture("turntable","record-player",6.46,11.4,()=>{
        const f=frame(b,"record",6.46,11.4);
        f.box("foot",0,.494,0,.46,.988,.47,"ink",timber);
        f.box("cabinet",0,1.04,0,.78,.167,.65,"brick",timber);
        f.post("wax",-.09,1.14,0,.259,.05,INK);
        f.post("label",-.09,1.176,0,.082,.025,GOLD,glow);
        f.box("pickup",.192,1.197,-.029,.041,.052,.39,"silver",{...steel,yaw:-.54});
        f.box("lamp",0,1.045,.336,.56,.038,.021,CYAN,glow);
      });
      for(const [k,x,z,r,tint] of [["dance",8,-5,3.36,PINK],["ring",23,5,2.98,GOLD],["mic",-5,12.8,1.95,CYAN]]){
        b.cylinder(k+"-inlay",x,F+.009,z,r,.018,r,INK,paint);
        const arc=Array.from({length:32},(_,j)=>[x+r*Math.sin(j*PI/16),F+.036,z+r*Math.cos(j*PI/16)]);
        b.ring(k+"-rim",arc,.059,tint,glow);
        for(let j=0;j<4;j++)floor.box(k+"-beat"+j,x+(j-1.5)*.32,.028,z+r*.59,.21,.018,.47,tint,paint);
      }
      // The canopy is open to the west so a singer, acrobat and spectators
      // can step under real shelter. No occupancy marker floats over a roof.
      function canopy(id,x,z,w,d,h,tint){
        for(let i of [-1,1])for(let j of [-1,1]){
          const u=x+i*(w/2-.28),v=z+j*(d/2-.28),key=id+"-"+i+"-"+j;
          fixture(key,"arcade-post",u,v,()=>{
            floor.post(key+"-base",u,.55,v,.195,1.1,"brick");
            floor.post(key+"-shaft",u,h/2,v,.094,h,"ink");
          });
        }
        floor.box(id+"-roof",x,h,z,w,.134,d,"roof",{material:22});
        floor.box(id+"-strip",x,h-.17,z-d/2,w,.146,.11,tint,glow);
      }
      canopy("mic-hood",-4.12,14.38,8.48,7.95,4.45,CYAN);
      canopy("east-hood",28.72,5,6.45,7.85,5.49,GOLD);
      canopy("awning",11,23.3,7.3,6.8,4.86,PINK);
      const watch=frame(b,"landing",10.8,22.6);
      watch.box("lookout",0,.27,0,5,.54,4.6,"brick",brick);
      for(let k=0;k<3;k++)watch.box("step"+k,0,.09*(k+1),-3.37+k*.415,3.01,.18*(k+1),.49,"stone",timber);
      for(let k of [-1,1]){
        watch.post("upright"+k,k*2.36,1.065,2,.091,1.05,"ink");
        watch.box("ramp-end"+k,0,.58,k*2.21,2.58,.064,.086,GOLD,glow);
      }
      watch.box("rail",0,1.63,2,4.86,.092,.098,"silver");
      watch.sign("name","雨棚角",0,4.18,-2.76,4.17,.82);
      // Low pitch, real side ramp from the street rather than a teleport.
      for(const [j,tri] of [[[4.91,0,-1.35],[2.5,.54,-1.35],[2.5,.54,1.35]],
        [[4.91,0,-1.35],[2.5,.54,1.35],[4.91,0,1.35]]].entries()){
        b.triangle("ramp"+j,tri.map(p=>watch.pos(...p)),"stone",{material:24});
      }
      // Lamp wires and strings of red paper shades curve with their weight.
      for(const [k,a,c] of [[0,[-24,4.6,-7],[-19,4.1,.5]],[1,[-25,5.5,11],[-10,4.84,8]],
        [2,[-22,4.76,22],[-8,5,18]],[3,[-8,5.17,25],[0,5.2,21]],[4,[0,5.62,23],[7.7,4.83,24]],
        [5,[14.3,4.83,22.6],[23,5.74,18]]]){
        const p=t=>[a[0]+(c[0]-a[0])*t,F+a[1]+(c[1]-a[1])*t-3.05*t*(1-t),a[2]+(c[2]-a[2])*t];
        for(let j=0;j<10;j++){
          const id="thread-"+k+"-"+j;
          b.beam(id,p(j*.1),p((j+1)*.1),.036,"ink",paint);
          if(j%2){
            const [u,y,v]=p(.1*j);
            b.ball(id+"-silk",u,y-.257,v,.193,.251,.193,k%2?PINK:RED,glow);
            b.cylinder(id+"-tassel",u,y-.555,v,.052,.169,.052,GOLD,paint);
          }
        }
      }
      for(const [id,x,z,yaw,title] of [["west",27,-17,-PI/2,"西口不夜街"],["east",29,26,-PI/2,"一号线东口"]]){
        const f=frame(b,id+"-guide",x,z,yaw);
        f.post("mast",0,1.59,0,.081,3.18,"ink");
        f.sign("plate",title,0,2.84,0,2.41,.79);
      }
      for(const [id,{x,z,y}] of Object.entries(NODES)){
        const u=x-X,v=z-Z;
        for(let i of [-1,1]){
          floor.box(id+"-port"+i,u+i*.648,y-F+.051,v,.071,.022,1.22,"white",paint);
          floor.box(id+"-star"+i,u,y-F+.051,v+i*.597,1.37,.022,.071,"white",paint);
        }
      }
    },{kind:"micro-lot",bounds:BOUNDS});
    site.streetObjects=fixtures;
    return site;
  }
  return Object.freeze({X,Z,F,BOUNDS,SPAWN,NODES,PT,nearby,author,frame,TABLES,STOOLS,SHELLS,colors,index,paintTile,elmBlades,labels:named.length,tileCount:named.length*2+elm.length});
});
