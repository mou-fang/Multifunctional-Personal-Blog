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
    [62716, "rain-alley", true],
    [63634, "heat-queue"],
    [64532, "express-chase"],
    [66308, "raffles"],
    [67225, "sky-traffic", true],
    [68173, "sunset-ferry"],
    [69036, "pingan"],
    [69919, "cctv", true],
    [70817, "night-drive"],
    // Heavy drums: open out to the river, then carry the skyline from sunset into night.
    [71705, "crossing"],
    [72155, "pearl-sunset", true],
    [72578, "westward", true],
    [73060, "stadium-aerial", true],
    [73476, "east-bank"],
    [73945, "three-spires", true],
    [74404, "canton-dusk", true],
    [74838, "river-bend", true],
    [75277, "crystal-terrace"],
    [75736, "twin-towers", true],
    [76155, "bund"],
    [77043, "finance-lights", true],
    [77926, "skybridge"],
    [78809, "river-lights", true],
    [79094, "aurora", true]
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
    [95421, "meteor", "road-impact", 0, 3.163]
  ];

  // Fast roll, then eight individual drum attacks. Hold the last face through the rest.
  const roll = [
    98584, 98619, 98654, 98689, 98724, 98758, 98792, 98826, 98859, 98895, 98931, 98967,
    99003, 99049, 99096, 99142, 99188, 99230, 99271, 99313, 99349, 99385, 99421,
    99457, 99493, 99530, 99566, 99602, 99645, 99689, 99732, 99777, 99821, 99866, 99906,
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
  const reducedRoll = [98584, 99313, 100116, 101178];

  return Object.freeze({ tour, incidents, roll, faces, reducedRoll });
});
