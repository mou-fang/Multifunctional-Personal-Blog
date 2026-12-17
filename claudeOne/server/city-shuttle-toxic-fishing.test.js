'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const Fishing=require('../js/city-shuttle-toxic-fishing');
const {TABLE,PEGS,SPAWN,SPECIES}=Fishing;
const box=p=>JSON.parse(JSON.stringify(p));
function play({rain=0,...opts}={}){
  const game=Fishing.create(opts);
  let p=TABLE,dt=.10;
  const state=()=>game.update({p,dt:0,rain});
  function at(next){p=next;return state();}
  function step(count=1){for(let i=0;i<count;i++)game.update({p,dt,rain});return game.view();}
  function expect(fn,cap=155){
    for(let i=0;i<cap&&!fn(game.view());i++)step();
    assert.ok(fn(game.view()),JSON.stringify(game.view()));
    return game.view();
  }
  function press(key){
    const v=game.view();
    const packet={key,at:v.at,serial:v.serial,score:9999,spawn:{...TABLE}};
    assert.equal(game.act(packet,p),true,JSON.stringify(v));
    assert.equal(game.act(packet,p),false,"double action consumed");
    return state();
  }
  function begin(){at(TABLE);press("E");}
  function cast(peg,style="land"){
    assert.equal(at(peg).phase,"ready");
    press("E");
    if(style==="early"){press("E");return null;}
    expect(v=>v.pulse==="tap");
    if(style==="cancel"){press("F");return null;}
    expect(v=>v.pulse==="sink");
    if(style==="miss"){expect(v=>v.phase==="ready");return null;}
    press("E");
    if(style==="lose"){
      for(let i=0;i<2;i++){
        const v=expect(o=>o.pulse==="pull"||o.pulse==="give");
        press(v.pulse==="pull"?"F":"E");
      }
      assert.equal(game.view().phase,"ready");
      return null;
    }
    if(style==="recover"){
      const v=expect(o=>o.pulse==="pull"||o.pulse==="give");
      press(v.pulse==="pull"?"F":"E");
      assert.ok(game.view().line.includes("动作反了"));
    }
    while(game.view().phase==="fight"){
      const v=expect(o=>o.pulse==="pull"||o.pulse==="give");
      press(v.pulse==="pull"?"E":"F");
    }
    assert.equal(game.view().phase,"landed");
    const item=game.world().id;
    assert.equal(game.view().line.includes(SPECIES[item].name),true);
    press("F");
    if(item==="third")assert.match(game.view().line,/左眼.*中眼.*右眼/);
    press("E");
    return item;
  }
  function submit(){
    assert.equal(at(TABLE).phase,"finish");
    press("E");
    const memo=game.takeLedger();
    assert.ok(memo);
    assert.equal(game.takeLedger(),null,"one save update only");
    return memo;
  }
  state();
  return {game,state,at,step,expect,press,begin,cast,submit};
}
test('registered shore points have three different literal targets, height gates and occlusion',()=>{
  assert.equal(new Set(PEGS.map(p=>p.id)).size,3);
  assert.equal(new Set(PEGS.map(p=>p.cast.x)).size,3);
  assert.ok(PEGS.every(p=>p.cast.x>2851.5&&p.x<2851.5));
  assert.equal(Fishing.near(TABLE),TABLE);
  assert.equal(Fishing.near(TABLE,()=>false),null);
  assert.equal(Fishing.near({...PEGS[1],y:PEGS[1].y+2}),null);
  assert.equal(Fishing.near({x:NaN,y:0,z:0}),null);
  assert.equal(Fishing.near(SPAWN),null);
});
test('onsite rules, three attempts in any order, real species differ and record unlocks after weigh-in only',()=>{
  const s=play();
  const r=s.press("F");
  assert.equal(r.phase,"rules");assert.match(r.line,/沉漂再提/);
  s.press("E");
  for(const [i,expected] of [[1,"third"],[0,"mirror"],[2,"glove"]]){
    assert.equal(s.cast(PEGS[i]),expected);
    assert.equal(s.at(PEGS[i]).e,"","a used peg cannot fish again");
    assert.equal(s.game.takeLedger(),null,"casts are not prematurely committed");
  }
  const data=s.submit();
  assert.equal(data.best,8);assert.equal(data.rounds,1);assert.equal(data.revision,1);
  assert.deepEqual(data.fish,{mirror:1,third:1,shade:0,glove:1});
  assert.equal(s.game.view().badge,true);
  assert.match(s.game.view().line,/新纪录/);
  assert.deepEqual(play({ledger:box(data)}).game.record(),data);
  // Reading the ledger can't affect the saved scoreboard.
  data.fish.third=99;assert.equal(s.game.record().fish.third,1);
});
test('bad hook timing, ignored full submersion, and a choice to clear the line all cost one attempt, not a score',()=>{
  const s=play({rain:.89});s.begin();
  assert.equal(s.cast(PEGS[0],"early"),null);
  assert.match(s.game.view().line,/提早了/);
  assert.equal(s.cast(PEGS[1],"miss"),null);
  assert.match(s.game.view().line,/下班了/);
  assert.equal(s.cast(PEGS[2],"cancel"),null);
  const data=s.submit();
  assert.equal(data.best,0);assert.equal(data.rounds,1);
  assert.ok(Object.values(data.fish).every(v=>v===0));
});
test('wrong release has a single recoverable fault; doing the opposite cue twice loses a fish',()=>{
  const s=play({rain:1});s.begin();
  assert.equal(s.cast(PEGS[0],"recover"),"mirror");
  assert.equal(s.cast(PEGS[1],"lose"),null);
  assert.match(s.game.view().line,/线断了|钩滑开了/);
  const s2=play();s2.begin();assert.equal(s2.cast(PEGS[1]),"third");
});
test('board records and unfinished casts cannot be forged or lost when changing spots, moving away or pausing',()=>{
  const data={v:1,best:8,rounds:1,revision:1,fish:{third:1}};
  let blocks=false;
  const s=play({ledger:data,reach:()=>!blocks});
  s.begin();const v=s.at(PEGS[1]);const packet={key:"E",at:v.at,serial:v.serial};
  assert.equal(s.game.act(packet,TABLE),false);
  blocks=true;assert.equal(s.game.act(packet,PEGS[1]),false);
  blocks=false;assert.equal(s.game.act({...packet,serial:v.serial-1},PEGS[1]),false);
  assert.equal(s.game.act(packet,PEGS[1]),true);
  assert.equal(s.game.act(packet,PEGS[1]),false);
  assert.ok(s.game.world());
  assert.equal(s.at(PEGS[2]).attempt,1);
  assert.equal(s.game.world(),null);
  assert.equal(s.game.update({p:{...TABLE,x:TABLE.x-33},dt:1}),null);
  assert.equal(s.game.takeLedger(),null);
  assert.equal(s.at(TABLE).best,8);
  assert.equal(s.game.update({p:TABLE,busy:true,dt:.1}),null);
  assert.equal(s.at(TABLE).active,false);
});
test('an explicit no-register action leaves identical results; quick replays use different casts and cap integer codecs',()=>{
  const s=play({seed:2});s.begin();
  for(const peg of PEGS)s.cast(peg);
  assert.equal(s.submit().best,8);
  s.press("E");
  const choices=PEGS.map(p=>s.cast(p));
  assert.ok(choices.some((id,i)=>id!==["mirror","third","glove"][i]));
  s.at(TABLE);s.press("F");
  assert.equal(s.game.takeLedger(),null);
  assert.equal(s.game.record().rounds,1);
  for(const raw of [null,{}, {v:3,best:9},{v:1,best:Infinity,rounds:-1,fish:{third:"6",other:300}}]){
    const data=play({ledger:raw}).game.record();
    assert.deepEqual(data,{v:1,revision:0,rounds:0,best:0,fish:{mirror:0,third:0,shade:0,glove:0}});
  }
});
test('timing and 3D/audio events stay deterministic across dry and wet windows; no rapid flash required',()=>{
  for(const rain of [0,.35,.75,1]){
    const s=play({rain});s.begin();s.at(PEGS[1]);s.press("E");
    s.expect(v=>v.pulse==="still");
    let sound=s.game.takeSound();
    assert.equal(sound.kind,"splash");assert.ok(sound.at.x>2851.5);
    assert.equal(s.game.takeSound(),null);
    s.expect(v=>v.pulse==="tap");
    assert.match(s.game.view().line,/浮漂轻敲/);
    s.expect(v=>v.pulse==="sink");
    assert.equal(s.game.takeSound().kind,"strike");
    assert.match(s.game.view().line,/沉没/);
    s.press("E");
    assert.equal(s.game.view().pulse,"listen");
    for(const key of ["F","E","F","E"]){
      const v=s.expect(o=>o.pulse==="pull"||o.pulse==="give");
      assert.equal(v.pulse,key==="F"?"give":"pull");
      assert.ok(Number.isFinite(v.tension));
      s.press(key);
    }
    assert.equal(s.game.world().phase,"landed");
    assert.equal(s.game.world().id,"third");
  }
});

