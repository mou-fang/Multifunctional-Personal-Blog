"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const path=require("node:path"),fs=require("node:fs");
const G=require("../js/city-shuttle-geometry"),A=require("../js/city-shuttle-actors");
const N=require("../js/city-shuttle-neighborhoods"),H=N.WAIT_HALL;
const Room=require("../js/city-shuttle-waiting-room");
const {createSession}=require("../js/city-shuttle-interactions");
const {liveMarkers}=require("../js/city-shuttle-atlas");

function clinic(){
  const b=new G.Builder("metro"),add=b.site;
  b.site=function(id,...args){if(id==="block-civic-hospital")return add.call(this,id,...args);};
  N.author(b);
  const asset=fs.readFileSync(require.resolve("../js/city-shuttle-engine-url"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.resolve(__dirname,"..",asset)))).exports;
  require("../scripts/city-shuttle-audit-physics.cjs").upload(e,b.finish());
  return {canReach:(p,q)=>e.static_camera_distance(p.x,p.y,p.z,q.x,q.y,q.z)>.98};
}
const scene=clinic(),key=s=>Room.ID+"-"+s;
const eye=node=>({...H[node],y:H[node].y+1.64});
function desk(book){
  const room=Room.create(H,book),session=createSession([room.mission]);
  let pos;
  function open(node){
    pos=eye(node);
    const d=session.interact(pos,key(node),scene)?.dialogue;
    assert.ok(d,node+" has no visible interaction");return d;
  }
  function tap(choice){
    const id=session.dialogueAt(pos,scene)?.targetId;
    const answer=session.respond(key(choice),pos,scene);
    if(!answer)return null;
    room.choose(id,key(choice),25);
    return session.dialogueAt(pos,scene);
  }
  function draw(){
    const b=new G.Builder("living"),audio=[],events=[];
    assert.equal(room.draw(b,audio,events,[H.entry.x,2,H.entry.z],A,25.22,true),2);
    assert.ok(b.objects.every(o=>o.values.every(Number.isFinite)));
    const markers=liveMarkers({events});
    assert.equal(markers.find(p=>p.id==="street.wind-fare")?.name,"北城医院 · "+Room.TITLE);
    return {parts:b.objects.map(o=>o.id),audio};
  }
  return {room,open,tap,session,draw};
}

test("the hall windows check real line of sight, skip and cancel without a bill",()=>{
  const {room,session,open,tap}=desk();
  room.offer();
  assert.match(open("ticket").text,/演练结束/);
  session.dismiss(eye("ticket"),scene);
  assert.equal(room.takeLedger(),null);
  for(const id of ["ticket","a","b","read"]){
    for(const context of [{vehicle:{}},{carry:"soup"},{canReach:()=>false}])
      assert.equal(session.nearby(eye(id),{...scene,...context}),null);
    assert.equal(session.nearby({...eye(id),y:5.2},scene),null);
  }
  assert.equal(session.nearby({...H.outside,y:2},scene),null);
  assert.match(open("b").text,/取号机/);
  assert.equal(tap("reprint"),null);
  open("ticket");tap("take");open("a");
  assert.equal(session.respond(key("round"),eye("b"),scene),null);
  assert.equal(tap("round"),null);
  open("ticket");tap("return");
  assert.deepEqual(room.takeLedger(),{v:1,stage:0,last:0,marks:0});
});

test("paper halves survive re-entry, both distinct postings persist and late taps do not duplicate them",()=>{
  const data=new Map(),storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)};
  let c=desk(Room.load(storage));
  for(const [choice,mark,code] of [["keep",1,"F17"],["reprint",2,"R18"]]){
    c.open("ticket");c.tap("take");
    const white=c.room.takeLedger();Room.save(white,storage);c=desk(Room.load(storage));
    assert.equal(c.room.marker().station,key("a"));
    assert.match(c.open("a").speaker,/阿涂/);
    assert.match(c.tap("square").text,/错开/);
    assert.equal(c.room.takeLedger(),null);
    c.tap("retry");assert.match(c.tap("round").text,/两个圆孔/);
    assert.equal(c.room.takeLedger().stage,2);
    const office=c.open("b");
    assert.match(office.speaker,/周姐/);
    if(mark===2){
      assert.ok(office.choices.find(o=>o.id===key("keep")).disabled);
      assert.equal(c.tap("keep"),null);
    }
    assert.match(c.tap(choice).text,new RegExp(code));
    assert.equal(c.tap(choice),null);
    const result=c.room.takeLedger();assert.equal(result.last,mark);
    assert.equal(c.room.takeLedger(),null);Room.save(result,storage);
    Room.save(white,storage);
    assert.deepEqual(Room.load(storage),result);
    assert.ok(c.draw().parts.includes("living/wind-fare/stub-"+mark));
    c=desk(Room.load(storage));
    assert.match(c.open("read").text,new RegExp(code));
    c.tap("read-note");Room.save(c.room.takeLedger(),storage);
  }
  assert.deepEqual(Room.load(storage),{v:1,stage:0,last:2,marks:3});
  assert.match(c.open("ticket").text,/F17.*R18/);
  assert.equal(c.tap("take"),null);
  assert.equal(c.room.takeLedger(),null);
  assert.equal(data.size,1);
});
