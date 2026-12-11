/* Frame the city's live event controllers and its existing face models. */
(function () {
  "use strict";

  const Actors = window.CityShuttleActors;
  const Creatures = window.CityShuttleSwarmCreatures;
  const Swarm = window.CityShuttleSwarm;
  const SwarmSites = window.CityShuttleSwarmSites;
  const Meteor = window.CityShuttleMeteorVfx;
  const MeteorSites = window.CityShuttleMeteorSites;
  const Animals = window.CityShuttleAnimalModels;
  const Dogs = window.CityShuttleDogModels;
  const Geese = window.CityShuttleGooseModels;
  const Pigeon = window.CityShuttlePigeon;
  const Sky = window.CityShuttleSky;
  const Snow = window.CityShuttleSnowPlay;
  const Pets = window.CityShuttlePets;
  const cat = { ...Actors.PROFILES[11], cat: true };
  const santa = Snow.santaProfile({ ...Actors.PROFILES[10], sleeves: true, longHair: false, bag: false });
  const FRONT = { x: 0, y: 0, z: 0, yaw: 0 };
  const METEOR_SITE = MeteorSites.SITES[1];
  const METEOR_SIZE = 13.5;
  const AIR_CAMERAS = [[-95, 34, 148], [145, 65, -92], [-52, 35, -99]];
  const IMPACT_CAMERAS = [
    [[-36, 8.6, -9.5], [0, 3.8, 0], [-5, 2.7, -2]],
    [[25, 5.2, 10], [0, 2.5, 0], [12, 4.5, 2]],
    [[-35, 26, 27], [0, 5.2, 0], [15, -3.2, -7]]
  ];
  const SWARM_CAMERAS = [
    [[9, 5, 48], [23, 2.6, 37], [-3, -1.3, -3.8]],
    [[31.2, 4.9, 43], [14, 1.7, 29], [-3.5, -.6, 1.5]],
    [[13.8, 1.4, 37], [26, 1.7, 35], [-2, .95, 1.8]],
    [[-17, 8.1, 45], [13, 4.7, 27], [3, 1.7, -3]]
  ];

  const flatGround = () => 0;

  function shifted(point, offset, progress = 1) {
    return point.map((value, index) => value + offset[index] * progress);
  }

  function viewpoint(eye, target) {
    const dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2];
    return [...eye, Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)), 0];
  }

  function viewAt(site, cameras, fraction) {
    const [eye, target, travel] = cameras;
    const origin = [site.x, site.y, site.z];
    return viewpoint(shifted(shifted(origin, eye), travel, fraction), shifted(origin, target));
  }

  function createIncidents() {
    let swarm, swarmTick = 0;
    function replaySwarm(time, reducedMotion) {
      const ticks = Math.floor(time * 30);
      if (!swarm || ticks < swarmTick) {
        swarm = Swarm.create(() => .43);
        swarm.arm(SwarmSites.SPAWNS[0]);
        swarmTick = 0;
      }
      while (swarmTick < ticks) {
        swarm.update(1 / 30, ++swarmTick / 30, null, null, undefined, reducedMotion);
      }
      return swarm;
    }

    function swarmScene(cue) {
      const index = cue.incident.index;
      const time = 28 + (cue.time - 79.6) * 3.6;
      const event = replaySwarm(time, cue.reducedMotion);
      const flyer = index === 3 && event.creaturePose("ground-life-8");
      const state = flyer ? viewpoint([flyer.x - 6.6, flyer.y + 2.6, flyer.z + 8.3], [flyer.x, flyer.y, flyer.z]) :
        viewAt(SwarmSites.SITE, SWARM_CAMERAS[index], cue.fraction);
      return { state, fov: index === 2 ? 62 : 58, grade: "dusk", draw: builder => event.draw(builder, state, time) };
    }

    function meteorScene(cue) {
      const index = cue.incident.index - 4;
      const falling = index < AIR_CAMERAS.length;
      const elapsed = Math.max(0, cue.time - 91.9);
      // The last push lingers on the crater while the soundtrack keeps running at 1×.
      const age = falling ? Meteor.FALL_SECONDS * (cue.time - 86.1) / (91.9 - 86.1) :
        Math.min(elapsed, 3.6) + Math.max(0, elapsed - 3.6) * .35;
      let state;
      if (falling) {
        const position = Meteor.positionAt(METEOR_SITE, age, METEOR_SIZE);
        state = viewpoint(shifted(position, AIR_CAMERAS[index]), position);
      } else {
        state = viewAt(METEOR_SITE, IMPACT_CAMERAS[index - AIR_CAMERAS.length], cue.fraction);
      }
      const weather = falling ? undefined : { meteorDust: Meteor.dustAt(METEOR_SITE, age, METEOR_SIZE, state) };
      function draw(builder) {
        if (falling) MeteorSites.drawIntact(builder, METEOR_SITE);
        else MeteorSites.drawDamage(builder, METEOR_SITE, age, { sizeMeters: METEOR_SIZE });
        Meteor.draw(builder, { site: METEOR_SITE, age, size: METEOR_SIZE, phase: falling ? "fall" : "impact",
          reducedMotion: cue.reducedMotion }, state, cue.time);
      }
      return { state, fov: falling ? 52 : 60, grade: "dusk", weather, draw };
    }

    return cue => cue.incident.kind === "swarm" ? swarmScene(cue) : meteorScene(cue);
  }

  // y and z locate the eyes relative to the live model; stand-off fits its head in the letterbox.
  const animalFaces = {
    elephant: [2.58, 2.03, 5.4, [.48, .467, .45]],
    crocodile: [.561, .87, 2.13, [.38, .439, .279]],
    deer: [1.47, .98, 1.57, [.71, .499, .331]],
    boar: [.74, .75, 1.19, [.367, .275, .22]],
    macaque: [.58, .37, .63, [.384, .313, .258]],
    capybara: [.492, .56, .73, [.59, .432, .27]]
  };
  const insectFaces = {
    stalker: [2.47, 1.66, 2.9],
    shield: [1.81, 2.88, 4.2],
    runner: [.96, .89, 1.78],
    flyer: [.105, .75, 1.42]
  };

  function personFace(builder, id) {
    const profile = id === "cat" ? cat : id === "santa" ? santa : id === "canine-resident" ? Pets.leadProfile :
      Actors.PROFILES[Number(id.slice("resident-".length))];
    const scale = profile.height / 1.77;
    const dimensions = id === "santa" || id === "cat" || id === "canine-resident" ?
      [1.71 * scale, .108 * scale, 1.05 * scale] : [1.645 * scale, .11 * scale, .84 * scale];
    const [y, z, distance] = dimensions;
    builder.skinEye = [0, y, z + distance];
    Actors.drawPerson(builder, id, FRONT, profile, "wait", 0, 0, distance, 0);
    if (id === "santa") Snow.festive(builder, { id }, FRONT, profile);
    return dimensions;
  }

  function portrait(builder, id) {
    let dimensions;
    if (id in animalFaces) {
      const [y, z, distance, tint] = animalFaces[id];
      Animals.draw(builder, { ...FRONT, id, name: id, species: id, tint, scale: 1, phase: 0, travel: 0, speed: 0,
        behavior: id === "crocodile" ? "bask" : "wait", antlers: true, tusks: true, tusk: true }, 0, 0, flatGround);
      dimensions = [y, z, distance];
    } else if (id in insectFaces) {
      Creatures.draw(builder, id, id, FRONT, { activity: "wait", time: 0, emergence: 1, quality: true });
      dimensions = insectFaces[id];
    } else if (id in Dogs.DOGS) {
      const dog = Dogs.DOGS[id];
      Dogs.draw(builder, { id, model: id, pose: FRONT, travel: 0, age: 0, speed: 0 }, undefined, true);
      dimensions = [dog.shoulder + dog.headRise + .02, dog.front + dog.nose * 1.55, dog.nose * 6.35];
    } else if (id === "goose" || id === "gosling") {
      const juvenile = id === "gosling";
      Geese.goose(builder, id, FRONT, { juvenile });
      dimensions = [juvenile ? .821 : .947, .32, .48];
    } else if (id === "pigeon") {
      Pigeon.draw(builder, id, FRONT, 0, 0);
      dimensions = [.275, .15, .32];
    } else if (id === "gull") {
      Sky.drawBird(builder, id, { ...FRONT, size: 1, flap: .18 });
      dimensions = [.095, .57, .88];
    } else {
      dimensions = personFace(builder, id);
    }
    const [y, z, distance] = dimensions;
    return { state: viewpoint([0, y, z + distance], [0, y, z]), fov: 40, grade: "day" };
  }

  window.CityShuttleTrailerCast = Object.freeze({ createIncidents, portrait });
})();
