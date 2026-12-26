/* A folded street guide and a north-up radar read the same live world index.
   Coordinates here are metres. Only the render pass converts to canvas pixels. */
(function(host,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(host,node?require("./city-shuttle-districts.js"):host.CityShuttleDistricts);
  if(node)module.exports=api;else host.CityShuttleAtlas=api;
})(typeof window!=="undefined"?window:globalThis,function(host,Districts){
  "use strict";
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  const metre=n=>n>=1000?(n/1000).toFixed(n<10000?2:1)+" 公里":Math.round(n)+" 米";
  const screen=(v,p)=>[(p.x-v.x)*v.scale+v.width/2,(p.z-v.z)*v.scale+v.height/2];
  const point=(v,x,y)=>({x:v.x+(x-v.width/2)/v.scale,z:v.z+(y-v.height/2)/v.scale});
  const KINDS=Object.freeze({
    danger:["警报","#eb4e47"],duel:["挑战","#8852b5"],event:["现场","#008782"],
    job:["委托","#e78112"],collectible:["失物","#7163da"],sight:["景点","#dc526e"],spawn:["入口","#2176aa"],metro:["轨交","#ad2253"]
  });
  const fields=["id","name","kind","x","y","z","detail","radius","expiresAt"];
  const rank=Object.keys(KINDS);
  class WorldMetadataRegistry {
    constructor(){
      this.sources=new Map();this.paths=new Map();this.time=0;this.revision=0;
      this.roadRevision=0;this.expiration=Infinity;this.cached=null;this.graphs=new Map();
    }
    setMarkers(source,points){
      const previous=this.sources.get(source)||new Map(),next=new Map();
      let changed=false;
      for(const row of points||[]){
        if(!valid(row)||row.id==null||!Object.hasOwn(KINDS,row.kind)||Number.isFinite(row.expiresAt)&&row.expiresAt<=this.time)continue;
        const id=String(row.id),old=previous.get(id);
        if(old&&fields.every(field=>old[field]===row[field]))next.set(id,old);
        else{
          next.set(id,{...row,source,key:source+":"+id});
          changed=true;
        }
        if(Number.isFinite(row.expiresAt))this.expiration=Math.min(this.expiration,row.expiresAt);
      }
      if(!changed&&next.size===previous.size)return false;
      if(next.size)this.sources.set(source,next);else this.sources.delete(source);
      this.revision++;this.cached=null;return true;
    }
    tick(time){
      this.time=Number.isFinite(time)?time:this.time;
      if(this.time<this.expiration)return;
      this.expiration=Infinity;
      for(const [source,entries] of this.sources)this.setMarkers(source,entries.values());
    }
    get points(){
      if(!this.cached)this.cached=Array.from(this.sources.values()).flatMap(rows=>Array.from(rows.values()))
        .sort((a,b)=>rank.indexOf(a.kind)-rank.indexOf(b.kind));
      return this.cached;
    }
    setRoads(source,roads){
      if(roads?.length)this.paths.set(source,roads);else this.paths.delete(source);
      this.graphs.clear();this.roadRevision++;this.revision++;
    }
    graph(mode){
      if(!this.graphs.has(mode))this.graphs.set(mode,new RoadGraph(Array.from(this.paths.values()).flat(),mode));
      return this.graphs.get(mode);
    }
    setBuildings(footprint){
      this.buildings=footprint;this.revision++;
    }
  }
  // Small binary heap: never sort a whole open set at an intersection.
  class Heap {
    constructor(){this.a=[];}
    push(node,key){
      const a=this.a,item={node,key};let i=a.length;
      while(i>0){const p=(i-1)>>1;if(a[p].key<=key)break;a[i]=a[p];i=p;}
      a[i]=item;
    }
    pop(){
      const a=this.a,top=a[0],last=a.pop();
      if(a.length){
        let i=0;
        while(2*i+1<a.length){
          const j=2*i+1,k=j+1<a.length&&a[j+1].key<a[j].key?j+1:j;
          if(a[k].key>=last.key)break;
          a[i]=a[k];i=k;
        }
        a[i]=last;
      }
      return top;
    }
  }
  const xyz=p=>Array.isArray(p)?{x:p[0],y:p[1]||0,z:p[2]}:{...p,y:p?.y||0};
  function project(s,t){
    return {x:s.a.x+t*s.dx,z:s.a.z+t*s.dz,y:s.a.y+t*s.dy};
  }
  function perpendicular(s,p){
    return clamp(((p.x-s.a.x)*s.dx+(p.z-s.a.z)*s.dz)/s.mag,0,1);
  }
  function meet(s,t,other,u,slack){
    const a=project(s,t),b=project(other,u);
    // A crossing in plan is not a junction if one road is on a viaduct.
    if(Math.abs(a.y-b.y)>1.3||distance(a,b)>slack+.001)return false;
    s.cuts.push(t);other.cuts.push(u);
    if(slack||Math.abs(a.y-b.y)>.000001)s.links.push([t,other,u]);
    return true;
  }
  function splitPair(s,o){
    const gap=Math.min(17,((s.road.width||2)+(o.road.width||2))*.5+.75);
    if(s.right+gap<o.left||o.right+gap<s.left||s.bottom+gap<o.top||o.bottom+gap<s.top)return;
    const cross=s.dx*o.dz-s.dz*o.dx;
    if(Math.abs(cross)>.00001){
      const x=o.a.x-s.a.x,z=o.a.z-s.a.z;
      const t=(x*o.dz-z*o.dx)/cross,u=(x*s.dz-z*s.dx)/cross;
      if(t>=0&&t<=1&&u>=0&&u<=1){meet(s,t,o,u,0);return;}
    }
    // Meet the edge of a street at T junctions. Never jump between parallel alleys.
    const parallel=Math.abs(cross)<.3*Math.sqrt(s.mag*o.mag);
    for(const [a,b] of [[s,o],[o,s]]){
      for(const t of [0,1]){
        if(t?!a.end:!a.start)continue;
        const u=perpendicular(b,t?a.b:a.a);
        const p=t?a.b:a.a;
        if(Math.abs(p.x-b.a.x-u*b.dx)>gap||Math.abs(p.z-b.a.z-u*b.dz)>gap)continue;
        meet(a,t,b,u,parallel?.12:gap);
      }
    }
  }
  class RoadGraph {
    constructor(roads,mode="foot"){
      this.nodes=[];this.edges=[];this.index=new Map();
      const scanned=new Map(),junctions=new Map(),all=[];
      const permits=mode==="drive"?["arterial","street","bridge","ramp","express"]:["arterial","street","bridge","lane","walk"];
      for(const road of roads){
        if(!permits.includes(road.type)||!road.points?.length)continue;
        const ps=road.points.map(xyz);if(road.closed)ps.push(ps[0]);
        for(let i=1;i<ps.length;i++){
          const a=ps[i-1],b=ps[i];if(!valid(a)||!valid(b))continue;
          const dx=b.x-a.x,dz=b.z-a.z,mag=dx*dx+dz*dz;if(mag<.0001)continue;
          const s={a,b,dx,dz,dy:(b.y||0)-(a.y||0),mag,road,start:i===1,end:i===ps.length-1,cuts:[0,1],links:[]};
          s.left=Math.min(a.x,b.x);s.right=Math.max(a.x,b.x);
          s.top=Math.min(a.z,b.z);s.bottom=Math.max(a.z,b.z);
          this.visit(a,b,9,key=>{
            let cell=scanned.get(key);if(!cell){cell=[];scanned.set(key,cell);}
            for(const other of cell)if(other.road!==road&&other.last!==s){other.last=s;splitPair(s,other);}
            cell.push(s);
          });
          all.push(s);
        }
      }
      const node=p=>{
        const key=[Math.round(p.x*100),Math.round(p.z*100),Math.round((p.y||0)*100)].join("/");
        if(!junctions.has(key)){
          const v={...p,id:this.nodes.length,links:[]};
          junctions.set(key,v);this.nodes.push(v);
        }
        return junctions.get(key);
      };
      const connect=(a,b,road)=>{
        if(a===b)return;
        const length=distance(a,b);
        const edge={a,b,dx:b.x-a.x,dz:b.z-a.z,dy:b.y-a.y,mag:length*length,road,length};
        a.links.push([b,edge]);b.links.push([a,edge]);
        if(!road||length<.001)return;
        this.edges.push(edge);
        this.visit(a,b,0,key=>{
          let cell=this.index.get(key);if(!cell){cell=[];this.index.set(key,cell);}cell.push(edge);
        });
      };
      for(const s of all){
        s.cuts.sort((a,b)=>a-b);
        let from=node(s.a);
        for(const t of s.cuts){
          const to=node(project(s,t));
          if(from!==to)connect(from,to,s.road);
          from=to;
        }
        for(const [t,o,u] of s.links)connect(node(project(s,t)),node(project(o,u)),null);
      }
      for(const v of this.nodes){
        if(v.component!=null)continue;
        v.component=v.id;const stack=[v];
        while(stack.length){
          for(const [dest] of stack.pop().links)if(dest.component==null){dest.component=v.id;stack.push(dest);}
        }
      }
    }
    visit(a,b,padding,callback){
      for(let i=Math.floor((Math.min(a.x,b.x)-padding)/96);i<=Math.floor((Math.max(a.x,b.x)+padding)/96);i++){
        for(let j=Math.floor((Math.min(a.z,b.z)-padding)/96);j<=Math.floor((Math.max(a.z,b.z)+padding)/96);j++)callback(i+","+j);
      }
    }
    nearby(p){
      const choices=new Map(),seen=new Set();
      this.visit(p,p,135,key=>{
        for(const e of this.index.get(key)||[]){
          if(seen.has(e))continue;seen.add(e);
          const t=perpendicular(e,p),pin=project(e,t),d=distance(pin,p);
          if(d>135||Number.isFinite(p.y)&&Math.abs(p.y-pin.y)>5)continue;
          const old=choices.get(e.a.component);
          if(!old||old.d>d)choices.set(e.a.component,{e,pin,d,t});
        }
      });
      return choices;
    }
    route(origin,target){
      const from=this.nearby(origin),to=this.nearby(target);
      let start,end,best=Infinity;
      for(const [id,a] of from){
        const b=to.get(id);if(!b||a.d+b.d>=best)continue;
        start=a;end=b;best=a.d+b.d;
      }
      if(!start||best>Math.max(24,1.4*distance(origin,target)))return null;
      if(start.e===end.e)return packageRoute(origin,target,[start.pin,end.pin],[start.e.road]);
      const opened=new Heap(),cost=new Map(),prev=new Map(),done=new Set();
      const relax=(next,g,source,road)=>{
        if(g>=(cost.get(next)??Infinity))return;
        cost.set(next,g);prev.set(next,[source,road]);
        opened.push(next,g+distance(next,end.pin));
      };
      for(const n of [start.e.a,start.e.b])relax(n,distance(n,start.pin),null,start.e.road);
      while(opened.a.length){
        const current=opened.pop().node;if(done.has(current))continue;done.add(current);
        if(current===end.e.a||current===end.e.b){
          const path=[end.pin],roads=[end.e.road];
          let step=current;
          while(step){
            path.push(step);
            const [source,road]=prev.get(step);
            roads.push(road);step=source;
          }
          path.push(start.pin);
          return packageRoute(origin,target,path.reverse(),roads.reverse());
        }
        for(const [next,e] of current.links)if(!done.has(next))relax(next,cost.get(current)+e.length,current,e.road);
      }
      return null;
    }
  }
  function packageRoute(origin,target,path,roads){
    const points=[path[0]];let length=0,first="",turn=null;
    for(let i=1;i<path.length;i++){
      const a=points[points.length-1],b=path[i],d=distance(a,b);
      if(d<.02)continue;
      const road=roads[i-1];
      if(!first&&road)first=road.name||(road.type==="lane"?"街巷":road.type==="walk"?"步道":"沿路");
      if(points.length>1&&!turn){
        const c=points[points.length-2],ux=a.x-c.x,uz=a.z-c.z,vx=b.x-a.x,vz=b.z-a.z;
        const angle=Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz);
        if(Math.abs(angle)>.65)turn={at:length,side:Math.abs(angle)>2.6?"掉头":angle>0?"右转":"左转",next:road?.name||""};
      }
      points.push(b);length+=d;
    }
    const approach=distance(origin,points[0]),last=distance(target,points[points.length-1]);
    return {points:points.map(({x,z})=>({x,z})),first,turn,approach,last,length,lengthTotal:length+approach+last};
  }
  // These are annotations on stable landmark IDs, never a second coordinate database.
  const REVIEWS={
    "landmark-canton":"登塔前在江边合了张影。看完照片，塔没胖，是我站得太近。",
    "landmark-shanghai":"在云上俯视全城，发现楼下排队的同事还没进门。",
    "landmark-jinmao":"电梯上的数字跳得比我的存款快多了。",
    "landmark-swfc":"像开瓶器。保安说不能带啤酒上去验证。",
    "landmark-pearl":"三个球都拍到了，合照里倒是少了两个朋友。",
    "landmark-pingan":"灯光秀很准时，楼里加班的人也很准时。",
    "landmark-china-zun":"仰头找楼顶，顺便治好了低头看手机的毛病。脖子另算。",
    "landmark-cctv":"地图上看着一步就能到。走完一圈，裤腿这比喻很贴切。",
    "landmark-raffles":"站在下面那一刻，我终于知道谁把天桥修到天上了。",
    "landmark-opera":"坐在台阶上吃了份肠粉，听了一整场高跟鞋独奏。",
    "tide-cape-beacon":"灯塔很亮。前任说要在这儿等我，大概也是为了看清我走远。",
    "east-port-helipad":"沿江看风景的好地方。白衬衫最好别迎着风吃粉。",
    "west-bay-helipad":"看完起飞才发现，刚吹走的不是海鸥，是我的帽子。",
    "riverwalk-cycle":"借车两分钟，和同行的人商量往哪骑半小时。",
    "loom-workshop-cycle":"师傅说车没问题。接着他把车座给我调低了两格。",
    "flower-west-bus-stop-repair-lane":"等 17 路时补了条裤子。车还没到，老板问另一条要不要也补。",
    "flower-west-bus-stop-stone-quay":"上错方向也有好处，终于看清了对面站牌。",
    "shallow-bay-pavilion":"露台朝海，账单朝我。",
    "shallow-bay-play":"有生以来第一次打出这么远。风力：八成。本人：两成。",
    "shallow-bay-second-tee":"一颗白球进了芦苇。找回来四颗，没有一颗是我的。",
    "shallow-bay-putt":"练了三十杆，进洞两次。一次是球，一次是鞋跟。",
    "short-crossing-south-helm":"风景都在右舷，阿叔偏说他年轻时都在左舷。",
    "short-crossing-north-helm":"过江七分钟，听人聊了六分钟房价。最后一分钟在叹气。",
    "water-bus-flower-helm":"船长说别挤，江景房人人都有。确实，限时十分钟。",
    "water-bus-raffles-helm":"在船上给岸边拍照。靠岸后，所有人回头给船拍照。",
    "icey-stone-pot-fish":"蓝箭头往左，我偏向右。鱼还没开锅，旁白已经开了。",
    "icey-cut-lanes-repair-room":"没修好我丢的那一帧，倒是找回了去年落下的伞。",
    "icey-service-lanes-arcade":"伞骨能修，临走时答应老板下次再来的承诺也算。",
    "icey-arrow-market-counter":"买了两支打折箭头，一支指来路，一支指退款处。",
    "icey-portrait-booth-stand":"相片里我闭着眼。老板说下一张会睁开，让我先回去等。",
    "flower-goose-crossing":"斑马线归鹅管。那只脖子最长的兼任交警。",
    "banyan-rain-alley-weather":"雨点敲在铁檐上很好听，尤其是隔壁阿伯开始打拍子以后。",
    "park-snow-play":"穿白色来拍雪景，回家翻相册只看见两排牙。",
    "loom-lane-cooling":"一张竹凳，半个西瓜。风扇一摇头，全巷人一起叹气。",
    "river-aurora-lookout":"看完天光一回头，栏杆上十几只手机还在拍延时。",
    "aurora-river-layby":"临停位视野好极了。前车也是这么想的，至今没走。",
    "meteor-port-workshop":"师傅分得清天上掉的和屋里焊的。我分不清，离远点。",
    "meteor-science-road":"陨石没带走，绕行通知倒是领了三份。",
    "meteor-camphor-clearing":"林子里很安静，直到所有人一起问刚才那声是什么。",
    "tsunami-watch-cape":"平日看潮，警报一响就往高处走。不要替潮水拍特写。",
    "tsunami-underground-entry":"门口自拍的人不多，可算有个不排队的入口。",
    "tsunami-high-refuge":"爬完这段坡，腿比我更早同意今天就到这儿。",
    "volcano-north-trail":"黑石子带不走。倒鞋的时候才知道，它自己会跟来。",
    "volcano-north-lookout":"地震台的杯子在抖。值班员说先松开端杯子的手。",
    "hail-market":"老板收起了碎冰机，说今天看天吃饭。",
    "tornado-port-shelter":"墙上的风级图没更新，门外的晾衣绳更新得挺快。",
    "tornado-port-entry":"牌子上写着轻推。我照做了，门从另一边推了回来。",
    "lightning-lantern-street":"灯刚亮，街坊就开始赌这回能亮多久。",
    "lightning-signal-cabin":"雨棚底下挤了六个人，五把伞。不知道谁才是借宿的。",
    "nancang-market-routine":"阿姨称完菜抹了个零，塞了两根葱。回头客就是这么来的。",
    "silver-terraces-cafe-daily":"服务员问我喝什么。我看了眼菜单，决定喝江风。",
    "east-port-night-sorting":"工人闭着眼也认得箱号。我睁着眼站错了三个门。",
    "silver-shift-lane-back-window":"窗台上只有两张凳子。我端着碗吃完，老板才说里边有座。",
    "silver-shift-lane-street-entry":"往里走，最香那扇窗不是餐厅正门。",
    "civic-swarm-gate-assembly":"集合点的喇叭很响。站远了听不清，站近了谁也听不清。",
    "west-701-yard-approach":"厂门口卖的薄荷糖很管用。问我为什么要带两盒？进去就懂。",
    "qing-cape-villa-court":"院子比我家小区大。门铃倒是和我家的一个调。",
    "shikan-irrigation-gate":"两家人争了半天先浇哪块田。水没等他们，自己先走了。",
    "shikan-irrigation-rice":"秧苗排得比我们班毕业照还齐，田埂比照片里窄得多。",
    "shikan-irrigation-vegetables":"刚夸这菜长得精神，阿婆就叫我把水闸看好。"
  };
  function review(p){
    return p.detail||REVIEWS[p.id]||(p.kind==="sight"?"「"+p.name+"」拍完了。现在谁还记得我们把车停哪了？":"");
  }
  function liveMarkers(frame,api=host){
    const marks=[],add=(id,pos,name,kind,detail,radius)=>{
      if(valid(pos))marks.push({id,x:pos.x,z:pos.z,y:pos.y,name,kind,detail,radius});
    };
    const current=incident=>incident&&!(["idle","clear","complete","resolved","done"].includes(incident.phase));
    if(frame.golf?.marker)add("golf",frame.golf.marker,frame.golf.marker.name||"下一个球洞","job",frame.golf.guide);
    for(const ev of frame.events||[]){
      if(!current(ev))continue;
      if(ev.id===api.CityShuttleWildlife?.EVENT_ID&&ev.id)add("escape",ev,api.CityShuttleWildlife.LABELS?.[ev.phase]||"动物园现场","event");
      else if(ev.kind==="street-life"&&ev.label)add("street."+ev.id,ev,ev.label,"event",ev.detail);
    }
    const fire=frame.events?.[0],fireApi=api.CityShuttleEvents;
    if(current(fire)&&fireApi?.TARGET&&fire?.phase&&fireApi.LABELS?.[fire.phase])
      add("fire",fireApi.TARGET,fireApi.LABELS[fire.phase],"danger",fire.detail,fire.radius||28);
    const meteor=api.CityShuttleMeteorSites?.SITES?.find(s=>s.id===frame.meteor?.id);
    const dangers=[
      ["meteor",meteor,"陨石落区",meteor?.radius],
      ["tornado",frame.tornado?.center,"龙卷风",frame.tornado?.radius||42],
      ["volcano",api.CityShuttleVolcanoSites?.SITE?.vent,"火山口",125],
      ["tsunami",api.CityShuttleTsunamiSites?.SITE,"沿岸警报",78],
      ["lightning",api.CityShuttleLightningSites?.SITE,"落雷警报",34],
      ["swarm",api.CityShuttleSwarmSites?.SITE,"蜂群警报",46]
    ];
    for(const [id,pos,title,radius] of dangers){
      const item=frame[id];if(!current(item))continue;
      add(id,pos,item.label||title,"danger",item.note||"红圈为警示范围，留意现场指引。",radius);
      if(item.target)add(id+".goal",item.target,item.target.name||title+" · 指引","job",item.note);
      for(const route of item.routes||[])add(id+"."+route.id,route.target,route.name,"job",item.note);
    }
    if(current(frame.villa))add("villa",frame.villa.target,frame.villa.label||"宅邸现场","event",frame.villa.note);
    if(frame.visitor?.active)add("guest",api.CityShuttleVisitorSites?.SITE?.clearing,"林间访客","event",frame.visitor.label);
    return marks;
  }
  function modeFor(player){
    const t=player?.transport;
    if(!t&&["flight","fly"].includes(player?.mode))return "direction";
    if(!t||t==="cycle")return "foot";
    return /boat|ferry|water|plane|helicopter|train|ride/.test(t)?"direction":"drive";
  }
  function radarRange(player,base){
    const speed=Math.abs(Number(player?.speed)||0);
    return base+Math.min(420,Math.round(speed/2.5)*20);
  }
  function guidance(path,p,t){
    const direct=distance(p,t);
    if(direct<6)return "已到达附近";
    if(!path||path.points.length<2)return "直线 "+metre(direct)+" · 自选路线";
    const approach=distance(p,path.points[0]);
    if(approach>12)return "距路口 "+metre(approach)+" · "+path.first;
    if(path.length<9&&path.last>8)return "离开道路 · 直线 "+metre(direct);
    if(path.turn)return metre(path.turn.at+approach)+" 后"+path.turn.side+(path.turn.next?" · "+path.turn.next:"");
    return "沿"+(path.first==="沿路"?"当前道路":path.first||"道路")+"前行 "+metre(path.length);
  }

  const MINI={water:"#142039",land:"#22232f",sand:"#5f5c50",rock:"#736955",green:"#28594e",mud:"#415947",
    terrain:["#2a5347","#365d46","#496448","#536c52"],lane:"#9aafb6",walk:"#91cec0",street:"#b1c5cf",bridge:"#f3ddae",
    arterial:"#FFE600",express:"#FF1E6E",ferry:"#a2d9e5",canal:"#4b94a5",ink:"#f8f3dc",fine:"#cde1e8",halo:"#0d1f2a",player:"#00F0FF",waypoint:"#FFE600"};
  const PAPER={water:"#8dcccd",land:"#f7e6ae",sand:"#efc582",rock:"#9e9587",green:"#abc976",mud:"#939d66",
    terrain:["#b9d57a","#a2c781","#7db68a","#619a80"],lane:"#c8ac7e",walk:"#687958",street:"#897a63",bridge:"#30718c",
    arterial:"#5c563e",express:"#683b2b",ferry:"#22596b",canal:"#3299a5",ink:"#142f38",fine:"#465750",halo:"#fff1cb",player:"#127c78",waypoint:"#9e2742"};
  const hue=(kind,big)=>big?KINDS[kind][1]:({job:"#ffbb3b",duel:"#eb87ff",event:"#64eadc",sight:"#ff7c9b",collectible:"#baaaff",danger:"#ff605e",spawn:"#7ebdeb"})[kind];
  const radians=Math.PI*2;
  function arc(ctx,x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,radians);}
  function poly(ctx,points,fill,stroke,width){
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function makeBlocks(footprint){
    const blocks=new Map();
    for(let i=0;i+4<(footprint?.length||0);i+=5){
      const x=footprint[i],z=footprint[i+1],w=footprint[i+2],d=footprint[i+3],a=footprint[i+4];
      const u=Math.cos(a)*w,v=-Math.sin(a)*w,s=Math.sin(a)*d,t=Math.cos(a)*d;
      const key=Math.floor(x/176)+"/"+Math.floor(z/176);
      if(!blocks.has(key))blocks.set(key,{path:new Path2D(),x:Math.floor(x/176)*176+88,z:Math.floor(z/176)*176+88,radius:88});
      const cell=blocks.get(key),path=cell.path;
      cell.radius=Math.max(cell.radius,88+Math.hypot(w,d));
      path.moveTo(x-u-s,z-v-t);path.lineTo(x+u-s,z+v-t);path.lineTo(x+u+s,z+v+t);path.lineTo(x-u+s,z-v+t);path.closePath();
    }
    return Array.from(blocks.values());
  }
  function makeContours(terrain){
    // March the height sampler used by the walkable hillside. At a saddle, trace two separate arcs.
    const path=new Path2D(),[west,east,north,south]=terrain.BOUNDS,step=14;
    const cols=Math.ceil((east-west)/step),rows=Math.ceil((south-north)/step),grid=[];
    for(let i=0;i<=rows;i++){
      grid.push([]);
      for(let j=0;j<=cols;j++)grid[i].push(terrain.heightAt(west+j*step,north+i*step));
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const x=west+j*step,z=north+i*step;
      const h=[grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]];
      const min=Math.min(...h),max=Math.max(...h);
      const coords=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
      for(let height=Math.max(10,Math.ceil(min/10)*10);height<max;height+=10){
        let from=null;
        for(let k=0;k<4;k++){
          const l=(k+1)%4;
          if((h[k]>height)===(h[l]>height))continue;
          const u=(height-h[k])/(h[l]-h[k]),p=[coords[k][0]+(coords[l][0]-coords[k][0])*u,coords[k][1]+(coords[l][1]-coords[k][1])*u];
          if(from){path.moveTo(...from);path.lineTo(...p);from=null;}else from=p;
        }
      }
    }
    return path;
  }
  function printing(ctx,v,state){
    // A single seeded tile prevents paper grain from crawling as the viewport moves.
    if(!state.paper){
      const tile=ctx.canvas.ownerDocument.createElement("canvas");tile.width=tile.height=128;
      const g=tile.getContext("2d");let x=12345;
      const random=()=>((x=Math.imul(1664525,x)+1013904223>>>0)/4294967296);
      for(let i=0;i<1900;i++){g.fillStyle=i%2?"#422d1b14":"#fffff629";g.fillRect(128*random(),128*random(),1,1);}
      state.paper=ctx.createPattern(tile,"repeat");
    }
    ctx.fillStyle=state.paper;ctx.fillRect(0,0,v.width,v.height);
    for(const [x,y] of [[v.width/3,0],[2*v.width/3,0],[0,v.height*.5]]){
      const g=x?ctx.createLinearGradient(x-11,0,x+13,0):ctx.createLinearGradient(0,y-11,0,y+13);
      g.addColorStop(0,"#382a1400");g.addColorStop(.44,"#3a2b1819");g.addColorStop(.48,"#fffbde92");g.addColorStop(1,"#fff8db00");
      ctx.fillStyle=g;ctx.fillRect(x?x-11:0,y?y-11:0,x?24:v.width,y?24:v.height);
    }
  }
  function underlay(ctx,v,mode,state,registry){
    const big=mode==="overview",world=state.world;
    ctx.save();
    if(big){
      if(!state.land){
        const land=state.land=new Path2D();
        for(const s of world.surfaces||[])if(!s.water)land.rect(s.x-s.width/2,s.z-s.depth/2,s.width,s.depth);
        for(const p of world.coast||[])if(p.type!=="water")land.addPath(p.path);
      }
      ctx.save();ctx.clip(state.land);ctx.globalAlpha=.55;
      // City resolves overlapping precincts from first to last, so paint broad areas first.
      for(let i=world.districts.length-1;i>=0;i--){
        const d=world.districts[i],region=Districts.byId(d.id);
        if(!region)continue;
        ctx.fillStyle=region.color;
        for(const [w,e,n,s] of d.regions||[d.bounds])ctx.fillRect(w,n,e-w,s-n);
      }
      ctx.restore();
    }
    if(v.scale>.16&&world.westland){
      const [w,e,n,s]=world.westland.BOUNDS;
      if(v.x+v.width/(2*v.scale)>w&&v.x-v.width/(2*v.scale)<e&&v.z+v.height/(2*v.scale)>n&&v.z-v.height/(2*v.scale)<s){
        state.contours=state.contours||makeContours(world.westland);
        ctx.lineWidth=.85/v.scale;ctx.strokeStyle=big?"#3761459e":"#bed99898";ctx.stroke(state.contours);
      }
    }
    if(registry.buildings&&v.scale>.10){
      if(state.footprint!==registry.buildings){state.blocks=makeBlocks(registry.buildings);state.footprint=registry.buildings;}
      ctx.fillStyle=big?"#65482e44":"#152937a6";
      for(const cell of state.blocks)if(Math.abs(cell.x-v.x)<v.width/(2*v.scale)+cell.radius&&Math.abs(cell.z-v.z)<v.height/(2*v.scale)+cell.radius)ctx.fill(cell.path);
    }
    // Live sources can add, replace, or remove guide paths without mutating the immutable base.
    for(const [key,roads] of registry.paths)if(key!=="world"){
      for(const road of roads){
        if(!road.points?.length)continue;
        const points=road.points.map(p=>[xyz(p).x,xyz(p).z]);
        if(road.closed)points.push(points[0]);
        poly(ctx,points,null,(big?PAPER:MINI)[road.type]||"#187687",Math.max(road.width||2,1.5/v.scale));
      }
    }
    ctx.restore();
  }
  // Closed passenger services deliberately do NOT enter the road planner.
  // A map crossing is not a walking shortcut through a train tunnel. Only
  // surface landings may terminate a street route or choose a nearby spawn.
  const railInk={L1:"#FF1E6E",L2:"#00F0FF",both:"#FFE600"};
  const stories={
    cbd:"先看楼顶灯光秀，再看车窗把全城卷成一个圈。",
    kowloon:"楼上煮饭，楼下拍照。张嘴接列车的人站在观景台。",
    orange:"沿岸走上跨海栈桥。傍晚往窗外看，海面会先变成橙色。",
    port:"吊臂转一圈要半天，地铁多得是。沿楼梯上港区高架。",
    "eastern-terminal":"东港旧终点接上了环线，候车亭旁的 METRO 是入口。",
    east:"从街面的 METRO 雨棚直走，再上折返楼梯。",
    central:"北城桥下能听见两方向车轮声。沿折返楼梯上岛。",
    west:"西湾老站，熟悉的车门。这趟不再原地掉头。",
    "western-terminal":"往车辆段看一眼，再上楼等车。下一段翻山去艾希城。",
    icey:"街面先到 2 号线玻璃空轨；站台东侧楼梯上行 9 米，换 1 号线。",
    crystal:"街口下潜 94 米，沿中间扶手滑行。矿场的河会自己发光。",
    jungle:"没有地面出口。从水晶矿场乘 2 号线，找一列开往丛林的车。",
    lab:"没有地面出口。从水晶矿场沿丛林方向乘 2 号线，留意窗外的红灯。",
    magma:"没有地面出口。从水晶矿场乘 2 号线，经艾希城、曹家湾到岩浆峡谷。",
    wild:"出站不见马路，倒是先碰上蜂箱。回城可坐玻璃空轨。"
  };
  function metroAtlas(network,world,transit){
    const lines=network?.LINES||[],markers=[],layers=[];
    const street=id=>world?.access?.(id)?.at(-1);
    for(const line of lines){
      layers.push({line,path:null});
      for(const s of line.stations){
        // The interchange has one street entrance, not two overlapping pins.
        // There is no public directory entry for the erased platform.
        if(s.id==="icey-jct"||s.id==="ghost404")continue;
        const swap=s.id==="icey",legacy=s.legacy&&transit?.PASSENGER_SPAWN;
        const gate=legacy?{x:s.x+transit.RAIL.stairs.lowerX+1.4,y:legacy.y,z:legacy.z}:street(s.id);
        const via=!gate&&s.y<0,entry=via?street("crystal"):gate;
        markers.push({id:s.id,kind:"metro",lineId:swap?"both":line.id,
          name:swap?"1·2 艾希城换乘":line.id.slice(1)+"号线 "+s.name,
          x:s.x,y:s.y,z:s.z,entry,via:via?"crystal":null,detail:stories[s.id]||line.name});
      }
    }
    return {network,markers,layers};
  }
  function metroGuide(sheet,player,target,ride){
    if(target?.kind!=="metro"||!valid(player)||!sheet?.network)return null;
    const dest=target.id;
    if(ride?.aboard){
      const line=sheet.network.LINES.find(l=>l.id===ride.lineId);
      if(!line)return null;
      const transfer=target.lineId!=="both"&&target.lineId!==ride.lineId;
      const want=transfer||dest==="icey"?line.id==="L1"?"icey-jct":"icey":dest;
      const leg=transfer?"艾希城换 "+target.lineId.slice(1)+" 号线":target.name.replace(/^.*?号线 /,"");
      const stops=line.stations,n=stops.length,start=stops.findIndex(s=>s.id===ride.nextStationId);
      const finish=stops.findIndex(s=>s.id===want);
      if(start<0||finish<0)return null;
      const count=((finish-start)*ride.direction+n)%n+1;
      const now=ride.stationId===want,short=now?transfer?"下车换乘":"本站下车":count+" 站后"+(transfer?"换乘":"下车");
      const action=now?(ride.canLeave?"车门已开 · ":"停稳开门后 · "):count+" 站后 · ";
      return {onRail:true,short,text:action+(transfer?leg:"在"+leg+"下车")};
    }
    // At an island, answer “which side?” rather than sending someone
    // back out to a different surface entrance. Compare hops in both senses.
    for(const line of sheet.network.LINES)for(const [i,s] of line.stations.entries()){
      if(!Number.isFinite(player.y)||Math.abs(s.y-player.y)>.4)continue;
      const x=player.x-s.x,z=player.z-s.z;
      if(Math.abs(s.dx*x+s.dz*z)>(s.legacy?82:56)||Math.abs(s.dz*x-s.dx*z)>3.15)continue;
      const transfer=target.lineId!=="both"&&target.lineId!==line.id;
      const want=transfer||dest==="icey"?(line.id==="L1"?"icey-jct":"icey"):dest;
      if(want===s.id){
        const short=transfer?line.id==="L1"?"下楼换乘":"上楼换乘":"本站";
        return {onRail:true,short,text:transfer?"沿站台东侧楼梯"+short+"。":"已在目的站台。"};
      }
      const n=line.stations.length,hops=(line.stations.findIndex(p=>p.id===want)-i+n)%n;
      const sign=hops*2<=n?1:-1,count=Math.min(hops,n-hops);
      const next=line.stations[(i+sign+n)%n];
      const edge=sign*s.dz>0?"东":sign*s.dz<0?"西":sign*s.dx>0?"北":"南";
      const toward=next.id==="ghost404"?"未知站":next.name;
      const short=edge+"侧 · "+count+" 站";
      return {onRail:true,short,text:edge+"侧候车 · 往"+toward+"，"+count+" 站后"+(transfer?"在艾希城换乘。":"下车。")};
    }
    if(player.y<-12){
      // A deep island is only connected by rail. Never project a rider to the
      // road graph above their head, even at identical map coordinates.
      const deep=sheet.network.LINES.find(l=>l.id==="L2");
      const nearest=deep.stations.filter(s=>s.y<0).sort((a,b)=>distance(a,player)-distance(b,player))[0];
      const same=nearest.id===dest&&distance(player,nearest)<65;
      const text=same?"已在本站 · 沿岛式站台找下行通道":target.lineId==="L1"?
        "先乘 2 号线到艾希城，再走站台东侧楼梯上楼换乘。":"回到站台搭乘 2 号线，按车内报站下车。";
      return {onRail:true,short:same?"本站":"返回站台",text};
    }
    const level=dest==="icey"&&Math.abs(player.y-34)<.6||Math.abs(player.y-target.y)<.6;
    if(level&&distance(player,target)<50)return {onRail:true,short:"本站",text:"已到站台 · 顺着地面候车标找到车门。"};
    if(!valid(target.entry))return null;
    const near=distance(player,target.entry)<6;
    return {point:target.entry,short:near?"到达入口":null,
      text:near?(target.via?"到达水晶矿场入口 · 下行至 2 号线。":"到达街面入口 · 沿楼梯前往站台。"):"",
      prefix:target.via?"先到水晶矿场入口":"到街面入口"};
  }
  function paintMetro(ctx,v,big,state,guide){
    if(!state.enabled.has("metro")||!state.metro||!big&&!state.rail&&!guide)return;
    ctx.save();ctx.translate(v.width/2-v.x*v.scale,v.height/2-v.z*v.scale);
    ctx.scale(v.scale,v.scale);ctx.lineCap="round";ctx.lineJoin="round";
    for(const layer of state.metro.layers){
      const line=layer.line;
      if(!layer.path){
        const path=new Path2D();
        for(let d=0;d<line.length;d+=12){
          const p=state.metro.network.sample(line,d);
          if(d)path.lineTo(p.x,p.z);else path.moveTo(p.x,p.z);
        }
        path.closePath();layer.path=path;
      }
      const aboard=state.rail?.lineId===line.id,w=aboard?3:big?1.9:1.5;
      ctx.globalAlpha=state.rail&&!aboard ? .55 : .95;
      ctx.lineWidth=(w+1.8)/v.scale;ctx.strokeStyle="#0D0D12";ctx.stroke(layer.path);
      ctx.lineWidth=w/v.scale;ctx.strokeStyle=railInk[line.id];ctx.stroke(layer.path);
    }
    ctx.restore();
  }
  function badge(ctx,x,y,marker,big,count=1){
    const k=marker.kind,c=hue(k,big);
    ctx.save();ctx.translate(x,y);ctx.lineJoin="round";ctx.lineCap="round";
    if(k==="metro"){
      const r=big?8:4,transfer=marker.lineId==="both";
      const ink="#0D0D12",color=railInk[marker.lineId]||c;
      poly(ctx,[[-r+1,-r],[r+2,-r],[r-1,r],[-r-2,r]],color,ink,big?2:1.4);
      if(big){
        ctx.fillStyle=ink;ctx.font="900 12px ZineDisplay";ctx.textAlign="center";ctx.textBaseline="middle";
        ctx.fillText(transfer?"换":marker.lineId?.slice(1)||"M",0,.5);
        if(count>1){arc(ctx,8,-7,3);ctx.fillStyle="#fff6d5";ctx.fill();ctx.stroke();}
      }
      ctx.restore();return;
    }
    if(!big){
      const r=k==="danger"||k==="duel"?5:3.5;
      if(k==="collectible")poly(ctx,[[0,-r-1],[r+1,0],[0,r+1],[-r-1,0]],c,"#142539",1.5);
      else{
        arc(ctx,0,0,r);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle="#11283b";ctx.lineWidth=1.5;ctx.stroke();
        if(k==="danger"||k==="duel"){ctx.fillStyle="#142539";ctx.font="900 8px ZineDisplay";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(k==="duel"?"×":"!",0,.25);}
      }
      ctx.restore();return;
    }
    const ink="#1b3337",white="#fff7da";
    ctx.fillStyle="#19343449";ctx.beginPath();ctx.ellipse(1,7,9,3,.08,0,radians);ctx.fill();
    if(k==="sight"){
      // Small two-colour lino cuts: spire, hills, pier, or shopfront.
      const id=marker.id;
      if(/^landmark-|beacon/.test(id)){
        poly(ctx,[[-5,6],[-4,-6],[-1,-10],[0,-14],[1,-10],[5,-6],[6,6]],white,ink,1.5);
        poly(ctx,[[0,-10],[5,-6],[6,6],[1,6]],c);
        ctx.fillStyle=ink;ctx.fillRect(-3,-5,2,3);ctx.fillRect(-3,0,2,3);
      }else if(/qing-|volcano|park|camphor|shikan|club|cape/.test(id)){
        poly(ctx,[[-11,5],[-4,-6],[-1,-2],[3,-10],[10,5]],"#409d67",ink,1.5);
        poly(ctx,[[0,-5],[3,-10],[6,-4],[4,-5],[3,-3]],white);
      }else if(/helm|quay|bus|port|boat|river/.test(id)){
        poly(ctx,[[-5,-3],[0,-10],[1,-3]],white,ink,1.4);
        poly(ctx,[[-10,-1],[10,-1],[6,5],[-6,5]],"#3287a9",ink,1.5);
        poly(ctx,[[-6,3],[5,3]],null,white,1.6);
      }else{
        poly(ctx,[[-6,6],[-6,-5],[6,-5],[6,6]],white,ink,1.4);
        poly(ctx,[[-9,-1],[-6,-8],[6,-8],[9,-1]],/^icey-/.test(id)?"#2fb8cb":c,ink,1.4);
        ctx.fillStyle=ink;ctx.fillRect(-1,1,4,5);
        ctx.fillStyle=white;ctx.fillRect(-3,-7,2,5);ctx.fillRect(2,-7,2,5);
      }
    }else if(k==="danger"){
      poly(ctx,[[-10,6],[0,-11],[10,6]],c,ink,1.5);
      ctx.fillStyle=white;ctx.fillRect(-1,-5,2,5);ctx.fillRect(-1,2,2,2);
    }else if(k==="collectible"){
      poly(ctx,[[0,-8],[7,0],[0,7],[-7,0]],c,ink,1.5);
      poly(ctx,[[-4,0],[0,-5],[2,-3],[-2,1]],white);
    }else{
      arc(ctx,0,-1,8);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.stroke();
      ctx.fillStyle=white;ctx.font="900 13px ZineDisplay";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(({job:"?",event:"!",duel:"×",spawn:"↗"})[k],0,-.5);
    }
    if(count>1){
      const digits=String(count);arc(ctx,8,-8,digits.length===1?5.7:7.5);
      ctx.fillStyle=ink;ctx.fill();ctx.fillStyle=white;ctx.font="bold 9px ZineDisplay";
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(digits,8,-7.4);
    }
    ctx.restore();
  }
  function plotRoute(ctx,v,big,origin,target,path){
    const begin=screen(v,origin),end=screen(v,target);
    const trace=path?.points.map(p=>screen(v,p))||[];
    ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
    const under=big?"#fff9da":"#152b39",line=big?"#9d2949":"#ffd974";
    for(const layer of [0,1]){
      const tint=layer?line:under;
      if(trace.length>1)poly(ctx,trace,null,tint,layer?3:5.7);
      ctx.setLineDash([3.5,4.5]);
      if(trace.length){
        poly(ctx,[begin,trace[0]],null,tint,layer?1.8:3.9);
        poly(ctx,[trace[trace.length-1],end],null,tint,layer?1.8:3.9);
      }else poly(ctx,[begin,end],null,tint,layer?1.8:3.9);
      ctx.setLineDash([]);
    }
    // Preserve the direction of the next bend, not the as-the-crow-flies target.
    if(!big){
      const chain=[begin,...trace,end];
      const edge=(x,y)=>Math.max(Math.abs(x-v.width/2)/(v.width/2-10),Math.abs(y-v.height/2)/(v.height/2-16));
      const index=chain.findIndex(([x,y])=>edge(x,y)>1);
      if(index>0){
        const [x,y]=chain[index-1],[u,w]=chain[index];let l=0,r=1;
        for(let i=0;i<12;i++){const m=(l+r)/2;if(edge(x+(u-x)*m,y+(w-y)*m)>1)r=m;else l=m;}
        ctx.translate(x+(u-x)*l,y+(w-y)*l);ctx.rotate(Math.atan2(w-y,u-x));
        poly(ctx,[[8,0],[-4,5],[-1,0],[-4,-5]],line,under,1.5);
      }
    }
    ctx.restore();
  }
  function paint(ctx,v,big,state,registry,player,target,path,guide){
    ctx.save();
    if(big)printing(ctx,v,state);
    paintMetro(ctx,v,big,state,guide);
    const visible=[],dots=[],labels=[];
    const source=registry.points;
    for(const marker of source){
      if(!state.enabled.has(marker.kind)||marker.kind==="metro"&&!big&&!state.rail&&!guide&&marker.y<-12&&player?.y>=0)continue;
      const [x,y]=screen(v,marker);
      if(marker.kind==="danger"&&marker.radius>0){
        const r=Math.max(8,marker.radius*v.scale);
        if(x+r>0&&y+r>0&&x-r<v.width&&y-r<v.height){
          arc(ctx,x,y,r);ctx.fillStyle="#ff413b3b";ctx.fill();
          ctx.strokeStyle=big?"#ba372e":"#ff6d60";ctx.lineWidth=1.6;ctx.stroke();
        }
      }
      if(x<8||y<8||x>v.width-8||y>v.height-8)continue;
      visible.push({marker,x,y});
    }
    if(player&&target&&!guide?.onRail)plotRoute(ctx,v,big,player,target,path);
    const addLabel=(name,x,y,font,color)=>{
      ctx.font=font;
      const w=ctx.measureText(name).width,box=[x-3,y-13,x+w+3,y+5];
      if(box[0]<10||box[1]<10||box[2]>v.width-8||box[3]>v.height-19)return false;
      if(labels.some(b=>b[0]<box[2]&&b[2]>box[0]&&b[1]<box[3]&&b[3]>box[1]))return false;
      labels.push(box);
      ctx.textBaseline="alphabetic";ctx.textAlign="left";
      ctx.strokeStyle="#fff0c9";ctx.lineWidth=3.6;ctx.strokeText(name,x,y);ctx.fillStyle=color;ctx.fillText(name,x,y);
      return true;
    };
    // The 100 lost parcels often share an address with a landmark. Keep the illustrated
    // landmark on the world sheet and prioritise the nearby pickup on the radar.
    if(big){
      const order=k=>k==="danger"?0:k==="metro"?1:["collectible","spawn"].includes(k)?3:2;
      visible.sort((a,b)=>order(a.marker.kind)-order(b.marker.kind));
    }
    // Cluster in CSS pixels, not world units, so nearby pins separate progressively as you zoom.
    for(const item of visible){
      const group=dots.find(dot=>Math.hypot(item.x-dot.x,item.y-dot.y)<(big?23:8));
      if(group)group.others.push(item.marker);else dots.push({...item,others:[]});
    }
    if(big){
      state.hits=dots;
      labels.push([0,0,31,40],[v.width-45,0,v.width,169],[0,v.height-31,130,v.height]);
      for(const {x,y} of dots)labels.push([x-11,y-12,x+12,y+9]);
    }
    for(const {x,y,marker,others} of dots){
      badge(ctx,x,y,marker,big,1+others.length);
      if(big&&marker.kind!=="collectible"&&others.some(p=>p.kind==="collectible"))
        poly(ctx,[[x-9,y+1],[x-5,y+5],[x-9,y+9],[x-13,y+5]],KINDS.collectible[1],"#fff5d3",1.2);
    }
    if(big){
      const font='bold 12px ZineDisplay,"Microsoft YaHei",sans-serif';
      for(const {marker,x,y} of dots){
        if(["spawn","collectible"].includes(marker.kind)&&state.zoom<6)continue;
        let name=marker.name||KINDS[marker.kind][0];
        if(name.length>11)name=name.split(" · ")[0].slice(0,11);
        if(!addLabel(name,x+15,y+5,font,"#17383d")&&state.zoom>=2)
          addLabel(name,x-16-ctx.measureText(name).width,y+4,font,"#17383d");
      }
      if(state.zoom<5){
        for(const district of state.world.districts){
          const [w,e,n,s]=district.bounds||district.regions?.[0]||[];if(!Number.isFinite(w))continue;if((e-w)*v.scale<46)continue;
          const [x,y]=screen(v,{x:(w+e)/2,z:(n+s)/2});
          const name=district.name.split(" · ")[0];addLabel(name,x-name.length*6,y,'bold 12px ZineDisplay',"#544839");
        }
      }
    }else if(player&&target){
      const msg=guide?.short||(path&&path.turn&&path.approach<12?(metre(path.turn.at+path.approach)+" "+path.turn.side):distance(player,target)<6?"抵达附近":
        (path?metre(path.lengthTotal):"直线 "+metre(distance(player,target))));
      ctx.font="bold 10px ZineDisplay";ctx.textAlign="center";ctx.textBaseline="middle";
      const w=Math.min(v.width-43,ctx.measureText(msg).width+10),x=v.width-w/2-7;
      ctx.fillStyle="#102735e6";ctx.fillRect(x-w/2,5,w,17);ctx.fillStyle="#ffe7a2";ctx.fillText(msg,x,14,w-6);
    }
    ctx.restore();
  }
  function destinationKey(p){
    if(!valid(p))return "";
    return p.key||p.id&&"pin:"+p.id||"xy:"+p.x.toFixed(2)+","+p.z.toFixed(2);
  }
  function closestStart(starts,p){
    let best=Infinity,match=null;
    if(valid(p))for(const s of starts){
      if(!valid(s))continue;
      const d=distance(s,p);
      if(d<best){match=s;best=d;}
    }
    return match;
  }
  function readPins(){
    try{
      const saved=JSON.parse(host.localStorage?.getItem("city-shuttle:atlas:1")||"[]");
      return Array.isArray(saved)?saved.filter(p=>valid(p)&&typeof p.name==="string"&&typeof p.ref==="string").slice(0,64):[];
    }catch{return [];}
  }
  function writePins(pins){
    try{host.localStorage.setItem("city-shuttle:atlas:1",JSON.stringify(pins));return true;}catch{return false;}
  }
  function mountGuide(opts,state,registry,repaint){
    const root=opts.root,dialog=root?.querySelector("[data-cs-map-panel]");
    if(!dialog)return null;
    const doc=dialog.ownerDocument,sheet=dialog.querySelector("[data-cs-map-sheet]"),footer=dialog.querySelector("footer");
    const title=dialog.querySelector("h2"),oldTitle=title?.textContent,selector=dialog.querySelector("[data-cs-map-destination]");
    const abort=new AbortController();
    const listen=(el,ev,fn,options)=>el?.addEventListener(ev,fn,{...options,signal:abort.signal});
    const make=(tag,cls,parent,text)=>{
      const el=doc.createElement(tag);el.className=cls;if(parent)parent.append(el);if(text)el.textContent=text;return el;
    };
    function button(parent,cls,label,fn,description){
      const el=make("button",cls,parent,label);el.type="button";listen(el,"click",fn);
      if(description){el.title=description;el.setAttribute("aria-label",description);}return el;
    }
    dialog.classList.add("cs-atlas");if(title)title.textContent="不靠谱的城市指南";
    const layers=make("nav","ca-layers");layers.setAttribute("aria-label","同步筛选大地图和小地图");
    const toggles=new Map();
    for(const [kind,[name,color]] of Object.entries(KINDS)){
      const el=button(layers,"ca-toggle",name,()=>{
        if(state.enabled.has(kind))state.enabled.delete(kind);else state.enabled.add(kind);
        el.setAttribute("aria-pressed",String(state.enabled.has(kind)));state.cluster=null;repaint();
      });
      el.dataset.layer=kind;el.style.setProperty("--pin",color);
      el.setAttribute("aria-pressed",String(state.enabled.has(kind)));toggles.set(kind,el);
    }
    const layout=make("div","ca-spread");dialog.insertBefore(layers,sheet);dialog.insertBefore(layout,sheet);
    const fold=make("div","ca-fold",layout);fold.append(sheet);
    const tools=make("div","ca-tools",fold);
    const plus=button(tools,"","＋",()=>zoom(1.6),"放大地图");
    const minus=button(tools,"","−",()=>zoom(1/1.6),"缩小地图");
    button(tools,"","◎",()=>{if(state.player)focus(state.player,6);},"定位到我");
    button(tools,"","全",()=>{state.zoom=1;state.center=null;state.cluster=null;repaint();},"查看全城");
    const aside=make("aside","ca-directory",layout),card=make("section","ca-card",aside);
    const line=make("div","ca-eyebrow",card),head=make("strong","ca-name",card);
    const comment=make("p","ca-comment",card),directions=make("p","ca-directions",card);
    const toolbar=make("div","ca-toolbar",card);
    const travel=button(toolbar,"ca-travel","快速传送",()=>{
      const here=state.target,arrival=closestStart(opts.starts,here?.kind==="metro"?here.entry:here);
      if(!arrival||!here)return;
      if(!opts.travel?.(arrival)){feedback.textContent="请先下车、放下手里的东西，或结束当前操作。";return;}
      feedback.textContent="";
      if(dialog.open)dialog.close();
    });
    const star=button(toolbar,"ca-star","☆",()=>{
      const t=state.target;if(!valid(t))return;
      const ref=destinationKey(t);
      if(state.pins.some(m=>m.ref===ref))state.pins=state.pins.filter(m=>m.ref!==ref);
      else state.pins=[{ref,name:t.name||"自定地点",x:t.x,z:t.z},...state.pins].slice(0,64);
      const persisted=writePins(state.pins);
      feedback.textContent=persisted?"":"当前浏览器只会临时保留收藏。";repaint();
    },"收藏地点");
    const stop=make("small","ca-stop",card),feedback=make("small","ca-feedback",card);feedback.setAttribute("role","status");
    const searchRow=make("div","ca-search",aside);
    const input=make("input","",searchRow);input.type="search";input.placeholder="查景点、事件或委托";input.setAttribute("aria-label","查找地图地点");
    const favorite=button(searchRow,"","收藏夹",()=>{
      state.saved=!state.saved;state.cluster=null;input.value="";favorite.setAttribute("aria-pressed",String(state.saved));repaint();
    });
    favorite.setAttribute("aria-pressed","false");
    const caption=make("div","ca-caption",aside),list=make("div","ca-results",aside);
    list.setAttribute("aria-label","可导航的地点");list.setAttribute("role","group");
    const note=make("div","ca-note",dialog,"点图钉 · 拖动缩放 · 洋红 1 线 / 青色 2 线 · 虚线自行接驳");
    let drag=null,preventClick=false,activeKey="",lastList="";
    const local=(event)=>{const r=sheet.getBoundingClientRect();return [event.clientX-r.left,event.clientY-r.top];};
    function zoom(factor,xy){
      const v=state.view;if(!v)return;
      const p=xy?point(v,...xy):v,old=state.zoom;
      state.zoom=clamp(old*factor,1,48);
      state.center=state.zoom===1?null:{x:p.x-(p.x-v.x)*old/state.zoom,z:p.z-(p.z-v.z)*old/state.zoom};
      state.cluster=null;repaint();
    }
    function focus(p,zoom){
      state.center={x:p.x,z:p.z};state.zoom=Math.max(state.zoom,zoom);state.cluster=null;repaint();
    }
    listen(sheet,"wheel",event=>{event.preventDefault();zoom(event.deltaY>0?.77:1.3,local(event));},{passive:false});
    listen(sheet,"pointerdown",event=>{
      preventClick=false;
      if(!state.view||event.button!==0)return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,v:state.view};
      sheet.setPointerCapture?.(event.pointerId);
    });
    listen(sheet,"pointermove",event=>{
      if(!drag||drag.id!==event.pointerId||state.zoom<=1)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(!preventClick&&Math.hypot(dx,dy)<5)return;
      preventClick=true;sheet.classList.add("ca-grab");
      state.center={x:drag.v.x-dx/drag.v.scale,z:drag.v.z-dy/drag.v.scale};state.cluster=null;repaint();
    });
    const release=()=>{drag=null;sheet.classList.remove("ca-grab");};
    for(const event of ["pointerup","pointercancel","lostpointercapture"])listen(sheet,event,release);
    listen(sheet,"click",e=>{
      if(preventClick){e.preventDefault();e.stopImmediatePropagation();preventClick=false;return;}
      input.value="";state.saved=false;favorite.setAttribute("aria-pressed","false");
    },{capture:true});
    listen(input,"keydown",e=>{ if(e.code!=="Escape" && e.code!=="Tab")e.stopPropagation(); });
    listen(input,"input",()=>{state.cluster=null;repaint();});
    listen(selector,"change",()=>{state.cluster=null;input.value="";const s=opts.starts.find(s=>s.id===selector.value);if(s)focus(s,4);});
    listen(dialog.querySelector("[data-cs-map-clear]"),"click",()=>{state.cluster=null;repaint();});
    listen(dialog,"close",()=>{feedback.textContent="";lastList="";release();});
    function choose(row){
      const p=registry.points.find(p=>p.key===row.ref)||row;
      if(selector)selector.value=p.kind==="spawn"?p.id:"";
      state.center={x:p.x,z:p.z};state.zoom=Math.max(5,state.zoom);state.cluster=null;
      opts.setWaypoint?.(p);repaint();
    }
    function redraw(){
      const here=state.player,t=state.target,r=state.route;
      const key=destinationKey(t);
      if(key!==activeKey){feedback.textContent="";activeKey=key;}
      plus.disabled=state.zoom>=48;minus.disabled=state.zoom<=1;
      for(const [kind,el] of toggles){
        const count=registry.points.reduce((n,p)=>n+(p.kind===kind),0);
        el.textContent=KINDS[kind][0]+" "+count;
      }
      const area=valid(t||here)?Districts.at((t||here).x,(t||here).z):null;
      line.textContent=area?.name||"全城漫游";
      head.textContent=t?t.name||"自定地点":"先挑个地方";
      if(t){
        const gate=t.kind==="metro"?t.entry||t:t,guide=metroGuide(state.metro,here,t,state.rail);
        const nearest=closestStart(opts.starts,gate),gap=nearest?distance(nearest,gate):Infinity;
        const original=registry.points.find(p=>p.key===t.key);
        comment.textContent=review(original||t)||"在地图上留下了一个标记。";
        directions.textContent=guide?.text||(here?(guide?.prefix?guide.prefix+" · ":"")+
          (r&&r.points.length>1?"约 "+metre(r.lengthTotal)+" · ":"")+guidance(r,here,gate):"");
        travel.disabled=!nearest||!opts.travel||!!state.rail;
        stop.textContent=nearest?"落点："+nearest.name+(gap>5?(gate!==t?"，距入口 ":"，距标记 ")+metre(gap):""):"未找到可用入口";
        const pinned=state.pins.some(p=>p.ref===(t.ref||key));
        star.textContent=pinned?"★":"☆";star.setAttribute("aria-pressed",String(pinned));
        star.setAttribute("aria-label",pinned?"取消收藏":"收藏地点");
      }else{
        comment.textContent="鞋底交给你，认路交给这张纸。多枚图钉挤成一团时，点一下就能翻目录。";
        directions.textContent="";stop.textContent="";
      }
      toolbar.hidden=!t;
      const query=input.value.trim().toLocaleLowerCase(),center=state.center||here||state.view;
      const signature=[registry.revision,Array.from(state.enabled).join(),query,state.saved,state.pins.length,state.cluster?.map(m=>m.key).join(),center?.x,center?.z].join("|");
      if(signature===lastList)return;
      lastList=signature;
      const rows=state.saved?state.pins.map(p=>registry.points.find(m=>m.key===p.ref)||{...p,key:p.ref}):
        (state.cluster||registry.points).filter(p=>state.enabled.has(p.kind));
      const sorted=rows.filter(p=>!query||String(p.name||"").toLocaleLowerCase().includes(query));
      if(center)sorted.sort((a,b)=>distance(a,center)-distance(b,center));
      caption.textContent=(state.saved?"收藏的地点":state.cluster?"同一带的图钉":query?"找到的地点":"从近到远")+" · "+sorted.length;
      const frag=doc.createDocumentFragment();
      for(const row of sorted){
        const el=make("button","ca-entry",frag);el.type="button";
        el.style.setProperty("--pin",KINDS[row.kind]?.[1]||"#ad7332");
        el.dataset.place=row.key||row.ref;
        make("span","",el,row.name||"未命名地点");make("small","",el,here?metre(distance(here,row)):"");
        el.onclick=()=>choose(row);
      }
      if(!sorted.length)make("p","ca-empty",frag,state.saved?"选个地方，点星号收藏。":"换个词，或把上方图层打开看看。");
      list.replaceChildren(frag);list.scrollTop=0;
    }
    return {redraw,destroy(){
      abort.abort();dialog.classList.remove("cs-atlas");if(title)title.textContent=oldTitle;
      dialog.insertBefore(sheet,footer);layout.remove();layers.remove();note.remove();
    }};
  }

  function questMarkers(tasks){
    const byId=new Map();
    for(const task of tasks||[]){
      if(!task?.id||!["active","available"].includes(task.status)||!valid(task.target))continue;
      if(byId.has(task.id)&&task.status!=="active")continue;
      byId.set(task.id,{id:task.id,kind:"job",name:task.title||task.id,x:task.target.x,y:task.target.y,z:task.target.z,
        detail:(task.status==="active"?"进行中":"可接取")+(task.instruction?" · "+task.instruction:"")});
    }
    return Array.from(byId.values());
  }
  function riverClerk(opts){
    const landing=opts.starts?.find(p=>p.id==="finance-promenade")||opts.starts?.find(p=>Districts.at(p.x,p.z).id==="cbd");
    // Only a stamped trip which has actually landed earns a notch.
    // The four cardinal marks fit in a single local value, independent
    // of the travel wallet and the vehicle's running state.
    const key="claudeOne:city-shuttle-river-stubs:v1";
    const edges=["北","东","南","西"],stubs=new Set();
    const stories={
      北:"纸边结了霜。河神说，别把北风带进电梯。",
      东:"江口刚好起雾，印泥里留着一点咸味。",
      南:"浪头把票打湿了。河神替你晾在帽檐上。",
      西:"河神在背面画了道桥，说是回去的近路。"
    };
    try{
      const kept=opts.root?.ownerDocument?.defaultView?.localStorage?.getItem(key);
      if(kept)for(const edge of edges)if(kept.includes(edge))stubs.add(edge);
    }catch{}
    let ticket=null,deadline=0,prompt=null,live=null,wait=false,blocked=false;
    function dismiss(){
      if(prompt){prompt.button.onclick=null;prompt.el.remove();prompt=null;}
    }
    function post(){
      if(wait||opts.returnToCity(landing)===false)return false;
      wait=true;blocked=false;
      if(prompt)prompt.button.disabled=true;
      return true;
    }
    function returnTicket(){return (!!live||blocked)&&post();}
    function showPrompt(){
      if(!prompt){
        const stage=opts.root?.querySelector("[data-cs-stage]");
        if(!stage)return;
        const el=stage.ownerDocument.createElement("section");
        el.className="ca-jetty";
        el.innerHTML='<div role="status"><strong></strong><small></small></div><button type="button" aria-keyshortcuts="E">E · 交回程联</button>';
        const button=el.querySelector("button");
        button.onclick=returnTicket;
        el.querySelector("strong").textContent=(live?.edge||"水")+"界 · 超出网页视距";
        prompt={el,button,line:el.querySelector("small")};stage.append(el);
      }
      const line=blocked?"岸上暂时拥挤，请重试":live.phase==="glide"?
        (stubs.has(live.edge)?"又是你。上回的半张还在吗？":"回城免费。等我盖个骑缝印。"):
        live.phase==="call"?"纸船只开到网页边上。":"一半给江，一半送你回城。";
      const label=live?.phase==="stamp"?"E · 收好半张票":"E · 交回程联";
      if(prompt.button.textContent!==label)prompt.button.textContent=label;
      if(prompt.line.textContent!==line)prompt.line.textContent=line;
    }
    function show(){
      const stage=opts.root?.querySelector("[data-cs-stage]");
      if(!stage)return;
      ticket=stage.ownerDocument.createElement("section");ticket.className="ca-ticket";ticket.setAttribute("role","status");
      // Original paper-cut illustration; all dynamic content below is text, not markup.
      ticket.innerHTML='<svg viewBox="0 0 145 107" aria-hidden="true"><g stroke="#152f3c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M8 92q11-6 19 0t22 0 22 0 22 0 22 0 22 0M25 102q9-5 19 0t22 0 22 0 22 0" fill="none" stroke="#168988"/><g class="ca-ferry"><path d="M44 72Q42 42 62 35L83 36Q100 43 108 72" fill="#163549"/><path d="M55 40L72 65L85 38" fill="#fff6dd"/><path d="M67 43L74 43 77 56 72 64 66 55Z" fill="#f75642"/><path d="M89 13Q108 21 85 39Q69 51 50 35Q30 8 66 6Z" fill="#fff5d0"/><path d="M44 15q3-13 23-11Q85 2 93 15L78 13 65 21 67 14 47 24Z" fill="#17394a"/><path d="M49 31q7 6 13 2l8 4 8-4 10-1q-12 20-19 16T49 31" fill="#faf5df"/><path d="M56 25h9m9 0h10M35 50L9 96" fill="none"/><path d="M9 69Q66 76 135 63L122 83Q69 95 21 83Z" fill="#c76c36"/><path d="M30 78L107 76" stroke="#ffc350"/><path d="M93 54L116 46" stroke-width="9"/><g class="ca-slip"><path d="M107 26L131 20 138 52 133 49 131 54 126 51 123 56 119 53 116 58Z" fill="#fff7dc"/><path d="M114 32L126 29M116 38L128 35" stroke-width="1.5"/><circle cx="126" cy="44" r="3" stroke="#d84135" fill="none"/></g></g></g></svg><div><small>市河神办 · 临时回程联</small><strong>超出网页视距 · 免票</strong><p></p></div>';
      const edge=live?.edge;
      if(live?.phase==="stamp"&&edges.includes(edge)){
        const fresh=!stubs.has(edge);
        if(fresh){
          stubs.add(edge);
          try{opts.root?.ownerDocument?.defaultView?.localStorage?.setItem(key,[...stubs].join(""));}catch{}
        }
        ticket.classList.add("ca-stamped");
        ticket.querySelector("small").textContent="市河神办 · "+edge+"界回程联 · 免票";
        ticket.querySelector("strong").textContent=fresh&&stubs.size===4?"四方齐印 · 平安到岸":
          "平安商圈 · "+edges.map(d=>stubs.has(d)?d:"□").join(" ");
        ticket.querySelector("p").textContent=fresh?stories[edge]:"两张半票拼成一张，背面写着「常来」。";
      }else ticket.querySelector("p").textContent="平安商圈到了。座驾已送还。";
      stage.append(ticket);
    }
    return {
      returnTicket,
      blocked(){
        if(!wait)return;
        wait=false;blocked=true;
        showPrompt();
        if(prompt)prompt.button.disabled=false;
      },
      update(frame){
        const v=frame.vehicle,t=frame.time||0;
        if(ticket&&(t>=deadline||v||!valid(frame.player)||distance(frame.player,landing)>32)){ticket.remove();ticket=null;}
        if(!v?.boundary||!["boat","helicopter"].includes(v.kind)||!landing||!opts.returnToCity){
          if(wait&&!v&&valid(frame.player)&&distance(frame.player,landing)<16){
            ticket?.remove();show();deadline=t+(live?.phase==="stamp"?5.5:3.8);
          }
          if(live||wait||blocked){dismiss();live=null;wait=false;blocked=false;}
          return;
        }
        if(wait)return;
        live=v.riverClerk||null;
        if(live||blocked){
          showPrompt();
          if(blocked||live.remaining>0)return;
        }
        // Without a safe camera and water slot retain the original immediate return.
        post();
      },
      destroy(){dismiss();live=null;wait=false;blocked=false;ticket?.remove();ticket=null;}
    };
  }

  function create(opts={}){
    const registry=new WorldMetadataRegistry(),clerk=riverClerk(opts);
    const state={zoom:1,center:null,world:null,enabled:new Set(rank.filter(k=>k!=="spawn")),
      hits:[],pins:readPins(),saved:false,cluster:null,player:null,view:null,route:null};
    let uiRevision=0,scheduled=0,disposed=false,lastRoute=null;
    const repaint=()=>{
      uiRevision++;
      if(!disposed&&!scheduled&&opts.refresh&&host.requestAnimationFrame)
        scheduled=host.requestAnimationFrame(()=>{scheduled=0;if(!disposed)opts.refresh();});
    };
    const guide=mountGuide(opts,state,registry,repaint);
    registry.setMarkers("starts",(opts.starts||[]).map(p=>({...p,kind:"spawn",detail:"开放入口 · 可在这里落脚，再自行前往目的地。"})));
    function attachWorld(world){
      if(world.roads===state.world?.roads)return;
      state.world=world;state.land=null;state.contours=null;
      registry.setRoads("world",world.roads);
      registry.setMarkers("city",world.landmarks.map(p=>({...p,kind:"sight"})));
      state.metro=metroAtlas(host.CityShuttleRailLoops,host.CityShuttleRailWorld,host.CityShuttleTransit);
      registry.setMarkers("metro",state.metro.markers);
    }
    function update(frame,extras){
      if(!frame||disposed)return;
      registry.tick(frame.time);
      const ride=frame.vehicle?.aboard&&frame.vehicle?.lineId?frame.vehicle:null;
      if(state.rail?.lineId!==ride?.lineId||state.rail?.stationId!==ride?.stationId||
        state.rail?.nextStationId!==ride?.nextStationId||state.rail?.canLeave!==ride?.canLeave)uiRevision++;
      state.rail=ride;
      registry.setMarkers("quest",questMarkers(frame.interaction?.tasks));
      registry.setMarkers("frame",liveMarkers(frame));
      registry.setMarkers("sandbox",frame.sandbox?.markers||[]);
      if(extras)registry.setMarkers("extras",extras);
      clerk.update(frame);
      // Keep a followed moving event attached to its actual position; retire stale pins on completion.
      const target=opts.getWaypoint?.();
      if(!target?.source||!["quest","frame","sandbox","phone","play"].includes(target.source))return;
      const next=registry.sources.get(target.source)?.get(String(target.id));
      if(!next||next.x!==target.x||next.z!==target.z)opts.setWaypoint?.(next||null);
    }
    function route(player,target){
      if(!player||!target||distance(player,target)<5)return null;
      const mode=modeFor(player);if(mode==="direction")return null;
      // Track the exact moving pin and dashed connector every frame. Re-plan only after
      // accumulated motion, a level change, a target switch or a change to the roads.
      const ref=target.key||target.id||"custom";
      if(lastRoute&&lastRoute.mode===mode&&lastRoute.rev===registry.roadRevision&&lastRoute.ref===ref&&
        Math.abs((player.y||0)-lastRoute.y)<2&&Math.abs((target.y||0)-lastRoute.end.y)<2&&
        distance(lastRoute.end,target)<4&&distance(lastRoute,player)<(mode==="drive"?9:4.5))return lastRoute.result;
      const result=registry.graph(mode).route(player,target);
      lastRoute={x:player.x,y:player.y||0,z:player.z,end:{x:target.x,y:target.y||0,z:target.z},ref,mode,result,rev:registry.roadRevision};
      return result;
    }
    return {
      registry,attachWorld,update,range:radarRange,returnTicket:clerk.returnTicket,returnBlocked:clerk.blocked,
      get revision(){return registry.revision+"."+uiRevision;},
      setMarkers(source,values){if(registry.setMarkers(source,values))repaint();},
      setRoads(source,values){if(source==="world")return;registry.setRoads(source,values);repaint();},
      setBuildings(data){if(data){registry.setBuildings(data);repaint();}},
      palette:(source,mode)=>mode==="overview"?PAPER:MINI,
      underlay:(ctx,v,mode)=>underlay(ctx,v,mode,state,registry),
      waypoint:(p,t)=>metroGuide(state.metro,p,t,state.rail)?.point||t,
      view(v,mode){
        if(mode!=="overview")return v;
        const bounds=state.world.bounds;
        if(state.center&&state.zoom>1){
          v.x=clamp(state.center.x,bounds[0],bounds[1]);v.z=clamp(state.center.z,bounds[2],bounds[3]);
        }
        v.scale*=state.zoom;state.view=v;
        return v;
      },
      draw(ctx,v,palette,mode,p,t){
        const big=mode==="overview",guide=metroGuide(state.metro,p,t,state.rail);
        const goal=guide?.point||t,r=guide?.onRail?null:route(p,goal);
        paint(ctx,v,big,state,registry,p,goal,r,guide);
        if(big){
          state.target=t;state.player=p;state.route=r;
          guide?.redraw();
        }
      },
      pick(v,x,y){
        const hit=state.hits.filter(dot=>Math.hypot(dot.x-x,dot.y-y)<=14)
          .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
        state.cluster=hit?.others.length?[hit.marker,...hit.others]:null;
        uiRevision++;
        if(hit)return hit.marker;
        const m=point(v,x,y),[w,e,n,s]=state.world.bounds;
        return m.x<w||m.x>e||m.z<n||m.z>s?null:m;
      },
      destroy(){disposed=true;guide?.destroy();clerk.destroy();if(scheduled)host.cancelAnimationFrame(scheduled);}
    };
  }
  return Object.freeze({create,WorldMetadataRegistry,RoadGraph,modeFor,radarRange,liveMarkers,questMarkers,closestStart,review,guidance,riverClerk,metroAtlas,metroGuide});
});
