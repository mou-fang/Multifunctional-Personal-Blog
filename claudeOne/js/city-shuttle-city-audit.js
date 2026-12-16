/* MOD-11A QA only. Pure, linear-on-roads reporting; no terrain survey runs here. */
(function(root,factory){
  "use strict";
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleCityAudit=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const THRESHOLDS=Object.freeze({road:.35,footprint:.45,emptySide:15,actorTime:.40});
  // Evidence and manifest come from separate generator/verification passes. The
  // manifest is never inferred from evidence or from a list of reported misses.
  const SOURCES=Object.freeze({
    buildings:Object.freeze({manifest:"authored-building-index",evidence:"verified-first-floor-boundaries"}),
    props:Object.freeze({manifest:"authored-street-object-index",evidence:"verified-rendered-street-objects"}),
    voids:Object.freeze({manifest:"buildable-layer-index",evidence:"continuous-flat-space-scan"}),
    actors:Object.freeze({manifest:"resident-time-sample-index",evidence:"verified-purposeful-resident-time"})
  });
  const finite=Number.isFinite, centimeters=n=>Math.round(n*100);
  const coord=n=>finite(n)&&Math.abs(n)<=100000;
  const id=v=>typeof v==="string"&&v.length>0&&v.length<=240&&v.split("/").every(s=>s&&s!=="."&&s!==".."&&!/[\s\u0000-\u001f]/u.test(s));
  const ref=v=>id(v)&&v.includes("/");
  const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
  const record=o=>o&&typeof o==="object"&&!Array.isArray(o);
  function same(a,b){return a.every((v,i)=>v===b[i]);}
  function between3(a,b,c){
    const u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-b[i]);
    return u[0]*v[1]===u[1]*v[0]&&u[0]*v[2]===u[2]*v[0]&&u[1]*v[2]===u[2]*v[1]&&u.reduce((d,n,i)=>d+n*v[i],0)>=0;
  }
  function canonicalLine(points,closed){
    const p=[];
    for(const q of points){
      const c=q.map(centimeters);
      if(p.length&&same(p.at(-1),c))continue;
      // Removing collinear interior points keeps aliases from adding roads
      // merely by resampling the same physical centerline.
      while(p.length>1&&between3(p.at(-2),p.at(-1),c))p.pop();
      p.push(c);
    }
    if(closed&&same(p[0],p.at(-1)))p.pop();
    if(closed&&p.length>3){
      if(between3(p.at(-1),p[0],p[1]))p.shift();
      if(p.length>3&&between3(p.at(-2),p.at(-1),p[0]))p.pop();
    }
    const labels=p.map(q=>q.join(","));
    return closed?"closed:"+ringKey(labels):[labels.join(";"),labels.slice().reverse().join(";")].sort()[0];
  }
  function roadPoints(r,fabric){
    if(r.points!==undefined){
      if(!Array.isArray(r.points)||r.points.length<2||!r.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(coord)))return null;
      return r.points;
    }
    if(!fabric||!["x","z"].includes(r.axis)||![r.start,r.end,r.cross].every(coord)||r.end===r.start)return null;
    // Legacy Fabric entries have X/Z and width, not a reliable centerline Y.
    // Do not invent an incline; authored 3-D lanes may export real points.
    return r.axis==="x"?[[r.start,0,r.cross],[r.end,0,r.cross]]:[[r.cross,0,r.start],[r.cross,0,r.end]];
  }
  const newMeasures=()=>({rawRoutes:0,routes:0,aliases:0,positiveOffAxis:0,nonOrthogonalRoutes:0,
    meters:0,nonOrthogonalMeters:0,knownSlopeMeters:0});
  function add(stats,m){
    stats.routes++;
    stats.positiveOffAxis+=m.off>0;
    stats.nonOrthogonalRoutes+=m.off>m.length*.5;
    stats.meters+=m.length;stats.nonOrthogonalMeters+=m.off;stats.knownSlopeMeters+=m.slope;
  }
  function withRatios(s){
    return {...s,routeShare:s.routes?s.nonOrthogonalRoutes/s.routes:null,
      lengthShare:s.meters?s.nonOrthogonalMeters/s.meters:null};
  }
  function roadAudit(roads,lanes){
    const errors=[],byId=new Set(),byPath=new Map(),aliases=[];
    const motor=newMeasures(),fabric=newMeasures(),footways=newMeasures(),network=newMeasures();
    const TAN_5=Math.tan(5*Math.PI/180);
    const roadsPassed=s=>s.routeShare>THRESHOLDS.road&&s.lengthShare>THRESHOLDS.road;
    function read(data,isFabric){
      if(!Array.isArray(data)||!data.length){errors.push(isFabric?"missing-fabric-lanes":"missing-streets");return;}
      for(const r of data){
        if(!record(r)||!id(r.id)||!finite(r.width)||r.width<=0||
           (r.closed!==undefined&&typeof r.closed!=="boolean")||
           (!isFabric&&(!Number.isInteger(r.lanes)||r.lanes<0))){
          errors.push("invalid-road:"+String(r?.id));continue;
        }
        if(byId.has(r.id)){errors.push("duplicate-road-id:"+r.id);continue;}
        byId.add(r.id);
        const group=isFabric?fabric:r.lanes===0?footways:motor;
        group.rawRoutes++;if(group!==footways)network.rawRoutes++;
        const src=roadPoints(r,isFabric);
        if(!src||(r.closed&&new Set(src.map(p=>p.map(centimeters).join(","))).size<3)){
          errors.push("invalid-road-line:"+r.id);continue;
        }
        const vertices=r.closed&&same(src[0],src.at(-1))?src.slice(0,-1):src;
        if(new Set(vertices.map(p=>p.map(centimeters).join(","))).size!==vertices.length){
          errors.push("repeated-road-vertex:"+r.id);continue;
        }
        const rows=r.closed?[...vertices,vertices[0]]:vertices;
        let length=0,off=0,slope=0,zero=false;
        for(let i=1;i<rows.length;i++){
          const a=rows[i-1],b=rows[i];
          const dx=Math.abs(b[0]-a[0]),dz=Math.abs(b[2]-a[2]),m=Math.hypot(dx,dz);
          if(m<.01){zero=true;break;}
          length+=m;
          if(Math.min(dx,dz)>TAN_5*Math.max(dx,dz)+1e-10)off+=m;
          if(Math.abs(b[1]-a[1])>.01)slope+=m;
        }
        if(zero||!length){errors.push("invalid-road-segment:"+r.id);continue;}
        const key=canonicalLine(rows,Boolean(r.closed));
        if(byPath.has(key)){
          aliases.push({id:r.id,of:byPath.get(key)});
          group.aliases++;if(group!==footways)network.aliases++;
          continue;
        }
        byPath.set(key,r.id);
        const measure={length,off,slope};
        add(group,measure);
        if(group!==footways)add(network,measure);
      }
    }
    read(roads,false);read(lanes,true);
    if(!motor.routes)errors.push("no-usable-motor-roads");
    if(!fabric.routes)errors.push("no-usable-fabric-lanes");
    const result={motor:withRatios(motor),fabric:withRatios(fabric),footways:withRatios(footways),network:withRatios(network)};
    return {...result,status:errors.length?"incomplete":roadsPassed(result.motor)&&roadsPassed(result.network)?"pass":"fail",
      errors,aliases,source:"Streets.ROADS + Fabric.LANES",
      rule:"离轴严格 >5°；单条超过一半水平长度偏轴才计入分子。车行路及车行+巷网各自条数与长度均须 >35%；另列步行主路，不计轨道。"};
  }
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const between=(a,b,c)=>(b[0]-a[0])*(b[0]-c[0])+(b[1]-a[1])*(b[1]-c[1])<=0;
  function intersects(a,b,c,d){
    const m=cross(a,b,c),n=cross(a,b,d),p=cross(c,d,a),q=cross(c,d,b);
    if(!m&&between(a,c,b)||!n&&between(a,d,b)||!p&&between(c,a,d)||!q&&between(c,b,d))return true;
    return Math.sign(m)*Math.sign(n)<0&&Math.sign(p)*Math.sign(q)<0;
  }
  function ringKey(labels){
    // Start at the least vertex, so changes to the start index or winding have
    // no effect. Closed centerlines can touch a vertex twice, unlike polygons.
    let out=null,min=labels.reduce((a,b)=>a<b?a:b);
    for(const order of [labels,labels.slice().reverse()])for(let i=0;i<order.length;i++)if(order[i]===min){
      const s=order.slice(i).concat(order.slice(0,i)).join(";");
      if(out===null||s<out)out=s;
    }
    return out;
  }
  function outline(raw){
    if(!Array.isArray(raw)||raw.length<3||raw.length>256||!raw.every(p=>Array.isArray(p)&&p.length===2&&p.every(coord)))return null;
    const p=raw.map(q=>q.map(centimeters));
    if(same(p[0],p.at(-1)))p.pop();
    if(p.length<3||new Set(p.map(q=>q.join(","))).size!==p.length)return null;
    let edit=true;
    while(edit&&p.length>3){
      edit=false;
      for(let i=0;i<p.length;i++){
        const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length];
        if(cross(a,b,c)===0&&between(a,b,c)){p.splice(i,1);edit=true;break;}
      }
    }
    let area=0;
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length;
      if(Math.hypot(p[j][0]-p[i][0],p[j][1]-p[i][1])<10)return null;
      area+=p[i][0]*p[j][1]-p[j][0]*p[i][1];
      for(let k=i+1;k<p.length;k++){
        const l=(k+1)%p.length;
        if(j===k||l===i)continue;
        if(intersects(p[i],p[j],p[k],p[l]))return null;
      }
    }
    if(Math.abs(area)<20000)return null; // At least one square metre of actual first floor.
    const sine=Math.sin(2*Math.PI/180);
    const rectangle=p.length===4&&p.every((b,i)=>{
      const a=p[(i+3)%4],c=p[(i+1)%4];
      const u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]];
      return Math.abs(u[0]*v[0]+u[1]*v[1])<=sine*Math.hypot(...u)*Math.hypot(...v);
    });
    return {nonRectangular:!rectangle,key:ringKey(p.map(q=>q.join(",")))};
  }
  function validate(name,worldKey,manifest,evidence,read){
    const errors=[],ids=new Set(),records=new Map();
    const source=SOURCES[name];
    if(!sha(worldKey))errors.push("missing-scene-fingerprint");
    if(!record(manifest)||manifest.source!==source.manifest||manifest.scene!==worldKey||
      !Array.isArray(manifest.ids)||!manifest.ids.length){
      errors.push("missing-or-invalid-authoritative-manifest");
    }else for(const entry of manifest.ids){
      if(!ref(entry)||ids.has(entry))errors.push("bad-or-duplicate-manifest-id:"+String(entry));
      else ids.add(entry);
    }
    const attributable=sha(worldKey)&&record(evidence)&&evidence.source===source.evidence&&evidence.scene===worldKey&&
      ["partial","complete"].includes(evidence.coverage)&&Array.isArray(evidence.records)&&evidence.records.length>0;
    if(!attributable||evidence.coverage!=="complete")errors.push("missing-or-incomplete-evidence");
    const seen=new Set();
    if(attributable)for(const r of evidence.records){
      if(!record(r)||!ref(r.id)||seen.has(r.id)){errors.push("bad-or-duplicate-record-id:"+String(r?.id));continue;}
      seen.add(r.id);
      if(!ids.has(r.id)){errors.push("not-in-authoritative-manifest:"+r.id);continue;}
      const out=read(r);
      if(out===null){errors.push("invalid-or-duplicate-record:"+r.id);continue;}
      records.set(r.id,out);
    }
    const missing=Array.from(ids).filter(k=>!records.has(k));
    if(missing.length)errors.push("unverified-count:"+missing.length);
    return {complete:errors.length===0,errors,records,missing,expected:ids.size||null};
  }
  function meta(v){
    return {status:v.complete?"pass":"incomplete",expected:v.expected,
      observed:v.records.size,missing:v.missing,errors:v.errors};
  }
  function buildingAudit(world,m,e){
    const outlines=new Set(),refs=new Set();
    const v=validate("buildings",world,m,e,r=>{
      if(!ref(r.boundaryRef)||refs.has(r.boundaryRef)||!coord(r.floorY))return null;
      const polygon=outline(r.firstFloor);
      if(!polygon||outlines.has(polygon.key))return null;
      refs.add(r.boundaryRef);outlines.add(polygon.key);return polygon.nonRectangular;
    });
    const observedNonRectangular=Array.from(v.records.values()).filter(Boolean).length;
    const share=v.complete?observedNonRectangular/v.records.size:null;
    return {...meta(v),observedNonRectangular,share,status:!v.complete?"incomplete":share>THRESHOLDS.footprint?"pass":"fail"};
  }
  function propAudit(world,m,e){
    const instances=new Set();
    const v=validate("props",world,m,e,r=>{
      if(!Array.isArray(r.instanceRefs)||!r.instanceRefs.length||!r.instanceRefs.every(ref)||
        new Set(r.instanceRefs).size!==r.instanceRefs.length||r.instanceRefs.some(k=>instances.has(k)))return null;
      let key=null;
      if(r.kind==="vehicle"&&["curb","garage","lot","interior"].includes(r.placement)&&typeof r.stationary==="boolean"){
        if(r.placement==="curb"&&r.stationary)key="roadsideParked";
      }else if(r.kind==="sign"&&["projecting","flush","freestanding"].includes(r.mount)){
        if(r.mount==="projecting")key="projectingSigns";
      }else if(r.kind==="street-prop"&&finite(r.groundY)&&finite(r.y)&&
         ["native-webgl2-instanced","other"].includes(r.render)){
        if(r.render==="native-webgl2-instanced"&&r.y>=r.groundY&&r.y-r.groundY<=4)key="eyeLevelProps";
      }else return null;
      r.instanceRefs.forEach(k=>instances.add(k));
      return {key,n:r.instanceRefs.length};
    });
    const observedCounts={roadsideParked:0,projectingSigns:0,eyeLevelProps:0,eyeLevelInstances:0};
    for(const {key,n} of v.records.values())if(key){
      observedCounts[key]++;
      if(key==="eyeLevelProps")observedCounts.eyeLevelInstances+=n;
    }
    const represented=observedCounts.roadsideParked>0&&observedCounts.projectingSigns>0&&observedCounts.eyeLevelInstances>0;
    return {...meta(v),observedCounts,counts:v.complete?observedCounts:null,
      status:!v.complete?"incomplete":represented?"pass":"fail",
      scope:"分类账计数；数量不代替每 15–25m 成组布置的独立验收。"};
  }
  const bounds=b=>Array.isArray(b)&&b.length===4&&b.every(coord)&&b[0]<b[2]&&b[1]<b[3];
  const contains=(a,b)=>b[0]>=a[0]&&b[1]>=a[1]&&b[2]<=a[2]&&b[3]<=a[3];
  function vacancyAudit(world,m,e){
    const areas=new Set(),rects=new Set(),domains=new Map(),refs=new Set();
    let invalidDomain=!Array.isArray(m?.regions)||!Array.isArray(m?.ids)||m.regions.length!==m.ids.length;
    if(Array.isArray(m?.regions))for(const domain of m.regions){
      if(!record(domain)||!ref(domain.id)||!bounds(domain.bounds)||!id(domain.layer)||domains.has(domain.id)){
        invalidDomain=true;continue;
      }
      domains.set(domain.id,domain);
    }
    const v=validate("voids",world,m,e,r=>{
      const domain=domains.get(r.id);
      if(!domain||!bounds(r.bounds)||!same(domain.bounds,r.bounds)||r.layer!==domain.layer||
         !ref(r.scanRef)||refs.has(r.scanRef)||!Array.isArray(r.emptyRects))return null;
      const area=r.layer+":"+r.bounds.map(centimeters).join(",");
      if(areas.has(area))return null;
      if(r.state==="excluded"){
        if(!["water","slope","active-traffic","playable-space"].includes(r.reason)||r.emptyRects.length)return null;
        refs.add(r.scanRef);areas.add(area);return {scanned:false,found:[]};
      }
      if(r.state!=="scanned")return null;
      const keys=new Set(),found=[];
      for(const b of r.emptyRects){
        if(!bounds(b)||!contains(r.bounds,b))return null;
        const k=r.layer+":"+b.map(centimeters).join(",");
        if(rects.has(k)||keys.has(k))return null;
        keys.add(k);
        if(b[2]-b[0]>THRESHOLDS.emptySide&&b[3]-b[1]>THRESHOLDS.emptySide)found.push(b.slice());
      }
      refs.add(r.scanRef);keys.forEach(k=>rects.add(k));areas.add(area);return {scanned:true,found};
    });
    if(invalidDomain){v.complete=false;v.errors.push("invalid-authoritative-layer-bounds");}
    const observedEmpty=Array.from(v.records,([id,r])=>r.found.map(rect=>({id,rect}))).flat();
    const actuallyScanned=Array.from(v.records.values()).filter(r=>r.scanned).length;
    if(v.complete&&!actuallyScanned){v.complete=false;v.errors.push("no-buildable-layer-scanned");}
    return {...meta(v),observedEmpty,count:v.complete?observedEmpty.length:null,
      status:!v.complete?"incomplete":observedEmpty.length?"fail":"pass"};
  }
  function actorsAudit(world,m,e){
    const refs=new Set();
    const v=validate("actors",world,m,e,r=>{
      if(!ref(r.sampleRef)||refs.has(r.sampleRef)||!finite(r.personSeconds)||r.personSeconds<=0||
         !finite(r.purposefulSeconds)||r.purposefulSeconds<0||r.purposefulSeconds>r.personSeconds)return null;
      refs.add(r.sampleRef);return r;
    });
    let total=0,purposeful=0;
    for(const r of v.records.values()){total+=r.personSeconds;purposeful+=r.purposefulSeconds;}
    const share=v.complete?purposeful/total:null;
    return {...meta(v),observedPersonSeconds:total,observedPurposefulSeconds:purposeful,share,
      status:!v.complete?"incomplete":share>=THRESHOLDS.actorTime?"pass":"fail"};
  }
  function report(input={}){
    const {roads,lanes,worldKey,manifests={},evidence={}}=input??{};
    const result={version:1,scope:"MOD-11A city build QA",thresholds:THRESHOLDS,scene:sha(worldKey)?worldKey:null,
      roads:roadAudit(roads,lanes),
      buildings:buildingAudit(worldKey,manifests?.buildings,evidence?.buildings),
      props:propAudit(worldKey,manifests?.props,evidence?.props),
      voids:vacancyAudit(worldKey,manifests?.voids,evidence?.voids),
      actors:actorsAudit(worldKey,manifests?.actors,evidence?.actors)};
    const states=["roads","buildings","props","voids","actors"].map(k=>result[k].status);
    return {...result,status:states.every(s=>s==="pass")?"pass":states.includes("incomplete")?"incomplete":"fail"};
  }
  function log(input,logger=globalThis.console){
    const r=report(input);
    const pct=x=>x===null?"未核验":(x*100).toFixed(2)+"%";
    const fmt=s=>"路线一半以上偏轴 "+pct(s.routeShare)+"（"+s.nonOrthogonalRoutes+"/"+s.routes+"） / 偏轴里程 "+pct(s.lengthShare);
    logger?.info?.("[MOD-11A 城市生成质检] "+r.status+" | 车行 "+fmt(r.roads.motor)+" | 巷网 "+fmt(r.roads.fabric)+" | 合计 "+fmt(r.roads.network)+" | 首层异形 "+pct(r.buildings.share)+" | 路边静车/挑牌/人眼层原生实例 "+(r.props.counts?[r.props.counts.roadsideParked,r.props.counts.projectingSigns,r.props.counts.eyeLevelInstances].join("/"):"未核验")+" | >15×15m 空地 "+(r.voids.count??"未核验")+" | 目的驻留 "+pct(r.actors.share),r);
    return r;
  }
  return Object.freeze({THRESHOLDS,SOURCES,roadAudit,outline,report,log});
});
