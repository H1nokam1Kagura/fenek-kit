// A small synthetic social accounting matrix (SAM), made up for this demo. It describes no real economy.
// Rows receive, columns spend: flows[i][j] is what account j pays account i. Each row total equals its column total.
// "Rest" stands for government, savings and capital spending, and the rest of the world, kept outside the multiplier.
// Data licence: this invented dataset is dedicated to the public domain under CC0 1.0 Universal (see NOTICE).
(function (root) {
  var SAM = {
    id: "fenek-synthetic-sam/1",
    title: "Synthetic SAM: three activities, two household groups and one exogenous account",
    units: "invented units",
    licence: "Synthetic: invented numbers made up for this demo, dedicated to the public domain under CC0 1.0 (the page code is Apache-2.0). No third-party data.",
    accounts: ["Maize", "Other activities", "Services", "Rural households", "Urban households", "Rest"],
    endogenous: ["Maize", "Other activities", "Services", "Rural households", "Urban households"],
    households: ["Rural households", "Urban households"],
    shock_account: "Maize",
    flows: [
      //  Maize  Other  Services  Rural  Urban  Rest
      [5, 20, 5, 25, 15, 30],     // Maize
      [10, 60, 30, 45, 65, 90],   // Other activities
      [10, 40, 40, 35, 95, 30],   // Services
      [50, 40, 35, 0, 0, 10],     // Rural households (value added, transfers)
      [10, 80, 90, 0, 0, 5],      // Urban households
      [15, 60, 50, 30, 10, 0],    // Rest (imports, taxes, savings)
    ],
  };
  if (typeof module === "object" && module.exports) { module.exports = SAM; } else { root.FENEK_SAM = SAM; }
})(typeof self !== "undefined" ? self : this);
