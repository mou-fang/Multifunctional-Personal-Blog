"use strict";

const test = require("node:test");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { strict: assert } = require("node:assert");
const { CUT_TIMES, DURATION, sample, playbackTime } = require("../js/city-shuttle-trailer-timeline");

test("the score selects the new shot at each specified boundary", () => {
  const requiredBeats = [
    0, 1.28, 7.107, 8.284, 13.877, 14.65, 19.559, 20.462, 27.351,
    29.332, 31.287, 33.143, 35.198, 36.675, 38.491, 40.302, 42.078,
    45.615, 49.132, 50.898, 52.728, 54.534, 56.35, 58.176, 59.982,
    61.788, 63.634, 64.532, 66.308, 69.036, 70.817, 72.578, 74.404, 76.155, 77.926,
    79.672, 81.184, 82.391, 83.364, 84.367, 85.344, 86.317, 87.574, 89.051,
    90.413, 91.994, 93.206, 94.164, 95.421, 98.584, 99.946, 100.116, 100.24,
    100.35, 100.515, 100.684, 100.904, 101.178, 102.366, 107.2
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
    [1.28, 7.107, "car", [4.553, 4.733, 4.917, 5.092, 5.261, 5.441, 5.625, 5.825, 6.045, 6.325]],
    [8.284, 13.877, "train", [11.427, 11.605, 11.8, 12.034, 12.176, 12.365, 12.56, 12.794, 13.009, 13.243]],
    [14.65, 19.559, "plane", [17.528, 18.052, 18.287, 18.498, 18.666, 18.798, 18.99, 19.27, 19.389]],
    [20.462, 27.351, "ferry", [23.082, 23.326, 23.554, 23.704, 23.935, 24.196, 24.348, 24.552, 24.767, 25.006, 25.166, 25.373, 25.515, 26.03]]
  ];
  for (const [start, end, subject, strokes] of rounds) {
    const beats = CUT_TIMES.filter(beat => start <= beat && beat < end);
    const initial = sample(start);
    const slowAt = strokes[0];
    assert.deepEqual(beats.filter(t => t >= slowAt), strokes);
    for (const [index, beat] of beats.entries()) {
      const cue = sample(beat);
      const hold = cue.end - beat;
      assert.deepEqual([cue.eye, cue.target, cue.fov], [initial.eye, initial.target, initial.fov]);
      assert.deepEqual(cue.opening, { subject, index });
      assert.equal(cue.black, false);
      assert.equal(cue.holdFrame, beat < slowAt);
      assert.equal(sample(cue.end - .0001).id, cue.id);
      if (beat < slowAt) assert.ok(hold <= 1 / 15 + 1e-9);
      else assert.ok(hold >= .11, "short drum hold at " + beat);
    }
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
    assert.equal(pose.grade, "night");
    assert.ok([pose.x, pose.y, pose.z, pose.yaw].every(Number.isFinite));
    const label = subject + "/" + pose.id;
    const position = pose.x.toFixed(1) + "," + pose.z.toFixed(1);
    assert.ok(!locations.has(label) && !positions.has(position), "repeated place at " + time);
    locations.add(label);
    positions.add(position);
  }
});

test("opening titles only appear over vehicles and leave each blackout completely blank", () => {
  assert.equal(sample(1.2799).title, null);
  const fragments = [
    [1.28, 7.107, 8.284, "小", "Petty"],
    [8.284, 13.877, 14.65, "小盗", "Petty Theft"],
    [14.65, 19.559, 20.462, "小盗猎", "Petty Theft A"]
  ];
  for (const [start, blackout, next, zh, en] of fragments) {
    const title = { zh, en, opacity: 1, placement: "corner", invert: true };
    for (const reducedMotion of [false, true]) {
      const options = { reducedMotion };
      assert.deepEqual(sample(start, options).title, title);
      assert.deepEqual(sample(blackout - .0001, options).title, title);
      const gap = sample(blackout, options);
      assert.equal(gap.end, next);
      assert.equal(gap.black, true);
      assert.equal(gap.holdFrame, false);
      for (const t of [blackout, (blackout + next) / 2, next - .0001]) {
        const cue = sample(t, options);
        assert.equal(cue.title, null);
        assert.equal(cue.credit, null);
      }
    }
  }
  const complete = {
    zh: "小盗猎车手", en: "Petty Theft Auto", logo: true, opacity: 1, placement: "center", invert: true
  };
  assert.equal(sample(20.4619).title, null);
  assert.deepEqual(sample(20.462).title, complete);
  assert.deepEqual(sample(24).title, complete);
  assert.deepEqual(sample(27.3509).title, complete);
  assert.equal(sample(27.351).title, null);
  assert.equal(sample(29.3319).credit, null);
});

