/* Survey points for the trailer's fixed-angle match cuts and the city tour. */
(function () {
  "use strict";

  const Streets = window.CityShuttleStreets;
  const Transit = window.CityShuttleTransit;
  const Scene = window.CityShuttleScene;
  const degrees = Math.PI / 180;
  const HALF_TURN = Math.PI;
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
    "rain-alley": { x: -785.92, y: 1.96, z: 1879.92, yaw: 1.57, pitch: -.05, travel: 2.6, fov: 48 },
    // Panorama light is pinned to a local minute so the sky cools with each drum phrase.
    "crossing": { x: 2279, y: 432, z: 1970, yaw: -.856, pitch: -.119, fov: 31, minute: 1120 },
    "pearl-sunset": { x: -42, y: 152, z: 963, yaw: -.986, pitch: .111, fov: 44, minute: 1121 },
    "westward": { x: 2119, y: 170, z: -436, yaw: -1.285, pitch: .142, fov: 44, minute: 1122 },
    "stadium-aerial": { x: -11, y: 1043, z: -1673, yaw: -1.77, pitch: -1.02, fov: 40, minute: 1123 },
    "east-bank": { x: 3018, y: 248, z: 1627, yaw: -1.285, pitch: -.026, fov: 44, minute: 1124 },
    "three-spires": { x: -273, y: 421, z: -1480, yaw: -2.07, pitch: -.09, fov: 44, minute: 1125 },
    "canton-dusk": { x: 1069, y: 272, z: 2238, yaw: -.071, pitch: .007, fov: 43, minute: 1127 },
    "river-bend": { x: 226, y: 714, z: 1301, yaw: -.996, pitch: -.28, fov: 53, minute: 1130 },
    "crystal-terrace": { x: 2622, y: 142, z: 2033, yaw: -.856, pitch: .037, fov: 43, minute: 1134 },
    "twin-towers": { x: 2139, y: 368, z: -1247, yaw: -1.78, pitch: -.057, fov: 45, minute: 1140 },
    "bund": { x: -1383, y: 257, z: 1058, yaw: -5.568, pitch: -.075, fov: 43, minute: 1148 },
    "finance-lights": { x: 1532, y: 297, z: 124, yaw: -.499, pitch: .022, fov: 44, minute: 1165, aurora: .55 },
    "skybridge": { x: 2622, y: 142, z: 2033, yaw: -.986, pitch: .113, fov: 44, minute: 1175, aurora: .75 },
    "river-lights": { x: -693, y: 266, z: 1288, yaw: .049, pitch: .005, fov: 48, minute: 1180, aurora: .9 },
    "aurora": { x: 1069, y: 272, z: 2238, yaw: -.201, pitch: .013, fov: 44, minute: 1200, aurora: 1 }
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
  const nightLights = new Set(["cctv", "pingan", "night-drive"]);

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
      yaw, pitch, fov: spot.fov ?? 58, grade: spot.minute == null ? grade : "auto",
      minute: spot.minute, aurora: spot.aurora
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
    function add(path, fraction, name, reverse) {
      const lane = Math.min(path.width * .21, 4.7) * (reverse ? -1 : 1);
      const distance = path._path.length * fraction;
      const { x, z } = Streets.sample(path, distance, lane);
      if (places.some(spot => Math.hypot(spot.x - x, spot.z - z) < 50)) return;
      places.push({ id: name, path, lane, distance, reverse, x, z,
        zone: Math.floor((x + 3200) / 700) + ":" + Math.floor((z + 2600) / 700) });
    }
    // The opening frames put recognizable silhouettes, water and industrial equipment behind the same coupe.
    const heroRoads = [
      ["flower-east", .27, false], ["woodland-return", .46, false],
      ["cultural-bridge", .62, false], ["oldtown-centre-local", .34, true],
      ["port-waterfront", .7, false], ["science-cross", .57, true],
      ["airport-service", .49, false], ["civic-south-bridge", .48, false],
      ["financial-west", .57, true], ["wetland-road", .67, false],
      ["oldtown-bridge", .56, false], ["port-repair", .58, false]
    ];
    for (const [id, fraction, reverse] of heroRoads) {
      add(paths.find(path => path.id === id), fraction, id + "-landmark", reverse);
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
    const places = Array.from({ length: 86 }, (_, index) => {
      const x = -2160 + 4320 * index / 85;
      const track = Math.floor(index / 12) % 2;
      const pose = Transit.railPose(0, track);
      return { ...pose, id: "north-line-" + index, x, zone: Math.floor(index / 9), direction: 1,
        speed: 28, station: null, open: 0, braking: false };
    }).filter(({ x }) => Transit.STATIONS.every(station => Math.abs(station.x - x) > 130));
    // Leave room for the train and the tracking camera in front of each canopy.
    places.unshift(...places.splice(10, 1));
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
    const places = flyoverRegions.flatMap(([zone, landmarkX, landmarkZ, altitude]) =>
      [[-315, 162], [320, -172], [136, 386], [-174, -358]].map(([dx, dz], side) => {
        const look = Math.atan2(-dx, -dz);
        return { id: zone + "-" + side, zone, x: landmarkX + dx, y: altitude + 21 * side, z: landmarkZ + dz,
          yaw: look + 49 * degrees };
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
    ["south-coast", [-2020, 3620], [2330, 3600], -1, -.58, 10],
    ["raffles-coast", [3030, 1110], [3200, 2610], 0, -.58, 6]
  ];

  function ferryLocations() {
    const places = waterRoutes.flatMap(([zone, start, end, direction, y, count]) =>
      Array.from({ length: count }, (_, index) => {
        const progress = index / (count - 1);
        const x = start[0] + progress * (end[0] - start[0]), z = start[1] + progress * (end[1] - start[1]);
        const heading = zone === "south-coast" ? -27 : [163, 51, -19, -129][direction + 1];
        return { id: zone + "-" + index, zone, x, y, z, yaw: heading * degrees };
      }));
    places.unshift(...places.splice(9, 1));
    return alternateLocations(places, 1, 2000);
  }

  function create() {
    const places = { car: roadLocations(), train: trainLocations(), plane: planeLocations(), ferry: ferryLocations() };
    function match(subject, index, elapsed, time) {
      const spot = places[subject][index];
      const grade = "night";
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
