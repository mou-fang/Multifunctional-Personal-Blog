"use strict";

const test = require("node:test");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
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

test("match cuts hold one vehicle and angle, then slow down before a hard cut to black", () => {
  const rounds = [
    [1, 5.5, 7.5, "car"], [8, 12, 14, "train"], [14.5, 18.5, 20, "plane"], [20.5, 24, 27.5, "ferry"]
  ];
  for (const [start, slowAt, end, subject] of rounds) {
    const beats = CUT_TIMES.filter(beat => start <= beat && beat < end);
    const initial = sample(start);
    let previousHold = 0;
    for (const [index, beat] of beats.entries()) {
      const cue = sample(beat);
      const hold = cue.end - beat;
      assert.deepEqual([cue.eye, cue.target, cue.fov], [initial.eye, initial.target, initial.fov]);
      assert.deepEqual(cue.opening, { subject, index });
      assert.equal(cue.black, false);
      assert.equal(cue.holdFrame, beat < slowAt);
      assert.equal(sample(cue.end - .0001).id, cue.id);
      if (beat < slowAt) assert.ok(hold <= 1 / 15 + 1e-9);
      else assert.ok(hold > previousHold, "opening hold did not get longer at " + beat);
      previousHold = hold;
    }
    assert.ok(previousHold >= .35, "last shot must hold before the hard cut");
    assert.equal(sample(end).black || sample(end).skyOnly, true);
  }
});