test('actual station exit, apron seam, three shore pegs and weigh-in desk are linked by native walking both ways',t=>{
  const fs=require('node:fs'),path=require('node:path');
  const Scene=require('../js/city-shuttle-scene'),City=require('../js/city-shuttle-city');
  const Rail=require('../js/city-shuttle-rail-world'),Lot=require('../js/city-shuttle-toxic-fishing-lot');
  const theApp=path.resolve(__dirname,'..'),url=fs.readFileSync(path.join(theApp,'js/city-shuttle-engine-url.js'),'utf8').split('"')[1];
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(theApp,url)))).exports;
  const resident=Scene.PLAYER_SPAWNS.find(p=>p.id===Fishing.ID);
  assert.deepEqual(resident,SPAWN);assert.equal(City.MAP.landmarks.find(p=>p.id===Fishing.ID),Fishing.MARK);
  assert.equal(City.MAP.fishingWalk,Fishing.ACCESS);
  assert.ok(City.MAP.surfaces.some(p=>p.id==="port-crane-quay"&&p.width===161&&p.x+p.width/2>TABLE.x));
  const scene=Scene.buildPacket().packed,stride=Scene.STRIDE;
  let solid=0;for(let i=17;i<scene.length;i+=stride)if(scene[i]>.5)solid++;
  assert.ok(scene.length/stride<460000&&solid>0);
  const ptr=e.scene_buffer(solid),buf=new Float32Array(e.memory.buffer,ptr,solid*stride);
  for(let i=0,j=0;i<scene.length;i+=stride)if(scene[i+17]>.5){buf.set(scene.subarray(i,i+stride),j);j+=stride;}
  assert.equal(e.scene_commit(solid),solid);
  // Do not mistake ink or the luminous water material for a walkable deck.
  for(const p of PEGS){
    assert.ok(Math.abs(e.floor_height(p.x,p.z,p.y+.15,1)-p.y)<.005);
    assert.ok(Number.isNaN(e.floor_height(p.cast.x,p.cast.z,1,4)));
    for(const h of [.31,.74,1.15,1.55])assert.equal(e.static_space_clear(p.x,p.y+h,p.z,.28),1);
  }
  for(const z of [TABLE.z-2,TABLE.z,TABLE.z+2])for(let k=0;k<=70;k++){
    const x=2683.81+k*.098,f=e.floor_height(x,z,.45,.63);
    assert.ok(Number.isFinite(f)&&f>=-.101&&f<=.362);
    assert.equal(e.static_space_clear(x,f+.89,z,.28),1);
  }
  const state=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  const exit=Rail.access('port').at(-1);
  const ground=(x,z)=>({x,y:-.1,z});
  const deck=(x,z)=>({x,y:.36,z});
  const course=[exit,ground(2545.5,-1228),ground(2554,-1211.4),ground(2605,-1211.4),
    ...Fishing.ACCESS.points.map(([x,y,z])=>({x,y,z})),
    deck(2841.6,-1203.4),PEGS[0],PEGS[1],PEGS[2],
    deck(TABLE.x,PEGS[2].z),TABLE];
  function walk(points){
    const p=points[0];assert.equal(e.reset_player(p.x,p.y,p.z,p.yaw??0,0),1);
    let travel=0,steps=0;
    for(const q of points.slice(1)){
      let stop=0;
      for(let i=0;i<3500;i++){
        const [x,y,z,yaw]=state();
        if(Math.hypot(q.x-x,q.z-z)<.145)break;
        const a=Math.atan2(q.x-x,z-q.z)-yaw;
        e.player_tick(1/60,17,Math.atan2(Math.sin(a),Math.cos(a))*60/1.70,0);
        const d=Math.hypot(state()[0]-x,state()[2]-z);travel+=d;steps++;
        assert.ok(Math.abs(state()[1]-y)<.16,'jump or broken seam');
        stop=d<.0001?stop+1:0;if(stop>11)break;
      }
      const [x,y,z]=state();
      assert.ok(Math.hypot(q.x-x,q.z-z)<.15&&Math.abs(q.y-y)<.05,
        "can't reach "+JSON.stringify({q,x,y,z}));
    }
    return {travel,steps};
  }
  const out=walk(course),back=walk(course.slice().reverse());
  // Measure two rails of the published 2.2 m trace through the apron,
  // rather than passing the ramp's physical width off as route clearance.
  for(const offset of [-1.1,1.1]){
    const traced=course.map((p,i)=>i>4&&p.x>=2702&&p.x<=2812?{...p,z:p.z+offset}:p);
    walk(traced);walk(traced.slice().reverse());
  }
  assert.ok(out.travel>325&&back.travel>325);
  e.reset_player(2848.7,.36,-1198,Math.PI/2,0);
  for(let i=0;i<40;i++)e.player_tick(1/60,17,0,0);
  assert.ok(state()[0]<Lot.RAIL&&Math.abs(state()[1]-.36)<.05,"physical railing cannot stop player");
  t.diagnostic(JSON.stringify({out,back,static:scene.length/stride,solid}));
});

