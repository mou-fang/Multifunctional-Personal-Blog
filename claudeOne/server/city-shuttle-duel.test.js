const test = require("node:test");
const assert = require("node:assert/strict");
const Duel = require("../js/city-shuttle-duel");
const DuelActors = require("../js/city-shuttle-duel-actors");
const Geometry = require("../js/city-shuttle-geometry");

const Key = Duel.INPUT;

function play(arena, seconds, input) {
  const effects = new Map();
  for (let frame = 0; frame < seconds * 60; frame++) {
    const before = arena.snapshot();
    if (before.phase !== "active") break;
    arena.step(1 / 60, input(before, frame), 0);
    for (const effect of arena.snapshot().effects) effects.set(effect.id, effect);
  }
  return [...effects.values()];
}

test("the original arena gives a real win and loss and leaves the city in charge of closing the result", () => {
  const defeat = Duel.create({name:"巡灯人"});
  play(defeat, 17, () => 0);
  assert.equal(defeat.snapshot().phase, "loss");
  assert.equal(defeat.snapshot().player.mode, "down");

  const match = Duel.create({id:"ferry-watch",name:"守望人"});
  const effects = play(match, 19, (frame, tick) => {
    if (tick < 45) return Key.forward;
    return frame.rival.mode === "recover" && tick % 3 === 0 ? Key.attack : Key.guard;
  });
  const result = match.snapshot();
  assert.equal(result.phase, "win");
  assert.equal(result.rival.id, "ferry-watch");
  assert.equal(result.rival.name, "守望人");
  assert.equal(result.rival.health, 0);
  assert.equal(result.rival.mode, "down");
  assert.ok(result.player.health > 55 && result.player.stamina < result.player.maxStamina);
  assert.ok(effects.some(effect => effect.kind === "hit"));
  assert.ok(effects.some(effect => effect.kind === "block"));
  match.step(9, Key.forward | Key.flask, 1.5);
  assert.deepEqual(match.snapshot(), result);
});

test("actual stamina, guard, dodges and arena boundaries constrain movement and harm", () => {
  const guard = Duel.create();
  const blocks = play(guard, 8, () => Key.back | Key.guard);
  const guarded = guard.snapshot();
  assert.ok(guarded.player.health < 100 && guarded.player.health > 80);
  assert.ok(blocks.some(effect => effect.kind === "block"));
  for (const actor of [guarded.player, guarded.rival]) assert.ok(Math.hypot(actor.x, actor.z) <= Duel.RADIUS+.00001);
  assert.ok(Math.abs(Math.hypot(guarded.player.x,guarded.player.z)-Duel.RADIUS) < .001);
  assert.ok(Math.hypot(guarded.player.x-guarded.rival.x,guarded.player.z-guarded.rival.z) > .87);

  const rolling = Duel.create();
  const dodges = play(rolling, 9, frame =>
    frame.rival.mode === "windup" && frame.rival.progress > .90 && frame.player.mode !== "roll"
      ? Key.roll | Key.forward : 0);
  assert.ok(dodges.some(effect => effect.kind === "dodge"), "an actual hit window passes during the roll");
  assert.equal(rolling.snapshot().player.health, 100);
  assert.ok(rolling.snapshot().player.travel > 1);

  const cost = Duel.create();
  cost.step(.01, Key.roll | Key.right, 0);
  assert.equal(cost.snapshot().player.mode, "roll");
  assert.equal(cost.snapshot().player.stamina, 77);
  play(cost, .62, () => Key.roll | Key.right);
  assert.ok(cost.snapshot().player.x > 3);
  play(cost, 4, () => Key.roll | Key.right);
  assert.equal(cost.snapshot().player.mode,"walk","holding roll does not trigger a second roll");
});

test("the compost projectile changes position, applies a temporary status and uses a charge", () => {
  const arena = Duel.create();
  const airborne = [];
  const effects = play(arena, 8, (frame, tick) => {
    if (frame.projectile) airborne.push(frame.projectile);
    return tick > 1 ? Key.guard | Key.glob : Key.guard;
  });
  assert.ok(airborne.length > 15);
  assert.equal(airborne[0].owner, "player");
  assert.ok(airborne[0].z-airborne.at(-1).z > 4);
  assert.ok(airborne.some(projectile => projectile.y > 1.35));
  assert.equal(arena.snapshot().globs, 2, "holding the key only releases one glob");
  assert.equal(arena.snapshot().projectile, null);
  assert.equal(arena.snapshot().rival.poison, 0, "the effect wears off after ticking damage");
  assert.ok(Math.abs(arena.snapshot().rival.health - (108-4-6.2*3.35)) < .001);
  assert.ok(effects.some(effect => effect.kind === "poison"));
});

