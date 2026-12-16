const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const Scene = require("../js/city-shuttle-scene");
const City = require("../js/city-shuttle-city");
const Geometry = require("../js/city-shuttle-geometry");
const Monument = require("../js/city-shuttle-icey-monument");
const Exhibit = require("../js/city-shuttle-icey-exhibit");
const Arts = require("../js/city-shuttle-icey-arts");
const Visitors = require("../js/city-shuttle-icey-visitors");
const Errand = require("../js/city-shuttle-icey-errand");
const Interactions = require("../js/city-shuttle-interactions");
const Show = require("../js/city-shuttle-icey-show");
const ShowErrand = require("../js/city-shuttle-icey-show-errand");

test("the arts district joins real street routes and completes the arrow errand at its physical stations", async () => {
  const root = path.join(__dirname, "..");
  const loader = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8");
  const file = loader.match(/"([^"\n]+\.wasm)"/)[1];
  const { instance: { exports: engine } } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, file)));
  const scene = Scene.build();
  const pointer = engine.scene_buffer(scene.objects.length);
  assert.ok(pointer);
  new Float32Array(engine.memory.buffer, pointer, scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length), scene.objects.length);
  const names = new Set(scene.sites.map(site => site.id));
  for (const site of [Arts.STATIONS.optical.id, Arts.STATIONS.masks.id, "icey-liberty-patch", "icey-mark-billboard"]) {
    assert.ok(names.has("exhibit/" + site), site);
  }
  for (const point of Exhibit.SPAWNS) {
    assert.ok(Scene.PLAYER_SPAWNS.includes(point));
    assert.ok(City.district(point.x, point.z)?.startsWith("艾希城"));
    assert.equal(engine.reset_player(point.x, point.y, point.z, point.yaw, point.pitch), 1);
    const x = Arts.PLAZA.monument[0], z = Arts.PLAZA.monument[2];
    assert.ok(engine.static_camera_distance(point.x, point.y + 1.64, point.z, x, Monument.HEAD_LEVEL, z) > .985,
      point.id + " loses sight of the monument");
    assert.ok(Math.abs(point.yaw - Math.atan2(x - point.x, point.z - z)) < .01);
  }
  const portrait = scene.objects.find(object => object.id === "exhibit/icey-liberty-patch/mark-real-photo");
  assert.equal(portrait.values[1], Monument.HEAD_LEVEL);
  assert.ok(Monument.TORCH_HEIGHT > 45 && portrait.values[4] > 3.5);
  assert.equal(portrait.values[10], 44);
  assert.equal(portrait.values[23], 2);
  assert.equal(scene.objects.filter(o => o.owner === portrait.owner && o.values[10] === 44 && o.values[16] === 0).length, 1);
  const billboard = scene.objects.find(object => object.id === "exhibit/icey-mark-billboard/billboard-portrait");
  assert.ok(Math.abs(billboard.values[0] - portrait.values[0]) > 20 && billboard.values[1] > 18);
  assert.equal(billboard.values[10], 44);
  assert.equal(billboard.values[23], 1);
  assert.ok(engine.static_camera_distance(-470, 2.067, -1037, billboard.values[0], billboard.values[1],
    billboard.values[2] - .1) > .985, "the gallery frontage has a clear view of the rooftop photograph");
  const photoFile = path.join(root, "libs/city-shuttle-icey-20261126/mark-xiao-bv1rbxy6qe62-29s.jpg");
  assert.equal(createHash("sha256").update(fs.readFileSync(photoFile)).digest("hex"),
    "893e0d66f141bea5eb6d80a2254611ed65aed14e6084617810c2af8aa6cf7cd1");
  const publicPhotography = new Set();
  for (let time = 0; time < 140; time += .5) {
    for (const person of Visitors.poses(time)) publicPhotography.add(person.action);
  }
  for (const action of ["photograph", "sing", "sell", "juggle"]) {
    assert.ok(publicPhotography.has(action), action + " is missing from the district schedule");
  }

  for (const route of Exhibit.MAP_ROUTES) {
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1], b = route.points[i];
      const count = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]));
      for (let n = 0; n <= count; n++) {
        const t = n / count, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t;
        const expected = a[1] + (b[1] - a[1]) * t;
        const stairLanding = route.followTreads === true || Math.max(...route.points.map(p=>p[1]))-Math.min(...route.points.map(p=>p[1])) > .25;
        const floor = engine.floor_height(x, z, expected + .55, 1.4);
        // A route records the line between landings, while the real treads are discrete.
        const tolerance = stairLanding ? .176 : .076;
        assert.ok(Number.isFinite(floor) && Math.abs(floor - expected) < tolerance, route.id + " loses its walking surface");
        assert.equal(engine.static_space_clear(x, floor + .95, z, .24), 1, route.id + " has an obstructed center");
      }
    }
  }
  // Walk from the ground up the actual west staircase; a loose floor probe
  // cannot hide a missing tread, blocked landing, or unreachable deck.
  const stairs = Exhibit.MAP_ROUTES.find(route => route.id === "icey-cut-lanes-stairs-west");
  assert.ok(stairs);
  const [startX,startY,startZ] = stairs.points[0];
  assert.equal(engine.reset_player(startX,startY,startZ,Math.PI/2,0),1);
  for(let i=0;i<490;i++)engine.player_tick(1/60,1,0,0);
  const walker = new Float32Array(engine.memory.buffer,engine.state_ptr(),8);
  const [topX,topY,topZ] = stairs.points.at(-1);
  assert.ok(walker[0]>topX+1 && Math.abs(walker[1]-topY)<.05 && Math.abs(walker[2]-topZ)<.06,
    "the controllable protagonist must reach the bridge deck, not just the map marker");
  const mission = Interactions.createSession([Errand.MISSION]);
  const guide = Errand.MISSION.targets.find(target => target.id === Visitors.ATTENDANT.id);
  const repair = Errand.MISSION.targets.find(target => target.id === "icey-route-repair");
  const counter = Errand.MISSION.targets.find(target => target.id === "icey-detour-counter");
  const mapObjects = new Set(scene.objects.map(object => object.id));
  assert.ok(mapObjects.has(repair.objectId));
  assert.ok(mapObjects.has(counter.objectId));

  const context = {
    time: 100,
    canReach: (p, target) => engine.static_camera_distance(p.x,p.y,p.z,target.x,target.y,target.z) > .98,
  };
  function at(target) {
    const x = target.zone.x, z = target.zone.z - 1.25;
    const floor = engine.floor_height(x, z, .85, 1);
    return {x, y:floor + 1.64, z};
  }
  function choose(target, id) {
    const p = at(target);
    assert.equal(mission.interact(p, target.id, context)?.dialogue?.targetId, target.id);
    const after = mission.respond(id, p, context);
    assert.ok(after, id);
    mission.dismiss(p, context);
    return after;
  }
  assert.deepEqual(mission.interact(at(counter), counter.id, context)?.dialogue?.choices.map(item => item.id), ["close"]);
  assert.equal(mission.step(Errand.ID), "offer");
  choose(guide, "help-icey-arrow");
  assert.equal(mission.step(Errand.ID), "repair");
  choose(repair, "align-icey-arrow");
  assert.match(choose(counter, "print-detour-slip").dialogue.text, /逆向配合/);
  assert.equal(mission.step(Errand.ID), "printing");

  function receipt(step, seconds) {
    const b = new Geometry.Builder("probe");
    Errand.draw(b, [counter.zone.x, counter.zone.y, counter.zone.z - 1], step, seconds, []);
    return b.finish().objects.find(object => object.id.endsWith("/icey-live-receipt/paper"));
  }
  assert.ok(receipt("printing", .65).values[1] > receipt("claim", 0).values[1] + .20);
  context.time += 2.35;
  mission.tick(context);
  assert.equal(mission.step(Errand.ID), "printing");
  context.time += .10;
  mission.tick(context);
  assert.equal(mission.step(Errand.ID), "claim");
  choose(counter, "claim-icey-slip");
  assert.equal(mission.step(Errand.ID), "done");
  assert.equal(receipt("done", 0), undefined);

  for (const station of Object.values(Arts.STATIONS)) {
    const target = Errand.MISSION.targets.find(item => item.id === station.id);
    assert.equal(mission.interact(at(target), target.id, context)?.dialogue?.targetId, station.id);
  }
  function projection(direction) {
    const b = new Geometry.Builder("probe");
    Arts.draw(b, 3, [Arts.STATIONS.optical.x, 2, Arts.STATIONS.optical.z], direction);
    return b.finish().objects.find(object => object.id.endsWith("/active-sign-stem")).values[0];
  }
  assert.notEqual(projection("follow"), projection("reverse"));

  const showSession = Interactions.createSession([ShowErrand.MISSION]);
  const [vendor, podium] = ShowErrand.MISSION.targets;
  const shopper = {x:-435, y:2.067, z:-1031.25};
  const listener = {x:-418.8, y:2.067, z:-1022.10};
  for (const [point, target] of [[shopper, vendor], [listener, podium]]) {
    assert.ok(context.canReach(point, target.zone));
    assert.equal(engine.static_space_clear(point.x, point.y-.7, point.z, .32), 1);
  }
  const showView = () => ShowErrand.view(showSession, context.time);
  function chooseShow(person, target, action) {
    assert.equal(showSession.interact(person, target.id, context)?.dialogue?.targetId, target.id);
    assert.ok(showSession.respond(action, person, context));
    showSession.dismiss(person, context);
  }
  function cueFrame(time) {
    const state = {...showView(), elapsed:time};
    const b = new Geometry.Builder("probe");
    const audio = [], events = [], camera = [listener.x, listener.y, listener.z];
    Show.draw(b, camera, state, audio, events);
    audio.push(...Visitors.draw(b, camera, () => true, 50, state).audio);
    return {audio, events, objects:b.finish().objects};
  }
  assert.ok(showSession.interact(listener, podium.id, context));
  assert.equal(showSession.respond("play-icey-show-reverse", listener, context), null);
  chooseShow(shopper, vendor, "reserve-icey-show-card");
  const card = new Geometry.Builder("probe");
  ShowErrand.drawCard(card, [shopper.x, shopper.y, shopper.z], showView().phase);
  assert.ok(card.finish().objects.some(item => item.id.endsWith("/card-paper")));
  chooseShow(shopper, vendor, "take-icey-show-card");
  chooseShow(listener, podium, "play-icey-show-forward");
  assert.deepEqual(showView(), {phase:"playing", elapsed:0, program:"forward", run:1});
  const forward = cueFrame(Show.TIMING.applause+.18);
  assert.ok(forward.audio.some(item => item.kind === "opening-clap" && item.event === 1));
  assert.ok(cueFrame(2).audio.some(item => item.kind === "icey-plaza-song" && item.offset > 0));
  showSession.tick(context);
  assert.equal(showView().phase, "playing");
  context.time += Show.DURATION+.02;
  showSession.tick(context);
  assert.equal(showView().phase, "done");
  chooseShow(listener, podium, "repeat-icey-show");
  chooseShow(listener, podium, "play-icey-show-reverse");
  assert.deepEqual(showView(), {phase:"playing", elapsed:0, program:"reverse", run:2});
  assert.ok(!cueFrame(2).audio.some(item => item.kind.startsWith("icey-plaza-song")));
  assert.ok(cueFrame(5).audio.some(item => item.kind === "icey-plaza-song-reverse" && item.offset > 0));
  const reverse = cueFrame(Show.TIMING.applause+.18);
  const railPosition = frame => frame.objects.find(item => item.id.endsWith("/icey-live-show/carriage")).values[0];
  assert.ok(railPosition(forward) > Show.STAGE.x + 3);
  assert.ok(railPosition(reverse) < Show.STAGE.x - 3);
  assert.ok(reverse.audio.some(item => item.kind === "opening-clap" && item.event === 2));
  assert.ok(reverse.events.some(item => item.program === "reverse" && item.phase === "applause"));
});
