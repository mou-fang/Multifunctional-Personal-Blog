"use strict";

const test = require("node:test");
const { strict: assert } = require("node:assert");
const { CUT_TIMES, DURATION, sample } = require("../js/city-shuttle-trailer-timeline");

test("the score selects the new shot at each specified boundary", () => {
  const requiredBeats = [
    0, 1, 7.5, 8, 12, 14, 14.5, 18.5, 20, 20.5, 27.5,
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

test("each hit keeps one vehicle and one angle across 15 location cuts per audio second", () => {
  const rounds = [
    [1, 5.5, 7.5, "car"], [8, 12, 14, "train"], [14.5, 18.5, 20, "plane"], [20.5, 24, 27.5, "ferry"]
  ];
  const ids = new Set();
  for (const [start, fade, end, subject] of rounds) {
    const beats = CUT_TIMES.filter(beat => start <= beat && beat < end);
    assert.equal(beats.length, Math.ceil((end - start) * 15));
    assert.equal(sample(fade).darkness, 0);
    assert.ok(sample(fade + .01).darkness > 0);
    assert.ok(sample(end - .01).darkness > .8);
    assert.equal(sample(end).black || sample(end).skyOnly, true);
    const initial = sample(start);
    const sites = new Set();
    const compositions = new Set();
    let previous;
    for (const [index, beat] of beats.entries()) {
      assert.ok(Math.abs(beat - (start + index / 15)) < 1e-9);
      const { id, focus, eye, target, fov, end: next, fastOpening, black, opening } = sample(beat);
      assert.ok(Math.abs(next - Math.min(beat + 1 / 15, end)) < 1e-9);
      assert.equal(fastOpening, true);
      assert.equal(black, false);
      assert.equal(sample(next - .0001).id, id);
      assert.ok(!ids.has(id), "duplicate cut at " + beat);
      ids.add(id);
      assert.equal(focus.id, subject);
      assert.equal(opening.subject, subject);
      assert.deepEqual([eye, target, fov], [initial.eye, initial.target, initial.fov]);
      const site = JSON.stringify(opening.place);
      assert.notEqual(site, previous, "consecutive cuts revisited a location at " + beat);
      previous = site;
      sites.add(site);
      compositions.add(JSON.stringify(opening));
    }
    assert.ok(sites.size >= 12);
    assert.equal(compositions.size, beats.length);
  }
  assert.equal(ids.size, 376);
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
    zh: "小盗猎车手", en: "Petty Theft Auto", logo: true, opacity: 1, placement: "center", invert: true
  };
  assert.deepEqual(sample(24).title, complete);
  assert.deepEqual(sample(27.4999).title, complete);
  assert.equal(sample(27.5).title, null);
});

test("zenith credits occupy different edges and the final black frame retains the logo", () => {
  assert.equal(sample(0).black, true);
  const sky = sample(27.5);
  assert.equal(sky.skyOnly, true);
  assert.equal(sky.black, false);
  assert.equal(sky.skyLight, 0);
  assert.equal(sky.title, null);
  assert.deepEqual(sky.target.map((v, i) => v - sky.eye[i]), [0, 100, 0]);
  assert.deepEqual(sample(29).credit, { zh: "总制作人：魔方", en: "Executive Producer: mou_fang", placement: "upper-left" });
  assert.deepEqual(sample(31).credit, { zh: "程序员美术：龙娘", en: "Programmer & Artist: ChatGPT", placement: "middle-right" });
  assert.deepEqual(sample(33).credit, { zh: "辅助策划：哈基米", en: "Assistant Designer: Gemini", placement: "lower-left" });
  assert.equal(sample(35).credit, null);
  for (const time of [102.3, 105, DURATION]) {
    assert.equal(sample(time).black, true);
    assert.deepEqual(sample(time).title, { zh: "小盗猎车手", en: "Petty Theft Auto", logo: true, opacity: 1, placement: "center" });
  }
});

test("the meteor crosses world space from the top center while the camera continuously follows it down", () => {
  function pitch(cue) {
    const [x, y, z] = cue.target.map((value, index) => value - cue.eye[index]);
    return Math.atan2(y, Math.hypot(x, z));
  }
  function project(cue) {
    const [x, y, z] = cue.meteor.head.map((value, index) => value - cue.eye[index]);
    const sin = Math.sin(cue.heading), cos = Math.cos(cue.heading);
    const tilt = pitch(cue);
    const horizontal = x * sin - z * cos;
    const depth = horizontal * Math.cos(tilt) + y * Math.sin(tilt);
    const up = y * Math.cos(tilt) - horizontal * Math.sin(tilt);
    const lens = Math.tan(cue.fov * Math.PI / 360);
    return [.5 + (x * cos + z * sin) / (2 * depth * lens * 2.39), .5 - up / (2 * depth * lens)];
  }
  assert.equal(sample(34.999).meteor, null);
  const first = sample(35);
  const [x, y] = project(first);
  assert.ok(Math.abs(x - .5) < 1e-6);
  assert.ok(y >= 0 && y < .1);
  assert.ok(project(sample(35.35))[1] > y + .5);
  assert.equal(first.skyLight, 0);
  for (const time of [35.25, 35.45, 35.9, 36.3]) {
    const cue = sample(time);
    assert.ok(cue.meteor.head[1] < cue.meteor.tail[1]);
    assert.ok(cue.meteor.head[1] < first.meteor.head[1]);
    assert.ok(pitch(cue) <= pitch(sample(time - .02)));
  }
  const city = sample(36.7);
  assert.equal(city.skyOnly, false);
  assert.equal(city.skyLight, 1);
  assert.deepEqual(sample(36.69999).eye, city.eye);
  assert.ok(Math.abs(pitch(sample(36.69999)) - pitch(city)) < 1e-6);
  assert.equal(sample(37.45).meteor, null);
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
  assert.ok(held.end > 2.5);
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
