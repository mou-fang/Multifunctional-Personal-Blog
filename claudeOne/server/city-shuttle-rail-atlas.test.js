const test=require("node:test");
const assert=require("node:assert/strict");
const Loops=require("../js/city-shuttle-rail-loops");
const World=require("../js/city-shuttle-rail-world");
const Transit=require("../js/city-shuttle-transit");
const Maps=require("../js/city-shuttle-map");
const Atlas=require("../js/city-shuttle-atlas");
const sheet=Atlas.metroAtlas(Loops,World,Transit);
const pin=id=>sheet.markers.find(p=>p.id===id);
const street={x:120,y:.32,z:180};

test("the public rail layer labels the interchange once, omits the erased station and routes to physical street entrances",()=>{
  assert.equal(sheet.markers.length,15);
  assert.equal(new Set(sheet.markers.map(p=>p.id)).size,15);
  assert.equal(pin("ghost404"),undefined);
  assert.equal(pin("icey-jct"),undefined);
  assert.ok(sheet.markers.every(p=>!p.name.includes("404")&&!p.detail.includes("404")));
  assert.equal(pin("icey").lineId,"both");
  assert.equal(new Set(sheet.markers.map(Atlas.review)).size,15);
  const origin=Transit.PASSENGER_SPAWN;
  assert.deepEqual(pin("east").entry,{x:origin.x,y:origin.y,z:origin.z});
  for(const p of sheet.markers){
    const route=Atlas.metroGuide(sheet,street,p);
    assert.deepEqual(route.point,p.entry,p.id);
    assert.ok(p.entry.y>=-.2,p.id);
    if(!Transit.STATIONS.some(s=>s.id===p.id))assert.deepEqual(p.entry,World.access(p.via||p.id).at(-1));
    if(p.via)assert.equal(route.prefix,"先到水晶矿场入口");
  }
  assert.deepEqual(sheet.markers.filter(p=>p.via).map(p=>p.id),["jungle","lab","magma"]);
  const underground={x:455,y:-94,z:1160};
  assert.equal(Atlas.metroGuide(sheet,underground,pin("lab")).short,"本站");
  assert.equal(Atlas.metroGuide(sheet,{...underground,y:.2},pin("lab")).point.x,pin("crystal").entry.x);
});

test("every island gives a boarding side or level change; the train uses actual direction around both seams",()=>{
  const from=(station,target,ride)=>Atlas.metroGuide(sheet,station,pin(target),ride);
  assert.equal(from(Loops.LINES[0].stations.at(-1),"jungle").short,"下楼换乘");
  assert.equal(from(Loops.LINES[1].stations[0],"west").short,"上楼换乘");
  assert.equal(from(Loops.LINES[1].stations[0],"crystal").short,"北侧 · 1 站");
  assert.equal(from(Loops.LINES[1].stations[0],"wild").short,"南侧 · 1 站");
  for(const line of Loops.LINES){
    const stops=line.stations,n=stops.length;
    for(const [i,s] of stops.entries())for(const t of sheet.markers){
      const advice=from(s,t.id);
      assert.ok(advice.onRail&&advice.text&&!advice.text.includes("404"));
      for(const direction of [-1,1]){
        const nextStationId=stops[(i+direction+n)%n].id;
        const v={aboard:true,lineId:line.id,direction,nextStationId};
        const ride=from(s,t.id,v);
        assert.ok(ride.onRail&&!ride.text.includes("404"));
        const hops=Number.parseInt(ride.short,10);
        assert.ok(hops>0&&hops<=n,ride.short);
        const reached=stops[(i+direction*hops+n)%n].id;
        if(t.lineId===line.id)assert.equal(reached,t.id);
        else assert.equal(reached,line.id==="L1"?"icey-jct":"icey");
      }
    }
  }
});

test("both map render passes reuse the sampled closed loops (Path2D probe), without making rails walkable or drivable",t=>{
  const original=global.Path2D;
  global.Path2D=class{
    constructor(){this.ps=[];}
    moveTo(x,z){this.ps.push([x,z]);}
    lineTo(x,z){this.ps.push([x,z]);}
    closePath(){this.closed=true;}
    rect(){} ellipse(){} addPath(){}
  };
  t.after(()=>{if(original)global.Path2D=original;else delete global.Path2D;});
  const a=Atlas.create({starts:[]}),runs=[];
  const noop=()=>{},dummy=()=>({addColorStop:noop});
  const doc={defaultView:{devicePixelRatio:1},body:{dataset:{}},createElement(){return {getContext(){return {fillRect:noop};}};}};
  function surface(w,h){
    const canvas={clientWidth:w,clientHeight:h,ownerDocument:doc};
    const ctx=new Proxy({canvas,createPattern:dummy,createLinearGradient:dummy,measureText:t=>({width:String(t).length*10}),
      stroke(path){if(path?.closed&&path.ps.length>=1200&&["#FF1E6E","#00F0FF"].includes(this.strokeStyle))runs.push(path);}
    },{get:(target,key)=>key in target?target[key]:noop});
    canvas.getContext=()=>ctx;return canvas;
  }
  const big=Maps.create(surface(850,550),{mode:"overview",atlas:a}),mini=Maps.create(surface(160,160),{atlas:a});
  assert.equal(a.registry.roadRevision,1);
  assert.deepEqual([...a.registry.paths.keys()],["world"]);
  assert.equal(a.registry.sources.get("metro").size,15);
  assert.ok(big.draw(street,null));
  assert.ok(mini.draw(street,null));
  assert.equal(runs.length,2);
  for(const [index,line] of Loops.LINES.entries()){
    const path=runs[index];
    assert.equal(path.ps.length,Math.ceil(line.length/12));
    for(let j=0;j<path.ps.length;j+=37){
      const p=Loops.sample(line,j*12);
      assert.ok(Math.hypot(p.x-path.ps[j][0],p.z-path.ps[j][1])<.01);
    }
  }
  const target=pin("lab");
  assert.deepEqual(a.waypoint(street,target),World.access("crystal").at(-1));
  a.update({time:1,vehicle:{aboard:true,lineId:"L2",direction:-1,nextStationId:"magma"}});
  assert.ok(mini.draw({...street,transport:"train-ride"},target));
  assert.equal(runs.length,4);
  assert.equal(runs[0],runs[2]);assert.equal(runs[1],runs[3]);
  assert.equal(a.waypoint(street,target),target);
  a.update({time:2,vehicle:null});
  assert.notEqual(a.waypoint(street,target),target);
  big.dispose();mini.dispose();a.destroy();
});
