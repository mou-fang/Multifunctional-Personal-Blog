/* Locations and cast for the real-time trailer, in edit order. */
(function (root, factory) {
  const cuts = factory();
  if (typeof module === "object" && module.exports) module.exports = cuts;
  else root.CityShuttleTrailerCuts = cuts;
})(typeof window === "undefined" ? globalThis : window, function () {
  "use strict";

  // Each row begins on a soundtrack beat. The in-between cuts cover separate districts
  // and alternate skylines, industrial sites, water, parks and close street details.
  const tour = [
    [39900, ["canton-boulevard", "huacheng"], ["qing-cape-aerial", "qing-cape-zoo"], ["port-cranes", "harbor"], ["shanghai-trio", "pudong"]],
    [43300, ["flower-axis", "huacheng"], ["volcano-north-lookout", "volcano-north-cape"], ["rail-depot", "rail"], ["tide-cape-walk", "tide-cape"]],
    [46800, ["west-701-yard-press-view", "west-701-yard"], ["pearl-river", "pudong"], ["airport-terminal", "airport"], ["shallow-bay-pavilion", "shallow-bay-clubhouse"]],
    [50600, ["traffic-close", "huacheng"], ["icey-exhibit", "icey-exhibit"], ["qing-cape-villa-lookout", "qing-cape-villa"]],
    [52400, ["river-street", "oldtown"], ["loom-aquarium-lane", "loom-court"]],
    [53700, ["rail-approach", "rail"], ["icey-arts-plaza", "icey-arts"], ["qing-cape-terraces-apiary", "qing-cape-terraces"]],
    [55500, ["airport-runway", "airport"], ["icey-social-plaza", "icey-social-plaza"], ["banyan-rain-alley-side", "banyan-rain-alley"]],
    [57300, ["nancang-market-entry", "nancang"], ["wetland-elephant-crossing", "wetland"], ["icey-stone-pot-fish", "icey-market-arcade"]],
    [59100, ["opera", "huacheng"], ["linen-lane-old", "linen-lane"], ["qing-cape-bridge", "qing-cape-valley"]],
    [60900, ["cctv", "civic"], ["litchi-hoist-market", "litchi-lanes"], ["silver-terraces-lookout", "silver-terraces"]],
    [62700, ["raffles", "raffles"], ["shijing-wai-roofs", "shijing-wai"], ["icey-service", "icey-service-lanes"]],
    [64500, ["shallow-bay-green", "shallow-bay-links"], ["shidong-mending-hall", "shidong-north"], ["china-zun", "civic"], ["bronze-court-terrace", "bronze-court"]],
    [66800, ["golden-court-opening-stall", "golden-court-opening"], ["civic-swarm-gate-deck", "civic-swarm-gate"], ["short-crossing-fruit-stand", "oldtown-quay"], ["icey-arrow-market", "icey-arrow-market"]],
    [69100, ["pingan", "huacheng"], ["dock-repair-painted-shutter", "dock-village"], ["woodland-road-canopy", "woodland-road"], ["shijing-wellback-market", "shijing-wellback"]],
    [72000, ["birdnest", "civic"], ["tangxi-roof-link", "tangxi"], ["short-crossing-river", "short-crossing"], ["shidong-roof-link", "shidong-south"]],
    [74100, ["qing-cape-foothill-upper-walk", "qing-cape-foothill"], ["icey-cut-lanes", "icey-cut-lanes"], ["finance-quay-arcade", "financial-quay"]],
    [76200, ["park-lake", "park"], ["shiqu-stone-steps", "shiqu-quarter"], ["ferry-roof-link", "ferry-village"]],
    [77900, ["dieyan-lanes-layered-skyline", "dieyan-lanes"], ["silver-shift-lane-street-entry", "silver-shift-lane"], ["rongqiao-market", "rongqiao"], ["shijing-east-weavers", "shijing-east"]]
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
  const reducedFaces = ["resident-0", "elephant", "cat", "santa", "shiba", "flyer"];

  return Object.freeze({ tour, faces, reducedFaces });
});
