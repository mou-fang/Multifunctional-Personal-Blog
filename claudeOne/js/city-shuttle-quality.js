/* MOD-11A, read only. This is an index into offline results, NOT a second
 * city generator or an in-game physics pass. The index binds both buffers
 * actually read by batches(), their source order, and the run recipes.
 * Each WebCrypto call copies at most one MiB. Keep no packet after the check. */
(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleQuality=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const PROTOCOL="city-qa/1",BLOCK=1048576,STRIDE=26;
  const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
  const count=x=>Number.isSafeInteger(x)&&x>=0;
  const positive=x=>count(x)&&x>0;
  const ref=x=>typeof x==="string"&&x.length<=240&&x.includes("/")&&!/[\s\u0000-\u001f]/u.test(x);
  function check(ok){if(!ok)throw Error("Unverified city summary");}
  function fields(x,list){
    check(x&&typeof x==="object"&&!Array.isArray(x));
    const keys=list.split(" ");
    check(Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)));
  }
  const utf8=value=>new TextEncoder().encode(JSON.stringify(value));
  async function digest(bytes,subtle){
    check(bytes.byteLength<=BLOCK);
    const out=new Uint8Array(await subtle.digest("SHA-256",bytes));
    check(out.length===32);
    return Array.from(out,x=>x.toString(16).padStart(2,"0")).join("");
  }
  // Ordered SHA-256 block commitments, length- and domain-separated. These
  // are lookup keys, not the contiguous full-world SHA-256. That SHA is
  // recomputed independently over both full streams by the offline builder.
  async function blocks(label,bytes,subtle,live){
    const parts=[];
    for(let i=0;i<bytes.byteLength;i+=BLOCK){
      check(live());
      parts.push(await digest(bytes.subarray(i,i+BLOCK),subtle));
    }
    return digest(utf8([PROTOCOL,label,BLOCK,bytes.byteLength,parts]),subtle);
  }
  function recipes(runs,objects){
    let at=0;
    check(Array.isArray(runs)&&runs.length>0);
    return utf8(runs.map(r=>{
      if(Object.hasOwn(r,"roads")){
        fields(r,"at roads");
        const ids=r.roads;
        check(count(r.at)&&r.at>=at&&r.at<=objects&&Array.isArray(ids)&&ids.length>=3&&ids.length%2===1);
        at=r.at;
        for(let i=0;i<ids.length;i+=2){
          check(typeof ids[i]==="string"&&ids[i].length);
          if(i){
            check(positive(ids[i-1])&&at+ids[i-1]<=objects);
            at+=ids[i-1];
          }
        }
        return ["roads",ids,r.at];
      }
      const kind=["road","surface","rail","alley","stops"].find(k=>Object.hasOwn(r,k));
      check(kind&&typeof r[kind]==="string"&&r[kind].length>0&&count(r.at)&&r.at>=at&&r.at<=objects);
      at=r.at;
      const row=[kind,r[kind],at];
      if(kind==="alley"||kind==="stops"){
        // Old paving runs have no flag. Commit the exact additional
        // field for facade or glass replay, rejecting mixed versions.
        const flag=kind==="stops"?null:r.v===2?"v":r.fronts===1?"fronts":null;
        if(kind==="stops")check(/^[1-9a-f][0-9a-f]{0,2}$/.test(r.stops));
        fields(r,"at "+kind+" kept relief"+(flag?" "+flag:""));
        check(positive(r.kept)&&positive(r.relief)&&at+r.kept<=objects);
        row.push(r.kept,r.relief);
        if(flag)row.push(flag,r[flag]);
      }else fields(r,"at "+kind);
      return row;
    }));
  }
  function order(base,layers){
    // The paint flag plus both offsets determine exactly which row is drawn.
    // Use starts in each original buffer; no concatenation or per-row copy.
    const cursor=[0,0],spans=layers.spans;
    check(Array.isArray(spans)&&spans.length>0);
    const out=new Uint32Array(spans.length*3);
    for(let i=0;i<spans.length;i++){
      const {paint,start,end}=spans[i],k=paint?1:0;
      check(typeof paint==="boolean"&&start===cursor[k]&&positive(end)&&end>start&&
        end%STRIDE===0&&end<=(paint?layers.packed:base).length);
      cursor[k]=end;
      out[3*i]=k;out[3*i+1]=start;out[3*i+2]=end;
    }
    check(cursor[0]===base.length&&cursor[1]===layers.packed.length);
    return new Uint8Array(out.buffer);
  }
  async function identity(base,runs,layers,subtle=globalThis.crypto?.subtle,live=()=>true){
    const visual=layers?.packed;
    for(const p of [base,visual])check(p instanceof Float32Array&&p.length&&p.length%STRIDE===0);
    const bytes=p=>new Uint8Array(p.buffer,p.byteOffset,p.byteLength);
    const compactObjects=base.length/STRIDE,visualObjects=visual.length/STRIDE;
    const recipe=await blocks("runs",recipes(runs,compactObjects),subtle,live);
    const layout=await blocks("layout",order(base,layers),subtle,live);
    const paint=await blocks("visual",bytes(visual),subtle,live);
    const compact=await blocks("compact",bytes(base),subtle,live);
    return {compactObjects,visualObjects,recipe,layout,paint,compact};
  }
  function roadKey(roads){
    check(["pass","fail"].includes(roads.status)&&!roads.errors.length);
    return ["motor","fabric","network"].map(k=>{
      const a=roads[k];
      check(positive(a.routes)&&count(a.nonOrthogonalRoutes)&&a.nonOrthogonalRoutes<=a.routes&&
        Number.isFinite(a.meters)&&a.meters>0&&Number.isFinite(a.nonOrthogonalMeters)&&
        a.nonOrthogonalMeters>=0&&a.nonOrthogonalMeters<=a.meters);
      return [a.routes,a.nonOrthogonalRoutes,Math.round(a.meters*1000),Math.round(a.nonOrthogonalMeters*1000)];
    });
  }
  function validate(data,roads,objects){
    fields(data,"protocol worldKey index roads buildings props voids actors");
    const {protocol,worldKey,index,buildings:b,props:p,voids:v,actors:a}=data;
    check(protocol===PROTOCOL&&sha(worldKey));
    fields(index,"compactObjects visualObjects recipe layout paint compact");
    check(positive(index.compactObjects)&&positive(index.visualObjects)&&objects===index.compactObjects);
    check([index.recipe,index.layout,index.paint,index.compact].every(sha));
    check(JSON.stringify(data.roads)===JSON.stringify(roadKey(roads)));
    fields(b,"observed expected nonRectangular pending");
    check(positive(b.observed)&&positive(b.expected)&&count(b.pending)&&b.observed+b.pending===b.expected&&
      count(b.nonRectangular)&&b.nonRectangular<=b.observed);
    fields(p,"sites observed expected components roadsideParked lotParked projectingSigns eyeLevelProps eyeLevelInstances eyeCentres");
    check(Object.values(p).every(count)&&p.sites>0&&p.sites<=p.observed&&p.observed===p.expected&&
      p.roadsideParked+p.lotParked+p.projectingSigns+p.eyeLevelProps<=p.observed&&
      p.eyeCentres<=p.eyeLevelInstances&&p.eyeLevelProps<=p.eyeLevelInstances&&
      p.eyeLevelInstances+p.observed-p.eyeLevelProps<=p.components&&p.components<=objects+index.visualObjects);
    fields(v,"method observed expected pending witnesses");
    check(/^halo-centre-sweep-v[1-9]\d*$/.test(v.method)&&positive(v.expected)&&positive(v.observed));
    check(Array.isArray(v.pending)&&v.pending.every(ref)&&new Set(v.pending).size===v.pending.length&&
      v.pending.length+v.observed===v.expected&&Array.isArray(v.witnesses));
    const keys=new Set(),ids=new Set();
    for(const row of v.witnesses){
      fields(row,"id rect");
      check(ref(row.id)&&!v.pending.includes(row.id)&&Array.isArray(row.rect)&&row.rect.length===4&&
        row.rect.every(x=>Number.isFinite(x)&&Math.abs(x)<=100000));
      const [x,z,r,s]=row.rect;
      check(r-x>15&&s-z>15);
      const key=row.rect.map(x=>Math.round(x*100)).join(",");
      check(!keys.has(key));keys.add(key);ids.add(row.id);
    }
    check(ids.size<=v.observed);
    fields(a,"site minute weather duration uniqueResidents personSeconds purposefulSeconds release");
    check(Array.isArray(a.release)&&a.release.length>=3&&a.release.every((row,i)=>Array.isArray(row)&&
      row.length===2&&typeof row[0]==="string"&&/^city-shuttle-(?:[\w-]+\.js\?v=[\w.-]+|[a-f0-9]+\.wasm)$/.test(row[0])&&
      sha(row[1])&&(!i||a.release[i-1][0]<row[0])));
    for(const file of ["worker","life","night-cast","night-story","night-lot","street-visits"])
      check(a.release.some(([id])=>id.startsWith("city-shuttle-"+file+".js?v=")));
    check(a.release.some(([id])=>id.endsWith(".wasm")));
    check(a.site==="neon/night-street"&&a.minute===1270&&a.weather==="dry"&&a.duration===7.2&&
      positive(a.uniqueResidents)&&Number.isFinite(a.personSeconds)&&a.personSeconds>0&&
      a.personSeconds<=a.duration*a.uniqueResidents+.0001&&Number.isFinite(a.purposefulSeconds)&&
      a.purposefulSeconds>=0&&a.purposefulSeconds<=a.personSeconds);
  }
  async function verify(offline,roads,objects,base,runs,layers,subtle=globalThis.crypto?.subtle,live=()=>true){
    try{
      fields(offline,"body checksum");
      check(live()&&sha(offline.checksum));
      // Freeze the exact small JSON bytes under test, not a global which
      // another page mount might replace while digest() awaits its result.
      const json=JSON.stringify(offline.body);
      check(json.length<=65536);
      const body=JSON.parse(json);
      validate(body,roads,objects);
      check(await digest(new TextEncoder().encode(json),subtle)===offline.checksum);
      check(base.length===objects*STRIDE&&layers.packed.length===body.index.visualObjects*STRIDE);
      const actual=await identity(base,runs,layers,subtle,live);
      check(live()&&Object.keys(actual).every(k=>actual[k]===body.index[k]));
      return body;
    }catch{return null;}
  }
  const percent=n=>(100*n).toFixed(2)+"%";
  function publish(audit,roads,body,logger,resources){
    const {worldKey,index,buildings:b,props:p,voids:v,actors:a}=body;
    const {roadsideParked,projectingSigns,eyeLevelProps,eyeLevelInstances}=p;
    const {release,...sample}=a;
    const matches=Array.isArray(resources)&&resources.length===release.length&&
      release.every(([id],i)=>resources[i]===id);
    const result={version:1,scope:"MOD-11A city build QA",thresholds:audit.THRESHOLDS,scene:worldKey,
      status:"incomplete",source:"offline samples matched to rendered geometry",index,roads,
      buildings:{status:"incomplete",observed:b.observed,expected:b.expected,pending:b.pending,
        observedNonRectangular:b.nonRectangular,share:null},
      props:{status:"incomplete",observed:p.observed,expected:p.expected,sites:p.sites,components:p.components,
        observedCounts:{roadsideParked,projectingSigns,eyeLevelProps,eyeLevelInstances},
        verifiedLotCars:p.lotParked,eyeCentreInstances:p.eyeCentres,counts:null},
      voids:{status:"incomplete",observed:v.observed,expected:v.expected,method:v.method,
        missing:v.pending,observedEmpty:v.witnesses,count:null},
      actors:{status:"incomplete",localSample:matches?sample:null,share:null}};
    const route=m=>m.nonOrthogonalRoutes+"/"+m.routes+"（"+percent(m.routeShare)+"），里程 "+percent(m.lengthShare);
    const line=[
      "[MOD-11A 城市生成质检] 未完成 · 离线样本与本次场景匹配",
      "车行偏轴 "+route(roads.motor)+"；巷网 "+route(roads.fabric)+"；合计 "+route(roads.network)+
        "。车行与合计条数、里程均须 >35%："+(roads.status==="pass"?"达标":"未达标"),
      "首层已核 "+b.observed+"/"+b.expected+" 个登记地址，待核 "+b.pending+
        "；其中异形 "+b.nonRectangular+"/"+b.observed+"（"+percent(b.nonRectangular/b.observed)+"）。全城 >45% 未核验",
      "街物已核 "+p.observed+"/"+p.expected+" 件登记物（"+p.sites+" 处）：路边静车 "+roadsideParked+
        "，场内另停 "+p.lotParked+"；伸出式招牌 "+projectingSigns+"；0–4m 道具 "+eyeLevelProps+
        " 件、原生实例 "+eyeLevelInstances+" 个（中心在层内 "+p.eyeCentres+"）。全城总数未核验",
      ">15×15m 空地：已核 "+v.observed+"/"+v.expected+" 个分层窗口，待核 "+v.pending.length+"；"+
        (v.witnesses.length?"已证实 "+v.witnesses.length+" 个空白矩形，非地块总数":"已核样本未见正例")+"。全城未核验",
      matches?"目的驻留仅举例（离线短时预览，不替代统计）：霓虹不夜街 21:10 晴天 "+a.duration+" 秒，"+a.uniqueResidents+" 人中按人秒计 "+
        a.purposefulSeconds.toFixed(1)+"/"+a.personSeconds.toFixed(1)+"（"+percent(a.purposefulSeconds/a.personSeconds)+"）。全城 ≥40% 未核验":
        "目的驻留未核验（运行模块未匹配，未引用离线人秒）"
    ].join("\n");
    logger?.info?.(line,result);
  }
  // A mount begins at Worker ready, but is eligible for a matching sample
  // only when the first static upload actually supplied both of its views.
  // Missing hooks (e.g. an older cached renderer) keep the usual road-only
  // report. No timer, hash or stored packet on subsequent dynamic draws.
  function start({audit,snapshot,objects,input,live,resources,logger=globalThis.console,
    defer=task=>setTimeout(task,0),subtle}){
    let once=false;
    const fallback=()=>{if(live())audit.log(input,logger);};
    function read(base,runs,layers){
      if(once)return;
      once=true;
      try{
        defer(async()=>{
          if(!live())return;
          const roads=audit.roadAudit(input.roads,input.lanes);
          const verified=await verify(snapshot,roads,objects,base,runs,layers,subtle,live);
          if(!verified)return fallback();
          if(live())publish(audit,roads,verified,logger,resources);
        });
      }catch{fallback();}
    }
    function finish(){
      if(!once){once=true;fallback();}
    }
    return {read,finish};
  }
  return Object.freeze({PROTOCOL,BLOCK,identity,roadKey,validate,verify,start});
});
