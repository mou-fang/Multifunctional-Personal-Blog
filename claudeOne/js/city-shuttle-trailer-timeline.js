/* A director's timeline. All times are on the attached soundtrack's media clock. */
(function (root, factory) {
  const node = typeof module === "object" && module.exports;
  const timeline = factory(node ? require("./city-shuttle-trailer-cuts.js") : root.CityShuttleTrailerCuts);
  if (node) module.exports = timeline;
  else root.CityShuttleTrailerTimeline = timeline;
})(typeof window === "undefined" ? globalThis : window, function (Cuts) {
  "use strict";

  const DURATION = 107.2;
  const OPENING_FPS = 15;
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
    { start: 1, slowAt: 5.5, end: 7.5, titleUntil: 8, blackout: "first-hit-black", zh: "小", en: "Petty",
      subject: "car", eye: [-5.8, 2.35, 8.5], target: [0, .92, .55], fov: 58 },
    { start: 8, slowAt: 12, end: 14, titleUntil: 14.5, blackout: "second-hit-black", zh: "小盗", en: "Petty Theft",
      subject: "train", eye: [10.5, 7.9, 49], target: [0, 3.8, 23], fov: 65 },
    { start: 14.5, slowAt: 18.5, end: 20, titleUntil: 20.5, blackout: "third-hit-black", zh: "小盗猎", en: "Petty Theft A",
      subject: "plane", eye: [46, 35, -37], target: [0, -.25, 1], fov: 59 },
    { start: 20.5, slowAt: 24, end: 27.5, titleUntil: 27.5, logo: true,
      subject: "ferry", eye: [23, 13.4, 30], target: [-20, 5.3, 15], fov: 58 }
  ];

  function openingShot(opening, index, holdFrame) {
    return track(opening.subject + "-match-" + index, opening.subject, opening.eye, opening.target, ZERO, {
      fov: opening.fov,
      opening: { subject: opening.subject, index },
      holdFrame
    });
  }

  function flashbackCuts(opening) {
    const fastLength = opening.slowAt - opening.start;
    const fastCount = Math.ceil(fastLength * OPENING_FPS);
    const fast = Array.from({ length: fastCount }, (_, index) =>
      [(opening.start + index * fastLength / fastCount) * 1000, openingShot(opening, index, true)]);
    const tailStart = opening.slowAt;
    const tailLength = opening.end - tailStart;
    const growth = 1.35;
    const tailCount = Math.ceil(Math.log(1 + tailLength * (growth - 1) * OPENING_FPS) / Math.log(growth)) - 1;
    const tail = Array.from({ length: tailCount }, (_, index) => {
      // Geometric spacing stretches each hold and fills the phrase right up to the hard cut.
      const fraction = (growth ** index - 1) / (growth ** tailCount - 1);
      return [(tailStart + tailLength * fraction) * 1000, openingShot(opening, fastCount + index, false)];
    });
    return fast.concat(tail);
  }

  function heldOpeningCuts(opening) {
    const length = opening.slowAt - opening.start;
    return [opening.start, opening.start + length * .36, opening.start + length * .72, opening.slowAt]
      .map((beat, index) => [beat * 1000, openingShot(opening, index, false)]);
  }

  const reveal = [
    [27500, sky("sky-before-credits")],
    [29000, sky("credit-executive-producer", { credit: credits[0] })],
    [31000, sky("credit-programmer-artist", { credit: credits[1] })],
    [33000, sky("credit-assistant-designer", { credit: credits[2] })],
    [35000, camera("falling-star-tilt", CITY_APPROACH, SKY_LOOK, ZERO,
      { followMeteor: true, heading: SKY_HEADING, fov: 58 })],
    [36700, camera("skyline-reveal", CITY_APPROACH, SKYLINE_LOOK, [-120, -90, -180],
      { look: [-130, -37, -104], fov: 64, ease: .85 })]
  ];

  function tourCuts(reducedMotion) {
    return Cuts.tour.flatMap(([beat, ...locations], index) => {
      const nextBeat = Cuts.tour[index + 1]?.[0] ?? 79600;
      const entries = reducedMotion ? locations.slice(0, 1) : locations;
      return entries.map(([id, district], slot) => [
        Math.round(beat + slot * (nextBeat - beat) / entries.length),
        camera("district-" + id, ZERO, ZERO, ZERO, { tour: { id, district } })
      ]);
    });
  }

  const incidents = [
    [79600, "swarm", "street-erupts"],
    [81600, "swarm", "runner-through-guard-line"],
    [83700, "swarm", "burrow-at-ground-level"],
    [85600, "swarm", "flyer-above-the-cordon"],
    [87500, "meteor", "fireball-over-the-city"],
    [89000, "meteor", "fireball-across-the-towers"],
    [90400, "meteor", "final-descent"],
    [91900, "meteor", "road-impact"],
    [93400, "meteor", "shockwave-through-the-street"],
    [95500, "meteor", "crater-and-plume"]
  ].map(([beat, kind, id], index) => [beat, camera(id, ZERO, ZERO, ZERO, { incident: { kind, index } })]);

  function portraitCuts(reducedMotion) {
    const cast = reducedMotion ? Cuts.reducedFaces : Cuts.faces;
    const beats = [97700, 99500, 100800, 102300];
    const slots = [0, Math.round(cast.length * .4), Math.round(cast.length * .7), cast.length];
    return beats.slice(0, -1).flatMap((beat, index) => {
      const group = cast.slice(slots[index], slots[index + 1]);
      return group.map((id, slot) => [
        Math.round(beat + slot * (beats[index + 1] - beat) / group.length),
        camera("face-" + id, ZERO, ZERO, ZERO, { portrait: id, holdFrame: true })
      ]);
    });
  }

  const closing = [
    [102300, { ...black("final-title"), finalTitle: true }],
    [107200, { ...black("end"), finalTitle: true }]
  ];

  function buildTimeline(openingCuts, reducedMotion) {
    const cuts = [[0, black("silence")]];
    for (const opening of openings) {
      cuts.push(...openingCuts(opening));
      if (opening.blackout) cuts.push([opening.end * 1000, black(opening.blackout)]);
    }
    return cuts.concat(reveal, tourCuts(reducedMotion), incidents, portraitCuts(reducedMotion), closing)
      .map(([milliseconds, shot]) => ({ ...shot, start: milliseconds / 1000 }));
  }

  const shots = buildTimeline(flashbackCuts, false);
  const reducedShots = buildTimeline(heldOpeningCuts, true);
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

  function sampleOpening(opening) {
    return opening.logo ? { ...gameTitle, invert: true } :
      { zh: opening.zh, en: opening.en, opacity: 1, placement: "corner", invert: true };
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
    const title = cut.finalTitle ? { ...gameTitle, opacity: reducedMotion || time === DURATION ? 1 : 1 - smooth(progress(time, 104.2, DURATION)) } :
      opening ? sampleOpening(opening) : null;

    return {
      id: cut.id, start: cut.start, end, time,
      sceneTime: time, fraction, reducedMotion,
      black: Boolean(cut.black),
      skyOnly: Boolean(cut.skyOnly),
      skyLight: cut.followMeteor ? smooth(progress(time, 35.56, 36.7)) : (cut.skyOnly ? 0 : 1),
      holdFrame: Boolean(cut.holdFrame),
      opening: cut.opening ?? null,
      tour: cut.tour ?? null,
      incident: cut.incident ?? null,
      portrait: cut.portrait ?? null,
      title,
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
