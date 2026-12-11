// Synthetic maize scenarios for the "Maize: how the packs come together" tab, made up for this demo.
// Ten invented seasons labelled 2014 to 2023 for three real Kenyan counties. Weather, soil moisture and yields
// are all invented; the year labels are scenario labels, not observations, and no yield is derived from the
// weather. Each county is placed by an approximate town marker, not a boundary, centroid or maize-area map.
// The generator is deterministic: the same file always gives the same numbers.
// Data licence: this invented dataset is dedicated to the public domain under CC0 1.0 Universal (see NOTICE).
(function (root, factory) {
  const data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.FENEK_MAIZE = data;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const round = (x) => Math.round(x * 100) / 100;
  // Town markers rounded from public gazetteer and municipal records (see README.md, "Maize example").
  const profiles = [
    { id: "trans-nzoia", name: "Trans Nzoia", lat: 1.016, lon: 35.006, markerPlace: "Kitale",
      markerSource: "Kitale municipal board: 1°00′56″N, 35°00′22″E, rounded", low: 12.5, high: 25.5,
      short: [3.8, 4.1, 3.1, 4.3, 2.8, 4.0, 4.5, 3.2, 3.9, 4.2], long: [4.6, 4.9, 3.3, 5.2, 2.6, 4.8, 5.1, 3.5, 4.7, 5.0] },
    { id: "nakuru", name: "Nakuru", lat: -0.28, lon: 36.07, markerPlace: "Nakuru town",
      markerSource: "UN geographical names (UNGEGN) city entry, rounded", low: 10.5, high: 23.5,
      short: [3.1, 3.4, 2.5, 3.6, 2.1, 3.3, 3.8, 2.7, 3.2, 3.5], long: [3.8, 4.2, 2.8, 4.4, 2.0, 4.0, 4.5, 2.9, 4.1, 4.3] },
    { id: "machakos", name: "Machakos", lat: -1.522, lon: 37.265, markerPlace: "Machakos town",
      markerSource: "University library place record linked to GeoNames, rounded", low: 16, high: 29,
      short: [2.7, 3.0, 1.8, 3.2, 1.5, 2.9, 3.4, 1.9, 2.6, 3.1], long: [3.2, 3.6, 1.6, 3.8, 1.2, 3.3, 4.0, 1.8, 3.0, 3.7] },
  ];
  const yearOffsets = [-0.8, 0.4, -1.3, 0.7, -0.4, 0.1, 1.0, -1.0, 0.3, 0.6];
  const counties = profiles.map((p, ci) => ({
    id: p.id, name: p.name, lat: p.lat, lon: p.lon, markerPlace: p.markerPlace, markerSource: p.markerSource,
    locationNote: "Approximate town marker for county illustration; not a county centroid, field or boundary.",
    years: Array.from({ length: 10 }, (_, yi) => {
      const year = 2014 + yi;
      const daily = Array.from({ length: 180 }, (_, di) => {
        const wave = Math.sin(di * 2 * Math.PI / 180) * 1.4;
        const pulse = ((di * 17 + yi * 11 + ci * 7) % 23) / 23;
        return { tmin: round(p.low + yearOffsets[yi] + wave + pulse * 0.8),
          tmax: round(p.high + yearOffsets[yi] + wave + pulse * 1.2),
          rainMm: round((di + yi * 3 + ci) % 7 < 3 ? 2 + pulse * (10 - ci * 2) : 0),
          soilMoisture: round(0.15 + 0.07 * (1 + Math.sin(di / 17 + yi)) + (2 - ci) * 0.02) };
      });
      const notes = [];
      if (yi === 2 || yi === 4) {
        daily.slice(45, 65).forEach((day) => { day.rainMm = 0; day.soilMoisture = 0.07; });
        notes.push("Synthetic 20-day dry index episode; not a causal yield model");
      }
      if (yi === 6) {
        daily.slice(70, 75).forEach((day) => { day.rainMm = 60; day.soilMoisture = 0.46; });
        notes.push("Synthetic 5-day wet index episode; not observed flooding or a causal yield model");
      }
      if (ci === 2 && yi === 8) { daily[40].tmin = null; notes.push("Deliberate missing temperature on day 41"); }
      const shortYieldTonnesHa = ci === 2 && yi === 9 ? null : p.short[yi];
      if (shortYieldTonnesHa === null) notes.push("Deliberate missing supplied short-variety yield");
      return { year, daily, shortYieldTonnesHa, longYieldTonnesHa: p.long[yi],
        expectedDays: 180, seasonWindowComplete: true,
        synthetic: true, yieldBasis: "Supplied synthetic outcome; not predicted from GDD, rainfall or soil moisture.", notes };
    }),
  }));
  return {
    schema: "maize-agriculture-illustration/1", synthetic: true,
    label: "SYNTHETIC historical-style illustration (2014–2023), not an actual hindcast or prediction.",
    geography: "Three approximate Kenyan county-town markers; no wards, county outlines or maize-area map.",
    units: { temperature: "degrees Celsius", rainMm: "mm/day", soilMoisture: "illustrative volumetric fraction m3/m3", yield: "tonnes/ha", gdd: "Celsius degree-days" },
    weatherBasis: "Deterministic invented 180-day sequences; year labels are scenario labels, not observations.",
    indexEpisodeNote: "Explicit dry (0.07 m3/m3, no rain) and wet (0.46 m3/m3, 60 mm/day) episodes illustrate index triggers only; no soil saturation or flood truth is inferred.",
    yieldBasis: "Manually supplied synthetic yield arrays independent of weather and GDD; no predictive yield model.",
    varieties: [
      { id: "short", name: "Illustrative short-duration maize", requiredGdd: 1050 },
      { id: "long", name: "Illustrative long-duration maize", requiredGdd: 1550 },
    ],
    varietyNote: "Requirements are demo assumptions in Celsius degree-days, not calibrated Kenyan cultivar ratings.",
    counties,
  };
});
