/* The railway has a single source of truth: local u follows the outbound
 * tangent and v is its left normal (dz,-dx). y is measured from the sill.
 * Rider handoffs, sight lines, walking meshes and story markers use this frame. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(function(){return node?require("./city-shuttle-rail-loops.js"):root.CityShuttleRailLoops;});
  if(node)module.exports=api;
  if(root)root.CityShuttleRailWorld=api;
})(typeof window!=="undefined"?window:globalThis,function(getLoops){
  "use strict";
  const PI=Math.PI,TAU=PI*2, sin=Math.sin,cos=Math.cos,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const AU=[.99,.65,.16],INK=[.072,.087,.146],STEEL=[.255,.34,.409],MILK=[.86,.88,.77],
    CYAN=[.11,.92,1],PURPLE=[.61,.26,1],SUN=[1,.82,.36],PINK=[1,.13,.52],
    MINT=[.26,1,.6],SALMON=[1,.245,.12],SLATE=[.16,.20,.29],LIME=[.61,1,.18];
  const AIR={solid:false},PANE={solid:false,material:16},BAR={material:21,solid:false},
    PLATE={material:21,wx:.35,wy:.42},PAVE={material:41,wx:1.14,wy:.66};
  const caves=["crystal","jungle","lab","ghost404","magma"];
  const themes={
    cbd:["01","LIGHT BAY",AU],kowloon:["02","CAGED SKY",SALMON],orange:["03","ORANGE SEA",SUN],
    port:["04","TAR WHARF",PINK],"icey-jct":["10","ICEY LINK",AU],icey:["01","ICEY AIR",CYAN],
    crystal:["02","QUARTZ 94",PURPLE],jungle:["03","FIRST LIGHT",MINT],
    lab:["04","LOST LAB",SALMON],ghost404:["4/0","404 ERR",PINK],
    magma:["06","FURNACE 710",LIME],wild:["07","BEE HILL",SUN]
  };
  const stopIds=Object.keys(themes);
  const glow=(power=.86)=>({material:6,emission:power,solid:false});
  const tint=(c,t)=>c.map(v=>v*t);
  const firstLeg=[[19.5,0,0],[21,0,0],[36,-6.4,0],[38,-6.4,0],[38,-6.4,10]];
  // Each waypoint is a physical landing. The prefix is a shared platform
  // underpass; the levels, directions and activities beyond it differ.
  const paths={
    crystal:[[[38,-6.4,13],[38,-13.4,31],[38,-13.4,34]],
      [[70,-13.4,34]],[[70,-13.4,31],[70,-6.4,13],[70,-6.4,10]]],
    jungle:[[[38,-6.4,13],[38,2,33],[38,2,36]],
      [[16,2,36]],[[16,2,33],[16,-6.4,13],[16,-6.4,10]]],
    lab:[[[38,-6.4,15],[38,-13.4,31],[38,-13.4,35]],
      [[43,-13.4,35],[68,-2.4,35],[72,-2.4,35]],
      [[72,-2.4,30],[72,-6.4,18],[72,-6.4,10]]],
    ghost404:[[[38,-6.4,23],[17,-6.4,23]],
      [[17,-6.4,27],[17,1.6,45],[17,1.6,48],[38,1.6,48]],
      [[65,1.6,48],[65,1.6,44],[65,-6.4,17],[65,-6.4,10]]],
    magma:[[[38,-6.4,25]],[[52,-6.4,25]],[[52,-6.4,10]]]
  };
  function steps(id){
    return [firstLeg[0],firstLeg.at(-1),...paths[id].map(leg=>leg.at(-1))];
  }
  const deep={start:18.5,end:175,rise:94.36,width:4.9,count:496};
  let catalog=null,network=null;
  function stations(source){
    if(source&&source!==network){
      catalog=new Map();network=source;
      for(const line of source.LINES)for(const s of line.stations)if(!s.legacy)catalog.set(s.id,s);
    }
    if(!catalog)stations(getLoops());
    return catalog;
  }
  function station(id){
    if(id==="forest")id="jungle";if(id==="temple")id="ghost404";
    return stations().get(id);
  }
  function point(s,u,y,v){
    return {x:s.x+u*s.dx+v*s.dz,y:s.y+y,z:s.z+u*s.dz-v*s.dx,yaw:Math.atan2(s.dx,-s.dz)};
  }
  function place(s,way){
    return way.map((p,i)=>{
      const a=point(s,...p);
      const b=way[i+1]?point(s,...way[i+1]):i?point(s,...way[i-1]):null;
      if(b)a.yaw=Math.atan2(b.x-a.x,a.z-b.z);
      return a;
    });
  }
  function anchor(id,step=0){
    const s=station(id);
    const p=s&&caves.includes(s.id)&&steps(s.id)[step];
    return p?point(s,...p):null;
  }
  function route(id,from,to){
    const s=station(id);
    if(!s||!caves.includes(s.id))return [];
    const stops=steps(s.id);
    if(!stops[from]||!stops[to])return [];
    if(from===to)return [anchor(id,from)];
    let way=[stops[from]];
    if(from===4&&to===0)way=way.concat(firstLeg.slice().reverse());
    else{
      for(let i=from;i!==to;i+=Math.sign(to-from)){
        const j=Math.min(i,i+Math.sign(to-from));
        const leg=j===0?firstLeg:[stops[j],...paths[s.id][j-1]];
        way.push(...(to>from?leg:leg.slice().reverse()).slice(1));
      }
    }
    return place(s,way);
  }
  // The engine tests a swept upright capsule, including the next toe and rear heel.
  // Author steps individually, not a tilted collision box or a teleport.
  function accessLocal(s){
    if(caves.includes(s.id))return s.id==="crystal"?
      [[-15,0,0],[-deep.start,0,0],[-deep.end,deep.rise,0],[-178,deep.rise+1.2,0],[-182,deep.rise+1.2,0],[-185,deep.rise,0],[-187,deep.rise,0]]:[];
    if(s.id==="icey-jct")return [[18,0,0],[21,0,0],[42,-9,0],[44,-9,0]];
    if(s.id==="orange")return [[18,0,0],[21,0,0],[42,9.5,0],[44,9.5,0],[44,9.5,-122],[44,.36-s.y,-149],[44,.36-s.y,-155]];
    const dir=s.id==="icey"?-1:1;
    let side=s.id==="cbd"||s.id==="kowloon"?-1:1;
    let flights=s.id==="port"?4:s.id==="wild"?3:2;
    let end=s.id==="wild"?20.82:s.id==="port"?-.1:.36;
    let first=s.id==="icey"?11:9.4;
    const out=[[dir*18,0,0],[dir*21,0,0],[dir*36,-6.4,0],[dir*38,-6.4,0],[dir*38,-6.4,side*first]];
    const span=28;
    for(let n=0;n<flights;n++){
      const v=side*(first+n*3.05),h=-6.4+(end-s.y+6.4)*n/flights,
        h2=-6.4+(end-s.y+6.4)*(n+1)/flights,a=n%2?38-span:38,b=n%2?38:38-span,sign=n%2?1:-1;
      out.push([dir*(a+sign*1.6),h,v],[dir*(b-sign*1.6),h2,v],[dir*b,h2,v]);
      if(n<flights-1)out.push([dir*b,h2,v+side*3.05]);
      else out.push([dir*b,h2,v+side*2.6]);
    }
    return out;
  }
  function access(id){
    const s=station(id);
    return s?place(s,accessLocal(s)):[];
  }
  function frame(b,s){
    const rot=Math.atan2(-s.dz,s.dx);
    function p(u,h,v){return [u*s.dx+v*s.dz,s.y+h,u*s.dz-v*s.dx];}
    function box(id,u,h,v,w,t,d,color,opt){
      b.part(id,...p(u,h,v),w,t,d,color,{solid:false,...opt,yaw:rot+(opt?.yaw||0)});
    }
    function ball(id,u,h,v,rx,ry,rz,color,opt){
      box(id,u,h,v,rx*2,ry*2,rz*2,color,{shape:1,...opt});
    }
    function post(id,u,h,v,r,height,color,opt){
      box(id,u,h,v,r*2,height,r*2,color,{shape:2,parameter:1,...opt});
    }
    function tube(id,a,c,width,color,opt){
      b.beam(id,p(...a),p(...c),width,color,{solid:false,...opt});
    }
    function tri(id,a,c,d,color,opt){
      b.triangle(id,[p(...a),p(...c),p(...d)],color,{solid:false,...opt});
    }
    function label(id,word,u,h,v,size,color,yaw=0){
      b.text(id,word,...p(u,h,v),color,size,{yaw:rot+yaw});
    }
    function deck(id,l,r,h,a,c,color=STEEL,opt=PAVE){
      box(id,(l+r)*.5,h-.155,(a+c)*.5,Math.abs(r-l)+.016,.31,Math.abs(c-a)+.016,color,{...opt,solid:true});
    }
    function fence(id,a,c,color=STEEL){
      const n=Math.max(1,Math.ceil(Math.hypot(a[0]-c[0],a[2]-c[2])/3.6));
      const hi=q=>[q[0],q[1]+.97,q[2]],mid=q=>[q[0],q[1]+.48,q[2]];
      tube(id+"-top",hi(a),hi(c),.079,color,{material:21,solid:true});
      tube(id+"-bar",mid(a),mid(c),.044,color,BAR);
      for(let j=0;j<=n;j++){
        const xyz=a.map((v,i)=>v+(c[i]-v)*j/n);
        tube(id+"-post-"+j,xyz,hi(xyz),.069,color,BAR);
      }
    }
    function stairs(id,a,c,w=2.38,rails=true){
      const len=Math.hypot(a[0]-c[0],a[2]-c[2]),steps=Math.ceil(Math.abs(a[1]-c[1])/.186);
      const rise=(c[1]-a[1])/steps,along=!!(c[0]-a[0]),dx=(c[0]-a[0])/steps,dz=(c[2]-a[2])/steps;
      if(!(len/steps>.316))throw new Error("Railway stair run too short "+s.id+" "+id);
      for(let i=0;i<steps;i++){
        const y=a[1]+rise*(i+1),x=a[0]+dx*(i+.5),z=a[2]+dz*(i+.5);
        box(id+"-tread-"+i,x,y-.099,z,along?len/steps+.009:w,.198,along?w:len/steps+.009,
          i%5?[.375,.43,.49]:[.67,.59,.34],{material:21,solid:true});
      }
      for(const side of [-1,1]){
        const o=side*(w/2-.03);
        const shift=q=>[q[0]+(along?0:o),q[1],q[2]+(along?o:0)];
        const aa=shift(a),cc=shift(c);
        if(rails)fence(id+"-rail-"+side,aa,cc);
        tube(id+"-edge-"+side,[aa[0],aa[1]-.22,aa[2]],[cc[0],cc[1]-.22,cc[2]],.29,SLATE,BAR);
      }
    }
    return {b,s,p,box,ball,post,tube,tri,label,deck,fence,stairs};
  }

  function platform(f){
    const {s,box,tube,deck,post,label,stairs,fence}=f,[code,title,color]=themes[s.id];
    const down=s.id!=="orange",dir=s.id==="icey"?-1:1;
    const h=s.id==="icey-jct"?-9:-6.4,end=s.id==="icey-jct"?42:36;
    const a=Math.min(dir*21,dir*end),c=Math.max(dir*21,dir*end);
    if(down){
      deck("west-sill",-55,a,0,-3.08,3.08,SLATE);
      deck("east-sill",c,55,0,-3.08,3.08,SLATE);
      for(const sign of [-1,1]){
        deck("stair-bypass-"+sign,a,c,0,sign*1.21,sign*3.08,SLATE);
        fence("stair-void-"+sign,[a,0,sign*1.19],[c,0,sign*1.19],STEEL);
      }
      stairs("walkway",[dir*21,0,0],[dir*end,h,0],2.43,false);
      fence("stair-back",[dir*end,0,-1.19],[dir*end,0,1.19]);
    }else{
      deck("pontoon",-55,55,0,-3.08,3.08,SLATE);
      stairs("sunrise",[21,0,0],[42,9.5,0]);
    }
    for(const sign of [-1,1]){
      const edge=sign*2.825;
      box("tactile-"+sign,0,.012,edge,109.8,.022,.23,AU,{material:21,wx:.085});
      box("line-"+sign,0,.018,sign*2.625,109.62,.026,.059,color,glow());
      box("sill-light-"+sign,0,-.17,sign*3.073,109.8,.064,.028,color,glow(.74));
      fence("end-stop-"+sign,[54.85*sign,0,-3.01],[54.85*sign,0,3.01]);
      for(const door of [-35.25,-26.25,-14.75,-5.75,5.75,14.75,26.25,35.25]){
        const id="gate-"+sign+"-"+door;
        box(id+"-inlay",door,.017,sign*2.24,1.6,.024,.56,INK,BAR);
        for(const side of [-1,1]){
          box(id+"-bracket-"+side,door+side*.78,.031,sign*2.24,.066,.018,.56,color,glow(.64));
          tube(id+"-arrow-"+side,[door+.22*side,.041,sign*2.1],[door,.041,sign*2.42],.044,MILK,glow(.7));
        }
      }
    }
    // Suspended signs face both train windows. Keep the central sight line
    // free at handoff and at the lower end of the stacked interchange.
    const soffit=s.id==="icey"?3.37:4.08;
    for(const i of [-1,1]){
      box("awning-"+i,i*8,soffit,0,15.95,.26,5.87,INK,PLATE);
      box("lit-rail-"+i,0,soffit-.169,i*2.59,31.85,.091,.077,color,glow(1));
      for(const u of [-10.25,10.25]){
        const id="identity-"+i+"-"+u;
        box(id+"-panel",u,soffit-.62,i*1.62,5.94,.80,.111,color,{material:54,detail:stopIds.indexOf(s.id)});
        box(id+"-track",u,soffit-1.01,i*1.62,5.94,.046,.12,color,glow(1.1));
      }
      for(const u of [-14,-3,3,14]){
        tube("fin-"+i+"-"+u,[u,soffit,0],[u,soffit+.125,i*2.95],.109,STEEL,BAR);
      }
    }
    for(const u of [-13,13]){
      post("canopy-"+u,u,soffit/2,0,.115,soffit,STEEL,{solid:true,material:21});
      for(const j of [-1,1])tube("brace-"+u+"-"+j,[u,soffit-1.48,0],[u,soffit-.08,j*2.12],.097,STEEL,BAR);
    }
    for(const u of [-10,10]){
      box("perch-"+u,u,.465,0,2.1,.14,.655,[.62,.42,.29],{material:26,solid:true});
      box("seat-back-"+u,u,.806,0,2.1,.62,.11,SLATE,{solid:true});
      for(const j of [-1,1])box("saddle-"+u+"-"+j,u+j*.78,.189,0,.118,.396,.44,STEEL,BAR);
    }
    for(const i of [-1,1]){
      const x=i*18;
      if(i===dir||s.id==="crystal"){
        for(const side of [-1,1])tube("stair-guide-"+i+"-"+side,[x-i*.54,.031,side*.34],[x,.031,0],.061,color,glow(1.2));
      }
      if(!caves.includes(s.id)&&s.id!=="orange"&&s.id!=="icey-jct"){
        const floor=s.id==="wild"?i>0?32:24:0;
        const rise=s.y-floor-.33;
        // Foundations leave the arterial carriageway open; reach out from the sides.
        const off=s.id==="kowloon"?-10.22:s.id==="icey"?11.4:s.id==="cbd"?-11.1:9;
        const u=i*48;
        post("mast-"+i,u,-.31-rise/2,off,.72,rise,[.285,.318,.359],{material:23,solid:true});
        tube("cantilever-"+i,[u,-.94,0],[u,-.94,off],1.14,STEEL,BAR);
        tube("strut-"+i,[u,-.94,0],[u,-Math.min(rise,8),off],.83,SLATE,BAR);
      }
    }
  }


  function street(f){
    const {s,box,post,tube,label,deck,stairs,fence}=f,p=accessLocal(s),color=themes[s.id][2];
    if(s.id==="icey-jct"){
      // Tie both real platform slabs together, not two coincident teleport points.
      for(const v of [-1.24,1.24]){
        tube("link-glow-"+v,[21,.18,v],[42,-8.82,v],.095,CYAN,glow(1.2));
        tube("link-grip-"+v,[21,.94,v],[42,-8.06,v],.07,STEEL,{solid:true});
      }
      label("lower-link","L1",40,-5.03,0,.51,AU,PI/2);
      return;
    }
    if(s.id==="orange"){
      // A high pedestrian spine clears the existing boat channel below.
      deck("gangway-head",41.98,45.45,9.5,-1.5,1.5);
      deck("gangway",42.62,45.38,9.5,-122,0,[.46,.32,.26],{material:26});
      stairs("coast-descent",p[4],p[5],2.8);
      deck("coast-apron",42,46,p[5][1],-156,-149);
      for(const side of [-1,1]){
        fence("rail-"+side,[44+side*1.34,9.5,-1.4],[44+side*1.34,9.5,-122],MILK);
        for(const v of [-16,-107]){
          const id="tower-"+side+"-"+v;
          post(id,44+side*1.32,11,v,.28,31,MILK,BAR);
          for(let j=-2;j<=2;j++)tube(id+"-"+j,[44+side*1.32,26,v],[44+side*1.32,9.5,clamp(v+13*j,-122,-1)],.079,SALMON);
        }
      }
      label("ferry","SUN PIER",44,12,-117,.45,SUN,PI);
      return;
    }
    const dir=Math.sign(p[3][0]),side=Math.sign(p[4][2]);
    deck("underpass",dir*35.99,dir*39.58,-6.4,-side*1.25,p[4][2]+side*1.27,SLATE);
    const a=p[4][2],n=(p.length-5)/4;
    fence("bridge-head",[dir*39.5,-6.4,-side*1.22],[dir*39.5,-6.4,a+side*1.2]);
    fence("bridge-inner",[dir*36.07,-6.4,side*1.28],[dir*36.07,-6.4,a-side*1.22]);
    for(let i=0;i<n;i++){
      const begin=p[5+i*4],end=p[6+i*4],turn=p[7+i*4],next=p[8+i*4],id="switch-"+i;
      stairs(id,begin,end,2.57);
      const sign=Math.sign(end[0]-begin[0]),h=end[1];
      deck(id+"-landing",end[0],turn[0]+1.58*sign,h,turn[2]-side*1.29,next[2]+side*1.29,SLATE);
      fence(id+"-edge",[turn[0]+1.55*sign,h,turn[2]-side*1.29],[turn[0]+1.55*sign,h,next[2]+side*1.29]);
      if(i<n-1){
        box(id+"-guide",turn[0],h+2.67,turn[2]+side*1.52,.13,.52,2.68,INK);
        label(id+"-word","EXIT",turn[0]+.03*sign,h+2.68,turn[2]+side*1.52,.27,color,PI*.5);
      }
    }
    const [u,h,v]=p.at(-1);
    for(const j of [-1,1]){
      post("street-post-"+j,u+1.45*j,h+1.79,v,.092,3.58,STEEL,{solid:true,material:21});
      box("street-bar-"+j,u+1.45*j,h+1.78,v+.01,.194,1.87,.19,color,glow(1));
    }
    box("entry-brow",u,h+3.22,v,3.1,.67,.21,INK);
    label("entry","M / "+themes[s.id][0],u,h+3.22,v+side*.12,.33,color,side>0?PI:0);
    for(const j of [-1,1]){
      const x=(j<0?8.67:38)*dir;
      post("bracing-"+j,x,(h-6.4)/2-.2,a+side*1.5,.254,-6.4-h-.27,STEEL,BAR);
    }
  }

  function landmark(f){
    const {s,box,ball,tube,post,tri,label,deck}=f;
    if(s.id==="kowloon"){
      // Fifteen storeys bridge a clear 14m-wide tube. The lower volume is
      // set back from the old street, leaving the existing through road open.
      for(const sign of [-1,1]){
        const side=sign*9.8;
        // Cut a real stairwell through the lower south wing rather than
        // leaving walkable stairs hidden inside the building's visual shell.
        const facade={material:19,wx:2.8,wy:3.14},plaster=[.32,.32,.28];
        // Leave both pavements clear at street level. The south side
        // faces an occupied row: piers land on its masonry, never across
        // the four side alleys, centre cut or rear doors. The north side
        // steps back into the void below the upper flight of stairs.
        const soffit=3.56;
        function upper(id,u,w,v,d,top){
          box(id,u,(top+soffit)/2-s.y,v,w,top-soffit,d,plaster,facade);
        }
        if(sign>0){
          upper("riser-"+sign,0,56,side,4.52,47.5);
          for(const u of [-25,-11,-2,13,26]){
            box("arcade-pier-"+u,u,1.97-s.y,10.34,.68,3.24,.32,plaster,{material:23});
            box("arcade-foot-"+u,u,.66-s.y,10.32,.74,.61,.38,SLATE,{material:21});
          }
        }else{
          upper("riser-"+sign,-10.5,35,side,4.52,47.5);
          box("riser-bridge",17.5,9.92,side,21,25.16,4.52,plaster,facade);
          upper("riser-inner",17.5,21,-7.68,.27,22.34);
          box("arcade-wall",-10.5,1.97-s.y,-10.82,35,3.24,2.48,plaster,facade);
          box("arcade-return",17.5,1.97-s.y,-9.72,21,3.24,.27,plaster,facade);
        }
        box("arcade-brow-"+sign,0,3.39-s.y,sign*8.96,56.16,.38,3.22,SLATE,{material:23});
        for(const u of [-21,-7,7,21]){
          box("arcade-light-"+sign+"-"+u,u,3.19-s.y,sign*7.52,11.96,.056,.19,
            sign>0?CYAN:SALMON,glow(.94));
        }
        for(let r=0;r<15;r++){
          const h=-24.4+3.14*r;
          const loft=sign===-1&&r<=6;
          box("floor-"+sign+"-"+r,loft?-10.5:0,r===0?3.55-s.y:h,side,
            loft?35.2:56.2,.275,4.78,[.46,.45,.39],{material:23});
          if(r===8||r===9)continue;
          for(let j=0;j<5;j++){
            const u=-20+j*10.4+(r%3)*.51;
            // Rehang the bottom row beneath the soffit, above eye height.
            box("shelf-"+sign+"-"+r+"-"+j,u,r===0?2.98-s.y:h+.49,sign*(r===0?8.81:7.30),3.41,.78,.54,
              (r+j)%4===0?[.5,.25,.23]:[.25,.34,.36],{material:22});
            box("ac-"+sign+"-"+r+"-"+j,u-2.45,r===0?2.94-s.y:h+1.2,sign*(r===0?8.81:7.4),1,.66,.42,[.6,.58,.51],{material:21});
          }
        }
        for(const u of [-25,-11,11,25]){
          tube("pipe-"+sign+"-"+u,[u,-21,sign*7.18],[u,22.1,sign*7.18],.18,STEEL,BAR);
        }
      }
      for(const u of [-22,0,22]){
        box("bridge-"+u,u,13.8,0,20,16,15.4,[.40,.37,.33],{material:19,wx:2.7,wy:3.18});
        box("top-shack-"+u,u+1,23,0,12,2.64,7,STEEL,{material:22});
        post("water-tank-"+u,u-3,25.8,1,1.52,3.1,[.43,.46,.43],{material:21});
        for(const side of [-1,1]){
          box("neon-"+u+"-"+side,u,4.82,side*6.95,9,.54,.18,side>0?CYAN:SALMON,glow(1.15));
        }
      }
      box("floor-lintel",-5.5,-3.58,0,50,.47,15.8,SLATE);
      for(const side of [-1,1])box("lintel-"+side,25,-3.58,side*4.66,11,.47,6.48,SLATE);
      for(const u of [-32,32]){
        box("address-"+u,u,8.12,0,.36,2.41,12.34,INK);
        label("address-name-"+u,"K  15 / 08",u+Math.sign(u)*.2,8.1,0,1.03,SALMON,u>0?PI/2:-PI/2);
      }
      deck("tourist-dais",42,55,.48-s.y,-12,-5.65,[.47,.46,.44]);
      box("photo-zone",48.5,1.23-s.y,-10,12,.95,.22,INK);
      label("pose","OPEN WIDE",48.5,1.24-s.y,-9.82,.43,SUN,PI);
      return;
    }
    if(s.id==="wild"){
      const [a,h,v]=accessLocal(s).at(-1);
      // Terrace and painted bee boxes flank the path into the existing mountain.
      deck("apiary-field",a-9,a+3.5,h,v-1,v+6,[.3,.39,.195],{material:7});
      for(let n=0;n<7;n++){
        const u=a-7.83+n%3*2.4,z=v+.44+Math.floor(n/3)*1.97;
        for(let j=0;j<3;j++)box("hive-"+n+"-"+j,u,h+.19+j*.217,z,1.1,.197,.86,j===2?MINT:[.82,.62,.28],{solid:j===1,material:26});
        box("hive-roof-"+n,u,h+.82,z,1.25,.12,.95,SLATE,BAR);
        box("entrance-"+n,u+.55,h+.47,z,.07,.08,.29,INK);
      }
      for(let j=0;j<30;j++){
        const u=a-7.87+(j%10)*.78,z=v+5.7+.44*sin(j);
        tube("grass-"+j,[u,h,z],[u+.26*cos(j),h+.51+.26*sin(2.7*j),z+.095],.097,[.6,.59,.24],{parameter:.08});
      }
      return;
    }
    if(s.id==="icey"){
      for(let i=-2;i<=2;i++)for(const side of [-1,1]){
        const u=i*22;
        tube("hook-"+side+"-"+i,[u,3.85,side*4.68],[u,3.85,side*7.5],.41,MILK,BAR);
        tube("strap-"+side+"-"+i,[u,3.85,side*7.5],[u,6.92,side*7.4],.34,CYAN,BAR);
        box("ceiling-strip-"+side+"-"+i,u,3.73,side*6.82,7.7,.09,.085,CYAN,glow(1.12));
      }
    }
    if(s.id==="port"){
      for(const side of [-1,1]){
        const v=32*side;
        for(const u of [-33,0,35]){
          post("silo-"+u+"-"+side,u,-31,v,7.1,42,[.31,.42,.34],{material:22});
          post("silo-ring-"+u+"-"+side,u,-12.2,v,7.2,1.3,LIME,glow(.84));
          post("silo-cap-"+u+"-"+side,u,-9,v,7.12,2,[.2,.28,.22],{parameter:.38});
          post("stack-"+u+"-"+side,u+8,-17,v+9*side,1.4,70,STEEL,BAR);
          post("stack-light-"+u+"-"+side,u+8,18.36,v+9*side,1.51,.78,SALMON,glow(1.17));
        }
        tube("pipeline-"+side,[-52,-8.1,v],[55,-8.1,v],1.95,LIME,glow(.81));
      }
    }
  }

  // A real riser for every tread; the canal above is visual water, not a
  // collision slab. The sill continues over it and meets the west embankment.
  function deepAccess(f){
    const {box,post,tube,deck,label,fence,stairs}=f;
    const {count,start,end,rise,width}=deep,run=end-start,step=run/count,dy=rise/count;
    const lip=start+30*step,neck=start+82*step,lower=30*dy,upper=82*dy;
    for(let i=0;i<count;i++){
      const x=-start-step*(i+.5),y=dy*(i+1);
      box("escalator-"+i,x,y-.101,0,step+.01,.202,2.42+(width-2.42)*clamp((i-30)/52,0,1),i%8?[.30,.334,.39]:AU,{material:21,solid:false,wx:.065,wy:.072});
    }
    // The tread skins are carried by a continuous sloping steel belt.
    // The capsule can sidestep across it without striking the next riser.
    const rails=[[start,0,1.21],[lip,lower,1.21],[neck,upper,width/2],[end,rise,width/2]];
    for(let i=0;i<rails.length-1;i++){
      const [u,h,w]=rails[i],[u2,h2,w2]=rails[i+1],skin={solid:true,material:21};
      if(w===w2){
        const tilt=Math.atan2(rise,run);
        box("band-"+i,-(u+u2)/2-.088*sin(tilt),(h+h2)/2-.088*cos(tilt),0,
          Math.hypot(u2-u,h2-h)+.022,.176,2*w,STEEL,{...skin,roll:-tilt});
        continue;
      }
      f.tri("belt-left-"+i,[-u,h,w],[-u2,h2,w2],[-u,h,-w],STEEL,skin);
      f.tri("belt-right-"+i,[-u,h,-w],[-u2,h2,w2],[-u2,h2,-w2],STEEL,skin);
    }
    for(const v of [-2.36,0,2.36]){
      const outer=!!v;
      tube("electric-"+v,[outer?-neck:-start,outer?.91+upper:.125,v],[-end,rise+(outer?.91:.125),v],
        outer?.102:.28,outer?CYAN:AU,glow(.99));
      if(!outer)continue;
      tube("side-"+v,[-neck,.43+upper,v],[-end,rise+.43,v],.081,STEEL,{solid:true});
      tube("lower-side-"+v,[-start,.94,v/2],[-lip,.94+lower,v/2],.084,CYAN,{solid:true,material:21});
      tube("taper-"+v,[-lip,.94+lower,v/2],[-neck,.91+upper,v],.084,CYAN,{solid:true,material:21});
      tube("taper-rail-"+v,[-lip,.43+lower,v/2],[-neck,.43+upper,v],.082,STEEL,{solid:true});
      for(let j=7;j<=40;j++)post("stand-"+v+"-"+j,-start-j*run/40,rise*j/40+.41,v,.043,.92,STEEL,BAR);
      fence("edge-"+v,[-178,rise+1.2,v],[-182,rise+1.2,v]);
    }
    for(let i=0;i<10;i++){
      const x=-start-8-i*16,y=rise*(i+.5)/10;
      for(const v of [-1,1]){
        const id="lane-"+i+"-"+v;
        box(id+"-indicator",x,y+.37,v*2.18,1.77,.066,.083,v>0?MINT:SALMON,{...glow(),roll:-Math.atan2(rise,run)});
        for(const side of [-1,1])tube(id+"-signal-"+side,[x+v*.35,y+.23-v*.2,v*1.27+side*.23],
          [x-v*.23,y+.23+v*.14,v*1.27],.06,v>0?MINT:SALMON,glow(1.15));
      }
    }
    // Octagonal illuminated incline above the cave vault. The openings are
    // wider than the 4.9 m escalator and carry a continuous clearance envelope.
    for(let j=0;j<8;j++){
      const t0=(j+2)/10,t1=(j+3)/10;
      const x=-start-t0*run,xx=-start-t1*run,y=rise*t0,yy=rise*t1;
      for(const v of [-1,1]){
        box("wall-"+j+"-"+v,(x+xx)*.5,(y+yy)*.5+2.13,v*2.92,19,6.25,.28,INK,
          {material:21,roll:-Math.atan2(rise,run)});
        tube("rail-light-"+j+"-"+v,[x,y+.05,v*2.68],[xx,yy+.05,v*2.68],.105,CYAN,glow(1.18));
        tube("light-strip-"+j+"-"+v,[x,y+3.1,v*2.68],[xx,yy+3.1,v*2.68],.067,PURPLE,glow(1.05));
        tube("gate-"+j+"-"+v,[x,y-.12,v*2.65],[x,y+3.55,v*2.65],.127,STEEL,BAR);
      }
      box("roof-"+j,(x+xx)*.5,(y+yy)*.5+4.05,0,19,.37,6,SLATE,{material:22,roll:-Math.atan2(rise,run)});
      tube("gate-light-"+j,[x,y+3.58,-2.63],[x,y+3.58,2.63],.13,CYAN,glow(1.23));
    }
    // The original 1.375 m canal rail remains physically intact under this return arch.
    stairs("canal-step",[-end,rise,0],[-178,rise+1.2,0],width);
    deck("canal-lip",-178,-182,rise+1.2,-width/2,width/2);
    stairs("canal-return",[-182,rise+1.2,0],[-185,rise,0],width);
    deck("bank-apron",-185,-188,rise,-width/2,width/2);
    box("upper-sign",-end-1,rise+3.01,0,.26,.85,5.84,INK);
    label("ticker","-94M / SLIDE",-end-1.2,rise+3.03,0,.42,AU,-PI/2);
    for(const side of [-1,1])post("beacon-"+side,-end-1,rise+1.5,side*2.38,.086,3.2,CYAN,glow(1.12));
    label("lift","94 M",-start-.28,2.97,0,.48,CYAN,PI/2);
  }
  // Belt movement and the centre-strip slide use the same native swept walk
  // as normal feet. We borrow steering for the substep, never reset the avatar
  // across an obstacle. A turn, crouch or manual strafe releases the belt.
  function transport(engine,dt,flags,turnX=0,turnY=0){
    if(!(dt>0)||flags&(2|4|8|1024|2048))return false;
    const state=new Float32Array(engine.memory.buffer,engine.state_ptr(),8);
    if(state[1]<-94.1||state[1]>.67)return false;
    const s=station("crystal");if(!s)return false;
    const dx=state[0]-s.x,dz=state[2]-s.z,u=-dx*s.dx-dz*s.dz,v=dx*s.dz-dz*s.dx;
    const {start,end,rise}=deep;
    if(u<start||u>end||Math.abs(v)>2.1||Math.abs(state[1]-s.y-(u-start)*rise/(end-start))>.54)return false;
    if(new Float32Array(engine.memory.buffer,engine.player_traversal_ptr(),1)[0])return false;
    const middle=Math.abs(v)<.44;
    if(middle&&!(flags&16))return false;
    const direction=middle||v<0?1:-1;
    // The bottom ten metres taper to a 2.42m island stair. Redirect
    // the belt progressively; never teleport a rider through the handrail.
    const shoulder=!middle&&direction>0&&u<54&&v<-.72;
    const drift=shoulder?clamp((-.72-v)/Math.max(.64,u-30.4),0,1.6):0;
    const yaw=state[3],target=Math.atan2(s.dx*direction+s.dz*drift,-s.dz*direction+s.dx*drift);
    if((flags&1)&&cos(yaw-target)<.3)return false;
    const speed=middle?22:flags&16?10.8:flags&1?5.1:2.56;
    const n=Math.ceil(speed*dt/.13),step=dt/n;
    for(let i=0;i<n;i++){
      state[3]=target;
      state[6]=7.7+(speed-7.7)*Math.exp(10*step);
      engine.player_tick(step,17,0,turnY);
      if(!state[6]){
        if(i+1<n)engine.player_tick((n-i-1)*step,0,0,turnY);
        break;
      }
    }
    state[3]=yaw+turnX*dt*1.7;
    return true;
  }


  // The loop visits each real exhibit before returning under the loaded rails.
  // The 710 machine deck is a separate floor below the woodland works, not
  // a rename of the older 701 surface yard.
  function gallery(f){
    const {s,tube,box,ball,post,label,deck,fence}=f,color=themes[s.id][2],h=-6.4;
    deck("underpass",35.99,40,h,-1.36,8.3,SLATE);
    const localSteps=steps(s.id);
    const way=[localSteps[1],...paths[s.id].flat(),localSteps[1]];
    for(let k=0;k<way.length-1;k++){
      const a=way[k],c=way[k+1],id="gallery-"+k;
      const along=a[0]!==c[0],sign=Math.sign(along?c[0]-a[0]:c[2]-a[2]);
      if(a[1]!==c[1]){
        f.stairs(id,a,c,3.68);
      }else{
        const extendA=way[k-1]&&way[k-1][1]!==a[1]?0:1.88;
        const extendC=way[k+2]&&way[k+2][1]!==c[1]?0:1.88;
        const l=along?a[0]-sign*extendA:a[0]-1.88,r=along?c[0]+sign*extendC:a[0]+1.88;
        const v=along?a[2]-1.88:a[2]-sign*extendA,w=along?a[2]+1.88:c[2]+sign*extendC;
        const finish=s.id==="jungle"?{material:26}:{material:21};
        deck(id+"-span",l,r,a[1],v,w,s.id==="jungle"?[.49,.32,.20]:STEEL,finish);
        if(Math.hypot(c[0]-a[0],c[2]-a[2])>5.5)for(const side of [-1,1]){
          const hi=along?[1.72*sign,0,0]:[0,0,1.72*sign];
          const off=along?[0,0,side*1.83]:[side*1.83,0,0];
          const p=a.map((v,i)=>v+hi[i]+off[i]),q=c.map((v,i)=>v-hi[i]+off[i]);
          fence(id+"-fence-"+side,p,q);
          tube(id+"-sill-"+side,[p[0],p[1]-.34,p[2]],[q[0],q[1]-.34,q[2]],.364,SLATE,BAR);
        }
      }
      for(const side of [-1,1]){
        const off=along?[0,.049,side*1.25]:[side*1.25,.049,0];
        tube(id+"-cue-"+side,a.map((v,i)=>v+off[i]),c.map((v,i)=>v+off[i]),.061,color,glow(.86));
      }
      if(k&&a[1]===c[1]&&k%2===0){
        const attach=(s.id==="crystal"&&k===6||s.id==="ghost404"&&k===2)?-1.83:1.83;
        const px=(a[0]+c[0])/2+(along?0:attach),pz=(a[2]+c[2])/2+(along?attach:0);
        const upper=(s.id==="crystal"&&k===4||s.id==="ghost404"&&k===2)?-41:31;
        tube(id+"-cable",[px,a[1]-.39,pz],[px,upper,pz],.16,STEEL,BAR);
      }
    }
    if(s.id==="magma")deck("machine-plinth",40,50,h-.23,12,23,SLATE);
    for(let i=1;i<=4;i++){
      const [u,base,v]=localSteps[i],name="checkpoint-"+i;
      for(let k=0;k<4;k++){
        const r=PI*k/2;
        box(name+"-"+k,u+sin(r)*.91,base+.028,v+cos(r)*.91,1.02,.046,.087,color,
          {...glow(1.03),yaw:r});
      }
      const edge=s.id==="jungle"&&i===1?1:i<3?-1:1;
      const faceV=v+(i===4||i===1?-1.53:1.38);
      box(name+"-badge",u+edge*1.65,base+1,faceV,.15,1.92,.91,INK,{material:21,solid:true});
      label(name+"-number","0"+i,u+edge*1.545,base+1.42,faceV,.27,color,-edge*PI/2);
      box(name+"-kick",u+edge*1.65,base+.76,faceV,.16,.19,.93,color,glow(.82));
    }
    fence("under-west",[36.08,h,1.32],[36.08,h,7.85]);
    fence("under-east",[39.93,h,-1.25],[39.93,h,7.85]);
    fence("under-head",[36,h,-1.25],[39.93,h,-1.25]);
    box("rail-return",38,h+2.61,3.4,3.48,.54,.21,INK);
    label("return-name","METRO",38,h+2.62,3.56,.294,CYAN,PI);
    label("task-name","B / 01",38,h+2.62,3.24,.294,color);
    for(const x of [36.59,39.42])post("return-hanger-"+x,x,h+3.44,3.4,.042,1.59,STEEL,BAR);
    // Four fragments of a different story on every loop.
    if(s.id==="crystal"){
      box("old-radio",39.58,h+.62,11.37,.71,1.19,.74,STEEL,PLATE);
      post("tuning-dial",39.58,h+1.34,11.37,.17,.15,SUN,glow(1.04));
      for(let i=0;i<4;i++)box("ledger-"+i,38.74,-13.04+i*.174,35.36+.07*i,.58,.165,.83,
        i%2?AU:STEEL,{material:26,yaw:.1*i});
      deck("cradle",63,75,-13.4,35.7,41.8,SLATE);
      for(let i=0;i<6;i++)tube("prism-cage-"+i,[70+3*sin(TAU*i/6),-13.4,38+2*cos(TAU*i/6)],[70+1.5*sin(TAU*i/6),-9.4,38+cos(TAU*i/6)],.084,STEEL);
      crystal(f,"mirror-core",70,-13.4,38,1.2,6,.7,CYAN);
      box("cart-yard",70,h+.055,10.98,2.02,.075,.25,AU,BAR);
    }
    if(s.id==="jungle"){
      for(let i=0;i<4;i++){
        tube("tangle-"+i,[40,h+2.2+i*.15,9+i*.45],[41+i*.52,h+.68,13.2],.157,MINT,{material:4});
        ball("painted-egg-"+i,39.36,2.75,35.4+i*.39,.19,.25,.19,i%2?MILK:SUN);
        ball("nest-"+i,14.9+.44*sin(i*1.6),2.34,36+.41*cos(1.6*i),.47,.28,.44,[.43,.28,.21],{material:26});
      }
      ball("clutch",14.9,2.66,36,.32,.42,.31,MILK);
      mushroom(f,"nursery",27,-16,22,6.3,MINT);
      box("tent",39,5.16,36,6.3,.17,4.63,[.80,.41,.165],{roll:.16,material:13});
      for(const side of [-1,1])post("canopy-pole-"+side,39.8,3.64,36+1.8*side,.08,3.24,STEEL);
      tube("vine-rope",[35,3,35],[22,17,39],.32,MINT);
      box("rex-saddle",14.62,h+.69,8.61,.65,.31,.73,[.58,.26,.11],{material:26});
    }
    if(s.id==="lab"){
      // The archive balcony is 7 m below the pressure doors. A second
      // staircase climbs eleven metres into the glass control room.
      deck("record-office",30,43,-13.4,32,41,SLATE);
      box("office-end",36.5,-10.4,40.89,13,6,.18,STEEL,{solid:true,material:22});
      box("office-ceiling",36.5,-7.32,36.5,13,.16,9,SLATE);
      deck("control-deck",68,82,-2.4,31,43,SLATE);
      box("control-back",75,.6,42.9,14,6,.18,STEEL,{solid:true,material:22});
      box("control-ceiling",75,3.68,37,14,.19,12,SLATE);
      box("control-window",81.86,.6,37,.21,6,12,[.41,.87,.67],{solid:true,material:16});
      label("floor-number","B 3 / 04",37,-9.75,40.68,.66,MINT);
      label("control-name","MASTER / 01",75,.91,42.72,.78,SALMON);
      box("control-stripe",75,3.31,42.76,14,.14,.14,SALMON,glow(1.4));
      for(const z of [33.4,36.23,39.15]){
        const x=33.2,y=-13.4;
        post("pod-"+z,x,y+1.72,z,1.28,3.43,[.24,.7,.58],PANE);
        for(const n of [.1,3.43])post("pod-ring-"+n+"-"+z,x,y+n,z,1.32,.29,STEEL,BAR);
        post("pod-fill-"+z,x,y+.9,z,.96,1.64,MINT,{material:53,detail:3});
        ball("goose-"+z,x,y+1.51,z,.56,.42,.34,MILK);
        tube("neck-"+z,[x+.33,y+1.56,z],[x+.55,y+2.08,z],.154,MILK);
        ball("beak-"+z,x+.71,y+2.14,z,.27,.109,.11,AU);
        ball("eye-"+z,x+.59,y+2.25,z,.055,.055,.18,INK);
      }
      box("seal-lintel",38,h+3.85,13,5.21,.82,1,SLATE,BAR);
      label("red-title","BLACK / 09",38,h+3.83,12.35,.36,SALMON);
      for(const side of [-1,1]){
        box("quarantine-"+side,38+side*1.81,h+1.79,13,.45,3.59,.94,STEEL,{solid:true,material:21});
        box("seal-"+side,38+side*1.81,h+1.79,12.5,.15,3.58,.09,SALMON,glow(1.13));
      }
      box("log",36.85,-12.19,34.46,.61,.089,1.12,MILK,{roll:.21});
      label("goose-log","404",36.82,-11.9,34.46,.22,SALMON,-PI/2);
      box("flight-chip",72.95,h+.851,8.44,.19,.74,.52,CYAN,glow(1.3));
      post("console",72.95,h+.334,8.44,.32,.65,STEEL,BAR);
    }
    if(s.id==="ghost404"){
      tube("sockline",[39.61,h+1.82,10.74],[39.61,h+1.82,13.72],.039,AU);
      for(let i=0;i<6;i++){
        box("sock-"+i,39.61,h+1.63,10.96+i*.47,.113,.413,.19,i%2?PINK:MILK);
        box("toe-"+i,39.61,h+1.43,10.89+i*.47,.113,.114,.32,i%2?PINK:MILK);
      }
      box("clip-wall",15.32,h+1.23,23,.25,2.52,3.12,SLATE,BAR);
      for(const v of [22.33,23.59]){
        for(let j=0;j<10;j++){
          const q=k=>[15.52,h+.54+.39*sin(TAU*k/10),v+.39*cos(TAU*k/10)];
          tube("rim-"+v+"-"+j,q(j),q(j+1),.062,MINT,glow(.63));
        }
        tube("fork-"+v,[15.52,h+.54,v],[15.52,h+1.21,23.02],.08,AU);
      }
      tube("axle",[15.52,h+.54,22.33],[15.52,h+.54,23.59],.072,AU);
      deck("altar",31,46,1.6,45,55,SLATE);
      for(const u of [31,46])for(const v of [45.12,54.81])post("frame-"+u+"-"+v,u,6.1,v,.58,9,STEEL,{material:51});
      box("temple-stone",38.5,10.44,50,19.4,1.61,12,[.44,.24,.42],{material:51});
      box("rejected-ticket",66.31,h+1.13,8.85,.21,.41,.65,MILK,{roll:.1});
    }
    if(s.id==="magma"){
      for(const v of [18.7,23.8]){
        tube("suspension-"+v,[36.38,h,v],[36.38,h+4,v],.13,AU);
        tube("pipe-"+v,[40.75,h+.85,v],[49.54,h+.85,v],.95,LIME,{material:53,detail:3});
        tube("shell-"+v,[40.75,h+.85,v],[49.54,h+.85,v],1.31,MINT,PANE);
      }
      post("pump",45,h+2.11,17.43,1.49,5,SLATE,BAR);
      for(let i=0;i<4;i++)post("pump-strap-"+i,45,h+.47+i,17.43,1.55,.14,LIME,glow(1.12));
      deck("hold-corridor",53.8,66,h,8,12,[.33,.44,.38]);
      deck("hold-floor",66,84,h,0,20,STEEL);
      for(const v of [8.05,11.95]){
        box("hold-inner-"+v,60,h+2,v,12,4,.18,SLATE,{material:21,solid:true});
        box("warning-"+v,60,h+2.94,v+(v<10?.11:-.11),12,.165,.085,AU,glow(.99));
      }
      box("hold-crown",60,h+4.1,10,12,.34,4.38,SLATE,BAR);
      // This real chamber is on the outside of the track envelope. Its roof
      // under the running line never enters either passing train.
      box("engine-vault",75,h+4.06,10,18,.27,20,SLATE,BAR);
      for(const v of [0,19.93])box("bulkhead-"+v,75,h+1.99,v,18,4.06,.13,INK,{solid:true,material:22});
      box("bay",83.91,h+1.96,10,.19,4.26,20,INK,{solid:true,material:22});
      label("bay-number","710 / HOLD",83.72,h+2.24,10,.86,LIME,-PI/2);
      label("enter-hold","710",54,h+3.32,10,.72,AU,-PI/2);
      for(const v of [3,16.6])for(const x of [68.48,73.27,78.05]){
        post("drum-"+x+"-"+v,x,h+1.91,v,1.67,3.93,[.08,.48,.26],{solid:true,material:21});
        for(const y of [.27,1.88,3.49])post("brass-"+x+"-"+v+"-"+y,x,h+y,v,1.72,.24,y===1.88?LIME:AU,glow(.9));
      }
    }
  }

  // An irregular, swept cavern profile follows the actual spline, including
  // the descent helix. Wide bays and narrower light wells use shared rings;
  // no overlapping capped cylinders at turns, no portals between stations.
  // Subtract the enclosed escalator from the cave skin. Splitting a
  // triangle into the outside pieces of a convex prism keeps the same
  // aperture in side views and in tests that inspect authored geometry.
  function aperture(b,s){
    const scalar=([x,y,z])=>{
      const u=(s.x-x)*s.dx+(s.z-z)*s.dz;
      const v=(x-s.x)*s.dz-(z-s.z)*s.dx;
      const h=y-s.y-(u-deep.start)*deep.rise/(deep.end-deep.start);
      return [u-50,deep.end+.2-u,2.92-v,2.92+v,h+1.05,4.07-h];
    };
    const crosses=vertices=>vertices.some(q=>Math.abs(q[0]-s.x)<350&&Math.abs(q[2]-s.z)<360);
    return (id,vertices,color,opt)=>{
      if(!crosses(vertices))return b.triangle(id,vertices,color,opt);
      let inside=vertices.map(q=>({q,d:scalar(q)}));
      for(let i=0;i<6;i++)if(inside.every(p=>p.d[i]<=0))return b.triangle(id,vertices,color,opt);
      let n=0;
      for(let i=0;i<6&&inside.length>=3;i++){
        const next=[],outer=[];
        for(let j=0;j<inside.length;j++){
          const a=inside[j],c=inside[(j+1)%inside.length];
          if(a.d[i]>=0)next.push(a);
          if(a.d[i]<=0)outer.push(a);
          if(a.d[i]*c.d[i]<0){
            const t=a.d[i]/(a.d[i]-c.d[i]);
            const interpolate=(p,q)=>p.map((v,k)=>v+t*(q[k]-v));
            const p={q:interpolate(a.q,c.q),d:interpolate(a.d,c.d)};
            next.push(p);outer.push(p);
          }
        }
        for(let j=2;j<outer.length;j++){
          const a=outer[0].q,c=outer[j-1].q,d=outer[j].q;
          const u=c.map((v,k)=>v-a[k]),v=d.map((w,k)=>w-a[k]);
          const area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
          if(area>=.001)b.triangle(id+"-cut-"+n++,[a,c,d],color,opt);
        }
        inside=next;
      }
    };
  }
  function vault(b,loops,interiorOnly){
    const line=loops.LINES.find(l=>l.id==="L2");if(!line)return;
    const below=line.stations.filter(s=>caves.includes(s.id));
    const rock=aperture(b,station("crystal"));
    const sample=m=>loops.sample(line,m);
    let lo=below[0].at,hi=below.at(-1).at;
    while(lo>0&&sample(lo).y<7)lo-=4;
    while(hi<line.length&&sample(hi).y<12)hi+=4;
    const cuts=[lo,hi];
    for(const s of below)for(const off of [-328,-267,-216,-167,-113,-62,0,59,117,165,215,266,325])cuts.push(s.at+off);
    cuts.sort((a,b)=>a-b);
    const rings=[lo];
    for(const t of cuts){
      const from=rings.at(-1);if(t<=from||t>hi)continue;
      let n=Math.ceil((t-from)/61);
      for(let j=0;j<n;j++){
        let a=rings.at(-1),c=from+(t-from)*(j+1)/n;
        const pa=sample(a),pb=sample(c),mid=sample((a+c)/2);
        if(Math.hypot(pa.x+pb.x-2*mid.x,pa.z+pb.z-2*mid.z)>2.7)rings.push((a+c)/2);
        rings.push(c);
      }
    }
    function section(t,k){
      const p=sample(t),s=below.reduce((a,c)=>Math.abs(t-c.at)<Math.abs(t-a.at)?c:a);
      const id=s.id,d=Math.abs(t-s.at);
      let open=clamp((320-d)/151,0,1);
      open=open*open*(3-2*open);
      const width=11.8+open*(133+8*cos(k*4.73));
      const high=8.1+open*(70+5*sin(k*2.6)),low=5.3+open*55;
      const walls=[[.58,-1],[1,-.41],[.93,.57],[.12,1],[-.84,.65],[-1,-.42],[-.6,-1]];
      const points=walls.map(([a,c],j)=>{
        const side=a*width*(1+.056*sin(j*1.93+k*3.176));
        return [p.x+side*p.dz,p.y+c*(c>0?high:low),p.z-side*p.dx];
      });
      return {p,points,open,id,accent:themes[id][2]};
    }
    b.site("deep-loop-shell","下潜光井和地心熔洞",0,0,"沿线路断面连续放大，车站外是横跨二百多米的穹窿。",()=>{
      // Keep the entrance bay in the static site. Only the following
      // rock skin and unlit/low-emission trims belong in the visual run.
      // Compute the shared boundary with its original ring index so the
      // opening and seam-clipped crystal wall remain bit-identical.
      const start=interiorOnly?1:0;
      let a=section(rings[start],start);
      for(let i=start+1;i<rings.length;i++){
        if(i===2&&!interiorOnly&&b.paintRuns){
          b.paintRuns.push({surface:"vault",at:b.objects.length});
          return;
        }
        const c=section(rings[i],i),id="bay-"+i+"-",shift=caves.indexOf(c.id);
        for(let k=0;k<7;k++){
          const j=(k+1)%7;
          const color=c.accent.map((v,n)=>[.083,.098,.142][n]+v*(.068+.036*sin(i*2.3+k)));
          const opt={material:51,solid:false,detail:shift+1,phase:i*.131};
          rock(id+k+"a",[a.points[k],c.points[k],a.points[j]],color,opt);
          rock(id+k+"b",[a.points[j],c.points[k],c.points[j]],tint(color,.88),opt);
        }
        if(a.open<.15&&c.open<.15)for(const sign of [-1,1]){
          const at=(p,side,height)=>[p.x+p.dz*side,p.y+height,p.z-p.dx*side];
          b.beam(id+"ribbon-"+sign,at(a.p,8.2*sign,2.9),at(c.p,8.2*sign,2.9),.143,c.accent,glow(1.12));
          if(i%3===1)b.beam(id+"rib-"+sign,at(c.p,9.25*sign,-3.2),at(c.p,9.25*sign,4.1),.55,STEEL,BAR);
        }
        a=c;
      }
    },{kind:"rail-vault"});
  }


  function crystal(f,id,x,y,z,r,h,lean,color){
    const {tri,tube}=f;
    const corner=(k,t,scale)=>[x+lean*t+r*scale*cos(k*TAU/5),y+h*t,z+r*scale*sin(k*TAU/5)];
    const tip=corner(0,1,0),opt={material:52,emission:.3};
    for(let k=0;k<5;k++){
      const a=corner(k,0,1),b=corner(k+1,0,1),c=corner(k,.76,.79),d=corner(k+1,.76,.79);
      const tone=tint(color,.56+.094*k);
      tri(id+"-a"+k,a,b,c,tone,opt);
      tri(id+"-b"+k,c,b,d,tint(tone,1.09),opt);
      tri(id+"-c"+k,c,d,tip,tint(tone,1.33),opt);
      if(k%2===0)tube(id+"-seam-"+k,c,tip,Math.max(.045,r*.032),color,glow(1.39));
    }
  }
  function river(f,mode){
    const {box,tube,post}=f;
    const lava=mode===2,base=lava?[1,.216,.031]:mode===3?[.09,.73,.57]:[.055,.56,.83];
    const h=lava?-17:-41;
    box("glacial-flow",0,h,0,467,1.4,175,base,{material:53,detail:mode});
    for(const sign of [-1,1]){
      for(let i=-7;i<=7;i++){
        const id="basalt-"+i+"-"+sign,x=i*27.5,v=sign*(59+13*sin(5*i+sign)),rise=32+16*cos(i*3.1+sign);
        post(id,x,-58+rise/2,v,20+4*cos(i),rise,[.181,.194,.227],{material:51,parameter:.68});
        if(lava)tube(id+"-pour",[x,5+17*sin(i),v],[x-8,-18,v*.66],1.85,base,{material:53,detail:2});
      }
      for(let i=-3;i<=3;i++){
        const u=i*49;
        if(sign===1&&i===1)continue;
        const z=sign*7.74;
        tube("span-leg-"+sign+"-"+i,[u,-57,z],[u,-2.5,z],1.42,STEEL,BAR);
        tube("span-link-"+sign+"-"+i,[u,-20,z],[u+20,-2.4,z],.74,STEEL,BAR);
        tube("span-brace-"+sign+"-"+i,[u,-20,z],[u-20,-2.4,z],.74,STEEL,BAR);
      }
    }
    for(const side of [-1,1]){
      tube("bridge-edge-"+side,[-173,-2.03,7.66*side],[173,-2.03,7.66*side],.52,STEEL,BAR);
      tube("bridge-light-"+side,[-173,-1.71,7.66*side],[173,-1.71,7.66*side],.091,base,glow());
    }
  }
  function quartz(f){
    const {post,tube,box,label}=f;
    river(f,1);
    const clusters=[
      [-159,-39,54,9,85,-13,CYAN],[-123,-38,-43,12,90,21,PURPLE],
      [-64,-40,53,14,102,9,PURPLE],[-20,-39,-56,9,105,-19,AU],
      [20,-41,72,12,89,23,CYAN],[74,-40,-63,10,98,14,PURPLE],
      [105,-39,48,11,76,-9,AU],[154,-40,-46,8,70,-9,CYAN]];
    clusters.forEach(([u,y,v,r,h,d,c],i)=>{
      crystal(f,"obelisk-"+i,u,y,v,r,h,d,c);
      crystal(f,"twin-"+i,u-r*1.04,y,v+1.5*r,r*.56,h*.66,-d*.75,c);
      crystal(f,"bud-"+i,u+1.1*r,y,v*.68,r*.46,h*.54,d*.86,[AU,CYAN,PURPLE][i%3]);
    });
    for(let i=0;i<4;i++){
      const x=-122+70*i,z=i%2?-33:34;
      box("mine-deck-"+i,x,-14,z,28,1.32,16,STEEL,BAR);
      box("drill-cab-"+i,x-4,-9.8,z,9,7.2,10,AU,BAR);
      box("cab-window-"+i,x-4,-8.58,z,8.9,2.67,10.22,INK);
      for(const offset of [-6,6])tube("mine-tower-"+i+"-"+offset,[x+offset,-14,z],[x,-1,z],.92,SLATE);
      tube("jib-"+i,[x-7,-3,z],[x+9,1,z],1.19,AU);
      tube("winch-"+i,[x+9,1,z],[x+9,-16,z],.22,MILK);
      post("auger-"+i,x+9,-19,z,1.86,6,STEEL,{parameter:.16,pitch:PI});
    }
    for(const side of [-1,1]){
      tube("trolley-line-"+side,[-88,-1.81,33+side],[75,-1.81,33+side],.1,MILK);
      tube("jump-rail-"+side,[127,2.8,34+side],[165,11,34+side],.13,AU);
    }
    label("mine-sign","Q / 94",4,14,54,3.33,CYAN);
  }
  function mushroom(f,id,u,h,v,r,color){
    const {post,ball,tube}=f;
    post(id+"-stem",u,h+r*1.43,v,r*.32,r*2.96,[.37,.51,.42],{parameter:.39,material:26});
    ball(id+"-frill",u,h+r*2.78,v,r*.95,r*.24,r*.95,color,glow(.94));
    ball(id+"-crown",u,h+r*2.99,v,r,r*.4,r,tint(color,.46),{material:52});
    for(let i=0;i<4;i++){
      const a=i*1.56+u;
      ball(id+"-pore-"+i,u+sin(a)*r*.7,h+r*3.23,v+cos(a)*r*.7,r*.16,r*.087,r*.16,color,glow(.99));
    }
  }
  function jungle(f){
    const {tube,post,ball,box}=f;
    river(f,3);
    ball("heliostat",12,43,-56,12,12,12,SUN,glow(1.63));
    for(let i=0;i<24;i++){
      const p=j=>[12+16*sin(j*TAU/24),43+16*cos(j*TAU/24),-56];
      tube("heliostat-ring-"+i,p(i),p(i+1),.46,AU,glow(1.45));
    }
    tube("suspension",[12,55,-56],[12,70,-56],1.57,STEEL);
    for(const side of [-1,1])for(let i=0;i<14;i++){
      const u=(i-6.5)*24.7,v=side*(38+26*(.5+.5*sin(i*1.4+side))+(i===7&&side>0?21:0)),r=10+8*sin(i*2.9+side);
      mushroom(f,"mycelium-"+side+"-"+i,u,-38,v,r+5,[MINT,CYAN,PINK,PURPLE][i%4]);
      if(i%2===0){
        const x=u-12,h=66+17*cos(i);
        post("trunk-"+side+"-"+i,x,-40+h/2,v*1.26,4.2,h,[.235,.162,.159],{material:26,parameter:.4});
        for(let j=-1;j<=1;j++){
          const id="crown-"+side+"-"+i+"-"+j;
          tube(id+"-branch",[x,h-56,v*1.26],[x+j*10,h-43,v*1.26+j*4],1.9,STEEL);
          ball(id,x+j*10,h-42,v*1.26+j*4,11,7,13,[.062,.40,.199],{material:4,detail:6});
        }
      }
    }
    for(let i=0;i<9;i++){
      const u=-87+3.4*i,h=39+7*sin(i),v=68+.94*cos(i*2.8);
      tube("fall-"+i,[u,h,v],[u+2,-41,v-9],3.9,CYAN,{material:53,detail:4});
      ball("mist-"+i,u,-32,v-13,11,9,8,[.58,.87,.69],{material:32,detail:.34});
    }
    for(let i=0;i<3;i++){
      const u=8+i*26,z=-22-i*3,k="grazer-"+i;
      ball(k+"-body",u,-29,z,8,5,5,[.20,.46,.235],{material:36});
      tube(k+"-neck",[u+5,-28,z],[u+17,-35,z],3.1,[.29,.57,.25],{parameter:.53});
      tube(k+"-tail",[u-5,-29,z],[u-20,-23,z],2.34,[.29,.57,.25],{parameter:.12});
      ball(k+"-head",u+18,-37,z,3.1,2.3,2.1,[.49,.7,.23]);
      for(const j of [-1,1]){
        ball(k+"-eye-"+j,u+19,-36,z+j*1.7,.42,.43,.42,INK);
        for(const n of [-4,4])tube(k+"-leg-"+j+"-"+n,[u+n,-29,z+j*2.1],[u+n,-42,z+j*3],2.36,[.25,.53,.21]);
      }
    }
  }
  function laboratory(f){
    const {box,tube,post,label}=f;
    box("green-drain",0,-27,0,390,.8,173,[.065,.61,.3],{material:53,detail:3});
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const y=-16+i*10.1;
        box("level-"+side+"-"+i,0,y,side*64,258,1.18,36,SLATE,BAR);
        box("building-"+side+"-"+i,0,y+5.42,side*77,250,9.94,12,INK,{material:21});
        box("red-strip-"+side+"-"+i,0,y+.52,side*45.78,258,.13,.15,i===2?SALMON:MINT,glow(1.01));
        for(let j=0;j<7;j++){
          const id="bank-"+side+"-"+i+"-"+j;
          const x=-105+j*35;
          post(id+"-capsule",x,y+4.47,side*53,3.4,8.1,MINT,PANE);
          post(id+"-tank",x,y+2.34,side*53,2.8,4,[.11,.75,.39],{material:53,detail:3});
          tube(id+"-girder",[x-7,y,side*46],[x+7,y+10.1,side*46],.61,STEEL,BAR);
        }
      }
    }
    for(let i=-6;i<=6;i++){
      const x=i*26+(i===3?9:0),span=i>=1&&i<=3?8.3:10.7;
      for(const side of [-1,1]){
        tube("exit-"+i+"-"+side,[x,-25,side*span],[x,11.36,side*span],1.2,SLATE);
        box("alarm-"+i+"-"+side,x,8.4,side*(span-.45),.91,1.14,1.31,SALMON,glow(1.2));
      }
      tube("skylight-"+i,[x,11.36,-span],[x,11.36,span],1.38,SLATE);
    }
    box("lab-front",0,8,-31,37,25,4,INK,BAR);
    for(const side of [-1,1]){
      box("hangar-"+side,side*7.05,4,-28.7,14,16,1.24,STEEL,{material:22});
      box("strike-"+side,side*.54,4,-28,.38,15.87,.16,SALMON,glow(1.19));
    }
    label("black-umbrella","B U / 404",0,15.5,-28,2.68,MINT,PI);
    for(let i=-2;i<=2;i++){
      box("scaffold-"+i,i*66,-13,0,2,23,3.2,STEEL);
      box("under-beam-"+i,i*66,-2.27,0,2,1.6,18,SLATE);
    }
  }
  function temple(f){
    const {post,tube,ball,box,label}=f;
    const rune=(x,z,r,a)=>[x+r*cos(a),19+r*sin(a),z];
    for(const side of [-1,1]){
      const v=side*76;
      box("sanctum-"+side,0,0,v,251,95,27,[.24,.169,.235],{material:51});
      for(let i=0;i<30;i++){
        const id="clock-"+side+"-"+i,a=i*TAU/30,c=side*61.9;
        tube(id+"-arc",rune(0,c,23,a),rune(0,c,23,a+TAU/30),.62,PINK,glow(1.28));
        tube(id+"-key",rune(0,c,24.7,a),rune(0,c,28.4,a+.075),.65,CYAN,glow(1));
        if(i%2)tube(id+"-cross",rune(0,c,28.4,a+.075),rune(0,c,27.1,a+.13),.53,AU,glow());
      }
      for(const u of [-112,-62,85,119]){
        const id="guardian-"+u+"-"+side,z=v*.65;
        post(id+"-foot",u,-31,z,13,39,SLATE,{parameter:.82,material:51});
        post(id+"-body",u,-3,z,9,35,[.34,.26,.31],{parameter:.61,material:51});
        box(id+"-torso",u,12,z,17,7,11,SLATE,{material:51});
        box(id+"-mask",u,23,z,9,13,9,[.42,.32,.35],{material:51});
        box(id+"-mouth",u,21,z-side*4.54,5,.18,.52,INK);
        for(const sign of [-1,1]){
          box(id+"-eye-"+sign,u+sign*2.17,25,z-side*4.6,2.6,.78,.23,PINK,glow(1.3));
          tube(id+"-arm-"+sign,[u+sign*8,12,z],[u+sign*12,-7,z-side*4],3.9,SLATE);
          tube(id+"-ear-"+sign,[u+sign*4,26,z],[u+sign*7,36,z],2.9,AU,{parameter:.04});
        }
        for(let k=-1;k<=1;k++)tube(id+"-crest-"+k,[u+k*2,24,z],[u+3*k,34,z],1.83,STEEL);
      }
      label("ghost-number-"+side,"4 0 4",0,19,v*.785,6.6,SUN,side>0?0:PI);
    }
    for(let i=0;i<10;i++)box("sunken-plaza-"+i,0,-21-i*2.8,0,103+19*i,3.8,61+6*i,SLATE,{material:51});
    tube("spectral-road",[-115,-12,36],[144,-12,36],.72,PURPLE,glow(.94));
  }
  function furnace(f){
    const {box,tube,post,label}=f;
    river(f,2);
    for(const side of [-1,1])for(let j=0;j<2;j++){
      const id="main-"+side+"-"+j,z=side*(35+14*j),h=4+15*j;
      const p=i=>[i*33,h+6*sin(i*.8),z+5*cos(i*1.41)];
      for(let i=-6;i<6;i++){
        tube(id+"-glass-"+i,p(i),p(i+1),7.47,[.16,.7,.45],PANE);
        tube(id+"-oil-"+i,p(i),p(i+1),5.35,LIME,{material:53,detail:3});
        const q=p(i);
        tube(id+"-ring-"+i,[q[0]-.7,q[1],q[2]],[q[0]+.7,q[1],q[2]],8.2,STEEL,BAR);
        if(i%3===0)tube(id+"-support-"+i,[q[0],-30,q[2]],[q[0],q[1],q[2]],1.2,STEEL);
      }
    }
    for(let j=0;j<4;j++){
      const x=-105+67*j;
      post("cooler-"+j,x,3,-73,12.5,74,[.31,.22,.19],{material:22,parameter:.69});
      for(let i=0;i<5;i++)post("gauge-"+j+"-"+i,x,-12+i*9,-73,11.71-.427*i,1.12,SALMON,glow(.91));
    }
    box("factory-marquee",0,26,-43,61,11,.76,INK);
    label("factory-title","710 / PRESS",0,26,-42.4,4.61,LIME,PI);
  }
  const art={crystal:quartz,jungle,lab:laboratory,ghost404:temple,magma:furnace};
  // All twelve stops are consecutive. One mask follows the same theme
  // indices as the platform signs and also covers a filtered site packet.
  // Keep stair treads, handrails and any future light sources in the
  // Worker. Rebuild the remaining scenery in exactly this draw order.
  function stopSites(b,loops,visit,selection){
    const split=visit||b.paintRuns&&loops===getLoops();
    const out=split?Object.create(b):b;
    const run=split&&{stops:"",at:b.objects.length,kept:0,relief:0};
    let mask=0;
    if(split)out.record=(label,v)=>{
      const detail=!v[17]&&Math.fround(v[v[16]===3?14:12])<1.8;
      if(visit){
        visit(run.kept,detail,v);
        if(detail)b.record(label,v);
      }else{
        // Validate ids and floats even on the rows omitted from the wire.
        b.record(label,v);
        if(detail)b.objects.pop();
      }
      if(detail)run.relief++;else run.kept++;
    };
    for(const s of stations(loops).values()){
      if(!themes[s.id])throw new Error("No platform design for "+s.id);
      const bit=1<<stopIds.indexOf(s.id);
      if(visit&&!(selection&bit))continue;
      b.site("loop-"+s.id,s.name,s.x,s.z,caves.includes(s.id)?
        "越过黄线里的银色踏步，从有光的通道走下站厅，沿四枚发光序号绕行。":
        "两侧候车，中央接驳，站点位置和真实检票区同源。",()=>{
        mask|=bit;
        const f=frame(out,s);
        platform(f);
        if(art[s.id]){
          gallery(f);art[s.id](f);
          if(s.id==="crystal")deepAccess(f);
        }else{street(f);landmark(f);}
      },{kind:"rail-stop",stationId:s.id,y:s.y});
    }
    if(split){
      run.stops=mask.toString(16);
      if(!visit&&run.relief)b.paintRuns.push(run);
      return run;
    }
  }
  function replayStops(b,key,visit){
    const mask=parseInt(key,16);
    if(!mask||mask<0||mask>=2**stopIds.length||mask.toString(16)!==key)
      throw new Error("Invalid rail stop selection: "+key);
    return stopSites(b,getLoops(),visit,mask);
  }
  // From the train the sun sits behind a wreath of hinged reflectors.
  // Split each leaf along its ridge so the two facets catch different
  // light. These are anchored to the existing r=16 heliostat ring.
  function sunGarden(f){
    const {tube,ball,tri,post}=f;
    const sun=(a,r,d)=>[12+r*sin(a),43+r*cos(a),-56+d];
    const peach=[1,.44,.21],jade=[.095,.58,.45],honey=[1,.78,.31],leaf=[.12,.36,.30];
    for(let j=0;j<24;j++){
      const id="mirror-"+j+"-",a=TAU*j/24;
      // Keep the upper leaves below the sloping vault.
      const tip=20.6+(j%2?2.1:0)+1.5*sin(3*a)-1.65*Math.max(0,cos(a))**10;
      const hinge=sun(a,16,0),root=sun(a,14,1.6),ridge=sun(a+.076,18.1,3.9);
      const left=sun(a-.059,17.5,1.7),right=sun(a+.179,18,1.35),end=sun(a+.184,tip,1.09);
      tube(id+"arm",hinge,ridge,.36,AU,BAR);
      const warm=j%2?peach:honey;
      tri(id+"lower",hinge,left,ridge,warm,glow(.87));
      tri(id+"upper",hinge,ridge,right,tint(warm,.68),glow(.55));
      tri(id+"fold",left,end,ridge,honey,glow(1.21));
      tri(id+"wing",ridge,end,right,peach,glow(.74));
      tube(id+"toe",hinge,root,.23,AU,glow(.99));
    }
    // The overflow lips anchor the nine falls to the cliff. Finer
    // rivulets lead the eye from high shelves down to the turquoise pool.
    for(let j=0;j<3;j++){
      const id="weir-"+j+"-",u=-83.6+j*10.2,y=[47,42,46.5][j],v=77-j;
      post(id+"column",u,(y-55)/2,v,8.7,y+55,[.138,.23,.247],{material:51,parameter:.67});
      post(id+"lip",u,y-1,v,10.9,2.6,leaf,{material:51,parameter:1.13});
      post(id+"pool",u,y+.38,v,10.6,.28,CYAN,{material:53,detail:4});
      for(let k=0;k<3;k++){
        const i=j*3+k,x=-87+3.4*i,z=68+.94*cos(i*2.8);
        tube(id+"crest-"+k,[x,y+.34,v-3.8],[x,y+.21,z],3.68,MINT,{material:53,detail:4});
        tube(id+"apron-"+k,[x,y+.21,z],[x,39+7*sin(i),z],3.78,CYAN,{material:53,detail:4});
      }
      for(let k=0;k<4;k++){
        const x=u+2.28*k-3.38,tip=[x+2,11-7*cos(k*4+j),56+k*.36];
        tube(id+"root-"+k,[x,y+.11,v-8],tip,.42,leaf,{material:26});
        ball(id+"bud-"+k,...tip,.95,1.72,.88,j===1?MINT:honey,glow(.85));
      }
    }
    // Overlapping water lilies, each with a notched pad, cupped petals
    // and a crooked stem reaching back to the actual river surface.
    const blooms=[[-115,29,5.9],[-100,21,3.6],[-91,30,4.1],[-48,-22,4.9],[-32,-32,6.1],
      [-21,-26,3.3],[94,25,5.8],[110,31,4.4]];
    blooms.forEach(([u,v,r],i)=>{
      const id="lily-"+i+"-",y=-40.2,h=y+r*.92,turn=i*1.91;
      const center=[u,y,v],bud=[u+r*.27,h,v-r*.22];
      const edge=a=>[u+r*cos(a),y+.42+.3*sin(3*a),v+r*sin(a)];
      for(let j=0;j<8;j++){
        const a=turn+j*.716;
        tri(id+"pad-"+j,center,edge(a+.716),edge(a),j%2?jade:leaf,{material:26});
      }
      tube(id+"stem",[u,y-.36,v],bud,r*.096,jade);
      ball(id+"heart",...bud,r*.22,r*.23,r*.22,AU,glow(1.15));
      for(let j=0;j<6;j++){
        const a=turn+TAU*j/6,c=i%3===0?PINK:MINT;
        const point=(t,d,lift)=>[bud[0]+d*r*cos(t),h+r*lift,bud[2]+d*r*sin(t)];
        const mid=point(a,.51,.11),tip=point(a,.71,.45+.095*sin(4*a));
        for(const side of [-1,1]){
          const fold=point(a+side*.47,.37,.22),k=j+"-"+side;
          tri(id+"base-"+k,bud,fold,mid,tint(c,.75),glow(.56));
          tri(id+"tip-"+k,mid,fold,tip,side>0?c:MILK,glow(.87));
        }
      }
    });
  }

  // At 404, the city blueprint kept the street but lost the direction
  // of gravity. The eaves and door lanterns descend from the rock shelf.
  function invertedQuarter(f){
    const {tube,post,box,tri}=f;
    const lacquer=[.51,.105,.203],tile=[.103,.163,.27],paper=[.99,.69,.39];
    for(const [i,u,w,levels,side] of [[0,-88,16,3,-1],[1,-38,13,2,-1],[2,54,18,4,-1],
      [3,-87,14,3,1],[4,64,11,2,1]]){
      const id="lost-street-"+i+"-",z=side*49,root=43.5-i*.88;
      box(id+"corbel",u,root+1.15,side*56,w+2,2.6,18,SLATE,{material:51});
      for(const d of [-1,1]){
        const x=u+w*.36*d;
        tube(id+"tie-"+d,[x,root+1.3,side*49],[x,root-5.5,side*63.3],1.29,AU,BAR);
      }
      for(let l=0;l<levels;l++){
        const a=id+l+"-",h=root-7.34*l,r=w*(1-l*.1)/2;
        box(a+"hall",u,h-2.8,z,r*1.34,5.94,6.94,lacquer,{material:26});
        for(let j=-2;j<=2;j++){
          const x=u+j*r*.242;
          box(a+"window-"+j,x,h-2.8,z-side*3.49,r*.171,3.14,.19,(j+i+l)%3?paper:CYAN,glow(.76));
          box(a+"bar-"+j,x,h-2.8,z-side*3.62,.16,3.36,.15,tile,BAR);
        }
        box(a+"lintel",u,h-2,z-side*3.64,1.33*r,.23,.16,tile,BAR);
        box(a+"ridge",u,h-7,z,1.47*r,1.26,2.2,AU,BAR);
        for(const d of [-1,1]){
          const e=[u+d*r,h-4.56,z-side*5.15],m=[u,h-5.65,z-side*5.15];
          const top=[u+d*r*.63,h-7.12,z],back=[u+d*r,h-4.56,z+side*5.15];
          tri(a+"eave-"+d,e,m,top,tile,{material:26});
          tri(a+"face-"+d,m,[u,h-7.12,z],top,[.19,.26,.43],{material:26});
          tri(a+"gable-"+d,top,back,e,lacquer,{material:26});
          tube(a+"edge-"+d,e,m,.25,i%2?PINK:AU,glow(1.06));
          tube(a+"hip-"+d,e,top,.31,AU,BAR);
          const x=e[0],v=e[2];
          tube(a+"chain-"+d,e,[x,h-6.48,v],.10,MILK,BAR);
          post(a+"lantern-"+d,x,h-7.18,v,.51,1.53,l%2?CYAN:SALMON,glow(1.18));
          post(a+"bell-"+d,x,h-8.12,v,.087,.52,paper,glow(.73));
        }
      }
    }
  }

  // The suspended crystal loads ride two parabolic spans on the far
  // bank. Sample the same cable at the hangers and at the tram wheels.
  function oreway(f){
    const {box,tube,post,ball}=f;
    const copper=[.76,.356,.095],ice=[.64,.96,1],v=-23;
    const piers=[[-81,37],[8,48],[119,33]];
    for(const [i,[x,h]] of piers.entries()){
      const id="trestle-"+i+"-";
      for(const side of [-1,1]){
        const z=v+side*3.8;
        for(const sign of [-1,1]){
          const x0=x+sign*5.4;
          post(id+"foot-"+side+"-"+sign,x0,-35,z,1.75,19,SLATE,{material:51});
          tube(id+"leg-"+side+"-"+sign,[x0,-26,z],[x+sign*1.88,h-1.4,z],1.38,copper,BAR);
        }
        for(let n=0;n<6;n++){
          const sx=n%2?1:-1;
          const end=(j,d)=>[x+(5.4-3.52*j/6)*d,-26+(h+24.6)*j/6,z];
          tube(id+"truss-"+side+"-"+n,end(n,sx),end(n+1,-sx),.72,STEEL,BAR);
        }
      }
      box(id+"head",x,h-1.38,v,9,1.05,11.7,AU,BAR);
      box(id+"lamp",x,h-1.4,v+5.9,7.62,.48,.21,ice,glow(1.32));
      tube(id+"drum",[x,h-.46,v-4.3],[x,h-.46,v+4.3],2,INK,BAR);
    }
    for(let i=0;i<2;i++){
      const [x,h]=piers[i],[end,high]=piers[i+1];
      const cable=(j,side)=>{
        const t=j/16;
        return [x+(end-x)*t,h+(high-h)*t-(i?39:33)*t*(1-t)+.54,v+side*2];
      };
      for(const side of [-1,1])for(let j=0;j<16;j++)
        tube("wire-"+i+"-"+j+"-"+side,cable(j,side),cable(j+1,side),.31,ice,BAR);
      for(const n of i?[3,8,13]:[4,11]){
        const [u,y]=cable(n,0),id="skip-"+i+"-"+n+"-",base=y-12.5;
        for(const side of [-1,1]){
          const wheel=cable(n,side);
          ball(id+"sheave-"+side,...wheel,.98,.98,.42,AU,BAR);
          for(const d of [-1,1])tube(id+"bail-"+side+"-"+d,wheel,[u+4.52*d,base+1.1,v+3.08*side],.31,STEEL,BAR);
        }
        box(id+"tray",u,base,v,10.1,2.44,6.9,INK,BAR);
        box(id+"band",u,base+.64,v,10.23,.51,7.07,AU,glow(.88));
        crystal(f,id+"ore",u-.69,base+.99,v,2.09,6.13,1.75,[CYAN,AU,PURPLE][n%3]);
        crystal(f,id+"chip",u+2.29,base+1,v+.96,1.3,4.66,-.56,ice);
      }
    }
  }

  // The black parasol over the desk has architectural-scale relatives
  // on the opposite side. Raised seams alternate with taut fabric folds.
  function rainHall(f){
    const {tube,post,tri,ball}=f,slate=[.12,.117,.185],wine=[.33,.078,.12];
    for(const [i,[x,h,z,r]] of [[-84,49.5,-61,25],[-30,51,-54,28],[19,46,-55,19],
      [79,50.5,-59,29],[-55,51,56,30],[49,49,56,24]].entries()){
      const id="brolly-"+i+"-",light=i%3?SALMON:MINT;
      // The rear rail of the upper gallery is at |v|=71. Fix the
      // canopies to its wall, above the fictional exhibit windows.
      const side=Math.sign(z),hub=[x,h,z];
      const wall=[x,32,side*72];
      tube(id+"arm",wall,[x,h-4,z],1.37,STEEL,BAR);
      tube(id+"knee",[x,27,side*72],[x,h-10,z],1.12,SLATE,BAR);
      post(id+"pin",x,h-4.5,z,.82,14,INK,BAR);
      ball(id+"tip",x,h+2.6,z,.98,1.21,.98,light,glow(1.1));
      const pt=(j,d,y)=>[x+r*d*cos(j*TAU/10+i*.28),h-r*y,z+r*d*sin(j*TAU/10+i*.28)];
      for(let j=0;j<10;j++){
        const name=id+j+"-",a=pt(j,1,.356),b=pt(j+1,1,.356),fold=pt(j+.5,.84,.231);
        tri(name+"silk",hub,a,fold,j%2?slate:wine,{material:26});
        tri(name+"crease",hub,fold,b,INK,{material:21});
        tube(name+"rib",hub,a,.49,STEEL,BAR);
        tube(name+"hem-a",a,fold,.22,light,glow(1.19));
        tube(name+"hem-b",fold,b,.22,light,glow(.94));
        if(j%2===0){
          const bead=[a[0],a[1]-2.8-.84*cos(j+i),a[2]];
          tube(name+"cord",a,bead,.14,MILK,BAR);
          ball(name+"drop",...bead,.41,.89,.41,light,glow(.98));
        }
      }
    }
  }

  // A pouring line over the outer lava channel, beyond the return pipe.
  // Tilt the riveted shell, keep the free surface horizontal and spill
  // through the lowest point of the rim, away from the tracks.
  function castingBay(f){
    const {tube,tri,box}=f;
    const hot=[1,.236,.038],fire=[1,.69,.12],oxide=[.37,.192,.14],water={material:53,detail:2};
    const z=76;
    for(const x of [-125,-48,41,119]){
      for(const d of [-1,1]){
        const foot=[x,-30,z+d*9.2],top=[x,46,z+d*4.9];
        tube("pier-"+x+"-"+d,foot,top,3.6,SLATE,BAR);
        tube("lever-"+x+"-"+d,[x,24,z+d*6.2],[x,46,z-d*4.9],1.23,STEEL,BAR);
      }
      box("gantry-"+x,x,46,z,6.1,3.4,15,oxide,BAR);
    }
    for(const d of [-1,1]){
      box("hoist-"+d,-3,48.1,z+4.9*d,252,2.51,2.94,STEEL,BAR);
      box("hot-edge-"+d,-3,47,z+4.9*d,251,.35,3.04,hot,glow(1.27));
    }
    for(const [i,[x,h,r,sign]] of [[-87,14,12,1],[10,27,9,-1],[65,20,14,1]].entries()){
      const key="ladle-"+i+"-",dh=r*.43;
      const lip=a=>[x+r*cos(a),h+dh*(1-sign*cos(a)),z+r*sin(a)];
      const foot=a=>[x+r*.69*cos(a)-sign*dh*.68,h-r*1.08,z+r*.69*sin(a)];
      const pool=a=>{
        const p=lip(a),q=foot(a),t=(p[1]-h)/(p[1]-q[1]);
        return p.map((value,j)=>value+(q[j]-value)*t);
      };
      box(key+"trolley",x,45,z,15,4.62,14,AU,BAR);
      // Outriggers carry the cables clear of the widest part of the
      // tilted lip. The trunnions alone pass through the steel shell.
      const reach=r+1.55;
      for(const d of [-1,1])box(key+"outrigger-"+d,x+d*6,43,z,1.7,1.62,2*reach+1.26,STEEL,BAR);
      for(const side of [-1,1]){
        const pin=[x,h-r*.36,z+side*reach];
        tube(key+"pin-"+side,[x,h-r*.36,z+side*r*.72],pin,2.89,AU,BAR);
        for(const d of [-1,1])tube(key+"cable-"+side+"-"+d,[x+d*6,43,z+side*reach],pin,.78,STEEL,BAR);
      }
      for(let j=0;j<16;j++){
        const k=key+j+"-",a=TAU*j/16,b=TAU*(j+1)/16;
        tri(k+"barrel",foot(a),lip(a),lip(b),j%2?oxide:SLATE,{material:22});
        tri(k+"seam",foot(a),lip(b),foot(b),j%2?oxide:SLATE,{material:22});
        tri(k+"base",foot(b),foot(a),[x-sign*dh*.68,h-r*1.08,z],INK,BAR);
        tri(k+"pool",pool(a),pool(b),[x,h,z],hot,water);
        tube(k+"rim",lip(a),lip(b),.86,AU,BAR);
        if(j%2===0)tube(k+"strip",lip(a),foot(a),.69,STEEL,BAR);
      }
      const fall=t=>[x+sign*(r+10*t),h-(h+17)*t*t,z];
      for(let n=0;n<10;n++){
        const a=fall(n/10),b=fall((n+1)/10);
        tube(key+"spill-"+n,a,b,2.66-n*.105,hot,water);
        tube(key+"glint-"+n,[a[0],a[1],z-1.07+n*.05],[b[0],b[1],z-1.02+n*.05],.41,fire,glow(1.56));
      }
    }
  }

  const tableaux=[
    ["jungle",sunGarden,"日轮花瀑"],["ghost404",invertedQuarter,"倒悬街市"],
    ["crystal",oreway,"飞晶索道"],["lab",rainHall,"伞下穹廊"],["magma",castingBay,"天车浇铸场"]
  ];
  // A single, real support per landscape identifies its site in the
  // Worker. The remaining scenery can be replayed at first upload. If
  // future art adds a collider or point light, retain the entire site.
  function caveLandscapes(b,loops,only,anchor){
    const all=stations(loops);
    for(const [id,draw,name] of tableaux){
      const s=all.get(id);
      if(!s||only&&id!==only)continue;
      b.site("cave-art-"+id,name,s.x,s.z,"车窗外的地心景观，沿本站轨道展开。",()=>{
        const start=b.objects.length;
        draw(frame(b,s));
        if(only){
          const first=b.objects[start].values;
          if(first.some((n,i)=>Math.fround(n)!==anchor[i]))
            throw new Error("Cave support mismatch: "+id);
          b.objects.splice(start,1);
        }else if(b.paintRuns&&loops===getLoops()&&b.objects.length>start+1){
          for(let i=start+1;i<b.objects.length;i++){
            const v=b.objects[i].values;
            if(v[17]||Math.fround(v[v[16]===3?14:12])>=1.8)return;
          }
          b.objects.length=start+1;
          b.paintRuns.push({surface:"cave-"+id,at:start+1});
        }
      });
    }
  }
  function replayLandscape(b,key,anchor){
    const entry=tableaux.find(([id])=>key==="cave-"+id);
    if(!entry||!anchor.length)throw new Error("Invalid cave landscape: "+key);
    caveLandscapes(b,getLoops(),entry[0],anchor);
  }

  function author(b,loops=getLoops()){
    stopSites(b,loops);
    vault(b,loops);
    caveLandscapes(b,loops);
  }

  // Local, closed-loop side excursions. Up/down rides remain on their
  // respective worlds, not on a second 2D action page. The session supplies
  // the live lane and fraction; replay, a shield or a miss can rewind a gate.
  const excursions={
    crystal:[[70,-6.4,10],[91,-4.5,15],[123,4,19],[120,10,32],[85,14,33],[56,18,30],[19,7,24],[14,-3.6,12],[38,-6.4,10]],
    jungle:[[16,-6.4,10],[-12,-4,14],[-47,-5,17],[-83,2,22],[-82,11,30],[-38,12,31],[10,11,28],[34,7,21],[38,-6.4,10]],
    lab:[[72,-6.4,10],[93,-3,13],[107,1,27],[91,12,33],[67,14,27],[39,11,25],[16,4,21],[19,-2,15],[38,-6.4,10]],
    ghost404:[[65,-6.4,10],[104,2.7,18],[127,12,31],[90,23,33],[53,19,30],[15,14,25],[-15,7,19],[4,-3,11],[38,-6.4,10]]
  };
  function ridePoint(id,t){
    const path=excursions[id],n=path.length-1;
    const k=clamp(t,0,1)*n,j=Math.min(n-1,Math.floor(k)),u=k-j;
    const a=path[Math.max(0,j-1)],b=path[j],c=path[j+1],d=path[Math.min(n,j+2)];
    const p=b.map((v,i)=>v+.5*u*(c[i]-a[i]+u*(2*a[i]-5*v+4*c[i]-d[i]+u*(3*v-3*c[i]+d[i]-a[i]))));
    return p;
  }
  function ridePosition(e,t,lane=2){
    const p=ridePoint(e.id,t),a=ridePoint(e.id,t-.004),b=ridePoint(e.id,t+.004);
    const x=b[0]-a[0],z=b[2]-a[2],d=Math.max(.001,Math.hypot(x,z));
    const side=(clamp(lane||2,1,3)-2)*1.16*clamp(Math.min(t,1-t)*24,0,1);
    const jump=e.id==="crystal"?Math.pow(Math.max(0,1-Math.abs(t-.462)*16),1.2)*4.41:0;
    const q=[p[0]+z*side/d,p[1]+jump,p[2]-x*side/d];
    return {q,u:x/d,v:z/d,slope:Math.atan2(b[1]-a[1],d)};
  }
  function dash(e){
    if(!e?.active||e.phase!=="dash"||e.stage!==4||!Object.hasOwn(excursions,e.id))return null;
    const s=station(e.id);
    const t=clamp(e.raceProgress||0,0,1),p=ridePosition(e,t,e.lane);
    const ease=clamp(t*8,0,1);
    const follow=e.reducedMotion?5.9+2.7*ease:5.9,height=e.reducedMotion?2.84+2.06*ease:2.84;
    const side=e.reducedMotion?ridePosition(e,t,2):p;
    const at=point(s,side.q[0]-p.u*follow,side.q[1]+height-Math.sin(p.slope)*2.8,side.q[2]-p.v*follow);
    const aim=point(s,side.q[0]+p.u*1.7,side.q[1]+1.08,side.q[2]+p.v*1.7);
    const yaw=Math.atan2(aim.x-at.x,at.z-aim.z),pitch=Math.atan2(aim.y-at.y,Math.hypot(aim.x-at.x,aim.z-at.z));
    const landing=route(e.id,1,0)[0];
    return {state:[at.x,at.y,at.z,yaw,pitch,0,21,0],landing:{...landing,pitch:0},
      pose:point(s,...p.q),heading:yaw};
  }
  // The lab ending starts from a verified Worker landing, not a surrogate
  // underground copy of the CBD. The skiff clears the concourse; the last
  // quarter blends back to the player's actual heading and eye height.
  function fountain(e){
    const o=e?.origin;
    if(!e?.active||e.phase!=="fountain"||e.id!=="lab"||!o||
      ![o.x,o.y,o.z].every(Number.isFinite))return null;
    const a=clamp(Number.isFinite(e.progress)?e.progress:(e.elapsed||0)/2.1,0,1);
    const arc=Math.min(1,a/.745),after=Math.max(0,(a-.745)/.255);
    const q=[-8.25*(1-arc)+11.4*after,.135+8.46*4*arc*(1-arc),-1.75*(1-arc)+1.7*after];
    const rider=a<.745,at={x:o.x+q[0],y:o.y+q[1],z:o.z-q[2]};
    const ease=after*after*(3-2*after);
    // Track from the upper rear quarter. A low spring camera sees only
    // the hull; keep the rider below the receipt and inside portrait framing.
    const from=e.reducedMotion?[-12.95,14.62,9.8]:[-12.05+8.25*arc,3.85+q[1],6.2-1.75*arc];
    const eye=[o.x+from[0]*(1-ease),o.y+from[1]*(1-ease)+1.64*ease,o.z+from[2]*(1-ease)];
    const aim=e.reducedMotion?[-4.13,7.98,.875]:[Math.min(0,q[0]),q[1]+1.98,Math.max(0,-q[2])];
    const yaw=Math.atan2(aim[0]-from[0],from[2]-aim[2]);
    const pitch=Math.atan2(aim[1]-from[1],Math.hypot(aim[0]-from[0],from[2]-aim[2]));
    const turn=Math.atan2(sin((o.yaw||0)-yaw),cos((o.yaw||0)-yaw));
    return {state:[...eye,yaw+turn*ease,pitch*(1-ease)+(o.pitch||0)*ease,0,0,0],
      pose:at,q,progress:a,rider};
  }
  function fountainArt(b,camera,e,t){
    const event=fountain(e);
    const node=station("cbd");
    if(!node)return;
    const o=event?e.origin:{x:node.x,y:.374,z:node.z+1};
    if(!event&&Math.hypot(camera[0]-o.x,camera[2]-o.z,camera[1]-o.y)>84)return;
    b.site("finance-spring","地热涌泉",o.x,o.z,"通向地下站的旱喷泉，喷口与步道平齐",()=>{
      const f=frame(b,{...o,dx:1,dz:0});
      const {tube,post,ball}=f;
      const x=-8.25,v=-1.75;
      post("return-port",x,.016,v,2.37,.026,STEEL,BAR);
      post("return-glow",x,.036,v,2.21,.022,CYAN,glow(.88));
      post("drain",x,.048,v,2.13,.02,INK,BAR);
      const count=event&&!e.reducedMotion?18:9;
      const pulse=event&&!e.reducedMotion?Math.max(0,sin(PI*Math.min(1,event.progress*1.46))):0;
      for(let i=0;i<count;i++){
        const a=TAU*i/count,r=1.48+.29*sin(a*5),dx=cos(a),dz=sin(a);
        const x0=x+r*dx,v0=v+r*dz;
        const h=.63+.16*sin(t*1.56+3*a)+pulse*(2.7+3.56*sin(3*a)**2);
        const drift=.16+pulse*1.46;
        post("nozzle-"+i,x0,.068,v0,.116,.034,MILK,glow(.75));
        const jet=i%3?[.12,.68,.98]:[.82,.99,1];
        tube("water-"+i,[x0,.086,v0],[x0+dx*drift,h,v0+dz*drift],.055+pulse*.09,jet,{material:53,detail:4});
        const f0=1.84+drift,dy=h*(.4+.6*(.5+.5*sin(t*4.4+i)));
        ball("fall-"+i,x+dx*f0,dy,v+dz*f0,.059,.101,.059,MILK,glow());
        if(pulse>.04){
          const w=event.progress*6;
          for(let j=0;j<3;j++){
            const u=(w*.47+i*.279+j*.319)%1;
            const spread=drift*.9+(1+j*.72)*u;
            const rise=.084+h*(1-u*u)+u*.74;
            ball("spray-"+i+"-"+j,x0+dx*spread,rise,v0+dz*spread,.09,.14,.094,jet,glow(1.05));
          }
        }
      }
      if(event){
        mount(f,{q:event.q,u:.978,v:.207},"lab",t,"escaping-",event.rider);
        if(!event.rider){
          const a=Math.min(1,(event.progress-.745)/.172);
          const rr=.6+3*a;
          for(let i=0;i<10;i++){
            const u=TAU*i/10;
            ball("spray-halo-"+i,cos(u)*rr,.14+.48*sin(a*PI),sin(u)*rr,.061,.18,.054,CYAN,glow(.81));
          }
        }
      }
    });
  }
  function rideFrame(f,p,tag){
    const [x,y,z]=p.q,r=Math.atan2(p.v,p.u);
    const project=(u,h,v)=>[x+u*p.u-v*p.v,y+h,z+u*p.v+v*p.u];
    const box=(id,u,h,v,w,t,d,c,opts)=>f.box(tag+id,...project(u,h,v),w,t,d,c,{...opts,yaw:(opts?.yaw||0)+r});
    const ball=(id,u,h,v,w,t,d,c,opts)=>f.ball(tag+id,...project(u,h,v),w,t,d,c,{...opts,yaw:(opts?.yaw||0)+r});
    const tube=(id,a,b,w,c,opts)=>f.tube(tag+id,project(...a),project(...b),w,c,opts);
    return {box,ball,tube};
  }
  function mount(f,p,id,t,tag,riding){
    const {box,ball,tube}=rideFrame(f,p,tag);
    const color=themes[id][2];
    if(id==="jungle"){
      const blue=[.1,.39,.64],step=riding?sin(t*11):.058*sin(t);
      ball("body",0,.89,0,1.02,.48,.34,blue,{material:36});
      tube("tail",[-.62,.94,0],[-2.06,1.22,.24*sin(t*4)],.45,blue,{parameter:.09});
      tube("neck",[.64,.93,0],[1.22,1.6,0],.36,blue,{parameter:.68});
      ball("jaw",1.47,1.63,0,.45,.23,.22,blue);
      ball("beard",1.56,1.53,0,.35,.082,.233,MILK);
      for(const sign of [-1,1]){
        ball("orbit-"+sign,1.54,1.71,sign*.189,.087,.064,.052,AU,glow(.84));
        tube("thigh-"+sign,[-.21,.95,sign*.29],[.14+step*.27*sign,.48,sign*.26],.26,blue,{parameter:.65});
        tube("ankle-"+sign,[.14+step*.27*sign,.48,sign*.26],[-.14+step*.58*sign,.08,sign*.27],.17,MINT,{parameter:.43});
        tube("fore-"+sign,[.56,1.1,sign*.23],[.67-step*.12*sign,.71,sign*.29],.084,blue);
      }
      box("saddle",0,1.27,0,.59,.14,.59,[.57,.21,.13],{material:26});
    }else{
      const spectral=id==="ghost404",cart=id==="crystal";
      const length=cart?2:spectral?4.3:2.92;
      box("nose",0,.31,0,length,.41,1.46,cart?AU:SLATE,BAR);
      box("stripe",0,.44,0,length+.068,.108,1.50,color,glow(.91));
      for(const side of [-1,1]){
        box("guard-"+side,0,.71,side*.68,length,.73,.11,cart?STEEL:INK,BAR);
        box("light-"+side,0,1.08,side*.68,length+.04,.09,.12,color,glow(1.12));
        box("thrust-"+side,-length/2,.32,side*.42,.143,.24,.34,cart?SUN:CYAN,glow(1.34));
        if(cart)for(const u of [-.71,.71])tube("axle-"+side+"-"+u,[u,.21,side*.66],[u,.21,side*.78],.38,STEEL);
        if(spectral){
          box("ghost-panel-"+side,0,1.46,side*.72,length,.73,.09,PINK,PANE);
          for(const u of [-1.94,-.87,.5,1.96])box("window-"+side+"-"+u,u,1.46,side*.72,.064,.82,.103,MILK);
        }
      }
      box("windscreen",length/2-.06,.78,0,.1,.64,1.41,cart?AU:CYAN,cart?BAR:PANE);
      if(spectral)box("ceiling",0,1.92,0,length,.18,1.56,[.21,.11,.31],{material:52});
      else box("steering",.37,.96,0,.17,.097,.64,STEEL);
    }
    if(riding){
      const h=id==="jungle"?1.34:.69;
      ball("jacket",0,h+.28,0,.23,.36,.249,[.91,.45,.12],{material:13});
      ball("helmet",.07,h+.73,0,.217,.217,.21,INK);
      box("visor",.16,h+.74,0,.26,.061,.43,CYAN,glow());
      for(const s of [-1,1])tube("rider-arm-"+s,[0,h+.51,s*.21],[.43,h+.31,s*.27],.144,AU);
    }
  }
  function drawRide(f,e,t){
    const progress=clamp(e.raceProgress||0,0,1),id=e.id,accent=themes[id][2];
    const pos=ridePosition(e,progress,e.lane);
    for(const side of [-1,1]){
      let previous=null;
      for(let k=0;k<=32;k++){
        const q=progress-.021+k*.0048;
        if(q<0||q>1||(id==="crystal"&&q>.412&&q<.51)){previous=null;continue;}
        const r=ridePosition(e,q,2+side*1.62);
        const line=[r.q[0],r.q[1]-.2,r.q[2]];
        if(previous)f.tube("path-"+side+"-"+k,previous,line,.118,accent,glow(1.08));
        previous=line;
      }
    }
    // Each approaching hoop belongs to exactly one live input lane.
    const gates=e.gateCount||(id==="crystal"?7:8);
    const next=Math.min(1,(1+Math.floor(progress*gates))/gates);
    for(const lane of [1,2,3]){
      const gate=rideFrame(f,ridePosition(e,next,lane),"target-"+lane+"-");
      const goal=lane===e.target,c=goal?MINT:SALMON;
      for(let k=0;k<6;k++){
        const p=j=>[0,1+.93*sin(j*PI/6),.47*cos(j*PI/6)];
        gate.tube("rim-"+k,p(k),p(k+1),goal?.109:.054,c,glow(goal?1.22:.66));
      }
      for(const side of [-1,1])gate.tube("pole-"+side,[0,1,side*.47],[0,.02,side*.47],.057,c,glow());
    }
    mount(f,pos,id,t,"pilot-",true);
  }

  // The two colours belong to the actual trains on either side of the
  // island. Photograph the visible end beyond the lintel, never a timer.
  const photoKey="claudeOne:city-shuttle-open-wide:v1";
  const prints=n=>Number.isInteger(n)&&n>=0&&n<=3?n:0;
  function loadPhotos(storage){
    try{return prints(JSON.parse((storage||globalThis.localStorage).getItem(photoKey)));}
    catch{return 0;}
  }
  function savePhotos(album,storage){
    try{
      const old=loadPhotos(storage),next=old|prints(album);
      if(old!==next)(storage||globalThis.localStorage).setItem(photoKey,JSON.stringify(next));
    }catch{/* Posters remain in the live session when saving is unavailable. */}
  }
  function createPhotos(saved){
    const s=station("kowloon"),pads=[44.6,52.4].map(u=>point(s,u,.48-s.y,-11.51));
    const signal=[0,0],names=["橘子海来车","开往橘子海"];
    let album=prints(saved),change=false,spot=-1,stand=-1,held=0,pause=0,feedback="",line="",serial=0;
    const active=p=>!!p&&Math.abs(p.y-.48)<.14&&Math.abs(p.x-pads[0].x+3.9)<8.3&&Math.abs(p.z-pads[0].z)<6;
    function begin(camera,p,dt){
      signal.fill(0);line="";
      const close=Math.hypot(camera[0]-s.x,camera[2]-s.z,camera[1]-s.y)<=110;
      const next=active(p)&&!p.traversal?pads.findIndex(q=>Math.abs(p.x-q.x)<.68&&Math.abs(p.z-q.z)<.59):-1;
      if(next!==spot||next<0){held=0;pause=0;feedback="";}
      spot=next;
      if(spot===-1){stand=-1;return close;}
      const step=clamp(dt,0,.1);
      pause=Math.max(0,pause-step);
      // Local +v points towards the actual station from behind the board.
      const faces=sin(p.yaw)*s.dz+cos(p.yaw)*s.dx>.68;
      if(!p.crouched)stand=spot;
      const ready=faces&&stand===spot&&p.crouched&&p.speed<.32;
      held=ready?held+step:0;
      line=pause?feedback:!faces?"面向看台和站楼":stand!==spot?"站起身，给相机上弦":
        !p.crouched?names[spot]+" · 按住蹲伏取景":!ready?"别跑，稳住镜头":"等列车穿楼 · "+names[spot];
      return close;
    }
    function observe(train,rail,centre,overhang){
      // The incoming service shows the back cab last, the departing one
      // its leading cab first. Use the same chord and end as drawTrain.
      if(train.lineId!=="L1"||!(train.speed>.05)||Math.abs(train.y-s.y)>6||
          Math.abs(train.z-s.z)>9||Math.abs(train.x-s.x)>91)return;
      const dir=train.routeDirection;
      if(dir!==1&&dir!==-1)return;
      const cab=rail.carPose(train,centre*dir);
      const end=(cab.x-s.x)*s.dx+(cab.z-s.z)*s.dz+
        dir*overhang*cos(cab.pitch)*(sin(cab.yaw)*s.dx+cos(cab.yaw)*s.dz);
      const k=dir===1?1:0;
      signal[k]=Math.max(signal[k],clamp(Math.min((end-40.8)/6,(96-end)/22),0,1));
    }
    function finish(audio){
      if(spot<0||held<.25||pause>0||signal[spot]<.75)return;
      const q=pads[spot],bit=1<<spot;
      feedback=album&bit?"又洗了一张 · "+names[spot]:album?"两向合照齐了 · 挂在原牌背面":"洗好一张 · 去另一色脚印";
      if(!(album&bit)){change=true;album|=bit;}
      stand=-1;held=0;line=feedback;pause=2.6;
      audio.unshift({id:"wide-shutter",event:++serial,kind:"trail-stamp",oneShot:true,
        x:q.x,y:1.39,z:q.z,gain:.59,pitch:1.07+spot*.17,radius:6});
    }
    function draw(f,still){
      const {box,ball,tube}=f;
      for(let i=0;i<2;i++){
        const colour=i?CYAN:AU,key="tour-pad-"+i,u=i?52.4:44.6;
        for(const sign of [-1,1]){
          box(key+"-toe-"+sign,u+sign*.17,.496-s.y,-11.41,.175,.013,.32,colour,glow(.68));
          box(key+"-heel-"+sign,u+sign*.17,.496-s.y,-11.67,.147,.013,.106,colour,glow(.68));
        }
        box(key+"-bar",u,1.56-s.y,-10.13,1.32,.068,.03,colour,glow(still?.53:.53+signal[i]*.41));
        if(!(album&(1<<i)))continue;
        const y=1.18-s.y;
        box(key+"-card",u,y,-10.14,1.29,.63,.024,MILK,AIR);
        box(key+"-ink",u,y,-10.16,1.2,.55,.021,INK,AIR);
        ball(key+"-face",u-.32,y-.032,-10.19,.201,.223,.024,colour,AIR);
        ball(key+"-smile",u-.205,y-.046,-10.21,.128,.079,.018,INK,AIR);
        ball(key+"-eye",u-.33,y+.054,-10.215,.027,.03,.015,INK,AIR);
        box(key+"-train",u+.14,y-.04,-10.23,.75,.12,.02,MILK,AIR);
        for(let n=0;n<5;n++)box(key+"-window-"+n,u-.13+.136*n,y-.033,-10.244,.09,.065,.012,SLATE,AIR);
        tube(key+"-corner",[u+.39,y+.24,-10.2],[u+.53,y+.1,-10.2],.08,colour,AIR);
      }
    }
    function marker(){
      const i=album===1?1:0;
      return {...pads[i],id:"open-wide",kind:"street-life",label:"穿楼站 · 一口到站",phase:album===3?"album":"open",range:6,
        detail:"到楼下 OPEN WIDE 牌后，站在金色或青色脚印面向站楼，按住蹲伏，等列车穿楼时拍下借位照。已留 "+((album&1)+(album>>1))+" / 2 张。"};
    }
    function drain(){if(!change)return null;change=false;return album;}
    return {active,begin,observe,finish,draw,marker,drain,hint:()=>line,signal};
  }

  // Only nearby moving details are emitted to the worker frame: no per-tick
  // rebuild of the 3D caves, bridge supports or the street-world BVH.
  function figure(f,id,u,h,v,col,t,scale=1,phone=false,lift=0){
    const {tube,ball,box}=f,y=scale,face=[.83,.54,.37];
    const q=(x,j,z)=>[u+x*y,h+j*y,v+z*y];
    for(const side of [-1,1]){
      tube(id+"-leg-"+side,q(side*.143,.84,0),q(side*.16,.079,.035),.17*y,INK);
      const hand=phone?q(side*.09,1.61+.058*sin(t)+.287*lift,.43-.14*lift):
        q(side*(.32-.08*lift),.87+.13*sin(t+side)+.68*lift,.38-.09*lift);
      tube(id+"-arm-"+side,q(side*.23,1.34,0),hand,.124*y,col);
      ball(id+"-hand-"+side,...hand,.068*y,.067*y,.072*y,face);
    }
    box(id+"-coat",...q(0,1.105,0),.51*y,.69*y,.32*y,col,{material:13});
    ball(id+"-head",...q(0,1.603,.063-.066*lift),.163*y,.19*y,.178*y,face);
    ball(id+"-cap",...q(0,1.75-.06*lift,.047-.18*lift),.192*y,.089*y,.199*y,INK);
    ball(id+"-mouth",...q(0,1.575+.166*lift,.218-.088*lift),(.063+.029*lift)*y,
      (.041+.022*cos(t)+.033*lift)*y,(.046+.037*lift)*y,INK);
    if(phone)box(id+"-phone",...q(0,1.632+.058*sin(t)+.287*lift,.42-.14*lift),.144*y,.218*y,.034*y,CYAN,
      {...glow(.63),pitch:-.79*lift});
  }
  function streetside(f,t,local,camera,still,photos){
    const {s,ball,tube,box,tri}=f;
    if(s.id==="kowloon"){
      photos?.draw(f,still);
      for(let i=0;i<24;i++){
        const x=42.83+1.16*(i%10)+(i%3)*.21,z=-6.2-1.27*Math.floor(i/10)+.15*sin(i*3.14);
        figure(f,"tour-"+i,x,.48-s.y,z,[MINT,PURPLE,AU,SALMON,MILK,CYAN][i%6],
          1.25*t+i,.87+(i%6)*.042,!!(i%3),still||!photos?0:photos.signal[x<48.5?0:1]);
      }
    }else if(s.id==="orange"){
      // A breach across the unobstructed south window, not a pasted billboard.
      const phase=still?.44:(t%23)/23;
      if(phase>.67)return;
      const lift=Math.max(0,sin(PI*phase/.67));
      const x=-88+124*phase,h=-9.01+13.2*lift,z=-26+4*cos(phase*8);
      const blue=[.084,.247,.39];
      ball("whale",x,h,z,11,3.1,3.9,blue,{material:36,roll:.34*sin(phase*TAU+.72)});
      ball("jaw",x+3.68,h-1.27,z,7.2,2.1,3.44,[.46,.659,.649]);
      tube("tail",[x-8,h,z],[x-17,h+2,z],4.28,blue,{parameter:.19});
      for(const side of [-1,1]){
        tri("fin-"+side,[x-15,h+1,z],[x-21,h+2.8,z+side*6],[x-17,h+2,z],blue);
        ball("whale-eye-"+side,x+6.8,h+.48,z+side*2.96,.25,.31,.22,INK);
        tube("fluke-"+side,[x+1,h,z+side*2.9],[x-4,h-1.6,z+side*7],1.19,blue,{parameter:.1});
      }
      for(let i=0;i<13;i++){
        const a=TAU*i/13;
        ball("spray-"+i,x+sin(a)*10,-3.34+lift*(2+2*sin(t*4+i)),z+cos(a)*5,.39,.52,.34,CYAN,{material:34,detail:.68});
      }
    }else if(s.id==="wild"){
      const [u,h,v]=accessLocal(s).at(-1);
      for(let i=0;i<16;i++){
        const r=.53+(i%3)*.22,angle=t*2+i,z=v+2+2.11*cos(angle*.61);
        ball("bee-"+i,u-4.71+r*3*sin(angle),h+1.51+.3*sin(3*angle),z,.091,.064,.074,AU);
      }
    }
  }
  function oreLife(f,e,t){
    const {box,ball,tube,post}=f;
    for(let i=0;i<3;i++){
      const u=-101+72*i+8*sin(.66*t+i);
      box("ore-cart-"+i,u,-.92,33,3.3,1.59,1.81,AU,BAR);
      for(const dx of [-1,1])tube("wheel-"+i+"-"+dx,[u+dx,-1.47,32.06],[u+dx,-1.47,33.94],.61,INK);
      for(let j=0;j<3;j++)post("ore-"+i+"-"+j,u-.86+j*.86,.23,33,.63,1.92,[CYAN,PURPLE,PINK][j],{material:52,parameter:.075});
    }
    for(let i=0;i<3;i++){
      const u=36.76+i*1.28,v=11.34+.34*sin(i);
      figure(f,"crew-"+i,u,-6.4,v,i%2?AU:SLATE,t+i,.73);
      ball("headlight-"+i,u,-5.136,v+.16,.079,.079,.076,SUN,glow(1.52));
      box("hat-"+i,u,-5.102,v,.32,.084,.36,AU);
    }
    for(let i=0;i<3;i++){
      const a=TAU*i/3+t*.82,r=2.08;
      box("mirror-"+i,70+sin(a)*r,-10.03,38+cos(a)*r,1.98,3.46,.16,e.stage>3?MINT:CYAN,
        {material:16,yaw:-a+.2,roll:.24});
      tube("split-"+i,[70,-9.26,38],[70+sin(a)*r,-10.03,38+cos(a)*r],.089,[AU,PURPLE,CYAN][i],glow(1.06));
    }
  }
  function forestLife(f,e,t,local){
    const {tube,ball,box,tri}=f;
    const freed=e.stage>1?1:e.stage===1?(e.progress||0):0;
    for(let side of [-1,1]){
      const x=clamp(local+3+4*sin(t*.96+side),-161,161),z=side*(10.15+sin(t*.6));
      const h=2.95+sin(t*1.9+side),flap=1.8*sin(t*5.7+side);
      ball("kite-"+side,x,h,z,1.51,.39,.45,[.23,.44,.58]);
      tube("beak-"+side,[x+1.1,h,z],[x+2.8,h-.14,z],.53,SUN,{parameter:.03});
      for(const j of [-1,1]){
        tri("wing-"+side+"-"+j,[x+1,h,z],[x-1.6,h,z],[x-1.15,h+flap,z+j*3.2],MINT,{material:52});
        tri("tip-"+side+"-"+j,[x+.52,h,z],[x-1.15,h+flap,z+j*3.2],[x-.78,h+flap*.59,z+j*5.46],CYAN);
      }
    }
    if(e.active&&e.stage<2){
      for(let i=0;i<4;i++)for(let j=0;j<9;j++){
        const r=3.164+.41*cos(i),v=i%2?4.68:-4.68,u=(i<2?-11:11);
        const p=k=>[u+.46*k,1.2+r*cos(k*TAU/9)-freed*9,v+r*sin(k*TAU/9)];
        tube("vine-"+i+"-"+j,p(j),p(j+1),.34,[.161,.516,.226],{material:26});
      }
    }
    figure(f,"egg-doctor",37.32,2,37.17,MILK,t,.91);
    for(let i=0;i<3;i++){
      const x=14.84+.74*i,h=3.36+sin(t*3+i)*.32,z=37.33;
      ball("ape-"+i,x,h,z,.29,.38,.253,[.51,.26,.105],{material:38});
      ball("ape-face-"+i,x,h+.12,z-.17,.19,.176,.125,AU);
      tube("ape-arm-"+i,[x+.18,h,z],[x+.3,h+.48+.146*cos(t*4+i),z],.13,AU);
    }
  }
  // A passenger looks across the coach; the front window and the other
  // three cars hide the obstruction. Show the actual loading sill and nose
  // together, with no change of player pose, door timing or service state.
  function labArrival(){
    let ride="",age=0,token=null;
    function skip(message){
      if(token===null||message?.token!==token||message.action!==0)return false;
      token=null;age=Infinity;return true;
    }
    function view(event,vehicle,card,dt,input){
      if(vehicle?.stationId!=="lab"||!vehicle.rideId){
        ride="";token=null;
        return null;
      }
      if(ride!==vehicle.rideId){ride=vehicle.rideId;age=0;}
      else age+=Math.max(0,dt||0);
      // Never replace a dance, quiz, invasion or any scene with live buttons.
      // The passenger can look away, step out or use the in-frame 0 button.
      if(!event?.active||event.stationId!=="lab"||event.phase!=="cab"||
         card?.mode!=="preview"||card?.actionLabels?.length||card?.exitLabel||
         !["seated","driving"].includes(vehicle.phase)||Math.abs(vehicle.speed)>.001||
         input?.flags||Math.abs(input?.turnX||0)+Math.abs(input?.turnY||0)>.002)
        age=Infinity;
      if(age>=1.45){token=null;return null;}
      token=card.token;
      const s=station("lab"),d=vehicle.direction<0?-1:1;
      const at=point(s,37.25*d,3.71,1.42*d),target=point(s,47.6*d,4.16,4.68*d);
      const yaw=Math.atan2(target.x-at.x,at.z-target.z);
      const tilt=Math.atan2(target.y-at.y,Math.hypot(target.x-at.x,target.z-at.z));
      // No pan, shake or flickering light; reduced motion also freezes the
      // creature and the moving carriage details in the normal draw path.
      return [at.x,at.y,at.z,yaw,tilt,0,0,0];
    }
    return {view,skip};
  }
  function labLife(f,e,t){
    const {box,ball,tube,post}=f;
    // The silhouette pulls aside as the chorus succeeds. Its folded fluorescent
    // umbrella and two mismatched shoes deliberately read as a stage monster.
    const reveal=e.stage>1?1:e.stage===1?(e.progress||0):0;
    const nose=e.stage===0&&e.approach;
    const x=nose?0:e.stage===0?48:38+9.5*reveal,v=e.stage===0?0:16.1,h=e.stage===0?-.89:-6.4;
    const gray=[.226,.48,.37],ink=[.153,.095,.226],motion=.27*sin(t*2.2);
    if(e.active||e.stage!==0){
      // Reorient only the figure. The gallery door is attached to the wall.
      const {box,ball,tube}=nose?rideFrame(f,{q:[47.6*nose,0,4.68*nose],u:0,v:-nose},""):f;
      ball("giant-jacket",x,h+4.75+motion,v,2.2,2.7,1.31,ink,{material:13});
      ball("giant",x-.37,h+8.13+motion,v,1.53,1.72,1.49,gray,{material:36});
      box("crooked-smile",x-.25,h+7.68+motion,v-1.362,1.66,.47,.22,INK,{roll:.13});
      for(let i=0;i<6;i++)box("tooth-"+i,x-.88+i*.248,h+7.79+.07*i+motion,v-1.48,.181,.24,.27,MILK);
      for(const side of [-1,1]){
        ball("giant-eye-"+side,x-.37+side*.59,h+8.64+motion,v-1.29,.28,.31,.26,SALMON,glow(1.57));
        tube("giant-arm-"+side,[x+side*1.34,h+5.75,v],[x+side*3.23,h+4.13+side*sin(t*2),v-2.17],1.23,gray);
        ball("hand-"+side,x+side*3.23,h+4.13+side*sin(t*2),v-2.17,.82,.84,.74,gray);
        tube("giant-jeans-"+side,[x+side*.91,h+3.16,v],[x+side*1.2,h+.48,v],1.56,SLATE);
        box("shoe-"+side,x+side*1.2,h+.66,v-.51,1.6,.8,2.52,side<0?AU:INK);
        f.box("door-"+side,38+side*(.79+1.57*reveal),-4.7,13,1.59,3.43,.29,STEEL,BAR);
      }
      for(let i=0;i<8;i++){
        const a=i*1.72;
        ball("glow-spot-"+i,x+1.58*cos(a),h+4.51+1.95*sin(a)+motion,v-.93,.24,.236,.225,
          i%2?MINT:LIME,glow(.53));
      }
    }
    // A black parasol with segmented shutters opens over the control desk.
    const x0=76.7,z=38.42,radius=e.stage>3?1.09:2.93+.33*sin(t*2);
    post("parasol-shaft",x0,-.3,z,.208,4.18,INK);
    for(let i=0;i<12;i++){
      const p=j=>[x0+radius*cos(TAU*j/12+t*.48),.63,z+radius*sin(TAU*j/12+t*.48)];
      f.tri("visor-"+i,[x0,1.87,z],p(i),p(i+1),i%2?INK:[.28,.108,.138]);
      tube("visor-rim-"+i,p(i),p(i+1),.081,e.stage>3?MINT:SALMON,glow(.93));
    }
    ball("pupil",x0-.6,-.22,z-.72,.62,.54,.56,SALMON,glow(1.29));
    box("shutter",x0-.63,-.21,z-1.25,.235,.53,.25,INK);
    if(e.stage>=4){
      for(let j=0;j<6;j++)box("alarm-"+j,37+j*7,-3,9.23,.94,.24,.18,
        cos(t*3+.85*j)>.4?SALMON:INK,glow(.88));
    }
  }
  function ghostLife(f,e,t){
    const {box,ball,label}=f;
    const turn=e.stage===3?(e.progress||0)*PI:0;
    for(let j=-4;j<=4;j++)for(let k=0;k<7;k++){
      if(Math.abs(j)>1&&k!==4&&k!==5)continue;
      if(j===0&&k<3)continue;
      const flicker=sin(t*4+j*3+k*6),offset=flicker>.84?.41:0;
      box("reject-"+j+"-"+k,38+j*.69*cos(turn)+offset,2.08+k*.704,52+j*.69*sin(turn),.73,.72,.71,
        (j+k)%2?[.072,.018,.131]:PINK,{material:52,yaw:turn});
    }
    for(let j=0;j<3;j++){
      const n=Math.floor(t*.55+j);
      label("wrong-"+j,["4/4","4 0","04/","0 0","404"][n%5],-13+13*j,2.82,-8.8,.46,MINT,PI);
      const x=(-97+(t*11)%180)-j*6;
      box("spectre-"+j,x,-9.78,36,5.85,3.8,2.63,[.36,.52,.88],PANE);
      box("spectre-strip-"+j,x,-9.87,36,5.94,.21,2.75,CYAN,glow(1.33));
    }
  }
  function magmaLife(f,e,t){
    const {box,ball,tube}=f,color=e.gateOpen?MINT:SALMON;
    // The access hatch opens beside a narrow always-walkable maintenance lane.
    for(let j=0;j<5;j++){
      const off=e.gateOpen?2.16:.4;
      box("shutter-"+j,55,-6.12+j*.77,11+off,.21,.714,1.62,SLATE,BAR);
      box("hatch-led-"+j,54.84,-6.1+j*.77,11+off,.071,.065,1.31,color,glow(1.27));
    }
    for(let j=0;j<8;j++){
      const q=j*TAU/8+t;
      tube("flywheel-"+j,[44.96,-1.2,17.4],[44.96+2.6*sin(q),-1.2,17.4+2.6*cos(q)],.19,LIME);
    }
    for(let j=0;j<29;j++){
      const phase=(j*.367+t*.37)%1;
      ball("ember-"+j,16+39*sin(j*3.48)+.57*sin(t+j),-16+phase*24,24+11*cos(j*2.769),
       .054,.13+phase*.063,.044,j%2?SUN:SALMON,glow(1.44));
    }
    ball("cat",75,-5.91,11.6,.48,.27,.28,AU);
    ball("cat-head",74.67,-5.67,11.6,.25,.23,.24,AU);
    for(const side of [-1,1]){
      f.post("ear-"+side,74.67,-5.42,11.6+side*.17,.12,.28,AU,{parameter:.08});
      ball("eye-"+side,74.45,-5.67,11.6+side*.096,.038,.067,.069,INK);
    }
    tube("tail",[75.39,-5.86,11.6],[75.63,-5.34+.117*sin(t),11.6],.116,AU);
  }
  const animate={crystal:oreLife,jungle:forestLife,lab:labLife,ghost404:ghostLife,magma:magmaLife};

  function marker(b,e,t){
    const q=e?.waypoint;
    if(!q||!e.active||!themes[e.id]||e.phase==="dash"||![q.x,q.y,q.z].every(Number.isFinite))return;
    const color=themes[e.id][2];
    b.site("deep-guide","地心步行引导",q.x,q.z,"真实行走目标",()=>{
      const n=12,r=.72+.055*cos(t*3.8),h=q.y+.18+.049*sin(t*3.1);
      const p=i=>[r*cos(TAU*i/n),h,r*sin(TAU*i/n)];
      for(let i=0;i<n;i++)b.beam("ring-"+i,p(i),p(i+.81),.064,i%3===0?MILK:color,glow(1.22));
      b.cylinder("diamond",0,h+.55,0,.185,.36,.185,color,{...glow(1.23),parameter:.02,pitch:PI});
    });
  }
  function draw(b,time,camera,encounter,reducedMotion,photos){
    if(!camera)return;
    const t=reducedMotion?0:time;
    const underground=camera[1]<-14;
    if(underground)marker(b,encounter,t);
    else fountainArt(b,camera,encounter,t);
    for(const s of stations().values()){
      if(!underground&&!["kowloon","orange","wild"].includes(s.id))continue;
      if(underground&&!animate[s.id])continue;
      const dx=camera[0]-s.x,dz=camera[2]-s.z,local=dx*s.dx+dz*s.dz;
      const range=underground?248:s.id==="orange"?227:s.id==="wild"?67:110;
      if(Math.hypot(dx,dz,camera[1]-s.y)>range)continue;
      const main=encounter?.id===s.id||encounter?.stationId===s.id;
      const event=main?encounter:{stage:0,active:false};
      b.site("loop-life-"+s.id,s.name+" · 现场",s.x,s.z,"只在近景生成活动几何",()=>{
        const f=frame(b,s);
        if(!underground)streetside(f,t,local,camera,reducedMotion,photos);
        else{
          animate[s.id](f,event,t,local);
          if(excursions[s.id]&&event.phase!=="dash")mount(f,ridePosition({id:s.id},0),s.id,t,"waiting-",false);
        }
      });
    }
    if(encounter?.phase==="dash"&&encounter.active&&Object.hasOwn(excursions,encounter.id)){
      const s=station(encounter.id);
      b.site("loop-run-"+s.id,"地心急行",s.x,s.z,"实景分轨冲刺",()=>drawRide(frame(b,s),encounter,t));
    }
  }
  return Object.freeze({author,loadPhotos,savePhotos,createPhotos,replayStops,replayLandscape,vaultInterior:b=>vault(b,getLoops(),true),draw,anchor,route,access,transport,dash,fountain,labArrival});
});
