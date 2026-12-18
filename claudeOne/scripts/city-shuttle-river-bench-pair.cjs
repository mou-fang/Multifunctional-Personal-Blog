"use strict";
/* Two cold Worlds over the same signed static scene. No actor is reset or
 * relocated for the pre-registered day or southern-arrival sample. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),
  {execFileSync}=require("node:child_process");
const git=(root,...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();
const now=fs.realpathSync(path.resolve(__dirname,".."));
const approvedJS=new Set(["index.html","js/page-registry.js","js/city-shuttle.js","js/city-shuttle-worker.js",
  "js/city-shuttle-life.js","js/city-shuttle-actors.js","js/city-shuttle-street-visits.js","js/city-shuttle-river-bench.js"]);
function trackRendered(){
  const evidence=new Map();
  return {
    data:()=>[...evidence.values()].sort((a,b)=>a.time-b.time),
    observe(w,t,hooks,m,rain){
      for(const p of w.people){
        const a=p.activityTrip,phase=a?.phase;
        if(!a?.anchor.id.startsWith("river-ferry-perch-"))continue;
        const k=a.anchor.id+"/"+phase,s=a.seatProgress;
        if(evidence.has(k)||(phase==="dwell"&&a.seconds<1.4)||
          (phase==="sit-in"||phase==="sit-out")&&(s<.4||s>.65))continue;
        const q=a.slot.pose,x=q[0],z=q[2],camera=[x+1.6,1.88,z-3.2,Math.atan2(-1.6,-3.2),-.16];
        const lighting=require("../js/city-shuttle-lighting");
        const clock=lighting.clock(lighting.secondsAtMinute(m)),weather={time:t,rain};
        let observed=null;
        const frame=w.frame(camera,hooks.ground,16/9,true,null,{clock,weather},(id,pose,profile,mode)=>{
          if(id===p.id)observed={mode,seatBlend:pose.seatBlend??0,benchAnkle:pose.benchAnkle??null};
        });
        const rows=frame.objects.filter(o=>o.owner==="living/person-"+p.id),
          pelvis=rows.find(o=>o.id.endsWith("pelvis")),shoes=rows.filter(o=>/sole--?1$/.test(o.id));
        assert.ok(observed&&pelvis&&shoes.length===2,JSON.stringify({k,id:p.id,observed,pieces:rows.length}));
        evidence.set(k,{site:a.anchor.id,id:p.id,phase,time:t,camera,draw:observed,parts:rows.length,
          pelvisBottom:pelvis.values[1]-pelvis.values[4],actualSoles:shoes.map(o=>o.values[1]-o.values[4])});
      }
    }
  };
}
async function main(){
  assert.ok(process.env.PTA_BASE,"set PTA_BASE to the clean approved before-checkout's claudeOne");
  const old=fs.realpathSync(process.env.PTA_BASE),oldSHA=git(old,"rev-parse","HEAD"),fresh=git(now,"rev-parse","HEAD");
  assert.notEqual(old,now);assert.notEqual(oldSHA,fresh);
  assert.equal(git(old,"status","--porcelain","--untracked-files=no"),"","baseline must contain the actual tracked sources");
  assert.equal(git(now,"status","--porcelain","--untracked-files=no"),"","candidate must be committed");
  git(now,"merge-base","--is-ancestor",oldSHA,fresh);
  const changed=git(now,"diff","--name-only",oldSHA,fresh).split("\n");
  for(const name of changed){
    const file=name.replace(/^claudeOne\//,"");
    assert.ok(approvedJS.has(file)||["scripts/","server/","docs/"].some(x=>file.startsWith(x)),
      "shared static scene cannot be presumed for "+name);
  }
  assert.ok(changed.includes("claudeOne/js/city-shuttle-river-bench.js"));
  const oldApp=require(path.join(old,"js","city-shuttle-life")),freshApp=require("../js/city-shuttle-life");
  const {simulate,packet}=require("./city-shuttle-river-duty-proof.cjs"),{bind,guard,release}=require("./city-shuttle-quality.cjs");
  const file=fs.readFileSync(path.join(old,"js/city-shuttle-quality-snapshot.js"),"utf8"),
    signed=JSON.parse(file.match(/CityShuttleQualitySnapshot=(.*);\s*$/)[1]).body;
  const checked=await bind(signed.worldKey,packet);
  for(const [k,v] of Object.entries(checked))assert.equal(v,signed.index[k],k);
  guard(signed.actors.release,release(),false);
  assert.throws(()=>guard(signed.actors.release,release(),true),/stale resident sample release/);
  console.log(JSON.stringify({before:oldSHA,after:fresh,worldKey:signed.worldKey,identity:checked}));
  const before=simulate("day-and-boarding",oldApp);
  for(const sample of before)console.log(JSON.stringify({variant:"before",...sample}));
  const renderer=trackRendered(),renderErrors=[];
  const after=simulate("day-and-boarding",freshApp,(...args)=>{
    if(renderErrors.length)return;
    try{renderer.observe(...args);}catch(err){renderErrors.push(err.message);}
  });
  for(const sample of after)console.log(JSON.stringify({variant:"after",...sample}));
  console.log(JSON.stringify({observedRenderedFrames:renderer.data(),renderErrors,
    sameCensus:after.map((d,i)=>d.people===before[i].people&&d.metrics.populationSeconds===before[i].metrics.populationSeconds)}));
}
if(require.main===module)main().catch(err=>{console.error(err.stack);process.exitCode=1;});
