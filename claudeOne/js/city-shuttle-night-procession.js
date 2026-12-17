/* Existing audience members take real, clear paths through the same metre
 * frame as the Night Lot. A booking changes the show, not anybody's save ID.
 * The adapter substitutes by ID before drawing; never add a second crowd. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-night-lot"):root.CityShuttleNightLot,
    node?require("./city-shuttle-night-cast"):root.CityShuttleNightCast);
  if(node)module.exports=api;
  if(root)root.CityShuttleNightProcession=api;
})(typeof window!=="undefined"?window:globalThis,function(N,Cast){
  "use strict";
  const {X,Z,F,PT,NODES,BOUNDS}=N,[PINK,CYAN,GOLD,RED,INK]=N.colors;
  const {hypot,atan2,abs,sin,cos,PI}=Math,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const yRamp=u=>F+.54*clamp((15.71-u)/2.41,0,1);
  function ground(p){
    const u=p.x-X,v=p.z-Z;
    if(u>=13.3&&u<=15.71&&v>=21.25&&v<=23.95)return yRamp(u);
    if(u>8.3&&u<13.3&&v>20.3&&v<24.88)return F+.54;
    return F;
  }
  const P=(u,v,y=F)=>Object.freeze(PT(u,v,y));
  const slots=(ps,y=F)=>Object.freeze(ps.map(p=>P(...p,y)));
  // Fill the rear of each seating pocket first. Front-row watchers would
  // otherwise stand on the natural path of the last two arrivals.
  const TEA=slots([[-13.9,17.75],[-12.95,17.75],[-12,17.75],[-11.05,17.75],
    [-13.9,16.8],[-12.95,16.8],[-12,16.8],[-11.05,16.8]]);
  const CANOPY=slots([[11.38,23.77],[9.6,20.75],[10.56,20.75],[12.86,23.91],
    [11.52,20.75],[12.48,20.75],[12.24,21.77],[12.35,22.75]],F+.54);
  const SQUARE=slots([[-2.35,-9.7],[-1.4,-9.85],[-.45,-10],[.55,-10.15],
    [-2.33,-8.73],[-1.38,-8.9],[-.38,-9.05],[.61,-9.19]]);
  const LOOPS=Object.freeze([
    slots([[30.3,13.85],[34.3,18.1],[38,21.35],[42.1,23.75],[39.7,24.16],[35.45,21.35],[31.95,16.25]],F),
    slots([[31.95,16.25],[34.88,21.22],[39.7,24.16],[42.1,23.75],[39.29,22.82],[34.3,18.1],[30.3,13.85]],F)
  ]);
  const hubs=Object.freeze({
    a:P(-15.4,22),b:P(-13.65,18.7),c:P(-10.15,15.8),d:P(-12,14.1),e:P(-13.4,12.95),
    f:P(-9.15,7.6),g:P(-9.3,15.45),h:P(-7.1,15.4),i:P(1.6,8.5),j:P(-1.5,-8.5),
    k:P(4.65,-3.45),l:P(14.7,5.97),m:P(15.4,9.75),n:P(23.84,8.79),o:P(28.29,10.02),
    q:LOOPS[0][0],r:LOOPS[0].at(-1),s:P(14.55,9.15),t:P(16.21,22.6),
    u:P(15.71,22.6),v:P(13.30,22.6,yRamp(13.3)),w:P(12.57,22.65,F+.54),
    z:P(12.56,21.10,F+.54),A:P(9.62,20.79,F+.54),B:P(9.6,23.70,F+.54),
    C:P(12.79,23.86,F+.54),D:P(-2.702,10.53),E:P(6.2,10.24),G:P(28.58,10.31),H:P(15.372,18.2)
  });
  const links=["ab","bc","cd","de","cf","cg","gh","ci","ij","jk","kl","lm","mn","mo","oq","qr","ls",
    "sH","Ht","tu","uv","vw","wz","zA","AB","wC","CB","cD","Di","im","iE","Es","nG","Gq"];
  const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  const mix=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f});
  const face=(a,b)=>atan2(b.x-a.x,b.z-a.z);
  const streetPaths=[0,2,4].map(i=>{
    const lane=[...Cast.LANES[i],...Cast.LANES[i+1],Cast.LANES[i][0]].map(q=>P(...q));
    let span=0;
    const legs=lane.slice(1).map((q,i)=>{
      const a=lane[i],d=dist(a,q),previous=span;span+=d;
      return {a,q,d,previous};
    });
    return (m,lateral=0)=>{
      const distance=((m%span)+span)%span;
      const leg=legs.find(p=>p.previous+p.d>=distance)||legs.at(-1);
      const p=mix(leg.a,leg.q,clamp((distance-leg.previous)/leg.d,0,1)),yaw=face(leg.a,leg.q);
      return {...p,x:p.x+cos(yaw)*lateral,z:p.z-sin(yaw)*lateral};
    };
  });
  const routeEnds={tea:TEA,canopy:CANOPY,square:SQUARE};
  const graph=Object.freeze(links.map(e=>Object.freeze([hubs[e[0]],hubs[e[1]]])));
  const priorities={
    tea:["neon-mic-side-","neon-tea-","neon-ice-","neon-mic-"],
    canopy:["neon-club-","neon-courtyard-","neon-ring-","neon-balcony-"],
    square:["neon-dance-left-","neon-dance-wing-","neon-screen-","neon-will-call-"],
    lanes:["neon-ring-back-","neon-club-","neon-ring-"]
  };
  const guardPoints=Object.values(NODES);
  const eligible=p=>["watch","chat","line","reply","seated","passing"].includes(p.role)&&!!p.pose;
  const allowed=(p,clear,r=.29)=>p.y>=.34&&p.y<=.92&&(!clear||
    clear(p.x,p.y+.40,p.z,r)&&clear(p.x,p.y+.91,p.z,r)&&clear(p.x,p.y+1.52,p.z,.23));
  function open(a,b,clear,guards=true){
    const d=dist(a,b);
    if(abs(a.y-b.y)>.015&&abs(a.y-b.y)>d*.25+.008)return false;
    const n=Math.ceil(d/.37)||1;
    for(let i=1;i<=n;i++){
      const p=mix(a,b,i/n);
      if(guards&&guardPoints.some(q=>dist(p,q)<.83&&abs(p.y-q.y)<.3)||!allowed(p,clear))return false;
    }
    return true;
  }
  function path(start,end,clear){
    // Authored no-crossing links are validated by the original WASM. Only
    // the short links from a live reservation to/from that graph are loose.
    if(dist(start,end)<9&&open(start,end,clear))return [start,end];
    const all=Object.values(hubs),adj=new Map(all.map(q=>[q,[]]));
    for(const [a,b] of graph){adj.get(a).push(b);adj.get(b).push(a);}
    const todo=[],seen=new Map();
    const note=(p,m,prev)=>{
      if(seen.get(p)?.m<=m)return;
      const q={p,m,prev,cost:m+dist(p,end)};todo.push(q);seen.set(p,q);
    };
    for(const p of all)if(dist(start,p)<5.65&&open(start,p,clear))note(p,dist(start,p),null);
    while(todo.length){
      todo.sort((a,b)=>b.cost-a.cost);
      const q=todo.pop();
      if(seen.get(q.p)!==q)continue;
      if(dist(q.p,end)<5.3&&open(q.p,end,clear)){
        const out=[end];for(let h=q;h;h=h.prev)out.push(h.p);
        out.push(start);return out.reverse();
      }
      for(const p of adj.get(q.p))note(p,q.m+dist(q.p,p),q);
    }
    return null;
  }
  function makeTraveler(person,outward,home,kind,index,pause,gateIndex=outward.length-1){
    const points=[...outward,...home.slice(1)];
    const ii=outward.length-1;
    return {person,points,gateIndex,kind,index,pause,idx:0,holdAt:ii,arrived:false,started:false,
      p:person.pose,wait:0,age:0,start:.42+index*1.21,speed:1.21+(index%4)*.035,
      heading:person.pose.yaw,travel:0,paused:false,done:false,toward:true,detour:0};
  }
  function layBy(start,back,clear){
    const far=back.at(-2);
    for(const radius of [.83,1.06,1.28])for(const k of [-1,1]){
      const q={x:start.x+cos(start.yaw)*radius*k,y:start.y,z:start.z-sin(start.yaw)*radius*k};
      if(guardPoints.every(p=>dist(p,q)>.98)&&open(start,q,clear)){
        if(far&&open(far,q,clear))return [...back.slice(0,-1),q];
        return [...back,q];
      }
    }
    return back;
  }
  // Match the real base cast, not a second actor list. Its nearest moving
  // people get two short projections so the leading group waits or rounds
  // their shoulder before they meet. A 1.75 m grid keeps the query local.
  function ambientRoom(cast,actors){
    const taken=new Set(actors.filter(a=>!a.done&&a.started).map(a=>a.person.id)),cells=new Map();
    if(!cast||!taken.size)return null;
    const cell=1.75,bin=(a,b)=>a+"/"+b;
    for(const a of cast.people){
      if(taken.has(a.id)||!a.pose)continue;
      const p=a.pose,s=a.role==="passing"&&a.speed||0;
      const dx=s*sin(p.yaw),dz=s*cos(p.yaw);
      const path=s&&streetPaths[Number(a.id.split("-")[2])],center=path?path(a.travel):p;
      const lateral=clamp((p.x-center.x)*cos(p.yaw)-(p.z-center.z)*sin(p.yaw),-.78,.78);
      for(const t of s?[0,.18,.36,.54,.72]:[0]){
        // Look along the same original sidewalk route. Continuing the
        // current heading alone misses the next bend of an oncoming walker.
        const lead=t&&path?path(a.travel+s*t,lateral):{x:p.x+dx*t,z:p.z+dz*t};
        const q={...lead,y:p.y,moving:!!s};
        const key=bin(Math.floor(q.x/cell),Math.floor(q.z/cell)),list=cells.get(key);
        if(list)list.push(q);else cells.set(key,[q]);
      }
    }
    return (p,at)=>{
      const i=Math.floor(p.x/cell),j=Math.floor(p.z/cell);
      for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
        const room=cells.get(bin(u,v));
        if(!room)continue;
        for(const q of room)if(abs(p.y-q.y)<.68&&dist(p,q)<(q.moving?.48:.40)&&dist(p,q)<dist(at,q)-.0001)return true;
      }
      return false;
    };
  }
  const rampMouth=p=>p.x>X+12.92&&p.x<X+16.38&&p.z>Z+20.90&&p.z<Z+24.19;
  const rampOnly=p=>rampMouth(p)&&p.x>=X+13.02;
  function localBypass(at,to,clear,ground,crowded){
    if(abs(at.y-to.y)>.024||rampOnly(at))return null;
    const base=face(at,to),sample=[];
    const openLane=(a,b)=>{
      const n=Math.ceil(dist(a,b)/.145)||1;
      for(let i=1;i<=n;i++){
        const p=mix(a,b,i/n),h=ground?ground(p.x,p.z,p.y+.11,.22):p.y;
        if(!Number.isFinite(h)||abs(p.y-h)>.025||!allowed(p,clear)||crowded(p)||
          guardPoints.some(q=>dist(p,q)<.83&&abs(p.y-q.y)<.30))return false;
      }
      return true;
    };
    for(const radius of [.33,.55,.81,1.1,1.35,1.7,2.1]){
      for(let i=0;i<24;i++){
        const yaw=base+i*PI/12,q={x:at.x+sin(yaw)*radius,y:at.y,z:at.z+cos(yaw)*radius};
        if(!rampOnly(q)&&allowed(q,clear)&&!crowded(q))sample.push(q);
      }
    }
    const order=q=>dist(at,q)+dist(q,to);
    sample.sort((a,b)=>order(a)-order(b));
    const mouths=sample.filter(q=>openLane(at,q));
    for(const q of mouths)if(openLane(q,to))return [q];
    const goals=sample.filter(q=>openLane(q,to));
    for(const a of mouths)for(const b of goals)if(dist(a,b)<2.25&&openLane(a,b))return [a,b];
    return null;
  }
  function create(){
    let actors=[],prog="",age=0,lastMode="",lastStamp="",rest=0,loopIndex=0;
    const assigned=new Set();
    function bind(c,kind,count,batch=0){
      const {cast,observer,clear}=c;
      if(!cast)return 0;
      const ends=kind==="lanes"?[LOOPS[loopIndex%2][0]]:routeEnds[kind];
      let countBound=0;
      const pseudo=(pose,goal)=>dist(pose,goal)+abs(pose.y-goal.y)*3;
      const base=cast.people.filter(eligible);
      const occupied=cast.people.filter(p=>p.role==="seated"||p.role==="perform"||p.role==="vendor");
      for(let i=0;i<count;i++){
        const claimed=new Set(actors.filter(x=>x.kind===kind).map(x=>x.points[x.holdAt]));
        const options=ends.filter(p=>!claimed.has(p)||kind==="lanes");
        const goal=options[0];
        if(!goal)break;
        const source=[...base].filter(p=>!assigned.has(p.id)&&pseudo(p.pose,goal)<32&&pseudo(p.pose,goal)>1.48&&
          (!observer||dist(p.pose,observer)>.8)&&(p.role!=="seated"||allowed(p.pose,clear)))
          .sort((a,b)=>{
            const rank=p=>{
              const n=priorities[kind].findIndex(prefix=>p.id.startsWith(prefix));
              return p.role==="seated"?13:p.role==="passing"?19:n<0?7:n;
            };
            return rank(a)*2.8+abs(pseudo(a.pose,goal)-7.7)-rank(b)*2.8-abs(pseudo(b.pose,goal)-7.7);
          });
        const safe=p=>!occupied.some(v=>dist(v.pose,p)<.57&&abs(v.pose.y-p.y)<.58);
        if(!safe(goal))continue;
        for(const person of source){
          const start=Object.freeze({...person.pose});let go=path(start,goal,clear);
          if(!go)continue;
          if(kind==="lanes"){
            const orbit=LOOPS[loopIndex%2];
            const gateIndex=go.length-1;
            go=[...go,...orbit.slice(1)];
            const back=path(go.at(-1),start,clear)||[...orbit].reverse().concat(go.slice(0,-orbit.length).reverse());
            actors.push(makeTraveler(person,go,back,kind,batch+i,0,gateIndex));
          }else{
            actors.push(makeTraveler(person,go,[...go].reverse(),kind,batch+i,kind==="square"?9.8:12.5));
          }
          assigned.add(person.id);
          countBound++;break;
        }
      }
      return countBound;
    }
    function stop(){
      for(const a of actors)if(!a.done&&a.toward){
        if(!a.started){a.done=true;continue;}
        // Do not snap onto the reverse half of the curve: close the actual
        // partial leg at the current pose, then walk its traversed waypoints.
        a.points=[a.p,...a.points.slice(0,a.idx+1).reverse()];
        a.idx=0;a.holdAt=-1;a.start=a.age;a.pause=0;a.toward=false;
      }
    }
    const moving=a=>a.started&&!a.done&&a.age>a.start&&!a.paused&&a.idx+1<a.points.length;
    const overlap=(a,b,d)=>abs(a.y-b.y)<.68&&dist(a,b)<d;
    function advance(a,dt,c){
      if(a.done||a.justStarted)return;
      a.age+=dt;a.paused=false;
      if(a.age<=a.start){a.paused=true;return;}
      if(!a.started){
        const original=c.cast?.people.find(p=>p.id===a.person.id);
        if(!original){a.paused=true;return;}
        const start=original.pose;
        if(dist(a.p,start)>.055){
          const approach=path(start,a.points[a.gateIndex],c.clear);
          if(!approach){a.paused=true;return;}
          const outward=[...approach,...a.points.slice(a.gateIndex+1,a.holdAt+1)];
          let back=a.kind==="lanes"?path(outward.at(-1),start,c.clear)||[...outward].reverse():[...outward].reverse();
          if(original.role==="passing")back=layBy(start,back,c.clear);
          a.points=[...outward,...back.slice(1)];a.gateIndex=approach.length-1;a.holdAt=outward.length-1;
        }
        // Do not freeze someone on a walking spine awaiting their numbered
        // call. Catch the live original pose, not the earlier assignment.
        a.person=original;a.p=start;a.heading=start.yaw;a.started=true;a.justStarted=true;a.paused=true;
        return;
      }
      if(a.idx===a.holdAt){
        const needsRamp=b=>b.kind==="canopy"&&b.person.pose.y<F+.18;
        const gap=needsRamp(a)&&!a.returning&&actors.some(b=>b!==a&&needsRamp(b)&&!b.done&&
          (b.returning&&!b.rampReleased&&b.idx<b.holdAt+5||
            !b.returning&&b.idx===b.holdAt&&dist(b.p,hubs.w)<dist(a.p,hubs.w)-.007));
        const flockComing=a.kind!=="lanes"&&actors.some(o=>o.kind===a.kind&&!o.done&&o.toward);
        if(a.wait<a.pause||flockComing&&a.wait<35||gap){
          a.paused=true;a.wait+=dt;return;
        }
        a.returning=true;
      }
      if(a.idx+1<a.points.length){
        const at=a.p,q=a.points[a.idx+1],length=dist(at,q),join=a.points[a.idx+2],
          nextIsSeat=a.kind!=="lanes"&&a.idx+1===a.holdAt;
        const leaveBend=!nextIsSeat&&join&&length<.61&&[at,q,join].every(p=>!rampMouth(p))&&
          abs(q.y-at.y)<.018&&abs(join.y-q.y)<.018&&open(at,join,c.clear);
        if(length<.044||leaveBend){
          a.idx++;
          if(a.idx===a.holdAt){a.arrived=true;a.toward=false;}
          return;
        }
        const step=a.speed*dt,f=Math.min(1,step/length),n=mix(at,q,f),player=c.observer;
        const blocks=(p,d)=>c.ambient?.(p,at)||player&&overlap(p,player,d+.15)&&dist(p,player)<dist(at,player)-.0004||
          actors.some(o=>o!==a&&o.started&&!o.done&&overlap(o.p,p,d)&&dist(o.p,p)<dist(o.p,at)-.0011);
        const onFloor=p=>{
          const y=c.ground?c.ground(p.x,p.z,p.y+.11,.22):ground(p);
          if(!Number.isFinite(y))return false;
          if(abs(y-at.y)>.028)return false;
          p.y=y;
          return allowed(p,c.clear)&&guardPoints.every(q=>!overlap(p,q,.82)||dist(p,q)>dist(at,q)+.0001);
        };
        let next=n;
        if(blocks(n,.54)||!onFloor(n)){
          let found=null;
          // Turn within a walking step when yielding. Never move sideways
          // by a fixed position offset or step off a raised edge.
          const deck=p=>p.x>X+8.60&&p.x<X+13.012&&p.z>Z+20.58&&p.z<Z+24.52;
          if(!rampMouth(at)&&abs(q.y-at.y)<.022&&(abs(q.y-F)<.018||abs(q.y-F-.54)<.018&&deck(at))){
            const yaw=face(at,q),side=a.detour||((a.index%2)===0?1:-1);
            for(const tilt of [side*.88,-side*.88,side*1.45,-side*1.45,side*1.92,-side*1.92]){
              const p={x:at.x+sin(yaw+tilt)*step,y:at.y,z:at.z+cos(yaw+tilt)*step};
              if(!blocks(p,.49)&&onFloor(p)&&(p.y<F+.25||deck(p))){found=p;a.detour=Math.sign(tilt);break;}
            }
          }
          if(!found){
            a.stalled=(a.stalled||0)+dt;
            if(a.stalled>.48&&a.age-(a.lastDetour||0)>1.05&&!a.toward){
              a.lastDetour=a.age;
              const aside=localBypass(at,q,c.clear,c.ground,p=>blocks(p,.48));
              if(aside){
                a.points.splice(a.idx+1,0,...aside);
                if(a.idx<a.holdAt)a.holdAt+=aside.length;
              }
            }
            a.paused=true;return;
          }
          next=found;
        }else a.detour=0;
        a.stalled=0;a.heading=face(at,next);a.travel+=dist(at,next);a.p=next;
        if(a.returning&&a.kind==="canopy"&&next.y<=F+.034&&next.x>=X+15.92&&abs(next.z-Z-22.6)<.84)a.rampReleased=true;
      }
      if(a.idx+1>=a.points.length){
        const now=c.cast?.people.find(q=>q.id===a.person.id);
        // If the base actor is circulating, catch its nearest fresh pose
        // within a local clear final merge rather than popping on release.
        if(now&&dist(a.p,now.pose)>.27){
          if(a.person.role==="passing"){
            const q={x:now.pose.x+sin(now.pose.yaw)*now.speed*.28,y:now.pose.y,z:now.pose.z+cos(now.pose.yaw)*now.speed*.28};
            if(dist(a.p,now.pose)<1.35&&open(a.p,q,c.clear,false))a.points.push(q);
            else a.paused=true;
            return;
          }
          if(dist(a.p,now.pose)<4&&open(a.p,now.pose,c.clear,false))a.points.push(now.pose);
          else{a.paused=true;return;}
        }else a.done=true;
      }
    }
    function arrange(c){
      const w=c.world||{},p=c.program||{},flow=w.flow;
      const liveFlow=flow&&flow.state!=="cancelled"&&p.service;
      const audience=c.cast?.people||[];
      if(!p.service){stop();lastStamp="";return;}
      if(liveFlow){
        const uid="flow/"+flow.id;
        if(uid!==prog){
          if(actors.some(a=>!a.done)){
            if(!actors.some(a=>a.kind==="tea"||a.kind==="canopy"))stop();
            return;
          }
          assigned.clear();prog=uid;lastMode="flow";age=0;
        }
        for(const [i,g] of flow.groups.entries()){
          if(!routeEnds[g.to])continue;
          const have=actors.filter(a=>a.kind===g.to).length;
          if(have<g.count&&Math.floor(age*4)%4===0)bind(c,g.to,g.count-have,have+i*.38);
        }
        return;
      }
      if(flow?.state==="cancelled"&&lastMode==="flow"){stop();lastMode="";return;}
      // An invitation is only an option in the street. Only an act the
      // player actually joined owns the speakers and the visual foreground.
      if(!w.show||w.stage!==8||w.focus||audience.length<8||actors.some(a=>!a.done))return;
      if(!["opening","peak","last-call"].includes(p.phase)||rest>0)return;
      const stamp=(w.nightOrdinal||0)+"/"+w.show+"/"+p.phase;
      if(stamp===lastStamp)return;
      lastStamp=stamp;prog=stamp;lastMode=w.show;age=0;assigned.clear();
      loopIndex=(w.nightOrdinal||0)+(p.phase==="last-call"?1:0);
      const n=bind(c,w.show,w.show==="square"?8:6);
      if(n)rest=34;
    }
    function draw(b,audio,c,view){
      const w=c.world||{},p=c.program||{},ear={x:c.eye?.[0],y:c.eye?.[1],z:c.eye?.[2]};
      if(!p.service)return;
      const active=actors.filter(a=>a.started&&!a.done&&a.age>=a.start),a0=active.find(a=>moving(a));
      if(!w.show&&!active.length)return;
      const clock=c.reduced?0:age,lit={material:6,emission:2.65,solid:false},ink={material:21,solid:false};
      const route=w.focus?"":w.show||"";
      if(route){
        const pattern=route==="square"?["00111100","01100110","11011011","11011011","01100110","00111100"]:
          ["00001000","00001100","11111110","11111110","00001100","00001000"];
        b.site("neon-procession-display","两点档 · 返场灯牌",X,Z,"",()=>{
          const f=N.frame(b,"show",0,0);
          f.box("backer",-2.454,6.305,-17.35,10.19,.53,.17,INK,ink);
          for(const dx of [-4.51,4.51])f.box("mount-"+dx,-2.454+dx,6.54,-17.41,.108,.33,.16,INK,ink);
          for(let i=0;i<3;i++)for(const [j,row] of pattern.entries())for(const [k,on] of [...row].entries()){
            if(on==="0")continue;
            const hue=route==="square"?(i%2?PINK:GOLD):[CYAN,GOLD,CYAN][i];
            f.box("matrix-"+i+"-"+j+"-"+k,-6.72+i*3.42+k*.243,6.49-j*.073,-17.254,.205,.053,.026,hue,
              {...lit,emission:lit.emission*(.78+.22*sin(clock*2.4+i*.8+k*.17))});
          }
        });
      }
      if(active.length){
        b.site("neon-procession-guide","正在跟随的地面引导灯",X,Z,"",()=>{
          const f=N.frame(b,"route",0,0);
          for(const a of active.filter(x=>moving(x)&&x.index<1.4)){
            const next=a.points[a.idx+1],p0=a.points[a.idx];
            if(!next||abs(next.y-p0.y)>.03||a.toward===false)continue;
            const d=dist(a.p,next);
            for(let i=1;i<=Math.min(5,Math.floor(d/.74));i++){
              const q=mix(a.p,next,i*.74/d),hue=a.kind==="canopy"?CYAN:a.kind==="tea"?GOLD:PINK;
              if(guardPoints.some(p=>dist(p,q)<1.08))continue;
              const spread=.46,heading=face(a.p,next);
              for(const k of [-1,1])f.box("path-"+a.person.id+"-"+i+"-"+k,q.x-X+cos(heading)*spread*k,
                q.y-F+.008,q.z-Z-sin(heading)*spread*k,.23,.018,.075,hue,{...lit,emission:1.7});
            }
          }
        });
      }
      if(!audio||!a0&&!route)return;
      const source=route==="lanes"?active.find(a=>a.kind==="lanes")?.p:
        route==="square"?P(-2.15,-12.6):a0?.p;
      if(!source)return;
      const pos={...source,y:source.y+1.35},radius=route==="square"?37:22;
      if(!Number.isFinite(ear.x)||hypot(pos.x-ear.x,pos.y-ear.y,pos.z-ear.z)>radius)return;
      const obscured=c.reach&&!c.reach(ear,pos),gain=obscured?.25:.56;
      if(!route){
        if(a0&&["tea","canopy"].includes(a0.kind))audio.push({id:"neon-route-steps",kind:"footsteps",...pos,
          radius:13,gain:.20,muffle:obscured?.9:0,offset:clock});
      }
      else{
        audio.push({id:"neon-procession-coda",kind:route==="square"?"neon-outro":"neon-chorus",...pos,radius,gain,muffle:obscured?.9:0,offset:clock});
        if(w.singer==="guest")audio.push({id:"neon-procession-guest",kind:w.mix==="rain"?"neon-eaves":"neon-tea",...pos,
          x:pos.x+.62,radius:radius-5,gain:gain*.68,muffle:obscured?.9:0,offset:clock+.45});
      }
    }
    function update(c){
      const dt=Number.isFinite(c.dt)?clamp(c.dt,0,.25):0;
      age+=dt;rest=Math.max(0,rest-dt);
      if(dt>0)arrange(c);
      if(actors.length&&dt>0)c={...c,ambient:ambientRoom(c.cast,actors)};
      for(const a of actors)a.justStarted=false;
      for(let left=dt;left>1e-7;){
        const step=Math.min(left,1/30);left-=step;
        for(const a of actors)advance(a,step,c);
      }
      const borrowed=actors.filter(a=>a.started&&!a.done),actorIds=new Set(borrowed.map(a=>a.person.id));
      const people=borrowed.map(a=>{
        const walk=moving(a),p=a.person,at=a.p;
        const target=a.kind==="tea"?NODES.tea:a.kind==="canopy"?NODES.balcony:NODES.screen;
        return {...p,role:walk?"passing":a.idx===a.holdAt?"watch":p.role,place:a.kind,
          pose:{...at,yaw:walk?a.heading:a.idx===a.holdAt?face(at,target):a.heading,handTargets:undefined,lookYaw:undefined},
          mode:walk?"walk":a.idx===a.holdAt||p.role==="passing"?"wait":p.mode,speed:walk?a.speed:0,travel:a.travel};
      });
      if(actors.length&&actors.every(a=>a.done)&&!(c.world?.flow&&c.program.service)){actors=[];assigned.clear();}
      const view={people,replaceIds:actorIds,mode:lastMode,stamp:prog,
        cast:people.length,travelling:borrowed.filter(moving).length,outside:borrowed.filter(a=>a.p.x>BOUNDS[2]).length,
        arrived:actors.filter(a=>a.arrived).length};
      return {...view,draw:(b,audio)=>draw(b,audio,c,view)};
    }
    return Object.freeze({update});
  }
  return Object.freeze({create,graph,hubs,TEA,CANOPY,SQUARE,LOOPS,open,allowed,path});
});
