/* Survey points for the trailer's fixed-angle match cuts and the city tour. */
(function () {
  "use strict";

  const Streets = window.CityShuttleStreets;
  const Transit = window.CityShuttleTransit;
  const Scene = window.CityShuttleScene;
  const degrees = Math.PI / 180;
  const HALF_TURN = Math.PI;
  const lighting = ["day", "dusk", "day", "dawn", "day", "night"];
  const spawns = new Map([...Scene.SPAWNS, ...Scene.PLAYER_SPAWNS].map(spawn => [spawn.id, spawn]));
  const tourCameras = {
    "flower-axis": { x: 1125, y: 436, z: 2000, yaw: -.14, pitch: -.86, travel: 120, lift: -110, fov: 68 },
    "canton-boulevard": { x: 1190, y: 255, z: 2010, yaw: -.25, pitch: -.028, fov: 62 },
    "shanghai-trio": { x: -840, y: 245, z: -72, yaw: -.39, pitch: .03, fov: 62 },
    "pearl-river": { x: -765, y: 164, z: 1015, yaw: .01, pitch: .08, fov: 64 },
    "china-zun": { x: 758, y: 170, z: -1030, yaw: -.205, pitch: .12, fov: 60 },
    "pingan": { x: 933, y: 206, z: -97, yaw: .274, pitch: .115, fov: 62 },
    "raffles": { x: 2130, y: 164, z: 2087, yaw: -.28, pitch: -.045, fov: 63 },
    "garden-table": { x: 1020.2, y: 1.79, z: 1657.5, yaw: .89, pitch: -.095, travel: .6, fov: 40 },
    "boar-crossing": { x: -2238, y: 1.44, z: -638, yaw: -1.12, pitch: -.136, travel: 1.1, fov: 32 },
    "hoist-load": { x: 498.38, y: 2.01, z: 2294, yaw: 1.03, pitch: -.253, travel: .34, fov: 40 },
    "hoist-receive": { x: 502.41, y: 9.24, z: 2294.92, yaw: -1.006, pitch: -.184, travel: .38, fov: 39 },
    "heat-queue": { x: -1206.9, y: 1.87, z: 2134.6, yaw: -1.92, pitch: -.167, travel: .55, fov: 42 },
    "crystal-guests": { x: 1997.9, y: 250.19, z: 1514.3, yaw: -.66, pitch: -.045, travel: .6, fov: 31 },
    "rain-alley": { x: -785.92, y: 1.96, z: 1879.92, yaw: 1.57, pitch: -.05, travel: 2.6, fov: 48 },
    "waterfront-night": { x: -765, y: 77, z: 978, yaw: .01, pitch: .16, fov: 51 },
    "aurora": { x: 309, y: 6.6, z: 1040, yaw: 0, pitch: .28, travel: 1.2, fov: 56 }
  };

  // [subject, camera offset, aim offset, dolly vector, vertical field of view].
  // Both offsets are in the moving subject's own frame of reference.
  const tracking = {
    "boulevard-drive": ["car", [-4.3, 1.48, -6.7], [0, 1, 1.4], [1.5, -.4, .9], 39],
    "bus-pass": ["bus", [5.9, 2.45, 10], [0, 1.65, 2], [-1, -.7, -2.1], 41],
    "street-run": ["runner", [2.7, 1.46, 2.6], [0, 1.35, 0], [-1.1, -.14, -.4], 37],
    "river-deck": ["ferry", [17, 9, -26], [0, 3, -2], [-4, -2, 3], 42],
    "rail-express": ["train", [17, 7.5, 54], [0, 1.6, 30], [-3, -2, -2], 39],
    "train-cab": ["train", [5.2, 3.4, 49], [0, 2.45, 35], [-1, -.65, -1], 34],
    "scenic-flight": ["plane", [37, 13, 31], [0, 1, 4], [-13, -6, 8], 43],
    "deer-slope": ["deer", [-3.7, 1.6, 4.6], [0, 1, 0], [.9, -.24, -.7], 34],
    "elephant-ball": ["elephant", [-6, 2.2, 5.7], [0, 1.44, 1.4], [-.35, -.53, -2.4], 41],
    "croc-swim": ["croc", [2.1, 1.57, 2.6], [0, .17, .4], [.34, -.6, -.64], 29],
    "express-chase": ["express", [1, 2.05, -6.2], [0, 1, 2.7], [-3.5, -1, .8], 45],
    "sunset-ferry": ["ferry", [-25, 4, 16], [0, 3.6, 3], [4, 1, -6], 35],
    "night-drive": ["car", [3.4, .94, 5.2], [0, .83, 1], [-3, .47, .3], 38],
    "sky-traffic": ["helicopter", [-12, 2, 12], [0, 2, 0], [6, 1, -.8], 34]
  };
  const daylight = new Set(["qing-cape-aerial", "rail-express", "train-cab", "scenic-flight",
    "elephant-ball", "deer-slope", "croc-swim", "boar-crossing", "river-deck", "hoist-load", "hoist-receive", "heat-queue", "garden-table", "rain-alley"]);
  const nightLights = new Set(["icey-arts-plaza", "cctv", "pingan", "night-drive",
    "waterfront-night", "aurora"]);

  function tourPose(id, fraction) {
    const grade = daylight.has(id) ? "day" : nightLights.has(id) ? "night" : "dusk";
    if (tracking[id]) {
      const [subject, eye, target, travel, fov] = tracking[id];
      return { focus: { id: subject }, eye: eye.map((v, i) => v + travel[i] * fraction), target, fov, grade };
    }
    const spot = tourCameras[id] ?? spawns.get(id);
    if (!spot) throw new Error("Missing trailer location: " + id);
    const { x, y, z, yaw, pitch = 0 } = spot;
    const travel = (spot.travel ?? Math.min(40, y * .27)) * fraction;
    const lift = (spot.lift ?? 0) * fraction;
    return {
      eye: [x + Math.sin(yaw) * travel, y + (y < .8 ? 1.65 : 0) + lift, z - Math.cos(yaw) * travel],
      yaw, pitch, fov: spot.fov ?? 58, grade
    };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  function alternateLocations(entries, established, range) {
    const chosen = entries.slice(0, established);
    const remaining = entries.slice(established);
    while (remaining.length) {
      const recent = chosen.slice(-8).reverse();
      let best = 0, bestScore = -Infinity;
      remaining.forEach((place, index) => {
        const score = recent.reduce((sum, last, age) => {
          const separation = Math.min(range, distance(place, last));
          return sum + separation / (1 + age * 1.3) - (place.zone === last.zone ? range / (2 + age) : 0);
        }, 0);
        if (score > bestScore) {
          best = index;
          bestScore = score;
        }
      });
      chosen.push(remaining.splice(best, 1)[0]);
    }
    return chosen;
  }

  function roadLocations() {
    const paths = Streets.ROADS.filter(record => record.type !== "walk")
      .map(record => ({ ...record, _path: Streets.segments(record) }));
    const places = [];
    function add(path, fraction, name, reverse, grade) {
      const lane = Math.min(path.width * .21, 4.7) * (reverse ? -1 : 1);
      const distance = path._path.length * fraction;
      const { x, z } = Streets.sample(path, distance, lane);
      if (places.some(spot => Math.hypot(spot.x - x, spot.z - z) < 50)) return;
      places.push({ id: name, path, lane, distance, reverse, x, z, grade,
        zone: Math.floor((x + 3200) / 700) + ":" + Math.floor((z + 2600) / 700) });
    }
    // The opening frames put recognizable silhouettes, water and industrial equipment behind the same coupe.
    const heroRoads = [
      ["flower-east", .27, false, "day"], ["woodland-return", .46, false, "day"],
      ["cultural-bridge", .62, false, "dawn"], ["oldtown-centre-local", .34, true, "dusk"],
      ["port-waterfront", .7, false, "day"], ["science-cross", .57, true, "day"],
      ["airport-service", .49, false, "day"], ["civic-south-bridge", .48, false, "night"],
      ["financial-west", .57, true, "dusk"], ["wetland-road", .67, false, "day"],
      ["oldtown-bridge", .56, false, "dusk"], ["port-repair", .58, false, "day"]
    ];
    for (const [id, fraction, reverse, grade] of heroRoads) {
      add(paths.find(path => path.id === id), fraction, id + "-landmark", reverse, grade);
    }
    const established = places.length;
    paths.forEach((path, index) => add(path, [.31, .46, .6, .72][index % 4], path.id, index % 3 === 1));
    // Long native roads pass several different landmarks. Sample separated route sectors.
    for (const path of paths.filter(road => road._path.length > 540)) {
      for (const fraction of [.16, .52, .83]) add(path, fraction, path.id + "-" + fraction, fraction === .83);
    }
    return alternateLocations(places, established, 1850);
  }

  function trainLocations() {
    // Two tracks, one continuous route. Adjacent montages jump between the terminus,
    // the park, the elevated bridges, the civic towers and the freight approach.
    const places = Array.from({ length: 72 }, (_, index) => {
      const x = -2350 + 4640 * index / 71;
      const track = Math.floor(index / 12) % 2;
      const pose = Transit.railPose(0, track);
      return { ...pose, id: "north-line-" + index, x, zone: Math.floor(index / 9), direction: 1,
        speed: 28, station: null, open: 0, braking: false };
    });
    // Start by crossing the West Bay platform, then cut across the full line.
    places.unshift(...places.splice(11, 1));
    return alternateLocations(places, 1, 1850);
  }

  const flyoverRegions = [
    ["runway", -2245, 1740, 125], ["canton", 1000, 1270, 426], ["port", 2530, -1120, 210],
    ["volcano", -2070, -2790, 330], ["raffles", 1950, 1450, 360], ["zoo", -2980, -1250, 148],
    ["pudong", -1280, -1090, 515], ["wetland", 2275, 2260, 140], ["rail", -1462, -2220, 182],
    ["cape", 540, 3140, 126], ["pearl", -760, 340, 340], ["icey", -440, -1030, 160],
    ["shallow-bay", 1540, 2570, 152], ["birdnest", -664, -1420, 245], ["oldtown", -915, 1930, 167],
    ["pingan", 1150, -865, 454], ["west-cape", -2740, -765, 188], ["cctv", 0, -1540, 248]
  ];

  function planeLocations() {
    const places = flyoverRegions.flatMap(([zone, landmarkX, landmarkZ, altitude], index) =>
      [[-315, 162], [320, -172], [136, 386], [-174, -358]].map(([dx, dz], side) => {
        const look = Math.atan2(-dx, -dz);
        return { id: zone + "-" + side, zone, x: landmarkX + dx, y: altitude + 21 * side, z: landmarkZ + dz,
          yaw: look + 49 * degrees, grade: lighting[(index + side) % lighting.length] };
      }));
    return alternateLocations(places, 1, 2000);
  }

  const waterRoutes = [
    // Name, start/end, shoreline side, and water level for each navigable reach.
    ["river-north", [-2380, 760], [2370, 760], 1, -.13, 12],
    ["river-south", [-2180, 954], [2340, 946], -1, -.13, 12],
    ["canal-west-bank", [358, -1980], [356, 618], 0, -.13, 8],
    ["canal-east-bank", [420, -1900], [422, 574], 2, -.13, 8],
    ["east-port", [2950, -1920], [2960, 536], 0, -.58, 8],
    ["west-bay", [-3310, 1150], [-3350, 2430], 2, -.58, 6],
    ["south-coast", [-2020, 3390], [2330, 3370], -1, -.58, 10],
    ["raffles-coast", [3030, 1110], [3200, 2610], 0, -.58, 6]
  ];

  function ferryLocations() {
    const places = waterRoutes.flatMap(([zone, start, end, direction, y, count], routeIndex) =>
      Array.from({ length: count }, (_, index) => {
        const progress = index / (count - 1);
        const x = start[0] + progress * (end[0] - start[0]), z = start[1] + progress * (end[1] - start[1]);
        const heading = zone === "south-coast" ? -27 : [163, 51, -19, -129][direction + 1];
        return { id: zone + "-" + index, zone, x, y, z, yaw: heading * degrees,
          grade: lighting[(routeIndex + 1) % lighting.length] };
      }));
    places.unshift(...places.splice(9, 1));
    return alternateLocations(places, 1, 2000);
  }

  function create() {
    const places = { car: roadLocations(), train: trainLocations(), plane: planeLocations(), ferry: ferryLocations() };
    function match(subject, index, elapsed, time) {
      const spot = places[subject][index];
      const grade = spot.grade ?? lighting[(index + (subject === "train" ? 2 : 0)) % lighting.length];
      if (subject === "car") {
        const speed = 13, direction = spot.reverse ? -1 : 1;
        const pose = Streets.sample(spot.path, spot.distance + direction * speed * elapsed, spot.lane);
        return { ...pose, id: spot.id, y: pose.y + .195, yaw: pose.yaw + (spot.reverse ? HALF_TURN : 0),
          pitch: pose.pitch * direction, speed, travel: time * speed, grade };
      }
      if (subject === "train") return { ...spot, x: spot.x + elapsed * spot.speed, grade };
      const speed = subject === "plane" ? 68 : 14;
      return { ...spot, x: spot.x + Math.sin(spot.yaw) * speed * elapsed,
        z: spot.z + Math.cos(spot.yaw) * speed * elapsed, pitch: 0, gear: false, speed, grade };
    }
    return { match };
  }

  window.CityShuttleTrailerLocations = Object.freeze({ create, tourPose });
})();
