/* Eye-level street kits. Siting is on the existing road's arc length and
 * mitered sidewalk, not per-cell scatter. Props can never own the through lane. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-streets"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleDailyStreet=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets){
  "use strict";
  const PREFIX="daily-street",BANYAN="banyan-north",ID="banyan-borrowed-umbrella",WALK=.43,F=.36;
  const {PI,sin,cos,hypot}=Math;
  const JADE=[.19,.43,.35],CELADON=[.44,.59,.45],MINT=[.39,.72,.58],OCHRE=[.81,.51,.251],
    OILBLUE=[.22,.39,.49],BRICK=[.49,.264,.194],SOOT=[.17,.19,.19],ZINC=[.51,.55,.54],
    WARM=[.98,.71,.45],CREAM=[.81,.759,.602],COBBLE=[.48,.453,.384],GLASS=[.48,.66,.56],
    PAPER=[.86,.82,.67],WOOD=[.42,.30,.20],CLOTH=[.69,.253,.196],PLUM=[.345,.244,.38];
  const metal={material:21},trim={material:21,solid:false},tile={material:24,wx:1.38,wy:.89},
    masonry={material:23,wx:.33,wy:.155},glass={material:16,solid:false,emission:.12},
    cloth={material:13},paint={material:6,emission:.13,solid:false};
  const lamp={material:6,emission:1.37,solid:false};
  const station=(d,left,right)=>Object.freeze({d,left:Object.freeze(left),right:Object.freeze(right)});
  // Opposite sides get different usable pieces: not mirror copies of the
  // same generic bench and bin. Court mouths are behind the sidewalk line.
  const BEND=Object.freeze({
    id:BANYAN,roadId:"oldtown-west-local",name:"榕树巷 · 榕下借伞",span:[64,243],
    stations:Object.freeze([
      station(64,["mail","lamp"],["planter","bin"]),
      station(84.4,["notice","planter"],["post","bin"]),
      station(105.6,["rack","bin"],["mail","planter"]),
      station(125,["lamp","post"],["notice","bin"]),
      station(145,["notice","bin"],["planter","rack"]),
      station(164.4,["mail","planter"],["lamp","post"]),
      station(184.4,["rack","post"],["notice","bin"]),
      station(203,["lamp","bin"],["planter","mail"]),
      station(222.2,["notice","planter"],["rack","post"]),
      station(242.8,["mail","post"],["notice","bin"])
    ])
  });
  const roads=new Map(Streets.ROADS.map(r=>[r.id,r]));
  function along(plan,d,offset=0,y=WALK){
    const p=Streets.sample(roads.get(plan.roadId),d,offset);
    return Object.freeze({x:p.x,y,z:p.z,yaw:p.yaw});
  }
  function basis(point,yaw=point.yaw){
    const c=cos(yaw),s=sin(yaw);
    return (u,h,v)=>[point.x+c*u+s*v,point.y+h,point.z-s*u+c*v];
  }
  function frame(b,stem,point,yaw=point.yaw){
    const at=basis(point,yaw);
    return {at,
      p(id,u,y,v,w,h,d,c,opt=metal){b.part(stem+"-"+id,...at(u,y,v),w,h,d,c,{...opt,yaw:yaw+(opt.yaw||0)});},
      c(id,u,y,v,r,h,c,opt=metal){b.cylinder(stem+"-"+id,...at(u,y,v),r,h,r,c,opt);},
      beam(id,a,c,w,tint,opt=metal){b.beam(stem+"-"+id,at(...a),at(...c),w,tint,opt);},
      face(id,points,c,opt){b.triangle(stem+"-"+id,points.map(q=>at(...q)),c,opt);},
      text(id,word,u,h,v,color,size,face=0){b.text(stem+"-"+id,word,...at(u,h,v),color,size,{yaw:yaw+face});}
    };
  }
  function kit(b,groups,id,fixture,point,centre,draw,extra={}){
    const first=b.objects.length;
    draw();
    if(b.objects.length<=first)throw Error("Empty street fixture: "+id);
    groups.push(Object.freeze({
      id:b.current.id+"/"+id,kind:"street-prop",fixture,x:point.x,z:point.z,y:point.y+centre,groundY:point.y,
      render:"native-webgl2-instanced",...extra,instanceRefs:Object.freeze(b.objects.slice(first).map(o=>o.id))
    }));
  }
  function symbol(f,label,u,v,h,tint,side){
    // Painted umbrella icon, not a glyph from a system-dependent font.
    const at=(a,b)=>[u,h+b,v+a*side],shade=[[-.24,-.015],[-.16,.09],[0,.13],[.16,.09],[.24,-.015]];
    shade.slice(1).forEach((q,i)=>f.beam(label+"-rib-"+i,at(...shade[i]),at(...q),.031,tint,paint));
    f.beam(label+"-line",at(-.24,-.015),at(.24,-.015),.028,tint,paint);
    f.beam(label+"-handle",at(0,.075),at(0,-.135),.032,tint,paint);
    f.beam(label+"-hook",at(0,-.135),at(.069,-.14),.03,tint,paint);
  }
  function sidewalk(b,groups,plan){
    const kindHeights={lamp:1.75,notice:1.54,mail:.88,planter:.36,rack:.73,bin:.57,post:.56};
    function draw(f,kind,side,k){
      const a=[JADE,BRICK,OILBLUE,CELADON,PLUM][k%5],inward=-side;
      if(kind==="lamp"){
        f.c("heel",0,.058,0,.137,.116,SOOT);
        f.c("post",0,1.63,0,.041,3.1,JADE);
        f.beam("arm",[0,3.12,0],[inward*.32,3.39,0],.060,JADE,trim);
        f.p("brow",inward*.27,3.41,0,.36,.092,.39,SOOT,trim);
        f.p("lens",inward*.27,3.342,0,.25,.043,.25,WARM,{...lamp,parameter:11});
      }else if(kind==="notice"){
        f.p("foot",0,.058,0,.47,.116,.63,COBBLE,masonry);
        f.p("post",0,.92,0,.112,1.74,.106,SOOT);
        f.p("frame",0,1.74,0,.113,.64,.71,a);
        f.p("enamel",inward*.064,1.74,0,.024,.55,.61,SOOT,trim);
        symbol(f,"paint",inward*.079,0,1.73,PAPER,side);
        f.p("shelf",0,2.09,0,.27,.048,.85,ZINC,trim);
      }else if(kind==="mail"){
        f.p("heel",0,.075,0,.54,.15,.51,COBBLE,masonry);
        f.p("locker",0,.65,0,.41,1.00,.45,a);
        f.p("hinge",inward*.209,.65,-.181,.028,.73,.055,WOOD,trim);
        f.p("mail-slot",inward*.229,1.01,0,.025,.048,.245,SOOT,trim);
        f.p("shield",0,1.23,0,.55,.107,.55,SOOT);
        f.p("number",inward*.232,.84,0,.023,.133,.201,PAPER,trim);
      }else if(kind==="planter"){
        f.p("pot",0,.186,0,.51,.372,.72,[.53,.368,.255],masonry);
        f.p("lip",0,.379,0,.58,.059,.79,BRICK);
        f.p("soil",0,.406,0,.44,.022,.66,SOOT,trim);
        for(let j=-1;j<=1;j++)f.p("tongue-"+j,j*.095,.58+Math.abs(j)*.032,j*.2,.065,.38,.105,
          [JADE,CELADON,MINT][j+1],{material:4,solid:false,roll:-j*.28});
      }else if(kind==="rack"){
        for(const k of [-1,1]){
          f.c("foot-"+k,0,.065,k*.36,.112,.13,CREAM);
          f.c("post-"+k,0,.405,k*.36,.030,.74,OILBLUE);
          f.beam("bend-"+k,[0,.76,k*.36],[0,.83,k*.30],.060,OILBLUE);
        }
        f.p("rail",0,.83,0,.062,.061,.61,OILBLUE);
        f.p("tape",0,.65,.36,.069,.074,.058,CREAM,trim);
      }else if(kind==="bin"){
        f.c("barrel",0,.30,0,.232,.60,JADE);
        f.c("shoulder",0,.588,0,.274,.073,SOOT);
        f.c("hat",0,.65,0,.227,.064,ZINC);
        f.p("vent",inward*.234,.5,0,.022,.101,.239,SOOT,trim);
        f.p("wash",inward*.237,.34,0,.024,.059,.093,PAPER,trim);
      }else if(kind==="post"){
        f.c("paving-sleeve",0,.04,0,.15,.08,COBBLE);
        f.c("stem",0,.47,0,.064,.94,OILBLUE);
        f.c("rounded-top",0,.98,0,.078,.084,SOOT);
        f.c("reflector",0,.72,0,.067,.075,WARM,paint);
        f.c("reflector-low",0,.24,0,.066,.051,PAPER,trim);
      }else throw Error("Unknown eye-height kit "+kind);
    }
    for(const [i,s] of plan.stations.entries())for(const side of [-1,1]){
      const opts=side<0?s.left:s.right;
      for(const [j,fixture] of opts.entries()){
        const d=s.d+(side===1?1.25:0)+(j?1.31:-1.22)+((i+j)%3-1)*.12;
        const base=along(plan,d,side*(5.82+(j?0:.05)));
        const id="household-"+i+"-"+side+"-"+j;
        kit(b,groups,id,fixture,base,kindHeights[fixture],()=>draw(frame(b,id,base),fixture,side,i+j),
          {roadId:plan.roadId,station:s.d,side,distance:d});
      }
    }
  }
  function court(id,d,name,accent){
    const point=along(BEND,d,0,F),at=basis(point),front=along(BEND,d,-7.07);
    const world=(u,h,v,yaw=point.yaw+PI/2)=>{
      const [x,y,z]=at(u,h,v);return {x,y,z,yaw};
    };
    return Object.freeze({id,d,point,name,accent,at,world,front,
      mouth:Object.freeze(world(-13.3,0,0)),desk:Object.freeze(world(-19.04,1.28,-.52)),tread:Object.freeze(world(-17.59,0,-.52))});
  }
  const COURTS=Object.freeze([
    court("needle",84,"榕下修伞",OCHRE),
    court("rinse",164,"青砖洗伞台",JADE),
    court("peg",222,"晚归伞架",OILBLUE)
  ]);
  const SPAWN=Object.freeze({id:ID,siteId:PREFIX+"/"+BANYAN,name:"榕树巷 · 榕下修伞",...COURTS[0].front,
    yaw:COURTS[0].point.yaw-PI/2,pitch:-.11});
  // The same pedestrians both wait for a coat and walk away from the rack.
  // They are normal residents with route IDs, reservation slots and exits.
  const WALK_ID="banyan-north-residents";
  const xyz=p=>[p.x,p.y,p.z];
  const WAY=Object.freeze(Array.from({length:243-64+1},(_,i)=>Object.freeze(xyz(along(BEND,64+i,-7.07)))));
  const WALKS=Object.freeze([Object.freeze({
    id:WALK_ID,points:WAY,speed:1.22,people:3,profiles:[10,19,21],wardrobe:{role:"market",kit:5},
    corridor:.55,laneOffset:.19,phase:.33,appendRoster:true
  })]);
  const PEOPLE=[],ANCHORS=[];
  for(const [i,s] of COURTS.entries()){
    const id=ID+"-activity-"+s.id,benchU=i===2?-21.25:-19.12;
    const fixed=s.world(benchU,0,-(i===1?4.1:3.95)),mode=i===0?"sit-phone":"sit";
    const guest=s.world(-17.73,0,1.77,s.point.yaw-PI/2);
    const approach=[
      xyz(along(BEND,s.d,-7.93)),xyz(s.world(-10.10,0,0)),
      xyz(s.mouth),xyz(s.world(-16.34,0,1.77))
    ];
    const waiting={id:id+"/guest",mode:"buy",pose:xyz(guest),yaw:guest.yaw,
      seconds:[9,7.5,10.8][i],inbound:approach,outbound:approach.slice().reverse()};
    const seats={id:id+"/bench",fixed:id+"-seat",mode,pose:xyz(fixed),yaw:fixed.yaw};
    PEOPLE.push(Object.freeze({id:seats.fixed,anchor:id,...fixed,mode,profile:[7,20,0][i],
      appearance:{worn:true,bag:false,top:[OCHRE,OILBLUE,JADE][i]}}));
    ANCHORS.push(Object.freeze({id,facilityId:PREFIX+"/"+BANYAN+"/"+s.id+"-service-worktop",
      group:id,groupCapacity:1,capacity:2,hours:[350,1195],gate:{route:WALK_ID,pose:xyz(s.front),radius:.91},
      slots:[waiting,seats]}));
  }
  const lotRing=[[-25,-5.5],[-20.8,-7.6],[-12.5,-7.3],[-9.8,-4.95],[-8.9,-1.55],[-8.9,1.55],[-12.4,6.9],[-22.4,7.9],[-25.5,4.55]];
  function bench(f,u,v,tint){
    for(let j of [-.68,.68])f.p("foot-"+j,u,.215,v+j,.42,.43,.102,SOOT);
    f.p("seat",u,.43,v,.55,.095,1.93,tint);
    f.p("back",u-.229,.74,v,.068,.25,1.98,tint);
    f.p("brace",u-.22,.59,v,.071,.27,.048,SOOT);
  }
  function canopy(f,key,u,v,tint,{width=5.8,depth=4.1,h=2.57}={}){
    // Roof at 2.57m+, a free eave toward the aisle, no high-frequency flicker.
    for(const k of [-1,1]){
      f.p(key+"-pier-"+k,u-depth*.39,1.60,v+k*(width*.455),.108,3.20,.112,WOOD);
      f.beam(key+"-rafter-"+k,[u-depth*.43,h+.36,v+k*width*.45],[u+depth*.50,h,v+k*width*.45],.088,WOOD);
    }
    f.p(key+"-fascia",u+depth*.48,h-.075,v,.072,.166,width+.08,tint,trim);
    for(let i=0;i<9;i++){
      f.p(key+"-ticking-"+i,u,h+.18,v+width*(i-4)/9,depth,.07,width/9+.012,i%3?tint:CREAM,
        {...cloth,roll:-.36/depth});
    }
    f.p(key+"-rear",u-depth*.46,h*.52,v,.19,h*1.04,width,BRICK,masonry);
    f.p(key+"-plate",u+.09,h-.102,v-.96,.04,.220,.375,SOOT,trim);
  }
  function umbrella(f,key,i,yaw,colour,open){
    const h=open?1.16:1.18,sz=open?.55:.173,z=i*.68;
    f.c(key+"-shaft",.03,h*.5,z,.023,h,WOOD,trim);
    f.c(key+"-cap",.03,h+.021,z,.04,.053,ZINC,trim);
    f.beam(key+"-hook",[.03,.075,z],[.19,.12,z],.045,SOOT,trim);
    const tip=[.03,h,z],q=[];
    for(let j=0;j<8;j++){
      const a=j*PI/4+yaw;
      q.push([.03+sz*cos(a),h-(open?.21:.59),z+sz*sin(a)]);
    }
    for(let j=0;j<8;j++)f.face(key+"-gore-"+j,[tip,q[j],q[(j+1)%8]],j%2?colour:colour.map(c=>c*.84),{...cloth,solid:false});
  }
  function pad(b,site){
    const {at,d}=site;
    const world=lotRing.map(([u,v])=>at(u,0,v)),centre=at(-17.0,0,0);
    for(let i=0;i<world.length;i++){
      const a=world[i],c=world[(i+1)%world.length];
      b.triangle(site.id+"-cobbles-"+i,[centre,a,c],COBBLE,tile);
      if(i===4)continue;
      const lo=[a[0],-.105,a[2]],hi=[c[0],-.105,c[2]];
      b.triangle(site.id+"-riser-a-"+i,[a,lo,hi],BRICK,masonry);
      b.triangle(site.id+"-riser-b-"+i,[a,hi,c],BRICK,masonry);
    }
    const q=along(BEND,d-1.54,-7.99),r=along(BEND,d+1.54,-7.99),
      a=[q.x,q.y-.008,q.z],c=[r.x,r.y-.008,r.z],u=at(-8.9,0,-1.55),v=at(-8.9,0,1.55);
    b.triangle(site.id+"-step-a",[a,u,v],COBBLE,tile);
    b.triangle(site.id+"-step-b",[a,v,c],COBBLE,tile);
  }
  function buildCourt(b,groups,s,i){
    pad(b,s);
    const make=(id,u,v,h,kind,draw)=>{
      const p=s.world(u,0,v,s.point.yaw);
      kit(b,groups,s.id+"-"+id,kind,p,h,()=>draw(frame(b,s.id+"-"+id,p)));
    };
    make("service",-21.19,-.52,1.42,["repair-stall","wash-stall","loan-rack"][i],f=>{
      canopy(f,"cloth",0,0,s.accent);
      f.p("worktop",1.30,.92,0,1.02,.125,3.06,i===1?ZINC:WOOD);
      for(let v of [-1.24,1.24])f.p("worktop-feet-"+v,1.30,.44,v,.83,.88,.105,SOOT);
      if(i===0){
        f.p("felt",1.29,1.00,0,.94,.033,2.12,OILBLUE,trim);
        for(let k=-1;k<=1;k++)umbrella(f,"repair-"+k,k,.08,[CREAM,CLOTH,JADE][k+1],k===-1);
        f.p("tin-box",1.20,1.082,1.06,.22,.253,.35,BRICK);
        f.p("handwheel",1.57,1.23,.94,.093,.13,.28,ZINC,trim);
      }else if(i===1){
        f.p("trough",1.31,.991,0,.969,.103,2.78,JADE);
        for(const k of [-1,1]){
          f.p("lip-"+k,1.30,.997,k*1.29,.94,.223,.113,ZINC);
          f.p("edge-"+k,1.31+k*.453,1.03,0,.076,.193,2.74,ZINC);
        }
        f.p("water",1.31,1.055,0,.85,.012,2.36,GLASS,glass);
        for(let k=-1;k<=1;k++){
          f.p("slot-"+k,1.45,1.09,k*.68,.22,.064,.19,k===1?OCHRE:k===0?CREAM:OILBLUE,trim);
          if(k===1)f.p("mark-"+k,1.48,1.126,k*.68,.16,.012,.105,SOOT,trim);
        }
        f.beam("supply",[.83,1.0,-1.13],[.83,1.44,-1.13],.065,JADE);
        f.beam("bent-spout",[.82,1.44,-1.13],[1.27,1.44,-1.13],.053,JADE);
      }else{
        f.p("slatted-rack",.36,1.71,0,.118,.13,3.78,JADE);
        for(const v of [-1.6,1.6])f.p("rack-pier-"+v,.37,1.05,v,.109,2.1,.112,SOOT);
        for(const k of [-1,1]){
          f.p("tile-"+k,.60,2.13,k*.81,.084,.283,.57,k===1?OCHRE:MINT,trim);
          symbol(f,"emboss-"+k,.648,k*.81,2.13,SOOT,k);
        }
        umbrella(f,"loan-packed",-1,.34,OILBLUE,false);
      }
      f.p("legend",.64,2.42,-1.52,.058,.351,.698,SOOT);
      symbol(f,"label",.676,-1.52,2.42,PAPER,1);
      f.p("shade-lamp",1.43,2.54,0,.340,.048,1.12,WARM,{...lamp,parameter:11});
      f.p("placard",1.77,1.34,-1.28,.085,.49,.54,i===0?OCHRE:i===1?JADE:OILBLUE);
      f.text("number",String(i+1),1.82,1.36,-1.29,CREAM,.164,PI/2);
    });
    for(const sg of [-1,1]){
      const v=sg*(i===1?4.1:3.95),u=i===2?-21.25:-19.12;
      make("bench-"+sg,u,v,.47,"rest-bench",f=>bench(f,0,0,i===0?WOOD:i===1?JADE:OILBLUE));
    }
    make("tree",-23.4,3.21,1.61,"banyan-grate",f=>{
      f.c("border",0,.185,0,1.20,.37,BRICK,masonry);
      f.c("earth",0,.385,0,1.10,.029,SOOT,trim);
      for(let j=-2;j<=2;j++)f.p("grate-"+j,0,.406,j*.187,1.76,.048,.023,ZINC,trim);
      f.beam("trunk",[0,.382,0],[.19,4.17,.12],.43,WOOD);
      f.beam("branch-w",[.10,2.40,.11],[-1.18,4.43,.6],.19,WOOD,trim);
      f.beam("branch-e",[.14,2.88,.14],[1.37,4.88,-.6],.16,WOOD,trim);
      for(const [n,[u,h,v,rx,ry,rz]] of [[-.99,4.21,.51,1.94,1.38,1.58],[.74,4.71,-.65,1.83,1.22,1.76],
        [-.12,5.18,.31,1.88,1.21,1.91]].entries()){
        const [x,y,z]=f.at(u,h,v);
        b.ball(s.id+"-tree-leaf-"+n,x,y,z,rx,ry,rz,n%2?MINT:JADE,{material:4,detail:6,solid:false});
      }
    });
    const f=frame(b,s.id+"-clothline",s.point),cable=[];
    for(let j=0;j<=7;j++){
      const t=j/7;
      cable.push([-23.1+t*.8,5.25-.65*4*t*(1-t),-5.17+9.95*t]);
    }
    for(let j=1;j<cable.length;j++)f.beam("cable-"+j,cable[j-1],cable[j],.027,SOOT,trim);
    for(const j of [0,7])f.beam("pole-"+j,[cable[j][0],0,cable[j][2]],cable[j],.098,WOOD);
    for(const j of [1,3,4,5]){
      const [u,h,v]=cable[j],col=[CLOTH,CREAM,OILBLUE,WARM][j%4];
      f.face("rag-a-"+j,[[u,h,v-.28],[u,h,v+.24],[u+.10,h-.58,v-.26]],col,{...cloth,solid:false});
      f.face("rag-b-"+j,[[u,h,v+.24],[u+.13,h-.58,v+.27],[u+.1,h-.58,v-.26]],col,{...cloth,solid:false});
    }
  }
  const BACKS=Object.freeze([
    Object.freeze({id:"drying-yard",name:"洗伞台 · 后檐晾架",x:-1090,y:.27,z:1347,yaw:.19,court:1,
      link:[[-1077.94,.324,1354.45],[-1083.77,.27,1351.38],[-1085.95,.27,1349.55]],tint:JADE}),
    Object.freeze({id:"return-yard",name:"还伞架 · 榕下雨园",x:-1100.13,y:.035,z:1398.7,yaw:-.13,court:2,
      link:[[-1094.6,.322,1402.62],[-1097.34,.111,1403.47],[-1099.37,.035,1402.6]],tint:OCHRE})
  ]);
  function ribbon(b,id,points,width){
    const sections=points.map((p,i)=>{
      const a=points[Math.max(0,i-1)],z=points[Math.min(i+1,points.length-1)],length=hypot(z[0]-a[0],z[2]-a[2]),
        dx=(z[2]-a[2])/length*width/2,dz=(a[0]-z[0])/length*width/2;
      return [[p[0]+dx,p[1],p[2]+dz],[p[0]-dx,p[1],p[2]-dz]];
    });
    for(let i=1;i<sections.length;i++){
      const [a,c]=sections[i-1],[u,v]=sections[i];
      b.triangle(id+"-a-"+i,[a,c,u],COBBLE,tile);
      b.triangle(id+"-b-"+i,[c,v,u],COBBLE,tile);
    }
  }
  function rearYard(b,groups,s){
    const court=COURTS[s.court],at=basis(s),
      draw=(id,u,v,y,kind,author)=>{
        const [x,h,z]=at(u,0,v),p={x,y:h,z,yaw:s.yaw};
        kit(b,groups,s.id+"-"+id,kind,p,y,()=>author(frame(b,s.id+"-"+id,p)));
      };
    const ring=s.court===1?[[-8.2,-6.4],[-5.4,-7.8],[5.1,-7.4],[8.4,-4.8],[8.2,3.1],[5.1,6.4],[2.8,7.4],[-7.2,6.2]]:
      [[-6.8,-4.7],[-3.9,-6.1],[3.9,-5.6],[4.55,-3.2],[4.22,2.68],[1.32,6.22],[-5.6,4.9],[-6.9,2.0]];
    for(const [i,[u,v]] of ring.entries()){
      const a=at(u,.001,v),c=at(ring[(i+1)%ring.length][0],.001,ring[(i+1)%ring.length][1]);
      b.triangle(s.id+"-corner-"+i,[at(0,.001,0),a,c],COBBLE,tile);
    }
    const start=court.at(-22.25,.004,5.71);
    ribbon(b,s.id+"-walk",[start,...s.link],s.court===1?2.58:2.24);
    if(s.court===1){
      draw("screen",-2.2,-1.9,1.5,"drying-rack",f=>{
        for(let v of [-2.06,2.06]){
          f.p("bottom-"+v,0,.18,v,.71,.36,.419,BRICK,masonry);
          f.p("upright-"+v,0,1.29,v,.11,2.58,.112,ZINC);
        }
        for(let h of [1.0,2.45,2.6])f.p("crossbar-"+h,0,h,0,.106,.092,4.42,WOOD);
        for(let j=-2;j<=2;j++){
          const x=(j%2)*.058,v=j*.8,h=j%2?1.37:1.43,c=[CLOTH,OILBLUE,CREAM,JADE,BRICK][j+2];
          f.p("cloth-"+j,x,h+.38,v,.029,.792,.657,c,{...cloth,solid:false,roll:.06*j});
          f.p("hem-"+j,x+.015,h-.006,v,.036,.043,.653,CREAM,trim);
        }
      });
      for(let i of [-1,1])draw("basket-"+i,-3.4,i*2.28,.59,"umbrella-basket",f=>{
        f.p("body",0,.345,0,.84,.69,.86,WOOD,cloth);
        f.p("rim",0,.71,0,.93,.082,.93,OCHRE);
        f.p("linen",0,.762,0,.64,.035,.56,CREAM,trim);
        for(let j=0;j<5;j++)f.p("slat-"+j,0,j*.112+.15,.435,.81,.051,.037,CREAM,trim);
      });
      draw("waiting-seat",-5.8,3.02,.45,"rear-bench",f=>bench(f,0,0,JADE));
    }else{
      draw("rain-tree",-.28,-.67,1.19,"rain-garden",f=>{
        f.c("basin",0,.18,0,1.54,.36,BRICK,masonry);
        f.c("root-soil",0,.379,0,1.45,.022,JADE,trim);
        f.beam("trunk",[0,.36,0],[-.2,4.12,.23],.42,WOOD);
        f.beam("branch",[-.13,2.73,.155],[.91,4.72,-.61],.19,WOOD,trim);
        for(const [i,[u,h,v,k]] of [[-.75,4.19,.29,1.58],[.71,4.78,-.26,1.79],[-.5,5.25,-.45,1.42]].entries()){
          b.ball(s.id+"-tree-"+i,...f.at(u,h,v),k,1.18,k*.92,i%2?JADE:CELADON,{material:4,detail:6,solid:false});
        }
        for(const k of [-1,1])f.p("drain-"+k,.07,.38,k*1.46,.53,.048,.188,SOOT,trim);
      });
      draw("park-bench",-2.5,2.77,.45,"rear-bench",f=>bench(f,0,0,WOOD));
      draw("rain-cans",-3.86,-2.29,.59,"water-butts",f=>{
        for(let j of [-1,1]){
          f.c("sump-"+j,j*.39,.49,0,.306,.98,j===1?OILBLUE:JADE);
          f.c("lip-"+j,j*.39,1.02,0,.359,.087,ZINC);
          f.c("pool-"+j,j*.39,1.077,0,.276,.023,GLASS,glass);
          f.p("spigot-"+j,j*.40,.22,.357,.076,.071,.179,ZINC,trim);
        }
      });
    }
  }
  const courtIds=Object.freeze(COURTS.map(s=>ID+"-"+s.id));
  const target=(s,i,label,entry)=>({
    id:courtIds[i],kind:"object",label,speaker:s.name,zone:s.desk,reach:2.31,taskId:ID,requiresSight:true,dismissOnLeave:true,
    objectId:PREFIX+"/"+BANYAN+"/"+s.id+"-service-worktop",entry
  });
  const close=Object.freeze({id:"close",label:"先逛逛"});
  const MISSION={
    tasks:[{id:ID,title:"借伞不等雨",restartAt:"hang",steps:[
      {id:"claim",status:"available",targetId:courtIds[0],instruction:"到榕树巷的修伞红棚，看看那三把旧伞。"},
      {id:"rinse",status:"active",targetId:courtIds[1],instruction:"顺人行道朝菜市走，第二座青砖雨棚有三道冲洗格。"},
      {id:"hang",status:"active",targetId:courtIds[2],instruction:"继续到蓝棚，把缝好的伞挂给街坊。"},
      {id:"done",status:"complete",instruction:"旧伞有了去处，回蓝棚可以换一格。"}
    ]}],
    targets:[
      target(COURTS[0],0,"翻看补伞的夹条",{claim:"umbrella-start",rinse:"umbrella-remind",hang:"umbrella-remind",done:"umbrella-post"}),
      target(COURTS[1],1,"到水槽试一下伞尖",{claim:"umbrella-locked",rinse:"umbrella-water",hang:"umbrella-ready",done:"umbrella-ready"}),
      target(COURTS[2],2,"检查两排空伞钩",{claim:"umbrella-locked",rinse:"umbrella-need-rinse",hang:"umbrella-hang",done:"umbrella-reopen"})
    ],
    nodes:{
      "umbrella-start":{text:"榕姐给拼色旧伞缝了三块布。她扯下一根线头：“先把伞尖的线冲干净，别用有塞子的格。咱这儿，没下雨也有人借伞。”",
        choices:[{id:"umbrella-take",label:"接过补好的拼色伞",advance:"claim",next:"umbrella-remind"},close]},
      "umbrella-remind":{text:"伞尖要到青砖棚试一遍。站在水槽正前，找带黑胶塞的黄格子旁边那一格。",choices:[close]},
      "umbrella-locked":{text:"先问第一座红棚里的榕姐。红布檐下有个伞标。",choices:[close]},
      "umbrella-water":{text:"黄牌上的黑胶塞刚扣紧。榕姐交代：不踩水、不反过来倒，下在它隔壁的格子就行。",
        choices:[{id:"umbrella-far",label:"蓝格 · 隔了两格",next:"umbrella-far-no"},
          {id:"umbrella-mid",label:"白格 · 贴着黄格",advance:"rinse",next:"umbrella-ready"},
          {id:"umbrella-plug",label:"黄格 · 黑胶塞",next:"umbrella-plug-no"},close]},
      "umbrella-far-no":{text:"蓝格有只叶子小船。别把它冲走，再试试白牌下方。",choices:[{id:"umbrella-again",label:"重看三道水格",next:"umbrella-water"},close]},
      "umbrella-plug-no":{text:"塞子没松。榕姐在远远喊：“你手上还有伞，少折腾！”",choices:[{id:"umbrella-again",label:"换个空口",next:"umbrella-water"},close]},
      "umbrella-ready":{text:"伞尖甩了三小滴水，针脚没漏。收紧，再往拐弯后的蓝篷走。",choices:[close]},
      "umbrella-need-rinse":{text:"湿线碰上干伞架会锈。先在青砖雨棚冲过伞尖。",choices:[close]},
      "umbrella-hang":{text:"黄牌那边给打晚班的人，青牌那边挂放学路上的伞。你想让谁先借？",
        choices:[{id:"umbrella-work",label:"挂黄钩 · 给晚归的人",advance:"hang",selection:"shift",next:"umbrella-done-shift"},
          {id:"umbrella-school",label:"挂青钩 · 给放学的人",advance:"hang",selection:"school",next:"umbrella-done-school"},close]},
      "umbrella-done-shift":{text:"黄灯亮了。伞架后夹着一张便签：“给到家最晚的人留一把。”",choices:[close]},
      "umbrella-done-school":{text:"青灯亮了。凳边小朋友拿手比划：“我爸说伞借走了还要放回这儿。”",choices:[close]},
      "umbrella-post":{text:"有好些人带着湿鞋从这条路上回来，不用给伞写他们的名字。",choices:[close]},
      "umbrella-reopen":{text:"你还想给另一排挂钩留一把？原来的伞先放着，选好位置再换。",choices:[
        {id:"umbrella-change",label:"换一格挂钩",restart:"hang",next:"umbrella-hang"},close]}
    }
  };
  function author(b){
    b.site(BANYAN,BEND.name,0,0,"榕树巷按真实曲线走向的邻里设备、打烊前的修伞和三级雨棚",
      ()=>{
        const groups=[];
        sidewalk(b,groups,BEND);
        COURTS.forEach((s,i)=>buildCourt(b,groups,s,i));
        BACKS.forEach(s=>rearYard(b,groups,s));
        b.current.streetObjects=Object.freeze(groups);
      },{kind:"street-frontage"});
    authorMarket(b);
  }
  const MARKET_ID="market-a-balanced-scale";
  const MARKET=Object.freeze({
    id:"market-west",roadId:"oldtown-market-local",name:"菜市横巷 · 西口鲜货",span:[469,637.6],
    stations:Object.freeze([
      station(469,["planter","mail"],["post","bin"]),
      station(487,["lamp","bin"],["notice","rack"]),
      station(505,["rack","notice"],["planter","post"]),
      station(522,["post","mail"],["lamp","bin"]),
      station(542,["planter","bin"],["notice","mail"]),
      station(562,["lamp","planter"],["rack","post"]),
      station(582,["notice","rack"],["mail","bin"]),
      station(602,["mail","post"],["lamp","planter"]),
      station(620.6,["lamp","bin"],["notice","post"]),
      station(637.6,["planter","mail"],["bin","post"])
    ])
  });
  const SHOPS=Object.freeze([
    {id:"tea",x:-1243.65,z:1460,w:5.88,d:462,y:.36,tint:BRICK,name:"炭火茶铺",icon:"cup"},
    {id:"scales",x:-1190.68,z:1461.5,w:6.61,d:517,y:.36,tint:[.72,.275,.19],name:"西口老秤",icon:"scale"},
    {id:"sew",x:-1166.60,z:1461.5,w:6.11,d:542,y:.36,tint:OILBLUE,name:"补衣改扣",icon:"thread"},
    {id:"flower",x:-1139.23,z:1461.5,w:7.42,d:568,y:.36,tint:JADE,name:"花叶果档",icon:"leaf"}
  ].map(Object.freeze));
  const scales=SHOPS[1],marketFeet={x:scales.x+.22,y:F,z:1455.64};
  const marketEntry=along(MARKET,scales.d,-7.0);
  const MARKET_SPAWN=Object.freeze({...marketEntry,id:MARKET_ID,siteId:PREFIX+"/"+MARKET.id,
    name:"菜市横巷 · 西口老秤",yaw:Math.atan2(marketFeet.x-marketEntry.x,marketEntry.z-marketFeet.z),pitch:-.06});

  function glyph(f,key,u,h,v,icon,scale,tint,rotate=false){
    const paths={
      cup:[[[-.34,.08],[-.27,-.25],[.23,-.25],[.31,.08],[-.34,.08]],[[.27,.01],[.52,.02],[.50,-.16],[.24,-.17]],
        [[-.18,.175],[-.21,.31],[-.135,.42]],[[.05,.17],[.005,.31],[.071,.43]]],
      scale:[[[-.44,.17],[.44,.17]],[[0,.38],[0,-.37]],[[.30,.17],[.43,-.16],[.175,-.16],[.30,.17]],
        [[-.30,.17],[-.43,-.16],[-.175,-.16],[-.30,.17]],[[-.24,-.37],[.24,-.37]]],
      thread:[[[-.32,.35],[.2,.35],[.36,-.31],[-.20,-.31],[-.32,.35]],[[.06,.35],[-.07,.17],[.17,.035],[-.18,-.17],[.18,-.31]]],
      leaf:[[[-.31,-.29],[-.33,.082],[-.08,.30],[.40,.39],[.25,.03],[.047,-.22],[-.31,-.29]],
        [[-.45,-.49],[.23,.18]],[[.015,-.028],[-.06,.17]]]
    }[icon];
    const point=([x,y])=>rotate?[u,h+y*scale,v+x*scale]:[u+x*scale,h+y*scale,v];
    paths.forEach((seq,i)=>seq.slice(1).forEach((q,j)=>f.beam(key+"-"+i+"-"+j,point(seq[j]),point(q),.055*scale,tint,paint)));
  }
  function blade(b,groups,s){
    const wallZ=s.z,x=s.x+s.w*.335,y=5.46,z=wallZ-1.46;
    const p={x,y:s.y,z,yaw:PI/2},c={...p,y:0,yaw:0};
    kit(b,groups,s.id+"-blade","market-blade",p,y-p.y,()=>{
      const q=frame(b,s.id+"-blade",c);
      q.p("body",0,y,0,1.61,1.64,.166,s.tint,{yaw:PI/2});
      b.beam(s.id+"-blade-arm0",[x,y-.57,wallZ],[x,y-.57,z],.101,ZINC);
      b.beam(s.id+"-blade-arm1",[x,y+.57,wallZ],[x,y+.57,z],.101,ZINC);
      for(const face of [-1,1]){
        q.p("face-"+face,face*.089,y,0,.024,1.38,1.31,SOOT,trim);
        for(const h of [-.688,.688])q.p("border-"+face+"-"+h,face*.108,y+h,0,.039,.058,1.40,WARM,lamp);
        glyph(q,"market-icon-"+face,face*.106,y,0,s.icon,.95,PAPER,true);
      }
    },{kind:"sign",mount:"projecting",wall:[x,wallZ],normal:[0,-1],projection:1.46+.805});
  }
  const marketApproach=s=>{
    const foot=along(MARKET,s.d,-7.80),endZ=s.z-5.54;
    return [[foot.x,WALK-.011,foot.z],[(s.x+foot.x)*.5,F,Math.min(endZ-.3,Math.max(foot.z+.60,1450.57))],
      [s.x,F,endZ]];
  };
  function display(b,groups,s,i){
    const base={x:s.x,y:F,z:s.z-.03,yaw:PI},id=s.id+"-window";
    kit(b,groups,id,"market-shopfront",base,1.73,()=>{
      const f=frame(b,id,base),w=s.w;
      // The display is physically set back behind the two returns. The
      // existing apartment wall remains the back of the shallow bay.
      f.p("sill",0,.108,.38,w+.39,.216,.72,COBBLE,masonry);
      for(const j of [-1,1])f.p("reveal-"+j,j*w*.474,1.565,.392,.308,3.13,.785,BRICK,masonry);
      f.p("head",0,2.97,.39,w,.37,.783,WOOD);
      f.p("integ-counter",0,.77,.29,w*.61,.68,.559,i===1?JADE:WOOD);
      f.p("dark-back",0,1.73,.077,w*.89,2.7,.12,SOOT,trim);
      f.p("shop-glass",-.66,1.68,.375,w*.56,2.26,.039,GLASS,glass);
      for(const j of [-1,1])f.p("mullion-"+j,-.65+j*w*.138,1.73,.417,.044,2.27,.031,ZINC,trim);
      f.p("grate",w*.349,1.49,.404,w*.218,2.52,.067,i===0?OCHRE:ZINC,{material:22,wx:.14,wy:.18});
      f.p("rolling-box",w*.349,2.82,.419,w*.263,.28,.23,SOOT);
      for(const [r,v] of [-.5,.37].entries()){
        f.p("shelf-"+r,-.50,1.29+v,.24,w*.46,.071,.27,OCHRE,trim);
        for(let k=0;k<5;k++){
          const xx=(k-2)*.46-.51,c=[OCHRE,MINT,CREAM,CLOTH,GLASS][(i+r+k)%5];
          f.c("jar-"+r+"-"+k,xx,1.42+v+(k%2)*.045,.227,.094,.26+(k%2)*.09,c,trim);
          f.c("jar-lid-"+r+"-"+k,xx,1.563+v+(k%2)*.09,.227,.099,.042,ZINC,trim);
        }
      }
      for(const side of [-1,1]){
        f.beam("eave-bracket-"+side,[side*w*.454,2.71,.78],[side*w*.454,2.515,2.27],.062,ZINC,trim);
        f.p("door-edge-"+side,side*w*.458,3.216,.28,.124,.303,.422,SOOT);
      }
      for(let n=0;n<11;n++){
        f.p("stripe-"+n,w*(n-5)/11,2.70,1.555,w/11+.013,.067,1.60,n%2?CREAM:s.tint,
          {...cloth,pitch:.245});
      }
      f.p("valance",0,2.47,2.305,w+.018,.184,.067,s.tint,trim);
      f.p("transom",0,3.48,.472,w*.925,.643,.09,s.tint);
      f.p("badge",0,3.482,.530,1.56,.552,.033,SOOT,trim);
      glyph(f,"header-icon",0,3.48,.553,s.icon,.517,PAPER);
      f.p("lamp",0,2.52,1.08,w*.41,.05,.159,WARM,{...lamp,parameter:18,emission:2.19});
    });
    blade(b,groups,s);
    const padPoint={x:s.x,y:F+.002,z:s.z-6.25,yaw:PI},walk=marketApproach(s);
    // Fill the last real seam before the older powder-blue courtyard slab.
    ribbon(b,s.id+"-walk",walk,s.id==="scales"?3.68:2.47);
    b.part(s.id+"-landing",padPoint.x,.239,padPoint.z,Math.max(s.w+.76,8.25),.242,3.97,COBBLE,tile);
    const outdoor=(tag,u,v,y,kind,draw)=>{
      const [x,h,z]=basis(base)(u,0,v),p={x,y:h,z,yaw:PI};
      kit(b,groups,s.id+"-"+tag,kind,p,y,()=>draw(frame(b,s.id+"-"+tag,p)));
    };
    if(s.id==="scales"){
      outdoor("balance",0,3.38,.71,"weighing-bench",f=>{
        for(let k of [-.94,.94])f.p("bench-wood-"+k,k,.397,0,.16,.794,.66,WOOD);
        f.p("board",0,.83,0,2.46,.146,.71,WOOD);
        f.p("ruler",0,.917,.302,1.45,.048,.052,CREAM,trim);
        f.p("fulcrum",0,1.12,0,.167,.366,.139,ZINC);
        f.p("fulcrum-plate",0,.932,0,.45,.085,.461,SOOT);
        f.p("brass-arrow",0,1.415,.332,.078,.214,.048,OCHRE,trim);
      });
    }else if(s.id==="tea"){
      outdoor("thermos",.52,3.55,.75,"tea-tray",f=>{
        for(let k of [-1,1])f.p("crate-"+k,k*.55,.425,0,.82,.85,.743,WOOD,cloth);
        f.p("table",0,.901,0,2.41,.10,.951,BRICK,masonry);
        for(let j=-1;j<=1;j++){
          const a=j*.65;
          f.c("jug-"+j,a,1.12,0,.146,.337,j%2?OILBLUE:JADE);
          f.c("cap-"+j,a,1.305,0,.149,.047,CREAM,trim);
          f.beam("handle-"+j,[a-.19,1.26,0],[a-.19,1.02,0],.041,ZINC,trim);
        }
      });
    }else if(s.id==="sew"){
      outdoor("seat",1.1,3.15,.45,"market-perch",f=>bench(f,0,0,JADE));
      outdoor("chest",-1.1,3.29,.52,"needle-chest",f=>{
        f.p("stack",0,.354,0,1.30,.706,.638,JADE);
        f.p("lid",0,.746,0,1.32,.097,.70,ZINC);
        f.p("handle",0,.629,.356,.36,.073,.065,WOOD);
        for(let k=-1;k<=1;k++)f.p("cloth-"+k,k*.36,.837,0,.31,.089,.46,[CLOTH,CREAM,OILBLUE][k+1],{...cloth,solid:false});
      });
    }else{
      for(let k of [-1,1])outdoor("baskets-"+k,k*1.67,3.38,.59,"fruit-display",f=>{
        f.p("box",0,.423,0,1.43,.843,.709,[.53,.39,.24],cloth);
        f.p("top",0,.89,0,1.50,.094,.825,SOOT);
        f.p("fruit-board",0,.956,0,1.37,.103,.714,k<0?OCHRE:JADE,{material:4,solid:false});
        for(let n=-2;n<=2;n++)f.c("fruit-"+n,n*.25,1.026,.052,.103,.136,k<0?WARM:MINT,{material:4,solid:false});
      });
    }
  }
  const MARKET_PEOPLE=[],MARKET_ANCHORS=[];
  const MARKET_ROUTE="market-west-errands";
  const MARKET_WALKS=Object.freeze([Object.freeze({
    id:MARKET_ROUTE,people:3,profiles:[20,8,14],phase:.32,speed:1.14,corridor:.54,laneOffset:.18,
    wardrobe:{role:"market",kit:1},appendRoster:true,
    points:Array.from({length:180},(_,i)=>xyz(along(MARKET,458+i,-7.07)))
  })]);
  for(const s of SHOPS){
    const id=MARKET_ID+"-"+s.id;
    const [entry,step,step2]=marketApproach(s);
    const p={x:s.x+1.64,y:F,z:s.z-(s.id==="sew"||s.id==="flower"?2.36:2.9),yaw:PI},work={x:s.x-.69,y:F,z:s.z-4.85,yaw:0};
    const gate=xyz(along(MARKET,s.d,-7.07));
    const inlet=[entry,step,step2,[work.x,F,step2[2]+.51]];
    const vendor={id:id+"/work",fixed:id+"-keeper",mode:"work",pose:xyz(p),yaw:p.yaw};
    const client={id:id+"/customer",mode:"buy",pose:xyz(work),yaw:work.yaw,seconds:8.6,
      inbound:inlet,outbound:inlet.slice().reverse()};
    const trade={tea:"thermos-table",scales:"balance-board",sew:"chest-lid",flower:"baskets-1-top"}[s.id];
    MARKET_PEOPLE.push(Object.freeze({id:vendor.fixed,anchor:id,profile:[13,17,2,20][MARKET_PEOPLE.length],mode:vendor.mode,...p,
      appearance:{worn:true,bag:false,apron:s.id!=="sew",top:s.tint}}));
    MARKET_ANCHORS.push(Object.freeze({id,facilityId:PREFIX+"/"+MARKET.id+"/"+s.id+"-"+trade,group:id,groupCapacity:1,capacity:2,
      gate:{route:MARKET_ROUTE,pose:gate,radius:.75},hours:({tea:[333,1150],scales:[354,1134],sew:[455,1092],flower:[363,1175]})[s.id],slots:[vendor,client]}));
  }
  function authorMarket(b){
    b.site(MARKET.id,MARKET.name,0,0,"按旧市场四扇窗的原实墙和路缘铺开的茶、旧秤、缝补、花叶四个门面",()=>{
      const groups=[];
      sidewalk(b,groups,MARKET);
      SHOPS.forEach((s,i)=>display(b,groups,s,i));
      b.current.streetObjects=Object.freeze(groups);
    },{kind:"street-frontage"});
  }
  function localDraw(session,eye,now,weather,reduced){
    if(!eye)return null;
    const local=COURTS.filter(s=>hypot(eye[0]-s.mouth.x,eye[2]-s.mouth.z)<43&&Math.abs(eye[1]-F)<12);
    if(!local.length)return null;
    const phase=session.step(ID),result=session.outcome(ID),age=session.seconds(ID,now),rain=weather?.rain||0;
    return (b,audio)=>{
      for(const s of local){
        b.site(s.id+"-service-live",s.name,0,0,"雨滴、挂伞及架灯，随真实选择和城市天气触发",()=>{
          const base=s.world(-19.70,0,-.52,s.point.yaw),f=frame(b,s.id+"-live",base);
          if(s.id==="peg"&&result){
            const right=result.selection==="shift",v=right?.94:-.94;
            const bob=reduced||phase!=="done"||age>1.2?0:sin(age*13)*.11*(1-age/1.2);
            const point=s.world(-20.11,.79+bob,-.52+v,s.point.yaw);
            umbrella(frame(b,"hung",point),"ready",0,.28,right?OCHRE:MINT,false);
            f.p("green-light",.3,2.143,v,.29,.127,.232,right?WARM:MINT,{...lamp,parameter:6});
          }
          if(s.id==="rinse"&&rain>.14&&!reduced){
            for(let i=0;i<5;i++){
              const t=(now*2.7+i*.213)%1;
              f.p("drip-"+i,.54,2.54-t*2.29,1.63+i*.056,.023,.109,.024,GLASS,glass);
            }
          }
          if(s.id==="rinse"&&phase==="hang"&&age<4){
            f.p("clean-mark",.101,1.145,0,.21,.051,.38,MINT,lamp);
          }
        });
        const {x,y,z}=s.desk;
        if(s.id==="peg"&&result&&phase==="done"&&age<.42)
          audio.push({id:ID+"-hung",kind:"browse-bell",x,y,z,radius:16,gain:.31,pitch:result.selection==="shift"?1.03:1.24,oneShot:true,event:result.run});
        if(s.id==="rinse"&&rain>.17&&hypot(eye[0]-x,eye[2]-z)<19.5)
          audio.push({id:ID+"-drip",kind:"puddle-step",x,y,z,radius:14,gain:.22*rain,pitch:1.61,oneShot:true,event:Math.floor(now*1.2)});
      }
    };
  }
  return Object.freeze({PREFIX,BEND,SPAWN,COURTS,BACKS,ID,MISSION,MARKET,SHOPS,MARKET_ID,MARKET_SPAWN,marketFeet,marketApproach,WALKS,MARKET_WALKS,MARKET_PEOPLE:Object.freeze(MARKET_PEOPLE),MARKET_ANCHORS:Object.freeze(MARKET_ANCHORS),PEOPLE:Object.freeze(PEOPLE),ANCHORS:Object.freeze(ANCHORS),along,author,localDraw});
});
