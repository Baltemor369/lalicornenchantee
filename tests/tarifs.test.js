"use strict";
// Tests de calculerTarif - sans dépendance externe
// Coordonnées Nominatim (relevées au moment du développement, identiques à la production)
const { calculerTarif } = require("../public/app.js");

let passed = 0, failed = 0;

function test(name, lat, lon, estLux, expected) {
    const { prix, dDepart } = calculerTarif(lat, lon, estLux);
    const ok = prix === expected;
    if (ok) {
        console.log(`  ✓ ${name}: ${prix} € (${dDepart.toFixed(1)} km du départ)`);
        passed++;
    } else {
        console.error(`  ✗ ${name}: attendu ${expected} €, obtenu ${prix} € (${dDepart.toFixed(1)} km du départ) — ÉCART SIGNALÉ`);
        failed++;
    }
}

console.log("=== Tests tarifs 2027 (Avillers-Sainte-Croix) ===\n");

// Zone 1 (0-25 km) → 80 €
test("Avillers-Sainte-Croix (départ, 0 km)",     49.0318305, 5.7001575, false, 80);
test("Saint-Mihiel (~19 km)",                    48.891207,  5.5423046, false, 80);

// Zone 2 (25-50 km) → 80 €
test("Metz (~36 km)",                            49.1196964, 6.1763552, false, 80);
test("Verdun (~27 km)",                          49.1589278, 5.3867277, false, 80);
test("Bar-le-Duc (~49 km)",                      48.7712673, 5.1623805, false, 80);
test("Thionville (~50 km, dans zone 2)",         49.3579272, 6.1675872, false, 80);

// Zone 3 (50-75 km) → 85 €
test("Nancy (~52 km)",                           48.6937223, 6.1834097, false, 85);
test("Longwy (~54 km)",                          49.5145564, 5.7679082, false, 85);

// Zone 4 (75-108 km, Hablainville ≤ 100) → 90 €
test("Lunéville (~76 km, dHab ~19 km)",         48.5916164, 6.4919563, false, 90);
test("Forbach (~89 km)",                         49.1862822, 6.8958562, false, 90);

// Zone 5 (108-145 km, Hablainville ≤ 100) → 95 €
test("Épinal (~110 km, dHab ~43 km)",            48.1747684, 6.4503643, false, 95);

// Zone 6 (145-170 km, Hablainville ≤ 100) → 100 €
test("Strasbourg (~159 km, dHab ~76 km)",        48.584614,  7.7507127, false, 100);

// Hors zone (> 170 km) → 110 €
test("Reims (~124 km, dHab ~214 km — hors cond Hablainville)", 49.2577886, 4.031926, false, 110);
test("Dijon (~196 km — hors zone)",              47.3215806, 5.0414701, false, 110);

// Luxembourg ville → 100 €
test("Luxembourg ville (estLuxembourgVille=true)", 49.6116, 6.1319, true, 100);

console.log(`\n=== Résultat : ${passed} passé(s), ${failed} échec(s) ===`);
if (failed > 0) process.exit(1);
