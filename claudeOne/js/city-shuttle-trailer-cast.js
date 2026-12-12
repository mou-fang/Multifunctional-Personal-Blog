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
  const flatGround = () => 0;
  const visible = () => true;
  const rainEye = [-785.92, 1.96, 1879.92, 1.57, -.05, 0];
  const hailEye = [-780.1, 1.19, 1875.35, 2.21, -.025, 0];
  const snowEye = [-2245, 1.94, -446.05, 1.27, -.074, 0];
  const thrower = { x: -2249, y: .5, z: -444 };
  const aim = viewpoint([-2249, 1.94, -444], [-2242, 1.5, -447]);
  const rain = { rain: .95, wetness: 1, wind: [.35, .11] };
  const snow = { snow: 1, snowCover: .94, wind: [.23, .09] };
  const hail = { hail: 1, hailCloud: .86, hailCover: .31, rain: .25, wetness: .85 };
  const street = { ground: () => .62 };

  function shifted(point, offset, progress = 1) {
    return point.map((value, index) => value + offset[index] * progress);
  }

  function viewpoint(eye, target) {
    const dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2];
    return [...eye, Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)), 0];
  }

  function viewAt(site, eye, target, travel, fraction) {
    const origin = [site.x, site.y, site.z];
    return viewpoint(shifted(shifted(origin, eye), travel, fraction), shifted(origin, target));
  }

  // A fixed step and a fresh seed on rewind keep the event poses independent of frame rate.
  function replay(create, advance) {
    let event, tick, quiet;
    return (seconds, reduced) => {
      const end = Math.floor(seconds * 30);
      if (!event || tick > end || quiet !== reduced) {
        let seed = 701;
        event = create(() => (seed = seed * 16807 % 2147483647) / 2147483647);
        tick = 0;
        quiet = reduced;
      }
      while (tick < end) advance(event, 1 / 30, ++tick / 30, quiet);
      return event;
    };
  }

  function armed(controller, sites) {
    return random => {
      const event = controller.create(random);
      event.arm(sites.SPAWNS[0]);
      return event;
    };
  }

  function createIncidents() {
    const update = (event, dt, now, quiet) => event.update(dt, now, null, quiet);
    const controllers = {
      swarm: replay(armed(Swarm, SwarmSites), (event, dt, now, quiet) =>
        event.update(dt, now, null, null, undefined, quiet)),
      volcano: replay(armed(window.CityShuttleVolcano, window.CityShuttleVolcanoSites), update),
      tornado: replay(armed(window.CityShuttleTornado, window.CityShuttleTornadoSites), update),
      lightning: replay(armed(window.CityShuttleLightning, window.CityShuttleLightningSites),
        (event, dt, now, quiet) => event.update(dt, now, null, null, [], () => false, quiet)),
      visitor: replay(() => window.CityShuttleVisitor.create(), (event, dt, now, quiet) =>
        event.update(dt, now, { minutes: 1410 }, window.CityShuttleVisitorSites.SITE.start, quiet)),
      snow: replay(() => {
        const event = Snow.create(window.CityShuttleSnowSites.SITE);
        event.action("pack", thrower, aim, snow);
        return event;
      }, (event, dt, now) => {
        event.tick(dt, thrower, aim, snow);
        if (now === 1) event.action("throw", thrower, aim, snow);
      }),
      hail: replay(random => window.CityShuttleHail.create(random), (event, dt, now, quiet) =>
        event.update(dt, now, { ...hail, reducedMotion: quiet }, hailEye, street)),
      fire: replay(() => new window.CityShuttleEvents.Controller(), (event, dt, now) =>
        event.update(dt, now, { people: [], vehicles: [] })),
      woodland: replay(() => new window.CityShuttleWoodland.Controller(), (event, dt) =>
        event.update(dt, [-2238, 1.44, -638], undefined, [])),
      heat: replay(() => window.CityShuttleHeatLife.create(window.CityShuttleHeatSites.SITE), (event, dt, now) =>
        event.update(dt, now, { heat: 1 }, [-1207, 2, 2135])),
      hoist: replay(() => new window.CityShuttleLitchiHoist.Controller(), (event, dt) =>
        event.update(dt, [500, 4, 2293])),
      rain: replay(() => new window.CityShuttleRain.Controller(), (event, dt) =>
        event.update(dt, rainEye, null, rain))
    };

    return (cue, eye) => {
      if (cue.tour) {
        const elapsed = cue.time - cue.start;
        switch (cue.tour.id) {
          case "hoist-load":
          case "hoist-receive": {
            const time = (cue.tour.id === "hoist-load" ? 2.36 : 18.9) + elapsed * 2.5;
            const hoist = controllers.hoist(time, cue.reducedMotion);
            return { draw: b => hoist.draw(b, eye, visible, time) };
          }
          case "boar-crossing": {
            const time = 30 + elapsed * 1.8;
            const woodland = controllers.woodland(time, cue.reducedMotion);
            return { draw: b => woodland.draw(b, eye, visible, undefined, time) };
          }
          case "heat-queue": {
            const time = 34 + elapsed;
            const heat = controllers.heat(time, cue.reducedMotion);
            return { weather: { heat: 1, ground: .38 }, draw: b => heat.draw(b, { camera: eye, inView: visible, time }) };
          }
          case "rain-alley": {
            const time = 24 + elapsed;
            const alley = controllers.rain(time, cue.reducedMotion);
            return { weather: rain, draw: b => alley.draw(b, eye, visible, time, undefined, true, rain) };
          }
          default: return null;
        }
      }
      const kind = cue.incident.kind;
      const time = cue.sceneTime;
      const event = controllers[kind]?.(time, cue.reducedMotion);
      const f = cue.fraction;
      let state;
      function shot(fov, grade, draw, weather) {
        return { state, fov, grade, draw, weather };
      }
      const draw = builder => event.draw(builder, state, visible, time);
      switch (kind) {
        case "visitor": {
          const site = window.CityShuttleVisitorSites.SITE;
          const landing = cue.id === "meadow-landing";
          state = landing ? viewAt(site.ship, [-1, 4.6, -39], [0, 7.8 - 4 * f, 0], [5, -1.6, 7], f) :
            viewAt(site.visitor, [.55, 1.58, -3.6], [0, 1.69, 0], [-.3, .06, 1.34], f);
          return shot(landing ? 33 : 36, "dawn", b => event.draw(b, state));
        }
        case "snow":
          state = snowEye;
          return shot(41, "day", b => event.draw(b, { camera: state, inView: visible, time }), snow);
        case "hail":
          state = hailEye;
          return shot(52, "day", b => event.draw(b, state, visible), hail);
        case "lightning":
          state = viewAt(window.CityShuttleLightningSites.SITE.strikes[0],
            [-22, -6, 16], [0, 6, 0], [3, .5, -2], f);
          return shot(62, "night", draw, { ...rain, rain: .48, lightning: event.exposure(state) });
        case "fire": {
          const kitchen = cue.id === "kitchen-blaze";
          state = kitchen ? viewAt(window.CityShuttleEvents.TARGET, [-9, 0, 1.4], [0, .3, 0], [2, .55, -.6], f) :
            viewAt(event.truck, [7, 2, 10], [0, 1.65, 1], [-2, .7, -2], f);
          return shot(kitchen ? 41 : 44, "dusk", b => event.draw(b, state, time));
        }
        case "tornado":
          state = viewAt(event.notice(window.CityShuttleTornadoSites.SITE.watcher).center,
            [115, 14, 5], [0, 44, 0], [-15, 6, 0], f);
          return shot(54, "day", draw, { windstorm: event.weatherAt(state) });
        case "tsunami":
          state = viewpoint([514, 9.1, 3158], [514, 10 + 3 * f, 3200]);
          return shot(47, "day", b => window.CityShuttleTsunamiWave.draw(b,
            { phase: "impact", progress: time / 13 }, state, time));
        case "volcano":
          state = viewAt(window.CityShuttleVolcanoSites.SITE.vent,
            [119, 96, 132], [0, 19, 0], [-23, -40, -29], f);
          return shot(49, "dusk", draw, { volcanicAsh: event.weatherAt(state) });
        case "swarm": {
          const flyer = cue.id === "flyer-above-the-cordon" && event.creaturePose("ground-life-8");
          state = flyer ? viewAt(flyer, [-3, 1, 4.6], [0, 0, 0], [1, -.27, -.6], f) :
            viewAt(SwarmSites.SITE, [12.2, 1.8, 40], [22, 1.5, 33], [-2, .33, 1.8], f);
          return shot(52, "day", b => event.draw(b, state, time));
        }
        case "meteor": {
          const falling = cue.id === "final-descent";
          const age = falling ? Meteor.FALL_SECONDS * time : time;
          if (falling) {
            const position = Meteor.positionAt(METEOR_SITE, age, METEOR_SIZE);
            state = viewpoint(shifted(position, [-52, 35, -99]), position);
          } else {
            state = viewAt(METEOR_SITE, [-36, 8.6, -9.5], [0, 3.8, 0], [-5, 2.7, -2], f);
          }
          return shot(falling ? 42 : 55, "dusk", builder => {
            if (falling) MeteorSites.drawIntact(builder, METEOR_SITE);
            else MeteorSites.drawDamage(builder, METEOR_SITE, age, { sizeMeters: METEOR_SIZE });
            Meteor.draw(builder, { site: METEOR_SITE, age, size: METEOR_SIZE, phase: falling ? "fall" : "impact",
              reducedMotion: cue.reducedMotion }, state, cue.time);
          }, falling ? undefined : { meteorDust: Meteor.dustAt(METEOR_SITE, age, METEOR_SIZE, state) });
        }
        default: throw new Error("Unknown trailer event: " + kind);
      }
    };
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
