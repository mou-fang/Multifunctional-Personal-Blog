"use strict";

const test = require("node:test");
const { strict: assert } = require("node:assert");
const { CUT_TIMES, DURATION, sample } = require("../js/city-shuttle-trailer-timeline");

test("the score selects the new shot at each specified boundary", () => {
  const requiredBeats = [
    0, 1, 5.5, 7.5, 8, 12, 14, 14.5, 18.5, 20, 20.5, 24, 27.5,
    29, 31, 33, 35, 36.7, 39.9, 43.3, 46.8,
    50.6, 52.4, 53.7, 55.5, 57.3, 59.1, 60.9, 62.7,
    64.5, 66.8, 69.1, 72, 74.1, 76.2, 77.9,
    79.6, 81.6, 83.7, 85.6, 87.5, 89, 90.4, 91.9, 93.4, 95.5,
    97.7, 99.5, 100.8, 102.3, 107.2
  ];
  assert.equal(DURATION, 107.2);
  for (const beat of requiredBeats) {
    assert.ok(CUT_TIMES.includes(beat), "missing cue at " + beat);
    assert.equal(sample(beat).start, beat);
    if (beat > 0) assert.notEqual(sample(beat - .00001).id, sample(beat).id);
  }
  assert.ok(CUT_TIMES.every((beat, index) => index === 0 || beat > CUT_TIMES[index - 1]));
});

test("every visible hit sustains 16 distinct shots per audio second, through the fade", () => {
  const rounds = [
    [1, 5.5, 7.5], [8, 12, 14], [14.5, 18.5, 20], [20.5, 24, 27.5]
  ];
  const positions = new Set();
  const ids = new Set();
  const subjects = new Set();
  for (const [start, fade, end] of rounds) {
    const beats = CUT_TIMES.filter(beat => start <= beat && beat < end);
    assert.equal(beats.length, (end - start) * 16);
    assert.equal(sample(fade).darkness, 0);
    assert.ok(sample(end - .01).darkness > .8);
    assert.equal(sample(end).black || sample(end).skyOnly, true);
    for (const [index, beat] of beats.entries()) {
      assert.equal(beat, start + index / 16);
      const { id, focus, eye, target, end: next, fastOpening, black } = sample(beat);
      assert.equal(next, beat + 1 / 16);
      assert.equal(fastOpening, true);
      assert.equal(black, false);
      assert.equal(sample(next - .0001).id, id);
      assert.ok(!ids.has(id), "duplicate cut at " + beat);
      ids.add(id);
      if (focus) subjects.add(focus.id);
      const framing = JSON.stringify([focus?.id, eye, target]);
      assert.ok(!positions.has(framing), "duplicate framing at " + beat);
      positions.add(framing);
    }
  }
  assert.equal(positions.size, 400);
  for (const actor of ["train", "plane", "car", "runner", "ferry", "helicopter", "bus"]) {
    assert.ok(subjects.has(actor), "opening omits " + actor);
  }
});

test("the opening title stays inverted and off-center across blackouts, then holds centered until the sky reveal", () => {
  assert.equal(sample(.9999).title, null);
  const fragments = [
    [1, 7.5, 8, "小", "Petty"],
    [8, 14, 14.5, "小盗", "Petty Theft"],
    [14.5, 20, 20.5, "小盗猎", "Petty Theft A"]
  ];
  for (const [start, blackout, next, zh, en] of fragments) {
    const title = { zh, en, opacity: 1, placement: "corner", invert: true };
    for (const time of [start, blackout - .01, blackout, blackout + .25, next - .0001]) {
      assert.deepEqual(sample(time).title, title);
    }
    assert.equal(sample(blackout).black, true);
    assert.equal(sample(blackout).fastOpening, false);
  }
  assert.deepEqual(sample(23.9999).title, {
    zh: "小盗猎车", en: "Petty Theft Au", opacity: 1, placement: "corner", invert: true
  });
  const complete = {
    zh: "小盗猎车手", en: "Petty Theft Auto", opacity: 1, placement: "center", invert: true
  };
  assert.deepEqual(sample(24).title, complete);
  assert.deepEqual(sample(27.4999).title, complete);
  assert.equal(sample(27.5).title, null);
});

test("the sky, credits, falling star and closing title change on the score", () => {
  assert.equal(sample(0).black, true);
  const sky = sample(27.5);
  assert.equal(sky.skyOnly, true);
  assert.equal(sky.black, false);
  assert.equal(sky.title, null);
  assert.deepEqual(sky.target.map((v, i) => v - sky.eye[i]), [0, 100, 0]);
  assert.deepEqual(sample(29).credit, { zh: "总制作人：魔方", en: "Executive Producer: mou_fang" });
  assert.deepEqual(sample(31).credit, { zh: "程序员美术：龙娘", en: "Programmer & Artist: ChatGPT" });
  assert.deepEqual(sample(33).credit, { zh: "辅助策划：哈基米", en: "Assistant Designer: Gemini" });
  assert.equal(sample(34.999).meteor, null);
  assert.ok(sample(35).meteor.y < sample(36.7).meteor.y);
  assert.equal(sample(35).credit, null);
  assert.equal(sample(36.7).skyOnly, false);
  assert.deepEqual(sample(102.3).title, { zh: "小盗猎车手", en: "Petty Theft Auto", opacity: 1 });
  assert.ok(sample(107.19).title.opacity < .001);
  assert.equal(sample(107.2).title, null);
  assert.equal(sample(107.2).black, true);
});

test("scene speed and camera sampling depend only on elapsed media time", () => {
  const ordered = CUT_TIMES.map(time => sample(time));
  assert.deepEqual([...CUT_TIMES].reverse().map(time => sample(time)).reverse(), ordered);
  assert.deepEqual(sample(0), ordered[0]);
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < .000001);
  close(sample(65.5).sceneTime - sample(64.5).sceneTime, 1);
  close(sample(80.6).sceneTime - sample(79.6).sceneTime, 1.4);
  close(sample(96.5).sceneTime - sample(95.5).sceneTime, .25);
  close(sample(98.7).sceneTime - sample(97.7).sceneTime, 1);
});

test("reduced motion holds opening angles and removes the two optional end flashes", () => {
  const options = { reducedMotion: true };
  const held = sample(1, options);
  assert.equal(held.fastOpening, false);
  assert.equal(sample(1.5, options).id, held.id);
  assert.deepEqual(sample(2.1, options).eye, held.eye);
  assert.equal(held.end, 2.25);
  for (const round of [1, 8, 14.5, 20.5]) assert.equal(sample(round, options).start, round);
  for (const beat of [7.5, 14, 20, 27.5, 29, 31, 33, 35, 36.7, 39.9, 79.6, 102.3]) {
    assert.equal(sample(beat, options).start, beat);
  }
  for (const time of [7.99, 14.2, 20.01, 24, 27.4, 27.5]) {
    assert.deepEqual(sample(time, options).title, sample(time).title);
  }
  assert.equal(sample(99.5, options).black, true);
  assert.equal(sample(100.8, options).black, true);
  assert.equal(sample(99.5).black, false);
});
