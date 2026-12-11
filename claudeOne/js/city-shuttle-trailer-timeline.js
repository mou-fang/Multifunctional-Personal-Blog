/* A director's timeline. All times are on the attached soundtrack's media clock. */
(function (root, factory) {
  const timeline = factory();
  if (typeof module === "object" && module.exports) module.exports = timeline;
  else root.CityShuttleTrailerTimeline = timeline;
})(typeof window === "undefined" ? globalThis : window, function () {
  "use strict";

  const DURATION = 107.2;
  const OPENING_FPS = 15;
  const OPENING_TITLE_CENTER = 24;
  const ZERO = [0, 0, 0];
  const CITY_APPROACH = [1520, 850, 2920];
  const SKY_LOOK = [1520, 950, 2920];
  const SKYLINE_LOOK = [300, 170, 200];
  const [cityX, cityY, cityZ] = SKYLINE_LOOK.map((value, index) => value - CITY_APPROACH[index]);
  const horizon = Math.hypot(cityX, cityZ);
  const CITY_DIRECTION = [cityX / horizon, 0, cityZ / horizon];
  const SKY_HEADING = Math.atan2(cityX, -cityZ);
  const CITY_PITCH = Math.atan2(cityY, horizon);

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
    return camera(id, CITY_APPROACH, SKY_LOOK, ZERO, { skyOnly: true, heading: SKY_HEADING, ...options });
  }

  const credits = [
    { zh: "总制作人：魔方", en: "Executive Producer: mou_fang", placement: "upper-left" },
    { zh: "程序员美术：龙娘", en: "Programmer & Artist: ChatGPT", placement: "middle-right" },
    { zh: "辅助策划：哈基米", en: "Assistant Designer: Gemini", placement: "lower-left" }
  ];

  const gameTitle = { zh: "小盗猎车手", en: "Petty Theft Auto", logo: true, opacity: 1, placement: "center" };
  const openings = [
    { start: 1, fade: 5.5, end: 7.5, titleUntil: 8, blackout: "first-hit-black", zh: "小", en: "Petty",
      subject: "car", eye: [-3.9, 1.74, 5.65], target: [0, 1, .28], fov: 47,
      // Road id, longitudinal position and lane offset in metres.
      places: [
        ["flower-east", 315, 3.8], ["oldtown-north", 793, 2.9], ["financial-west", 1040, 4.7],
        ["civic-south-bridge", 112, 3.8], ["port-repair", 214, 3.6], ["wetland-road", 269, 2.8],
        ["airport-link", 323, 4.6], ["oldtown-spine", 305, 3.5], ["cultural-cross", 550, 4.1],
        ["flower-cross", 518, 3.8], ["port-west", 1520, 4.4], ["science-west", 242, 3.6],
        ["civic-north", 277, 4.3]
      ] },
    { start: 8, fade: 12, end: 14, titleUntil: 14.5, blackout: "second-hit-black", zh: "小盗", en: "Petty Theft",
      subject: "train", eye: [-21, 8.8, 56], target: [0, 2.45, 23], fov: 54,
      // Positions along the city's west-to-east elevated line.
      places: [-2235, 1680, -1468, 410, -617, 2190, -1864, 890, -1020, 1280, -192, 81, 1970] },
    { start: 14.5, fade: 18.5, end: 20, titleUntil: 20.5, blackout: "third-hit-black", zh: "小盗猎", en: "Petty Theft A",
      subject: "plane", eye: [31, 17, -26], target: [0, 2.3, 1], fov: 52,
      // Altitude and headings clear the runway, waterfront and downtown towers.
      places: [
        [-2470, 254, 1770, 18], [2360, 337, -1280, -42], [-1710, 432, -1270, 86],
        [280, 511, 705, 110], [1590, 442, 1650, -36], [-230, 400, -2140, 96],
        [-2240, 459, 370, 45], [590, 449, 2230, -123], [2110, 382, 133, -155],
        [-1244, 421, 1944, 57], [640, 518, -758, 161], [2660, 408, 1750, -74]
      ] },
    { start: 20.5, fade: 24, end: 27.5, titleUntil: 27.5, zh: "小盗猎车", en: "Petty Theft Au",
      subject: "ferry", eye: [16, 9.6, 23], target: [0, 4, -.5], fov: 53,
      // River positions and headings with the same ferry model in each cut.
      places: [
        [-2120, 815, 1], [2040, 825, -1], [-1710, 863, -1], [1130, 852, -1],
        [-1260, 924, 1], [472, 801, -1], [-995, 810, -1], [1640, 944, 1],
        [-642, 930, 1], [810, 901, 1], [-345, 861, -1], [75, 965, 1],
        [2210, 899, 1], [1430, 930, 1]
      ] }
  ];

  function openingShot(opening, index, fastOpening) {
    const cycle = Math.floor(index / opening.places.length);
    const place = opening.places[(index + cycle * 2) % opening.places.length];
    return track(opening.subject + "-match-" + index, opening.subject, opening.eye, opening.target, ZERO, {
      fov: opening.fov,
      opening: { subject: opening.subject, place, cycle },
      fastOpening
    });
  }

  function flashbackCuts(opening) {
    const count = Math.ceil((opening.end - opening.start) * OPENING_FPS);
    return Array.from({ length: count }, (_, index) =>
      [(opening.start + index / OPENING_FPS) * 1000, openingShot(opening, index, true)]);
  }

  function heldOpeningCuts(opening) {
    const ramp = opening.fade - opening.start;
    return [opening.start, opening.start + ramp * .36, opening.start + ramp * .72, opening.fade]
      .map((beat, index) => [beat * 1000, openingShot(opening, index, false)]);
  }

  const body = [
    [27500, sky("sky-before-credits")],
    [29000, sky("credit-executive-producer", { credit: credits[0] })],
    [31000, sky("credit-programmer-artist", { credit: credits[1] })],
    [33000, sky("credit-assistant-designer", { credit: credits[2] })],
    [35000, camera("falling-star-tilt", CITY_APPROACH, SKY_LOOK, ZERO,
      { followMeteor: true, heading: SKY_HEADING, fov: 58 })],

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
    [107200, { ...black("end"), finalTitle: true }]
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

  function meteorPoint(elapsed) {
    const position = shift(CITY_APPROACH, CITY_DIRECTION, -390 + 1590 * elapsed);
    position[1] += 800 - 835 * elapsed;
    return position;
  }

  function meteorTarget(time, reducedMotion) {
    const previous = meteorPoint(time - 35 - (reducedMotion ? .06 : .095));
    const angle = Math.atan2(previous[1] - CITY_APPROACH[1],
      (previous[0] - CITY_APPROACH[0]) * CITY_DIRECTION[0] +
      (previous[2] - CITY_APPROACH[2]) * CITY_DIRECTION[2]);
    const zenith = Math.PI / 2;
    const tracking = clamp(angle + Math.PI / 45, CITY_PITCH, zenith);
    const lift = zenith + (tracking - zenith) * smooth(progress(time, 35.19, 35.43));
    const pitch = lift + (CITY_PITCH - lift) * smooth(progress(time, 36.26, 36.7));
    const target = shift(CITY_APPROACH, CITY_DIRECTION, Math.cos(pitch) * 100);
    target[1] += Math.sin(pitch) * 100;
    return target;
  }

  function sampleOpening(time, opening) {
    return {
      title: time >= OPENING_TITLE_CENTER ? { ...gameTitle, invert: true } :
        { zh: opening.zh, en: opening.en, opacity: 1, placement: "corner", invert: true },
      darkness: .82 * smooth(progress(time, opening.fade, opening.end))
    };
  }

  function sceneTimeAt(time) {
    // Action builds to 1.4×, then the final car tracking shot runs at quarter speed.
    const rush = clamp(time - 79.6, 0, 95.5 - 79.6);
    const slowMotion = clamp(time - 95.5, 0, 97.7 - 95.5);
    return time + .4 * rush - .75 * slowMotion;
  }

  function meteorAt(time) {
    if (time < 35 || time >= 37.45) return null;
    return {
      head: meteorPoint(time - 35),
      tail: meteorPoint(time - 35 - .28),
      opacity: 1 - smooth(progress(time, 36.84, 37.45))
    };
  }

  function sample(seconds, { reducedMotion = false } = {}) {
    const time = clamp(Number.isFinite(seconds) ? seconds : 0, 0, DURATION);
    const opening = openings.find(hit => time >= hit.start && time < hit.titleUntil);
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
    const fov = cut.fov ?? 55;
    const titles = opening ? sampleOpening(time, opening) :
      { title: null, darkness: 0 };

    if (cut.finalTitle) titles.title = gameTitle;
    if (cut.darkAfter) {
      titles.darkness = smooth(progress(time, cut.darkAfter, end));
    }

    return {
      id: cut.id, start: cut.start, end, time,
      sceneTime: sceneTimeAt(time),
      black: Boolean(cut.black || (cut.flash && reducedMotion)),
      skyOnly: Boolean(cut.skyOnly),
      skyLight: cut.followMeteor ? smooth(progress(time, 35.56, 36.7)) : (cut.skyOnly ? 0 : 1),
      fastOpening: Boolean(cut.fastOpening),
      opening: cut.opening ?? null,
      ...titles,
      credit: cut.credit ?? null,
      focus: cut.focus ?? null,
      eye: shift(cut.eye, cut.travel, fraction),
      target: cut.followMeteor ? meteorTarget(time, reducedMotion) : shift(cut.target, cut.look ?? ZERO, fraction),
      heading: cut.heading,
      fov: cut.followMeteor ? fov + 6 * smooth(progress(time, 35, 36.7)) :
        fov + ((cut.lensTo ?? fov) - fov) * fraction,
      roll: reducedMotion ? 0 : (cut.roll ?? 0),
      lighting: cut.lighting ?? "night",
      meteor: meteorAt(time)
    };
  }

  return Object.freeze({ DURATION, CUT_TIMES: cutTimes, sample });
});
