/* Sample the existing city and its models on the trailer's audio timeline. */
(function () {
  "use strict";

  const Geometry = window.CityShuttleGeometry;
  const Streets = window.CityShuttleStreets;
  const Actors = window.CityShuttleActors;
  const Transit = window.CityShuttleTransit;
  const Sky = window.CityShuttleSky;
  const Lighting = window.CityShuttleLighting;
  const City = window.CityShuttleScene;
  const Original = window.CityShuttleOriginal;
  const Locations = window.CityShuttleTrailerLocations;
  const Cast = window.CityShuttleTrailerCast;
  const Wildlife = window.CityShuttleWildlife;
  const wildlife = new Wildlife.Controller();
  const wildlifeGround = window.CityShuttleWestland.heightAt;
  const RADIANS = Math.PI / 180;
  const ROAD_DECK = .195;
  // Native storefronts and seats used by the quieter street shots.
  const STREET_PEOPLE = [
    ["oldtown-customer", -501.15, .35, 1447, 90, 21, "buy"],
    ["oldtown-student", -502.1, .35, 1452.8, 17, 8, "phone"],
    ["icey-cook", -585, .427, -1019.2, 180, 11, "work"],
    ["icey-customer", -588.8, .427, -1021.4, 35, 16, "buy"],
    ["banyan-neighbour", -829, .36, 1808.3, 0, 7, "sit"],
    ["banyan-reader", -815.7, .36, 1806, 90, 18, "sit-phone"],
    ["garden-reader", 1023, .36, 1654.85, 0, 13, "work"],
    ["garden-waiter", 1025, .36, 1658, -46, 11, "talk"],
    ["crystal-guest", 1995.7, 248.80, 1512, 90, 4, "sit"],
    ["crystal-friend", 2000.3, 248.79, 1512, -90, 2, "talk"],
    ["park-taichi", -2274, .36, -356, 0, 17, "taichi"]
  ];
  const CAR_PAINT = [.57, .105, .075];
  const BUS_PAINT = [.67, .43, .17];
  const TRAFFIC_PAINTS = ["silver", "teal", "blue", "stone"];
  const HERO = { ...Actors.PROFILES[0], top: [.27, .39, .27], bottom: [.15, .192, .242] };
  const HOURS = { night: 21, dusk: 18.5, dawn: 6, day: 12 };
  const FLOWER_EAST = road("flower-east");
  const FLOWER_WEST = road("flower-west");
  const CULTURAL_WEST = road("cultural-west");
  const FINANCIAL_EAST = road("financial-east");
  const RING = road("ring-express");

  function road(id) {
    const record = Streets.ROADS.find(road => road.id === id);
    return { ...record, _path: Streets.segments(record) };
  }

  function vehicle(road, distance, lane, speed, reverse = false) {
    const pose = Streets.sample(road, distance, lane);
    return {
      ...pose, y: pose.y + ROAD_DECK, speed, travel: distance,
      yaw: pose.yaw + (reverse ? Math.PI : 0), pitch: reverse ? -pose.pitch : pose.pitch
    };
  }

  function cast(time) {
    const chase = Math.max(0, time - 55);
    const car = vehicle(FLOWER_EAST, 82 + 7.3 * time + .041 * chase ** 2, 3.8, 7.3 + .082 * chase);
    const bus = vehicle(FLOWER_EAST, 1075 - 7.8 * time, -4.5, 7.8, true);
    const express = vehicle(RING, 765 + 31 * time + chase ** 2 * .059, 7, 31 + chase * .118);
    const runnerTravel = 1.1 * time + .023 * chase ** 2;
    const runner = { x: 998, y: .46, z: 1724 - runnerTravel, yaw: Math.PI, travel: runnerTravel, speed: 1.1 + .046 * chase };
    const flight = Transit.scenicFlight(time + 108);
    const railTime = time + 55;
    const ferryTime = time + 37;
    return {
      car, bus, express, runner, railTime, plane: flight.pose, helicopter: Sky.helicopterPose(time),
      train: Transit.railPose(railTime, 0), ferry: Transit.ferryPose(ferryTime, ...Transit.FERRY_SERVICES[Transit.WATER_BUS.INDEX]),
      planeRide: { display: () => ({ ...flight, id: "scenic-trailer" }) },
      riverTraffic: { pose: (_time, index) => Transit.ferryPose(ferryTime, ...Transit.FERRY_SERVICES[index]) }
    };
  }

  function subjectPoint(offset, pose, local) {
    const [side, up, forward] = offset;
    const turn = local ? pose.yaw : 0;
    const sin = Math.sin(turn), cos = Math.cos(turn);
    return [pose.x + side * cos + forward * sin, pose.y + up, pose.z - side * sin + forward * cos];
  }

  function camera(cue, actors) {
    const focus = typeof cue.focus === "string" ? { id: cue.focus } : cue.focus;
    const subject = focus && actors?.[focus.id];
    const eye = subject ? subjectPoint(cue.eye, subject, focus.local !== false) : cue.eye;
    const target = subject ? subjectPoint(cue.target, subject, focus.local !== false) : cue.target;
    const dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2];
    return [...eye, cue.heading ?? Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)), (cue.roll || 0) * RADIANS];
  }

  function drawRoadVehicle(builder, id, pose, type, paint, time, state) {
    const range = Math.hypot(pose.x - state[0], pose.y - state[1], pose.z - state[2]);
    if (range > 2200) return;
    Actors.drawVehicle(builder, id, pose, {
      type, paint, speed: pose.speed, wheelTravel: pose.travel, driver: 12, passengers: []
    }, time, range);
  }

  function waterBus(builder, time, state, pose) {
    return window.CityShuttleWaterBus.draw(builder, time, state, { ...pose, direction: 1, doors: 0 });
  }

  function drawOpening(builder, subject, pose, state, time) {
    switch (subject) {
      case "car":
        drawRoadVehicle(builder, "coupe", pose, "car", CAR_PAINT, time, state);
        break;
      case "train":
        Transit.drawTrain(builder, "trailer-metro", time, 0, state, { pose: () => pose });
        break;
      case "plane":
        Transit.drawAirplane(builder, "trailer-aircraft", pose, time,
          Math.hypot(pose.x - state[0], pose.y - state[1], pose.z - state[2]), "ivory");
        break;
      case "ferry":
        waterBus(builder, time, state, pose);
        break;
    }
  }

  function drawTraffic(builder, actors, state, time) {
    const draw = (id, pose, type, paint) => drawRoadVehicle(builder, id, pose, type, paint, time, state);
    draw("coupe", actors.car, "car", CAR_PAINT);
    draw("shuttle", actors.bus, "bus", BUS_PAINT);
    draw("flower-silver", vehicle(FLOWER_EAST, actors.car.travel + 24, 10.6, actors.car.speed), "car", "silver");
    draw("flower-delivery", vehicle(FLOWER_EAST, actors.car.travel - 27, 9.4, actors.car.speed), "van", "ivory");
    draw("express", actors.express, "car", "blue");
    draw("express-silver", vehicle(RING, actors.express.travel + 13, 11.8, actors.express.speed), "car", "silver");

    for (const [id, road] of [["west", FLOWER_WEST], ["civic", CULTURAL_WEST], ["financial", FINANCIAL_EAST]]) {
      for (let index = 0; index < 8; index++) {
        const reverse = index % 2 !== 0;
        const speed = 8 + index % 3;
        const distance = index * road._path.length / 8 + (reverse ? -1 : 1) * time * speed;
        draw(id + "-" + index, vehicle(road, distance, reverse ? -3.4 : 3.4, speed, reverse),
          index === 4 ? "bus" : "car", TRAFFIC_PAINTS[index % TRAFFIC_PAINTS.length]);
      }
    }
  }

  function drawResidents(builder, actors, state, time) {
    function draw(id, pose, profile, mode, travel) {
      const range = Math.hypot(pose.x - state[0], pose.y - state[1], pose.z - state[2]);
      if (range > 300) return;
      Actors.drawPerson(builder, id, pose, profile, mode, time, pose.speed, range, travel);
    }
    const runner = actors.runner;
    draw("runner", runner, HERO, runner.speed >= 1.9 ? "run" : "walk", runner.travel);
    for (const [id, x, y, z, yaw, profile, mode] of STREET_PEOPLE) {
      draw(id, { x, y, z, yaw: yaw * RADIANS, speed: 0 }, Actors.PROFILES[profile], mode, 0);
    }
    for (let index = 0; index < 13; index++) {
      const direction = index % 2 === 0 ? -1 : 1;
      const speed = .78 + (index % 3) * .17;
      const z = 1435 + ((index * 37 + direction * time * speed) % 473 + 473) % 473;
      draw("walk-" + index, { x: 1000 + direction * (1.1 + (index % 3) * 1.1), y: .46, z, yaw: direction < 0 ? Math.PI : 0, speed },
        Actors.PROFILES[(index + 2) % Actors.PROFILES.length], "walk", time * speed);
    }
  }

  function frame(cue, locations, incidentAt) {
    const time = cue.time;
    if (cue.skyOnly) return { state: camera(cue), time, lens: 1, skyOnly: true };
    const builder = new Geometry.Builder("trailer");
    builder.skinPoses = [];
    let state, fov = cue.fov, period = cue.lighting || "night", weather, minute;
    const subject = cue.opening?.subject;
    if (subject) {
      const pose = locations.match(subject, cue.opening.index, Math.max(0, cue.time - cue.start), time);
      state = camera(cue, { [subject]: pose });
      builder.skinEye = state;
      period = pose.grade;
      drawOpening(builder, subject, pose, state, time);
    } else if (cue.portrait) {
      ({ state, fov, grade: period } = Cast.portrait(builder, cue.portrait));
    } else if (cue.incident) {
      const incident = incidentAt(cue);
      ({ state, fov, grade: period, weather } = incident);
      builder.skinEye = state;
      incident.draw(builder);
    } else {
      const actors = cast(time);
      const id = cue.tour?.id;
      const zoo = ["deer-slope", "elephant-ball", "croc-swim"].includes(id);
      const zooTime = time + 1.48;
      if (zoo) {
        const animals = Wildlife.animals(zooTime, wildlifeGround);
        for (const animal of animals) {
          if (animal.id === "qing-elephant-lead") actors.elephant = animal;
          if (animal.id === "qing-croc-swim") actors.croc = animal;
          if (animal.id === "qing-deer-0") actors.deer = animal;
        }
      }
      if (cue.tour) {
        const spot = Locations.tourPose(cue.tour.id, cue.fraction);
        state = spot.focus ? camera(spot, actors) : [...spot.eye, spot.yaw, spot.pitch, 0];
        fov = spot.fov;
        period = spot.grade;
        minute = spot.minute;
        if (spot.aurora) weather = { aurora: spot.aurora };
      } else {
        state = camera(cue, actors);
      }
      builder.skinEye = state;
      Transit.draw(builder, time, state, {
        rail: { pose: track => Transit.railPose(actors.railTime, track) },
        planeRide: actors.planeRide,
        riverTraffic: actors.riverTraffic,
        drawWaterBus: waterBus
      });
      Sky.draw(builder, time, state);
      drawTraffic(builder, actors, state, time);
      drawResidents(builder, actors, state, time);
      if (zoo) {
        wildlife.update(zooTime, []);
        wildlife.draw(builder, state, wildlifeGround, () => true);
      }
      const extra = cue.tour && incidentAt(cue, state);
      if (extra) {
        weather = extra.weather;
        extra.draw(builder);
      }
    }

    const hour = HOURS[period] ?? HOURS.night;
    const clock = Lighting.clock(minute == null ? (hour - 6) * 50 + time : Lighting.secondsAtMinute(minute));
    return { geometry: builder.finish().packed, people: builder.skinPoses, state, time, period,
      lens: Math.tan(fov * RADIANS * .5), clock, weather, portrait: Boolean(cue.portrait),
      noShadows: Boolean(cue.portrait || subject || cue.tour),
      skyLight: cue.skyLight, meteor: cue.meteor };
  }

  function createGlyphAtlas(gl) {
    const width = 32, height = 48;
    const atlas = document.createElement("canvas");
    atlas.width = width * 16;
    atlas.height = height * 16;
    const context = atlas.getContext("2d");
    context.fillStyle = "#000";
    context.fillRect(0, 0, atlas.width, atlas.height);
    context.fillStyle = "#fff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "600 39px Consolas, 'Cascadia Mono', monospace";
    for (let code = 33; code < 127; code++) {
      context.fillText(String.fromCharCode(code), (code % 16 + .5) * width, (Math.floor(code / 16) + .5) * height, width);
    }
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  function fit(canvas, compact) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(1, (compact ? 640 : 1024) / Math.max(1, rect.width),
      Math.sqrt((compact ? 230400 : 680000) / Math.max(1, rect.width * rect.height)));
    return [Math.max(1, Math.round(rect.width * scale)), Math.max(1, Math.round(rect.height * scale))];
  }

  async function create(canvas, { signal } = {}) {
    signal?.throwIfAborted();
    const compact = window.matchMedia("(pointer: coarse), (max-width: 700px)").matches;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("此浏览器无法启动 WebGL2，无法播放实时演算预告片。");

    const locations = Locations.create();
    const incidentAt = Cast.createIncidents();
    let glyphs = null;
    let gpu = null;
    let disposed = false;
    function destroy() {
      if (disposed) return;
      disposed = true;
      signal?.removeEventListener("abort", destroy);
      gpu?.dispose();
      if (glyphs) gl.deleteTexture(glyphs);
      gpu = null;
      glyphs = null;
    }
    signal?.addEventListener("abort", destroy, { once: true });

    function draw(cue) {
      if (disposed || gl.isContextLost()) return;
      const [width, height] = fit(canvas, compact);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (cue.black) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      } else {
        const rendered = frame(cue, locations, incidentAt);
        gpu.draw(rendered, width, height, rendered.period || "night");
      }
    }

    try {
      glyphs = createGlyphAtlas(gl);
      gpu = Original.create(gl, glyphs, null, { compact, maxSamples: 2, nightGamma: .79 });
      // Upload the city, night lighting field and a resident before starting the soundtrack.
      const preview = frame({ time: 0, focus: "runner", eye: [-2, 1.4, -3.9], target: [0, 1.1, .2], fov: 52 });
      preview.scene = City.build().packed;
      gpu.draw(preview, 320, 180, "night");
      preview.scene = null;
      await gpu.assetsReady();
      signal?.throwIfAborted();
      return { draw, destroy };
    } catch (error) {
      destroy();
      throw error;
    }
  }

  window.CityShuttleTrailerScene = Object.freeze({ create });
})();
