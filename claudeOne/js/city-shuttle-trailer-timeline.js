/* A director's timeline. All times are on the attached soundtrack's media clock. */
(function (root, factory) {
  const timeline = factory();
  if (typeof module === "object" && module.exports) module.exports = timeline;
  else root.CityShuttleTrailerTimeline = timeline;
})(typeof window === "undefined" ? globalThis : window, function () {
  "use strict";

  const DURATION = 107.2;
  const OPENING_CUT_MS = 1000 / 16;
  const OPENING_TITLE_CENTER = 24;
  const ZERO = [0, 0, 0];
  const CITY_APPROACH = [1520, 850, 2920];
  const SKY_LOOK = [1520, 950, 2920];
  const SKYLINE_LOOK = [300, 170, 200];

  function camera(id, eye, target, travel = ZERO, options = {}) {
    return { id, eye, target, travel, ...options };
  }

  // The coordinates for tracking shots are metres relative to the actor.
  function track(id, focus, eye, target, travel, options) {
    return camera(id, eye, target, travel, { focus: { id: focus, local: true }, ...options });
  }

  function black(id) {
    return camera(id, CITY_APPROACH, SKY_LOOK, ZERO, { black: true });
  }

  function sky(id, options) {
    return camera(id, CITY_APPROACH, SKY_LOOK, ZERO, { skyOnly: true, ...options });
  }

  const credits = [
    { zh: "总制作人：魔方", en: "Executive Producer: mou_fang" },
    { zh: "程序员美术：龙娘", en: "Programmer & Artist: ChatGPT" },
    { zh: "辅助策划：哈基米", en: "Assistant Designer: Gemini" }
  ];

  const firstHit = [
    [1000, track("metro-cab-low", "train", [-5.2, 2.65, 49], [0, 2, 37], [-1.5, .15, -1], { fov: 47 })],
    [1250, track("scenic-plane-wing", "plane", [-23, 4, -9], [0, 2, 12], [-3, 1, 3], { fov: 46 })],
    [1500, track("taxi-rear-lights", "car", [4, 1.4, -10], [0, .9, 3], [-1, .2, -2], { fov: 44 })],
    [1750, track("river-runner-profile", "runner", [-3.5, 1.3, .35], [0, 1.15, .3], [0, .18, .45], { fov: 45 })],
    [2000, camera("covered-market-west-door", [-955, 2.55, 1669], [-927, 2.1, 1669], [3, -.22, .3])],
    [2250, track("short-crossing-bow", "ferry", [7, 2.1, 12], [0, 2.1, 1], [-1, .15, 2])],
    [2550, camera("canton-tower-look-up", [972, 10, 1414], [1000, 235, 1270], [7, 12, -7], { fov: 56 })],
    [2900, track("local-bus-door-side", "bus", [-6, 2.1, 4.8], [0, 1.4, .5], [-.7, .4, -1.7])],
    [3300, camera("port-crane-diagonal", [2515, 104, -1200], [2810, 65, -1480], [23, -4, -24], { fov: 49 })],
    [3750, track("helicopter-low-nose", "helicopter", [12, -3, 17], [0, .8, 1], [3, 2, 2], { fov: 43 })],
    [4250, camera("litchi-market-frontage", [427, 3.65, 2295], [458, 5.5, 2295], [5, .8, 0])],
    [4850, camera("raffles-crystal-outside", [2090, 267, 1740], [1942, 241, 1507], [-28, 5, -13], { fov: 67 })],
    [5500, camera("canal-under-bridge", [365, 4.3, 224], [365, 6.4, 173], [-2, .1, -4])],
    [6300, camera("shikans-ridge-fold", [-3140, 74, -1290], [-2945, 48, -1188], [36, 8, -15], { fov: 60, lighting: "dawn" })]
  ];

  const secondHit = [
    [8000, track("airport-plane-aft", "plane", [16, 9, -25], [0, .7, -4], [3, 3, -3], { fov: 52, lighting: "dusk" })],
    [8250, camera("axis-scooter-height", [1001, 2.15, 1540], [999, 1.7, 1512], [1.2, 0, -5])],
    [8500, track("railcar-under-sill", "train", [6.6, -.8, -5], [0, 2.2, -14], [-.7, .2, -.5], { fov: 58 })],
    [8750, camera("bridge-over-river-runners", [-796, 5.3, 656], [-828, 1.8, 650], [-6, -.6, .15], { fov: 47 })],
    [9000, track("taxi-front-wheel", "car", [-3.05, .86, 3.1], [-.15, 1, .5], [0, .18, -1.4], { fov: 46 })],
    [9250, camera("icey-arts-plaza-front", [-488, 3.0, -1041], [-483, 2.15, -1030], [1.6, .25, .9])],
    [9550, camera("pearl-tower-terrace", [-699, 153, 461], [-760, 156, 340], [-12, 5, -16], { fov: 51 })],
    [9900, track("ferry-wake-edge", "ferry", [-9, 2.6, -12], [0, 1.6, -2], [1.5, .5, -2.5])],
    [10300, camera("banyan-court-neighbour", [-833.5, 2.05, 1802.5], [-826.5, 1.45, 1808.3], [1.4, -.2, 1.2], { fov: 49 })],
    [10750, track("bus-three-quarter-aft", "bus", [6.8, 3.4, -12], [0, 1.7, .5], [1.6, .85, -2])],
    [11300, camera("birdnest-inner-track", [-611, 5.9, -1646], [-657, 2.0, -1660], [-4, -.9, 2.5])],
    [12000, camera("raised-court-terrace", [-377, 69.5, 211], [-377, 70, 147], [0, 1.5, -10])],
    [12820, camera("shidong-mending-hall", [-602.55, 2.3, 1855.7], [-602.55, 2.5, 1875], [.22, .35, 3.5])],
    [13520, camera("shipyard-to-skyline", [2770, 255, -655], [1040, 116, 680], [-49, -13, 17], { fov: 65 })]
  ];

  const thirdHit = [
    [14500, track("lead-aircraft-overhead", "plane", [-12, 18, 19], [0, .3, 4], [-5, 3, 0], { fov: 47 })],
    [14750, camera("docks-fish-stall", [1481, 2.65, -748.6], [1490, 1.75, -749.5], [1.2, -.13, -.12], { fov: 43 })],
    [15000, track("runner-soles", "runner", [1.85, .54, -3.25], [0, .7, -.1], [-.3, .12, -.35], { fov: 54 })],
    [15250, track("train-pantograph", "train", [-7, 6.8, 10], [0, 3.45, 5], [1.8, .8, -4], { fov: 46 })],
    [15500, camera("night-lamps-from-crossing", [7.5, 2.2, 54], [0, 2.8, -27], [-1.1, .2, -6], { fov: 51 })],
    [15750, track("rotorcraft-river-side", "helicopter", [-22, 4, -2], [0, 1.25, 1], [1, .6, -4], { fov: 58 })],
    [16050, camera("wetlands-boardwalk", [2190, 9, 2344], [2224, 1.4, 2400], [12, -.7, 6], { lighting: "day" })],
    [16400, camera("riverview-cafe-waiter", [1022.1, 2.1, 1661], [1027.8, 1.6, 1656], [1.3, -.14, -.42], { fov: 49 })],
    [16800, track("bus-roof-lane", "bus", [2, 9, -13], [0, 1.8, 9], [-2, -1.2, 3.4])],
    [17250, camera("oculus-inner-ring", [180, 96.5, -881], [180, 103, -736], [1.2, 4, 14], { fov: 66 })],
    [17800, track("ferry-from-above", "ferry", [9, 12.5, 2], [0, 0, 2], [-3, -.8, -2], { fov: 52 })],
    [18500, camera("goose-crossing", [812.5, 2.8, 1756], [807.7, 1.1, 1759.75], [1, .4, 1.7])],
    [19180, camera("lighthouse-light-window", [530, 33, 273], [531, 27, 254], [-3, .7, 1], { fov: 43 })],
    [19690, camera("north-canal-to-civic-horizon", [480, 230, -1430], [124, 120, -1720], [-24, 5, -18], { fov: 58 })]
  ];

  const fourthHit = [
    [20500, track("tailing-car-spoiler", "car", [1.5, 1.55, -5.9], [-.1, .95, 7.6], [-.75, .6, -1.9], { fov: 58 })],
    [20750, camera("luowan-quay-opera", [1152, 7.3, 578], [1245, 15, 469], [11, -.65, -5])],
    [21000, track("train-trackside-streak", "train", [-5.2, -.4, 29], [0, 2, -.4], [-.1, .3, -1.7])],
    [21250, track("running-portrait-front", "runner", [-1.7, 2.3, 4.3], [0, 1.6, .2], [0, -.3, -.5], { fov: 43 })],
    [21500, track("scenic-plane-engine-low", "plane", [13, -4.4, 11], [1.4, .4, 2], [3, 1.4, 1], { fov: 47 })],
    [21750, camera("cafe-on-crystal-deck", [1995.8, 250.8, 1517.7], [1998, 250.05, 1512], [1.4, -.1, -.7], { fov: 56 })],
    [22050, camera("ferry-village-riverside", [-855.5, 5.7, 532.7], [-850, 3.1, 534], [1.6, -.1, .4])],
    [22400, track("city-bus-front-glass", "bus", [3.9, 1.9, 8.5], [0, 2.05, 2.6], [1.5, .35, .3], { fov: 48 })],
    [22800, camera("airport-taxiway-overhang", [-2172, 34, 1790], [-2305, 5, 1895], [-14, -1, 15], { fov: 56, lighting: "dusk" })],
    [23250, track("helicopter-tail-leading-line", "helicopter", [6, 6.7, -26], [0, 2, 7], [-1.8, .9, -4], { fov: 53 })],
    [24000, camera("finance-trio-after-dark", [-1000, 199, -529], [-1250, 263, -1010], [-32, 8, -12], { fov: 62 })],
    [24900, camera("shiqu-stepped-alley", [637, 2.62, 1695.55], [654, 2.7, 1695.55], [2.7, 1.1, .25], { fov: 53 })],
    [25900, camera("river-boat-lamps", [-1013, 11, 854], [-1038, 2, 816], [-5, 2.3, -5], { fov: 48 })],
    [26900, camera("last-opening-crest", [1380, 590, 2320], [460, 116, 160], [85, 45, 80], { fov: 66 })]
  ];

  const finaleTitle = { zh: "小盗猎车手", en: "Petty Theft Auto" };
  const openings = [
    { shots: firstHit, fade: 5.5, end: 7.5, titleUntil: 8, blackout: "first-hit-black", zh: "小", en: "Petty" },
    { shots: secondHit, fade: 12, end: 14, titleUntil: 14.5, blackout: "second-hit-black", zh: "小盗", en: "Petty Theft" },
    { shots: thirdHit, fade: 18.5, end: 20, titleUntil: 20.5, blackout: "third-hit-black", zh: "小盗猎", en: "Petty Theft A" },
    { shots: fourthHit, fade: 24, end: 27.5, titleUntil: 27.5, zh: "小盗猎车", en: "Petty Theft Au" }
  ];

  // Each pass through the locations frames them from a different point on
  // their authored camera paths. Alternate lenses make the cuts read clearly
  // without sending the camera into set geometry.
  const openingFramings = [
    [0, 0, 0], [.72, -8, 0], [.22, 7, -2], [.96, -13, 3],
    [.43, 12, 0], [.56, -3, -3], [.13, -10, 2], [.82, 4, 0]
  ];

  function flashbackCuts(opening) {
    const anchors = opening.shots;
    const [start] = anchors[0];
    const count = (opening.end * 1000 - start) / OPENING_CUT_MS;
    return Array.from({ length: count }, (_, index) => {
      const pass = Math.floor(index / anchors.length);
      const [, anchor] = anchors[(index + pass * 3) % anchors.length];
      const [distance, lens, roll] = openingFramings[pass];
      return [start + index * OPENING_CUT_MS, {
        ...anchor,
        id: pass === 0 ? anchor.id : anchor.id + "-angle-" + (pass + 1),
        eye: shift(anchor.eye, anchor.travel, distance),
        travel: ZERO,
        fov: (anchor.fov ?? 55) + lens,
        roll,
        fastOpening: true
      }];
    });
  }

  function heldOpeningCuts(opening) {
    return opening.shots.filter(([ms], index) =>
      index === 0 || index === 5 || index === 9 || ms / 1000 === opening.fade
    );
  }

  const body = [
    [27500, sky("sky-before-credits")],
    [29000, sky("credit-executive-producer", { credit: credits[0] })],
    [31000, sky("credit-programmer-artist", { credit: credits[1] })],
    [33000, sky("credit-assistant-designer", { credit: credits[2] })],
    [35000, sky("falling-star-tilt", { tilt: true, fov: 58 })],

    [36700, camera("skyline-reveal", CITY_APPROACH, SKYLINE_LOOK, [-120, -90, -180],
      { look: [-130, -37, -104], fov: 64, ease: .85 })],
    [39900, camera("rooflines-and-lamps", [1400, 760, 2740], [170, 133, 96], [-190, -270, -480],
      { look: [-200, -38, -120], fov: 64, lensTo: 57, ease: .85 })],
    [43300, camera("flower-arterial-overhead", [1138, 430, 1860], [1145, 0, 1645], [-2, -104, -157],
      { look: [0, 0, -155], fov: 66, ease: 1.55 })],
    [46800, camera("flower-district-dive", [1010, 151, 1975], [1005, 8, 1740], [-3, -128, -195],
      { look: [-2, -4, -180], fov: 59, lensTo: 67, ease: 1.4 })],

    [50600, track("flower-crossing-traffic", "car", [-7.2, 3.3, 20], [-.6, 1.05, -3], [-2, .5, 4],
      { fov: 57 })],
    [52400, track("city-bus-window-level", "bus", [-4.8, 2.42, -4.2], [0, 1.95, 1.7], [-1, .2, 2.8],
      { fov: 55 })],
    [53700, track("metro-step-and-facade", "train", [19, 5.4, 37], [0, 2, 8], [6, 4.5, -18],
      { fov: 61 })],
    [55500, track("climb-with-city-below", "plane", [-34, 11, -30], [0, .7, 7], [-9, 12, -13],
      { fov: 61 })],
    [57300, camera("market-customer-and-student", [-502.9, 2.25, 1456], [-501.7, 1.6, 1448], [.35, -.1, -1.8],
      { fov: 52 })],
    [59100, camera("icey-stone-pot-counter", [-591.3, 2.58, -1018.5], [-584, 1.7, -1019.2], [2, -.13, .3],
      { fov: 56 })],
    [60900, camera("canton-tower-and-axis-park", [950, 111, 1754], [1000, 151, 1270], [38, -48, -75],
      { fov: 67 })],
    [62700, camera("behind-litchi-market-hoist", [425, 13.7, 2296], [456, 5, 2295], [8, -5.5, .15],
      { fov: 57 })],

    [64500, track("runner-pushes-off", "runner", [2.9, .7, -4.9], [0, 1.4, .2], [-1.7, .9, -.7],
      { fov: 52, ease: 1.6 })],
    [66800, track("taxi-leaves-the-corner", "car", [-4, 1.6, 13], [0, 1.1, -1], [2.6, .45, -5.6],
      { fov: 54, roll: 3 })],
    [69100, track("rail-runs-the-north-bridge", "train", [11, 3.1, -42], [0, 2.0, -20], [10, 8, -5],
      { fov: 64 })],
    [72000, track("helicopter-city-bank", "helicopter", [-20, 1, -28], [0, 1.3, 18], [10, 9, -14],
      { fov: 66, roll: -5 })],
    [74100, camera("icey-corner-through-crowd", [-374.6, 2.1, -1027], [-394.3, 1.4, -1029], [-4.8, -.25, -.28],
      { fov: 67, ease: 1.8 })],
    [76200, track("taxi-windshield-sweep", "car", [2.8, 1.44, 6.7], [0, 1.25, -.7], [1.5, .7, 1.7],
      { fov: 49, roll: 4 })],
    [77900, track("bus-and-late-crossing", "bus", [-8, 4, 10], [0, 1.1, -2.5], [3, -1.85, -2],
      { fov: 62, ease: 1.5 })],

    [79600, track("expressway-tail-chase", "express", [-3.4, 1.25, -8.5], [0, 1.2, 14], [2.8, -.3, -1.2],
      { fov: 70, roll: -4, lensTo: 62, ease: 1.75 })],
    [81600, track("train-below-the-deck", "train", [-18, -2.3, -25], [0, 1.6, 14], [7, 5.1, 9],
      { fov: 67, ease: .65 })],
    [83700, track("aircraft-nose-on", "plane", [11, 1.6, 25], [0, .8, 3], [-7, 2.5, -4],
      { fov: 54, roll: 5 })],
    [85600, track("quay-sprint-shoulder", "runner", [1.75, 1.66, -2.65], [0, 1.32, 1.65], [.55, .25, -1.5],
      { fov: 68 })],

    [87500, track("two-cars-on-the-expressway", "express", [12, 5.5, 9], [1.7, 1.3, -14], [9, 11, -10],
      { fov: 68, roll: 4, look: [0, .2, -5] })],
    [89000, track("two-wakes-at-waterline", "ferry", [4.3, .78, -12], [-.4, 1.2, 10], [-2.1, 1.05, -3.4],
      { fov: 67 })],
    [90400, track("rotors-over-the-rooftops", "helicopter", [16, 8.7, 19], [0, 1.2, -4], [-6, 5, 4],
      { fov: 61, roll: -6 })],
    [91900, track("rail-lines-vanish", "train", [1, 5.45, 45], [0, 2.25, 4], [8, -1.2, 2.7],
      { fov: 68 })],
    [93400, track("redline-wheel-and-road", "car", [-3.8, .74, 3.5], [-.1, .83, .8], [1.1, .4, -1.5],
      { fov: 55, roll: -4, ease: 2.1 })],
    [95500, track("taxi-slow-motion-three-quarter", "car", [-4.7, 1.35, 6.6], [0, 1.48, -.6], [1.8, .55, -1.4],
      { fov: 54, lensTo: 48, ease: .8 })],

    [97700, track("drum-roll-pull-up", "car", [-2.9, 1.9, 5.2], [0, 1.48, -.6], [2, 145, 0],
      { look: [0, 235, -10], fov: 49, lensTo: 64, ease: 1.7, darkAfter: 98.75 })],
    [99300, black("drum-roll-black")],
    [99500, track("final-rail-stamp", "train", [-9.5, 4, 42], [0, 2, 14], [-1, -.5, -2],
      { fov: 57, darkAfter: 99.63, flash: true })],
    [99850, black("between-drum-stamps")],
    [100800, track("final-helicopter-stamp", "helicopter", [12.7, -1.5, 20], [0, 1.2, 5], [-1.1, 1, -1.7],
      { fov: 50, darkAfter: 100.92, flash: true })],
    [101150, black("before-title")],
    [102300, { ...black("final-title"), finalTitle: true }],
    [107200, black("end")]
  ];

  function buildTimeline(openingCuts) {
    const cuts = [[0, black("silence")]];
    for (const opening of openings) {
      cuts.push(...openingCuts(opening));
      if (opening.blackout) cuts.push([opening.end * 1000, black(opening.blackout)]);
    }
    return cuts.concat(body).map(([milliseconds, shot]) => ({ ...shot, start: milliseconds / 1000 }));
  }

  const shots = buildTimeline(flashbackCuts);
  const reducedShots = buildTimeline(heldOpeningCuts);
  const cutTimes = Object.freeze(shots.map(shot => shot.start));

  function clamp(value, low = 0, high = 1) {
    return Math.max(low, Math.min(high, value));
  }

  function smooth(value) {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  }

  function progress(time, start, end) {
    return clamp((time - start) / (end - start));
  }

  function shift(point, vector, amount) {
    return point.map((value, index) => value + vector[index] * amount);
  }

  function tiltFromSky(amount) {
    const [dx, dy, dz] = SKYLINE_LOOK.map((v, i) => v - CITY_APPROACH[i]);
    const horizon = Math.hypot(dx, dz);
    const pitch = Math.PI / 2 + (Math.atan2(dy, horizon) - Math.PI / 2) * amount;
    return [
      CITY_APPROACH[0] + dx / horizon * Math.cos(pitch) * 100,
      CITY_APPROACH[1] + Math.sin(pitch) * 100,
      CITY_APPROACH[2] + dz / horizon * Math.cos(pitch) * 100
    ];
  }

  function sampleOpening(time, opening) {
    const centered = time >= OPENING_TITLE_CENTER;
    const text = centered ? finaleTitle : opening;
    return {
      title: {
        zh: text.zh,
        en: text.en,
        opacity: 1,
        placement: centered ? "center" : "corner",
        invert: true
      },
      darkness: .82 * smooth(progress(time, opening.fade, opening.end))
    };
  }

  function sceneTimeAt(time) {
    // Action builds to 1.4×, then the final car tracking shot runs at quarter speed.
    const rush = clamp(time - 79.6, 0, 95.5 - 79.6);
    const slowMotion = clamp(time - 95.5, 0, 97.7 - 95.5);
    return time + .4 * rush - .75 * slowMotion;
  }

  function meteorAt(time, reducedMotion) {
    if (time < 35 || time >= 37.45) return null;
    const phase = progress(time, 35, 36.7);
    const exit = progress(time, 36.7, 37.45);
    const fall = reducedMotion ? .17 + phase * .68 + .16 * exit : Math.pow(phase, .75) + .38 * exit;
    return {
      x: .56 - .18 * fall,
      y: .04 + .71 * fall,
      opacity: 1 - smooth(progress(time, 36.72, 37.45))
    };
  }

  function sample(seconds, { reducedMotion = false } = {}) {
    const time = clamp(Number.isFinite(seconds) ? seconds : 0, 0, DURATION);
    const opening = openings.find(hit => time >= hit.shots[0][0] / 1000 && time < hit.titleUntil);
    const timeline = reducedMotion ? reducedShots : shots;
    let index = 0;
    let after = timeline.length;
    while (index + 1 < after) {
      const middle = Math.floor((index + after) / 2);
      if (timeline[middle].start <= time) index = middle;
      else after = middle;
    }
    const cut = timeline[index];
    const end = timeline[index + 1]?.start ?? DURATION;
    const fraction = reducedMotion || cut.start === end ? 0 :
      progress(time, cut.start, end) ** (cut.ease ?? 1);
    const tilt = smooth(progress(time, 35.1, 36.7));
    const fov = cut.fov ?? 55;
    const titles = opening ? sampleOpening(time, opening) :
      { title: null, darkness: 0 };

    if (cut.finalTitle) {
      titles.title = { ...finaleTitle, opacity: 1 - smooth(progress(time, 103.45, DURATION)) };
    }
    if (cut.darkAfter) {
      titles.darkness = smooth(progress(time, cut.darkAfter, end));
    }

    return {
      id: cut.id, start: cut.start, end, time,
      sceneTime: sceneTimeAt(time),
      black: Boolean(cut.black || (cut.flash && reducedMotion)),
      skyOnly: Boolean(cut.skyOnly),
      fastOpening: Boolean(cut.fastOpening),
      ...titles,
      comingSoon: Boolean(cut.finalTitle),
      credit: cut.credit ?? null,
      focus: cut.focus ?? null,
      eye: shift(cut.eye, cut.travel, fraction),
      target: cut.tilt ? tiltFromSky(tilt) : shift(cut.target, cut.look ?? ZERO, fraction),
      fov: fov + ((cut.lensTo ?? fov) - fov) * fraction,
      roll: reducedMotion ? 0 : (cut.roll ?? 0),
      lighting: cut.lighting ?? "night",
      meteor: meteorAt(time, reducedMotion)
    };
  }

  return Object.freeze({ DURATION, CUT_TIMES: cutTimes, sample });
});
