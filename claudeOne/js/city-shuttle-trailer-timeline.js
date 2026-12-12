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
  const STAR_START = 35.198;
  const SKYLINE_START = 36.675;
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
  // Rapid subdivisions stop at the first isolated drum stroke. Follow the actual
  // strokes from there, including the double hit at the end of the third phrase.
  const openings = [
    { beats: [1280, 2004, 2612, 3316, 3924],
      tail: [4553, 4733, 4917, 5092, 5261, 5441, 5625, 5825, 6045, 6325], end: 7107, blackout: "first-hit-black", zh: "小", en: "Petty",
      subject: "car", eye: [-5.8, 2.35, 8.5], target: [0, .92, .55], fov: 45 },
    { beats: [8284, 9073, 9681, 10385, 10933],
      tail: [11427, 11605, 11800, 12034, 12176, 12365, 12560, 12794, 13009, 13243], end: 13877, blackout: "second-hit-black", zh: "小盗", en: "Petty Theft",
      subject: "train", eye: [10.5, 7.9, 49], target: [0, 3.8, 23], fov: 53 },
    { beats: [14650, 15498, 16022, 16541, 17174],
      tail: [17528, 18052, 18287, 18498, 18666, 18798, 18990, 19270, 19389], end: 19559, blackout: "third-hit-black", zh: "小盗猎", en: "Petty Theft A",
      subject: "plane", eye: [46, 35, -37], target: [0, -.25, 1], fov: 47 },
    { beats: [20462, 21070, 21519, 22103, 22772],
      tail: [23082, 23326, 23554, 23704, 23935, 24196, 24348, 24552, 24767, 25006, 25166, 25373, 25515, 26030], end: 27351, logo: true,
      subject: "ferry", eye: [23, 13.4, 30], target: [-14, 5.3, 12], fov: 46 }
  ];

  function openingShot(opening, index, holdFrame) {
    return track(opening.subject + "-match-" + index, opening.subject, opening.eye, opening.target, ZERO, {
      fov: opening.fov,
      opening: { subject: opening.subject, index },
      holdFrame
    });
  }

  function flashbackCuts(opening) {
    const { beats, tail } = opening;
    // Restart the rapid subdivisions on every accent, so rounding never accumulates.
    const fast = beats.flatMap((beat, i) => {
      const span = (beats[i + 1] ?? tail[0]) - beat;
      const count = Math.ceil(span * OPENING_FPS / 1000);
      return Array.from({ length: count }, (_, slot) => beat + slot * span / count);
    });
    return fast.concat(tail).map((beat, i) => [beat, openingShot(opening, i, i < fast.length)]);
  }

  function heldOpeningCuts(opening) {
    return [opening.beats[0], opening.beats[2], opening.beats[4], opening.tail[0]]
      .map((beat, index) => [beat, openingShot(opening, index, false)]);
  }

  const reveal = [
    [27351, sky("sky-before-credits")],
    [29332, sky("credit-executive-producer", { credit: credits[0] })],
    [31287, sky("credit-programmer-artist", { credit: credits[1] })],
    [33143, sky("credit-assistant-designer", { credit: credits[2] })],
    [STAR_START * 1000, camera("falling-star-tilt", CITY_APPROACH, SKY_LOOK, ZERO,
      { followMeteor: true, heading: SKY_HEADING, fov: 58 })],
    [SKYLINE_START * 1000, camera("skyline-reveal", CITY_APPROACH, SKYLINE_LOOK, [-120, -90, -180],
      { look: [-130, -37, -104], fov: 64, ease: .85 })]
  ];

  function tourCuts(reducedMotion) {
    return Cuts.tour.filter(([, , insert]) => !reducedMotion || !insert)
      .map(([beat, id]) => [beat, camera("district-" + id, ZERO, ZERO, ZERO, { tour: { id } })]);
  }

  const incidents = Cuts.incidents.map(([beat, kind, id, from, to]) =>
    [beat, camera(id, ZERO, ZERO, ZERO, { incident: { kind, from, to } })]);

  function portraitCuts(reducedMotion) {
    const beats = reducedMotion ? Cuts.reducedRoll : Cuts.roll;
    return beats.map((beat, index) => {
      const id = Cuts.faces[Math.round(index * (Cuts.faces.length - 1) / (beats.length - 1))];
      return [beat, camera("face-" + id, ZERO, ZERO, ZERO, { portrait: id, holdFrame: true })];
    });
  }

  const closing = [
    [102366, { ...black("final-title"), finalTitle: true }],
    [107200, { ...black("end"), finalTitle: true }]
  ];

  function buildTimeline(openingCuts, reducedMotion) {
    const cuts = [[0, black("silence")]];
    for (const opening of openings) {
      cuts.push(...openingCuts(opening));
      if (opening.blackout) cuts.push([opening.end, black(opening.blackout)]);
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
    const previous = meteorPoint(time - STAR_START - (reducedMotion ? .06 : .095));
    const angle = Math.atan2(previous[1] - CITY_APPROACH[1],
      (previous[0] - CITY_APPROACH[0]) * CITY_DIRECTION[0] +
      (previous[2] - CITY_APPROACH[2]) * CITY_DIRECTION[2]);
    const zenith = Math.PI / 2;
    const tracking = clamp(angle + Math.PI / 45, CITY_PITCH, zenith);
    const lift = zenith + (tracking - zenith) * smooth(progress(time, 35.388, 35.628));
    const pitch = lift + (CITY_PITCH - lift) * smooth(progress(time, 36.4, SKYLINE_START));
    const target = shift(CITY_APPROACH, CITY_DIRECTION, Math.cos(pitch) * 100);
    target[1] += Math.sin(pitch) * 100;
    return target;
  }

  function sampleOpening(opening) {
    return opening.logo ? { ...gameTitle, invert: true } :
      { zh: opening.zh, en: opening.en, opacity: 1, placement: "corner", invert: true };
  }

  function meteorAt(time) {
    if (time < STAR_START || time >= 37.45) return null;
    return {
      head: meteorPoint(time - STAR_START),
      tail: meteorPoint(time - STAR_START - .28),
      opacity: 1 - smooth(progress(time, 36.84, 37.45))
    };
  }

  function sample(seconds, { reducedMotion = false } = {}) {
    const time = clamp(Number.isFinite(seconds) ? seconds : 0, 0, DURATION);
    const opening = openings.find((hit, index) => time >= hit.beats[0] / 1000 &&
      time < (openings[index + 1]?.beats[0] ?? hit.end) / 1000);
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
      sceneTime: cut.incident ? cut.incident.from + (cut.incident.to - cut.incident.from) *
        progress(time, cut.start, end) : time, fraction, reducedMotion,
      black: Boolean(cut.black),
      skyOnly: Boolean(cut.skyOnly),
      skyLight: cut.followMeteor ? smooth(progress(time, 35.76, SKYLINE_START)) : (cut.skyOnly ? 0 : 1),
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
      fov: cut.followMeteor ? fov + 6 * smooth(progress(time, STAR_START, SKYLINE_START)) :
        fov + ((cut.lensTo ?? fov) - fov) * fraction,
      roll: reducedMotion ? 0 : (cut.roll ?? 0),
      lighting: cut.lighting ?? "night",
      meteor: meteorAt(time)
    };
  }

  // Project by at most half a refresh. A shorter subsequent interval or a repeated
  // media timestamp must not momentarily bring the preceding shot back on screen.
  function playbackTime(seconds, intervalMs, previous) {
    const lead = intervalMs > 0 && intervalMs <= 34 ? intervalMs / 2000 : 0;
    const projected = Math.min(seconds + lead, DURATION);
    return previous > projected && previous - seconds <= .017 ? previous : projected;
  }

  return Object.freeze({ DURATION, CUT_TIMES: cutTimes, sample, playbackTime });
});