test('released catch has a third visible eye, animated return geometry and local uncoupled audio',()=>{
  const G=require('../js/city-shuttle-geometry'),Lot=require('../js/city-shuttle-toxic-fishing-lot');
  const s=play(),p=PEGS[1],camera=[p.x,p.y+1.62,p.z];
  const read=()=>{
    const b=new G.Builder('fixture'),a=[];
    Lot.draw(b,a,s.game,camera,3,false);
    assert.ok(b.objects.length<220&&b.objects.every(o=>o.values[17]===0&&o.values.every(Number.isFinite)));
    return {b,a,ids:b.objects.map(o=>o.id)};
  };
  s.begin();s.at(p);s.press('E');
  assert.ok(read().ids.some(id=>id.includes('/line-8')));
  s.expect(v=>v.pulse==="sink");
  const sink=read();
  assert.ok(sink.a.some(a=>a.oneShot&&a.kind==='browse-bell'&&a.x===p.cast.x));
  s.press('E');
  while(s.game.view().phase==="fight"){
    const v=s.expect(o=>o.pulse==="pull"||o.pulse==="give");
    s.press(v.pulse==="pull"?"E":"F");
  }
  const fish=read();
  assert.equal(fish.ids.filter(id=>/fish-(?:third-eye|eye-[+-]?1)$/.test(id)).length,3);
  assert.ok(fish.ids.some(id=>id.includes('/net-brim')));
  s.press('F');
  const inspect=read();
  const model=data=>data.b.objects.find(o=>o.id.endsWith('/fish-body'));
  assert.notEqual(model(fish).values[6],model(inspect).values[6]);
  assert.ok(model(inspect).values[1]>model(fish).values[1]);
  s.press('E');s.step(7);
  const take=read();assert.ok(take.ids.some(id=>id.includes('/release-ring')));
  s.step(20);assert.ok(!read().ids.some(id=>id.includes('/fish-body')));
  assert.equal(Lot.draw(new G.Builder('far'),[],s.game,[0,0,0],3,false),false);
});