test("the rendered opening uses a different surveyed position for every cut", () => {
  const window = {
    CityShuttleStreets: require("../js/city-shuttle-streets"),
    CityShuttleTransit: require("../js/city-shuttle-transit"),
    CityShuttleScene: require("../js/city-shuttle-scene"),
    CityShuttleIceyServiceLanes: require("../js/city-shuttle-icey-service-lanes")
  };
  const filename = require.resolve("../js/city-shuttle-trailer-locations");
  runInNewContext(readFileSync(filename, "utf8"), { window }, { filename });
  const { match } = window.CityShuttleTrailerLocations.create();
  const positions = new Set();
  const locations = new Set();
  for (const time of CUT_TIMES) {
    const { opening } = sample(time);
    if (!opening) continue;
    const { subject, index } = opening;
    const pose = match(subject, index, 0, time);
    assert.ok([pose.x, pose.y, pose.z, pose.yaw].every(Number.isFinite));
    const label = subject + "/" + pose.id;
    const position = pose.x.toFixed(1) + "," + pose.z.toFixed(1);
    assert.ok(!locations.has(label) && !positions.has(position), "repeated place at " + time);
    locations.add(label);
    positions.add(position);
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
    assert.equal(sample(blackout).holdFrame, false);
  }
  const complete = {
    zh: "小盗猎车手", en: "Petty Theft Auto", logo: true, opacity: 1, placement: "center", invert: true
  };
  assert.equal(sample(20.4999).title.placement, "corner");
  assert.deepEqual(sample(20.5).title, complete);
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
  for (const time of [102.3, DURATION]) {
    assert.equal(sample(time).black, true);
    assert.deepEqual(sample(time).title, { zh: "小盗猎车手", en: "Petty Theft Auto", logo: true, opacity: 1, placement: "center" });
  }
  assert.ok(sample(106).title.opacity < sample(105).title.opacity);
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

test("all mapped districts and landmark views appear once in the tour", () => {
  const City = require("../js/city-shuttle-city");
  const shots = CUT_TIMES.map(time => sample(time)).filter(cue => cue.tour);
  const locations = shots.map(cue => cue.tour.id);
  assert.equal(locations.length, new Set(locations).size);
  assert.deepEqual(new Set(shots.map(cue => cue.tour.district)), new Set(City.DISTRICTS.map(district => district.id)));
  for (const landmark of ["canton-boulevard", "shanghai-trio", "pearl-river", "china-zun", "cctv", "opera", "pingan", "raffles", "birdnest"]) {
    assert.ok(locations.includes(landmark), landmark);
  }
});

test("the saxophone cuts stage a swarm and a meteor impact, then the drum rolls cut between faces", () => {
  for (const beat of [79.6, 81.6, 83.7, 85.6]) assert.equal(sample(beat).incident.kind, "swarm");
  for (const beat of [87.5, 89, 90.4, 91.9, 93.4, 95.5]) assert.equal(sample(beat).incident.kind, "meteor");
  assert.equal(sample(91.9).id, "road-impact");
  const faces = CUT_TIMES.filter(beat => beat >= 97.7 && beat < 102.3).map(beat => sample(beat).portrait);
  const Actors = require("../js/city-shuttle-actors");
  assert.equal(faces.length, new Set(faces).size);
  assert.equal(faces.filter(id => id.startsWith("resident-")).length, Actors.PROFILES.length);
  for (const id of ["cat", "santa", "pigeon", "elephant", "crocodile", "stalker", "runner", "shield", "flyer"]) {
    assert.ok(faces.includes(id), id);
  }
});

test("seek order doesn't affect audio-clock sampling", () => {
  const ordered = CUT_TIMES.map(time => sample(time));
  assert.deepEqual([...CUT_TIMES].reverse().map(time => sample(time)).reverse(), ordered);
  assert.deepEqual(sample(0), ordered[0]);
});

test("reduced motion holds opening angles and gives each face more screen time", () => {
  const options = { reducedMotion: true };
  const held = sample(1, options);
  assert.equal(held.holdFrame, false);
  assert.equal(sample(1.5, options).id, held.id);
  assert.deepEqual(sample(2.1, options).eye, held.eye);
  assert.ok(held.end > 2.5);
  for (const beat of [1, 7.5, 8, 14, 14.5, 20, 20.5, 27.5, 29, 31, 33, 35, 36.7, 39.9, 79.6, 102.3]) {
    assert.equal(sample(beat, options).start, beat);
  }
  for (const time of [7.99, 14.2, 20.01, 24, 27.4, 27.5]) {
    assert.deepEqual(sample(time, options).title, sample(time).title);
  }
  for (const time of [97.8, 99.5, 100.8]) {
    const cue = sample(time, options);
    assert.ok(cue.portrait);
    assert.ok(cue.end - cue.start >= .6);
  }
});

test("the public trailer uploads the same market stock and paint runs before its first cue", async () => {
  const Scene = require("../js/city-shuttle-scene");
  const Streets = require("../js/city-shuttle-streets");
  const hash = data => require("node:crypto").createHash("sha256").update(data).digest("hex");
  const noop = () => {};
  const gl = {
    createTexture: () => ({}), activeTexture: noop, bindTexture: noop, texImage2D: noop,
    texParameteri: noop, deleteTexture: noop
  };
  const document = { createElement: () => ({ getContext: () => ({ fillRect: noop, fillText: noop }) }) };
  let preview;
  const window = {
    matchMedia: () => ({ matches: true }),
    CityShuttleGeometry: require("../js/city-shuttle-geometry"),
    CityShuttleActors: require("../js/city-shuttle-actors"),
    CityShuttleStreets: Streets,
    CityShuttleTransit: require("../js/city-shuttle-transit"),
    CityShuttleSky: require("../js/city-shuttle-sky"),
    CityShuttleLighting: require("../js/city-shuttle-lighting"),
    CityShuttleScene: Scene,
    CityShuttleWestland: require("../js/city-shuttle-westland"),
    CityShuttleTrailerLocations: { create: noop },
    CityShuttleTrailerCast: { createIncidents: noop },
    CityShuttleOriginal: { create: () => ({
      draw(frame) {
        assert.ok(frame.paintRuns.some(r => r.alley === "oldtown-market-hall" && r.relief === 3996));
        assert.equal(hash(Streets.expandPaint(frame.scene, frame.paintRuns)), hash(Scene.buildPacked({render: true})));
        preview = frame;
      },
      assetsReady: async () => {
        assert.equal(preview.scene, null);
        assert.equal(preview.paintRuns, null);
      },
      dispose: noop
    }) }
  };
  const filename = require.resolve("../js/city-shuttle-trailer-scene");
  runInNewContext(readFileSync(filename, "utf8"), { window, document }, { filename });
  const player = await window.CityShuttleTrailerScene.create({ getContext: () => gl });
  player.destroy();
});
