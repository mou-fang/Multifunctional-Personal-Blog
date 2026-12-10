const test = require("node:test");
const assert = require("node:assert/strict");
const Geometry = require("../js/city-shuttle-geometry");
const PassageLife = require("../js/city-shuttle-passage-life");

test("mending rolls stay continuous through an exchange, passage crossing and return", () => {
  const stand = [0, .35, .15];
  const site = {
    id: "mending-test",
    approach: [[0, .35, -6], stand],
    depart: [stand, [0, .35, 6]],
    counter: [-.45, 1.22, .15],
    keeper: { at: [-1.62, .35, .15], yaw: Math.PI / 2 },
  };
  const activity = new PassageLife.Controller(site);
  const view = [1, 1.9, 0];
  const ground = () => .35;
  activity.update(1, [100, 1.9, 100], ground);
  assert.equal(activity.elapsed, 0);

  let previous = activity.current;
  let duringExchange;
  const seen = [new Set(), new Set()];
  for (let i = 0; i < Math.ceil(activity.half * 2 / .04); i++) {
    activity.update(.04, view, ground);
    const current = activity.current;
    if (current.round < 2) seen[current.round].add(current.held ?? "counter");
    assert.ok(Math.hypot(current.visitor.x - previous.visitor.x, current.visitor.z - previous.visitor.z) < .06);
    assert.ok(current.visitor.travel >= previous.visitor.travel - .001, "gait distance does not reset on the return walk");
    for (const [n, roll] of current.rolls.entries()) {
      assert.ok(Math.hypot(...roll.at.map((v, j) => v - previous.rolls[n].at[j])) < .09, "the same roll travels continuously");
    }
    if (current.held) {
      const roll = current.rolls[current.held === "rust-roll" ? 0 : 1];
      const person = current.visitor;
      for (const [n, hand] of person.handTargets.entries()) {
        const side = n ? 1 : -1;
        const c = Math.cos(person.yaw), s = Math.sin(person.yaw);
        const x = person.x + hand[0] * c + hand[2] * s;
        const z = person.z - hand[0] * s + hand[2] * c;
        const expectedX = roll.at[0] + side * .145 * Math.cos(roll.yaw) - .025 * Math.sin(roll.yaw);
        const expectedZ = roll.at[2] - side * .145 * Math.sin(roll.yaw) - .025 * Math.cos(roll.yaw);
        assert.ok(Math.hypot(x - expectedX, person.y + hand[1] - roll.at[1] - .068, z - expectedZ) < .001,
          "both hand targets follow the held cloth through a transfer");
      }
    }
    if (current.round === 0 && !current.held && !duringExchange) {
      const built = new Geometry.Builder("passage-test");
      const output = activity.draw(built, view, () => true, activity.elapsed);
      assert.equal(output.visiblePeople, 2);
      assert.equal(output.events[0].id, site.id + "-mending");
      assert.equal(output.events[0].phase, "take-roll");
      for (const [i, id] of ["rust-roll", "indigo-roll"].entries()) {
        const cloth = built.objects.find(part => part.id.endsWith(`/${id}-cloth`));
        assert.ok(cloth, `the ${id} model is present`);
        const [x, y, z] = current.rolls[i].at;
        assert.ok(Math.hypot(cloth.values[0] - x, cloth.values[1] - y - .058, cloth.values[2] - z) < .001,
          `the rendered ${id} stays at its physical counter position`);
      }
      assert.ok(activity.blocks(current.visitor, .25));
      assert.equal(activity.blocks({x:1.3, y:stand[1], z:stand[2]}, .25), false, "the main walking line stays open");
      assert.equal(activity.blocks({x:0, y:3.2, z:stand[2]}, .25), false, "the same plan position on an upper floor stays open");
      duringExchange = current;
    }
    previous = current;
  }
  assert.ok(duringExchange, "the two rolls are on the same counter during the exchange");
  assert.ok(duringExchange.rolls.every(roll => Math.abs(roll.at[1] - site.counter[1]) < .01));
  for (const cycle of seen) assert.deepEqual([...cycle].sort(), ["counter", "indigo-roll", "rust-roll"]);
  assert.ok(Math.abs(activity.current.visitor.z - site.approach[0][2]) < .02);
  assert.equal(activity.current.held, "rust-roll");
  const paused = activity.current;
  activity.update(0, view, ground);
  assert.equal(activity.current, paused);
});
