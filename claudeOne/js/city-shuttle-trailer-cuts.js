/* Locations and cast for the real-time trailer, in edit order. */
(function (root, factory) {
  const cuts = factory();
  if (typeof module === "object" && module.exports) module.exports = cuts;
  else root.CityShuttleTrailerCuts = cuts;
})(typeof window === "undefined" ? globalThis : window, function () {
  "use strict";

  // Milliseconds from the decoded MP3. The live tempo changes within each phrase.
  // Keep the principal shot on the downbeat in reduced motion, skipping its inserts.
  const tour = [
    [38491, "canton-boulevard"],
    [40302, "flower-axis", true],
    [42078, "boulevard-drive"],
    [42966, "bus-pass", true],
    [43864, "street-run"],
    [44742, "garden-table", true],
    [45615, "opera"],
    [46697, "river-deck", true],
    [47376, "pearl-river"],
    [48269, "shanghai-trio", true],
    [49132, "china-zun"],
    [50015, "birdnest", true],
    [50898, "rail-express"],
    [51835, "train-cab", true],
    [52728, "scenic-flight"],
    [54534, "qing-cape-aerial"],
    [55462, "deer-slope", true],
    [56350, "elephant-ball"],
    [58176, "croc-swim"],
    [59084, "boar-crossing", true],
    [59982, "shijing-wai-roofs"],
    [60900, "hoist-load", true],
    [61788, "hoist-receive"],
    [62716, "icey-arts-plaza", true],
    [63634, "heat-queue"],
    [64532, "express-chase"],
    [66308, "raffles"],
    [67225, "crystal-guests", true],
    [68173, "sunset-ferry"],
    [69036, "pingan"],
    [69919, "cctv", true],
    [70817, "night-drive"],
    [72578, "rain-alley"],
    [74404, "waterfront-night"],
    [76155, "sky-traffic"],
    [77926, "aurora"]
  ];

  // Source-time ranges let an action hit its mark even when playback skips frames.
  const incidents = [
    [79672, "visitor", "meadow-landing", 47.5, 55],
    [81184, "visitor", "first-contact", 56, 57.2],
    [82391, "snow", "snowball-game", .88, 1.9],
    [83364, "hail", "ice-on-the-road", 2, 2.98],
    [84367, "lightning", "mast-strike", 12.65, 12.94],
    [85344, "fire", "kitchen-blaze", 63, 64],
    [86317, "fire", "engine-dispatch", 65, 66.25],
    [87574, "tornado", "port-funnel", 51, 57],
    [89051, "tsunami", "seawall", 8.85, 9.82],
    [90413, "volcano", "eruption", 48, 57],
    [91994, "swarm", "street-erupts", 38, 41],
    [93206, "swarm", "flyer-above-the-cordon", 50, 52],
    [94164, "meteor", "final-descent", .26, 1],
    [95421, "meteor", "road-impact", 0, 1.5]
  ];

  // Fast roll, then eight individual drum attacks. Hold the last face through the rest.
  const roll = [
    96908, 97138, 97287, 97422, 97547,
    97616, 97686, 97781, 97856, 97911, 97996, 98085, 98150, 98225, 98320,
    98460, 98509, 98594, 98679, 98729, 98809, 98859, 98938, 99003, 99113,
    99188, 99253, 99313, 99372, 99457, 99517, 99602, 99667, 99732, 99866,
    99946, 100116, 100240, 100350, 100515, 100684, 100904, 101178
  ];

  // 24 resident profiles plus the cast with dedicated head geometry or costume.
  const specialtyFaces = [
    "elephant", "stalker", "cat", "pigeon", "crocodile", "santa", "shiba", "runner",
    "deer", "canine-resident", "goose", "boar", "shield", "gosling", "macaque",
    "hound", "capybara", "gull", "flyer"
  ];
  const faces = Array.from({ length: 24 }, (_, index) => {
    const specialtyIndex = Math.floor(index * specialtyFaces.length / 24);
    const nextIndex = Math.floor((index + 1) * specialtyFaces.length / 24);
    return ["resident-" + index, ...specialtyFaces.slice(specialtyIndex, nextIndex)];
  }).flat();
  const reducedRoll = [96908, 98320, 99003, 99732, 100350, 101178];

  return Object.freeze({ tour, incidents, roll, faces, reducedRoll });
});
