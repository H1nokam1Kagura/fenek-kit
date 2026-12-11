// The 2019 macro social accounting matrix (SAM) for Kenya, in billions of Kenyan shillings (KSh bn).
// Source: Thurlow, J. (2021). 2019 Social Accounting Matrix for Kenya: A Nexus Project SAM. Data Paper.
// Washington, DC: International Food Policy Research Institute (IFPRI). doi:10.2499/p15738coll2.134819.
// Table 10, "Macro SAM for Kenya in 2019". Licence: Creative Commons Attribution 4.0 International (CC BY 4.0).
// The detailed SAM it summarises: IFPRI (2021), "2019 Social Accounting Matrix for Kenya", Harvard Dataverse, V1,
// doi:10.7910/DVN/ALUXSI, CC BY 4.0.
// Changes made by the Fenek Kit: the printed table's values were re-entered by hand into this matrix, each cell
// placed so that rows and columns match the printed totals to within 1 KSh bn (the printed table's own rounding);
// nothing else was changed in this file. Blank cells are 0. (The tab derives a crop account from it at run time.)
// Rows receive, columns spend: flows[i][j] is what account j pays account i.
(function (root) {
  var SAM = {
    id: "kenya-2019-macro-sam/1",
    title: "Kenya 2019 macro SAM (KSh bn), from Thurlow (2021), Table 10",
    units: "KSh bn (2019)",
    licence: "CC BY 4.0. Thurlow, J. (2021), 2019 Social Accounting Matrix for Kenya: A Nexus Project SAM, IFPRI Data Paper, " +
             "doi:10.2499/p15738coll2.134819, Table 10. Values re-entered by hand by the Fenek Kit; no other change.",
    accounts: ["Activities", "Commodities", "Factors", "Enterprises", "Households", "Government", "Taxes", "Savings", "Rest of world"],
    endogenous: ["Activities", "Commodities", "Factors", "Enterprises", "Households"],
    flows: [
      //  Act    Com    Fac   Ent   Hh     Gov   Tax   S-I   RoW
      [0, 15439, 0, 0, 661, 0, 0, 0, 0],             // Activities
      [7276, 2697, 0, 0, 6642, 1387, 0, 1694, 1330], // Commodities
      [8824, 0, 0, 0, 0, 0, 0, 0, 39],               // Factors
      [0, 0, 3406, 0, 0, 197, 0, 0, 180],            // Enterprises
      [0, 0, 5331, 2903, 0, 85, 0, 0, 152],          // Households
      [0, 0, 0, 199, 24, 0, 1555, 0, 30],            // Government
      [0, 818, 0, 326, 412, 0, 0, 0, 0],             // Taxes
      [0, 0, 0, 355, 730, -7, 0, 0, 616],            // Savings
      [0, 2073, 127, 0, 2, 145, 0, 0, 0],            // Rest of world
    ],
    printed_totals: [16100, 21027, 8863, 3782, 8471, 1808, 1555, 1694, 2346],
    // Crops' share of GDP in 2019 (Thurlow 2021, Table 11): used only to split a crop account out of Activities
    // for the supply-constrained variant (a derived approximation; maize is inside crops).
    crop_share_of_gdp: 0.303,
  };
  if (typeof module === "object" && module.exports) { module.exports = SAM; } else { root.FENEK_SAM_KENYA = SAM; }
})(typeof self !== "undefined" ? self : this);