test("restorative flasks honor the action time and pause without losing the charge", () => {
  const arena = Duel.create();
  play(arena, 7.6, () => Key.guard);
  const originalHealth = arena.snapshot().player.health;
  assert.ok(originalHealth < 100);
  arena.step(.05, Key.flask, 0);
  const preparing = arena.snapshot();
  assert.equal(preparing.player.mode, "drink");
  assert.equal(preparing.flasks, 2);
  for (let i = 0; i < 25; i++) arena.step(0, Key.attack, 0);
  assert.deepEqual(arena.snapshot(), preparing);
  const effects = play(arena, 1.2, () => Key.flask | Key.guard);
  assert.ok(effects.some(effect => effect.kind === "flask"));
  assert.equal(arena.snapshot().flasks, 1);
  assert.ok(arena.snapshot().player.health > originalHealth);
});

test("fixed-step results agree for different frame subdivisions, and rivals are data-driven", () => {
  const options = {id:"north-keeper",name:"北廊管事",profile:"caretaker"};
  const small = Duel.create(options), large = Duel.create(options);
  for (const flags of [Key.forward, Key.forward, Key.guard, Key.attack, Key.back, Key.glob, Key.guard]) {
    for (let i=0; i<12; i++) small.step(1 / 60, flags, .3);
    large.step(.2,flags,.3);
  }
  assert.deepEqual(small.snapshot(),large.snapshot());
  assert.equal(large.snapshot().rival.maxHealth,Duel.PROFILES.caretaker.health);
  assert.equal(large.snapshot().rival.weapon,"belliron");
  const copy = large.snapshot();
  copy.player.health = 0;
  assert.ok(large.snapshot().player.health > 0);
});

test("a courier sidesteps a timed swing while a caretaker blocks it", () => {
  function approach(profile) {
    const arena = Duel.create({profile});
    for (let step = 0; step < 120; step++) {
      const {player,rival} = arena.snapshot();
      if (Math.hypot(player.x-rival.x,player.z-rival.z) <= 3.09) break;
      arena.step(1/60,Key.forward,0);
    }
    const modes = new Set();
    const effects = play(arena,1.2,(frame,tick) => {
      modes.add(frame.rival.mode);
      return tick === 0 ? Key.attack : 0;
    });
    return {rival:arena.snapshot().rival,modes,effects};
  }
  const sentinel = approach("sentinel");
  const courier = approach("courier");
  const caretaker = approach("caretaker");
  assert.ok(sentinel.effects.some(effect => effect.kind === "hit"));
  assert.ok(caretaker.modes.has("guard") && caretaker.effects.some(effect => effect.kind === "block"));
  assert.ok(caretaker.rival.health < caretaker.rival.maxHealth && caretaker.rival.health > caretaker.rival.maxHealth-10);
  assert.ok(courier.modes.has("roll") && Math.abs(courier.rival.x) > 1);
  assert.equal(courier.rival.health,courier.rival.maxHealth);
});

test("a rival carries visible street accessories into the arena", () => {
  function parts(appearance) {
    const geometry = new Geometry.Builder("identity");
    const arena = Duel.create({appearance});
    DuelActors.draw(geometry,[0,280,0],arena.snapshot());
    return geometry.finish().objects.filter(part => part.owner === "identity/duel-rival");
  }
  const cat = parts({cat:true,jewelry:4,width:1.12,hair:[.2,.14,.1]});
  const dog = parts({canine:true});
  assert.equal(cat.filter(part => part.id.includes("/cat-ear-front-")).length,2);
  assert.equal(cat.filter(part => part.id.includes("/heirloom-pendant-")).length,4);
  assert.ok(cat.some(part => part.id.endsWith("/identity-tail-tip")));
  assert.ok(dog.some(part => part.id.endsWith("/arena-canine-skull")));
  assert.ok(dog.some(part => part.id.endsWith("/arena-scarf-point")));
  assert.ok([...cat,...dog].every(part => part.values.every(Number.isFinite)));
});