test("zenith credits occupy different edges and the final black frame retains the logo", () => {
  assert.equal(sample(0).black, true);
  const sky = sample(27.351);
  assert.equal(sky.skyOnly, true);
  assert.equal(sky.black, false);
  assert.equal(sky.skyLight, 0);
  assert.equal(sky.title, null);
  assert.deepEqual(sky.target.map((v, i) => v - sky.eye[i]), [0, 100, 0]);
  assert.deepEqual(sample(29.332).credit, { zh: "总制作人：魔方", en: "Executive Producer: mou_fang", placement: "upper-left" });
  assert.deepEqual(sample(31.287).credit, { zh: "程序员美术：龙娘", en: "Programmer & Artist: ChatGPT", placement: "middle-right" });
  assert.deepEqual(sample(33.143).credit, { zh: "辅助策划：哈基米", en: "Assistant Designer: Gemini", placement: "lower-left" });
  assert.equal(sample(35.198).credit, null);
  for (const time of [102.366, DURATION]) {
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
  assert.equal(sample(35.1979).meteor, null);
  const first = sample(35.198);
  const [x, y] = project(first);
  assert.ok(Math.abs(x - .5) < 1e-6);
  assert.ok(y >= 0 && y < .1);
  assert.ok(project(sample(35.548))[1] > y + .5);
  assert.equal(first.skyLight, 0);
  for (const time of [35.448, 35.648, 36.1, 36.3]) {
    const cue = sample(time);
    assert.ok(cue.meteor.head[1] < cue.meteor.tail[1]);
    assert.ok(cue.meteor.head[1] < first.meteor.head[1]);
    assert.ok(pitch(cue) <= pitch(sample(time - .02)));
  }
  const city = sample(36.675);
  assert.equal(city.skyOnly, false);
  assert.equal(city.skyLight, 1);
  assert.deepEqual(sample(36.67499).eye, city.eye);
  assert.ok(Math.abs(pitch(sample(36.67499)) - pitch(city)) < 1e-6);
  assert.equal(sample(37.45).meteor, null);
});

test("the city tour alternates landmarks with framed moving subjects on musical accents", () => {
  const shots = CUT_TIMES.map(time => sample(time)).filter(cue => cue.tour);
  const locations = shots.map(cue => cue.tour.id);
  assert.equal(locations.length, new Set(locations).size);
  for (const landmark of ["canton-boulevard", "shanghai-trio", "pearl-river", "china-zun", "cctv", "opera", "pingan", "raffles", "birdnest"]) {
    assert.ok(locations.includes(landmark), landmark);
  }
  const window = { CityShuttleScene: require("../js/city-shuttle-scene") };
  runInNewContext(readFileSync(require.resolve("../js/city-shuttle-trailer-locations"), "utf8"), { window });
  const panoramas = shots.filter(cue => cue.end > 72);
  assert.deepEqual(panoramas.map(cue => cue.start), [
    71.705, 72.155, 72.578, 73.06, 73.476, 73.945, 74.404, 74.838, 75.277, 75.736,
    76.155, 77.043, 77.926, 78.809, 79.094
  ]);
  const tracked = new Set();
  for (const cue of shots) {
    assert.ok(cue.end - cue.start > (panoramas.includes(cue) ? .27 : .65), cue.id);
    for (const fraction of [0, .5, 1]) {
      const pose = window.CityShuttleTrailerLocations.tourPose(cue.tour.id, fraction);
      const aim = pose.target ?? [pose.yaw, pose.pitch];
      assert.ok([...pose.eye, ...aim, pose.fov].every(Number.isFinite), cue.id);
      if (panoramas.includes(cue)) {
        assert.ok(!pose.focus && pose.eye[1] > 140, cue.id);
        assert.equal(pose.grade, "auto");
        assert.ok(Number.isFinite(pose.minute));
      }
      if (pose.focus) tracked.add(pose.focus.id);
    }
  }
  for (const id of ["car", "bus", "runner", "train", "plane", "ferry", "helicopter", "elephant", "deer", "croc"]) {
    assert.ok(tracked.has(id), id);
  }
  assert.equal(sample(60.9).tour.id, "hoist-load");
  assert.equal(sample(61.788).tour.id, "hoist-receive");
});

test("the saxophone stages the city incidents and the last drum hit holds through the rest", () => {
  const events = CUT_TIMES.map(time => sample(time)).filter(cue => cue.incident);
  assert.deepEqual(events.map(cue => cue.incident.kind), [
    "visitor", "visitor", "snow", "hail", "lightning", "fire", "fire", "tornado", "tsunami",
    "volcano", "swarm", "swarm", "meteor", "meteor"
  ]);
  for (const cue of events) {
    assert.equal(cue.sceneTime, cue.incident.from);
    assert.equal(sample(cue.start, { reducedMotion: true }).id, cue.id);
    assert.ok(sample(cue.end - .001).sceneTime > cue.sceneTime);
  }
  assert.equal(sample(95.42).id, "final-descent");
  assert.equal(sample(95.421).id, "road-impact");
  assert.equal(sample(95.421).sceneTime, 0);
  assert.equal(sample(102.365).start, 101.178);
  for (const reducedMotion of [false, true]) {
    assert.equal(sample(98.5839, { reducedMotion }).id, "road-impact");
    assert.equal(sample(98.584, { reducedMotion }).portrait, "resident-0");
  }
  const faces = CUT_TIMES.map(beat => sample(beat).portrait).filter(Boolean);
  const Actors = require("../js/city-shuttle-actors");
  assert.equal(faces.length, new Set(faces).size);
  assert.equal(faces.filter(id => id.startsWith("resident-")).length, Actors.PROFILES.length);
  for (const id of ["cat", "santa", "pigeon", "elephant", "crocodile", "stalker", "runner", "shield", "flyer"]) {
    assert.ok(faces.includes(id), id);
  }
});

test("refresh jitter cannot flash the previous shot after an early cut", () => {
  const first = playbackTime(46.693, 16.7, 46.68);
  assert.equal(sample(first).tour.id, "river-deck");
  assert.equal(playbackTime(46.694, 4, first), first);
  assert.equal(playbackTime(46.694, 80, first), first);
  assert.equal(playbackTime(12, 0, first), 12);
  assert.equal(playbackTime(32, 100, 31), 32);
  assert.equal(playbackTime(DURATION - .001, 16, DURATION - .02), DURATION);
});

test("seek order doesn't affect audio-clock sampling", () => {
  const ordered = CUT_TIMES.map(time => sample(time));
  assert.deepEqual([...CUT_TIMES].reverse().map(time => sample(time)).reverse(), ordered);
  assert.deepEqual(sample(0), ordered[0]);
});

test("reduced motion holds opening angles and gives each face more screen time", () => {
  const options = { reducedMotion: true };
  const held = sample(1.28, options);
  assert.equal(held.holdFrame, false);
  assert.equal(sample(1.5, options).id, held.id);
  assert.deepEqual(sample(2.1, options).eye, held.eye);
  assert.ok(held.end > 2.5);
  for (const beat of [1.28, 7.107, 8.284, 13.877, 14.65, 19.559, 20.462, 27.351, 29.332, 31.287, 33.143, 35.198, 36.675, 38.491, 79.672, 102.366]) {
    assert.equal(sample(beat, options).start, beat);
  }
  for (const time of [7.99, 14.2, 20.01, 24, 27.4, 27.5]) {
    assert.deepEqual(sample(time, options).title, sample(time).title);
  }
  for (const time of [98.8, 99.5, 100.8]) {
    const cue = sample(time, options);
    assert.ok(cue.portrait);
    assert.ok(cue.end - cue.start >= .6);
  }
});

test("public trailer dependencies render live incidents consistently after seek and replay", () => {
  const meta = require("../js/page-registry")["city-shuttle"];
  const window = {};
  const sandbox = Object.assign(window, { window, self: window, console });
  for (const script of [...meta.citySceneJs, ...meta.trailerSceneJs]) {
    const filename = require.resolve("../" + script.split("?")[0]);
    runInNewContext(readFileSync(filename, "utf8"), sandbox, { filename });
  }
  const render = window.CityShuttleTrailerCast.createIncidents();
  const { createHash } = require("node:crypto");
  const shots = CUT_TIMES.map(time => sample(time)).filter(cue => cue.incident ||
    ["hoist-load", "hoist-receive", "rain-alley", "heat-queue", "boar-crossing"].includes(cue.tour?.id));
  function capture(shot, fraction) {
    const cue = sample(shot.start + (shot.end - shot.start) * fraction);
    const frame = render(cue, [-785, 2, 1880, 1.57, 0, 0]);
    if (cue.incident) assert.ok([...frame.state, frame.fov].every(Number.isFinite), shot.id);
    const builder = new window.CityShuttleGeometry.Builder("trailer");
    builder.skinPoses = [];
    builder.skinEye = frame.state || [0, 0, 0];
    frame.draw(builder);
    const { packed } = builder.finish();
    assert.ok(packed.length && packed.every(Number.isFinite), shot.id);
    return createHash("sha256").update(packed).digest("hex");
  }
  const frames = shots.map(shot => capture(shot, .35));
  shots.forEach((shot, i) => {
    assert.notEqual(capture(shot, .8), frames[i], shot.id + " should move");
    assert.equal(capture(shot, .35), frames[i], shot.id + " should rewind");
  });
});
