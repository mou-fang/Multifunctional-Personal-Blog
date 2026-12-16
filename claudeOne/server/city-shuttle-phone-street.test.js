"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Phone = require("../js/city-shuttle-phone");
const World = require("../js/city-shuttle-sandbox");
test("real sandbox events drive phone reports, orders, fictional quotes and fan encounters",()=>{
  const player={x:-953,y:.97,z:1661,yaw:1.57};
  const ctx={player,clock:{minutes:720},weather:{},ground:()=>player.y,clear:()=>true};
  const seen=[], receipts=[], clips=[];
  const game=Phone.create({autoRecord:id=>clips.push(id),save:s=>receipts.push(s),notify:t=>seen.push(t)});
  const env=World.create({firstDelay:200});
  let time=0;
  function move(dt, action){
    time+=dt;env.update(dt,{...ctx,worldTime:time,action,phoneFamous:game.famous()});
    game.frame({time,player,sandbox:env.snapshot()});
  }
  move(0);
  game.switchStation(0);
  game.trade("air","short",5);
  move(.05,"hunt:blackout");
  assert.equal(env.snapshot().active.kind,"blackout");
  assert.equal(game.view().posts.length,1);
  assert.equal(clips.length,1);
  const funds=game.view().credits;
  assert.ok(funds>670);
  game.trade("air","close");
  const orders=game.view().jobs.find(o=>o.kind==="dispatch");
  game.accept(orders.id);
  game.startRecording();
  for(let j=0;j<16;j++)move(.25);
  assert.equal(game.stopRecording().ok,true);
  assert.match(game.view().draft.title,/全城只剩一格网/);
  assert.match(game.publish().message,/签收/);
  assert.equal(game.view().done,1);
  let i=0;
  while(time<60.05){move(.25);i++;}
  assert.match(game.radio().line,/全城只剩一格网/);
  for(const kind of ["duck","cone","flock","gravity","dance","duck","gravity","blackout","flock","cone"]){
    if (game.famous()) break;
    move(.25,"leave");
    for(let t=0;t<4;t++)move(.25);
    move(.25,"hunt:"+kind);
    assert.equal(env.snapshot().active?.kind,kind);
    game.startRecording();
    for(let t=0;t<16;t++)move(.25);
    game.stopRecording();game.publish();
  }
  assert.ok(game.famous());
  move(.25,"leave");for(let t=0;t<8;t++)move(.25);
  move(.25,"hunt");
  assert.equal(env.snapshot().active?.kind,"fans");
  assert.equal(game.view().active.kind,"fans");
});
