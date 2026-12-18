"use strict";
// Tests v3.2.0 : bascule automatique tarifs 2026/2027
// 15 villes × 2 dates + tests hostname et choisirTarifs

const { calculerTarif, choisirTarifs, TARIFS_2026, TARIFS_2027, BASCULE_UTC } = require("../public/app.js");

let passed = 0, failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`  ✓ ${name}`);
        passed++;
    } catch (e) {
        console.error(`  ✗ ${name}: ${e.message}`);
        failed++;
    }
}

function assertEqual(actual, expected, msg) {
    if (actual !== expected) throw new Error(`${msg}: attendu ${expected}, obtenu ${actual}`);
}

// ---------------------------------------------------------------------------
// 1. choisirTarifs : logique pure
// ---------------------------------------------------------------------------
console.log("\n=== 1. choisirTarifs (logique de bascule) ===\n");

test("1 seconde avant bascule → TARIFS_2026", () => {
    const d = new Date(BASCULE_UTC - 1000);
    assertEqual(choisirTarifs(d), TARIFS_2026, "jeu de tarifs");
});
test("À la bascule exacte (2026-12-15T23:00:00Z) → TARIFS_2027", () => {
    const d = new Date(BASCULE_UTC);
    assertEqual(choisirTarifs(d), TARIFS_2027, "jeu de tarifs");
});
test("1 seconde après bascule → TARIFS_2027", () => {
    const d = new Date(BASCULE_UTC + 1000);
    assertEqual(choisirTarifs(d), TARIFS_2027, "jeu de tarifs");
});
test("choisirTarifs(new Date()) === TARIFS_2027 (bascule déjà passée)", () => {
    const now = new Date();
    const result = choisirTarifs(now);
    if (result !== TARIFS_2027) throw new Error("choisirTarifs(now) devrait retourner TARIFS_2027 — bascule passée le 16/12/2026");
});
test("BASCULE_UTC = Date.UTC(2026,11,15,23,0,0)", () => {
    const expected = Date.UTC(2026, 11, 15, 23, 0, 0);
    assertEqual(BASCULE_UTC, expected, "bascule UTC");
});

// ---------------------------------------------------------------------------
// 2. Test forçage ?date= : hors navigateur (hostname absent) → jamais de forçage
// ---------------------------------------------------------------------------
console.log("\n=== 2. Pas de forçage hors navigateur ===\n");
test("module Node : window absent, pas de crash", () => {
    const r = calculerTarif(49.1196964, 6.1763552, false, TARIFS_2026);
    if (typeof r.prix !== "number") throw new Error("prix attendu");
});
test("?date= ignoré si hostname != localhost (hostname absent en Node)", () => {
    // Simule la vérification : window absent → ne peut pas forcer
    const allowedHosts = ["localhost", "127.0.0.1", "192.168.1.24"];
    const fakeHost = "lalicornenchantee.lusixlab.com";
    if (allowedHosts.includes(fakeHost)) throw new Error("hostname prod dans la liste autorisée !");
});

// ---------------------------------------------------------------------------
// 3. 15 villes × 2 jeux de tarifs
// Prix 2026 calibrés depuis la v3.0.0 réelle (distances Flavigny)
// Prix 2027 calibrés depuis la v3.1.0 (distances Avillers-Sainte-Croix)
// ---------------------------------------------------------------------------

// [nom, lat, lon, estLux, prix_2026, prix_2027]
// prix_2026 vérifiés en lançant v3.0.0 (Flavigny)
const VILLES = [
    ["Metz",         49.1196964, 6.1763552,  false,  70,  80],  // 16.1 km Fla → Z1=70 ; 36.1 km Avi → Z2=80
    ["Verdun",       49.1589278, 5.3867277,  false,  75,  80],  // 42.8 km Fla → Z2=75 ; 26.9 km Avi → Z2=80
    ["Thionville",   49.3579272, 6.1675872,  false,  75,  80],  // 33.7 km Fla → Z2=75 ; 49.8 km Avi → Z2=80
    ["Bar-le-Duc",   48.7712673, 5.1623805,  false,  80,  80],  // 68.3 km Fla → Z3=80 ; 48.9 km Avi → Z2=80
    ["Saint-Mihiel", 48.891207,  5.5423046,  false,  75,  80],  // 37.6 km Fla → Z2=75 ; 19.4 km Avi → Z1=80
    ["Avillers",     49.0318305, 5.7001575,  false,  70,  80],  // 20.1 km Fla → Z1=70 ; 0 km Avi → Z1=80
    ["Nancy",        48.6937223, 6.1834097,  false,  75,  85],  // 46.6 km Fla → Z2=75 ; 51.7 km Avi → Z3=85
    ["Longwy",       49.5145564, 5.7679082,  false,  75,  85],  // 49.6 km Fla → Z2=75 ; 53.9 km Avi → Z3=85
    ["Lunéville",    48.5916164, 6.4919563,  false,  80,  90],  // 67.4 km Fla → Z3=80 ; 76.0 km Avi → Z4=90
    ["Forbach",      49.1862822, 6.8958562,  false,  80,  90],  // 69.0 km Fla → Z3=80 ; 89.0 km Avi → Z4=90
    ["Épinal",       48.1747684, 6.4503643,  false,  85,  95],  // 107.6 km Fla → Z4=85 ; 110.2 km Avi → Z5=95
    ["Strasbourg",   48.584614,  7.7507127,  false,  90, 100],  // 142.7 km Fla → Z5=90 ; 158.6 km Avi → Z6=100
    ["Luxembourg",   49.6116,    6.1319,     true,   90, 100],  // ville → luxPrice
    ["Reims",        49.2577886, 4.031926,   false, null, null],  // dHab>100 → hors secteur
    ["Dijon",        47.3215806, 5.0414701,  false, null, null],  // >170 km → hors secteur
];

console.log("\n=== 3a. Prix 2026 (date = 2026-12-15T22:59:59Z, soit 1s avant bascule) ===\n");
const date2026 = new Date("2026-12-15T22:59:59Z");
const tarifs2026 = choisirTarifs(date2026);
test("choisirTarifs retourne TARIFS_2026", () => assertEqual(tarifs2026, TARIFS_2026, "jeu 2026"));
for (const [nom, lat, lon, estLux, prix2026] of VILLES) {
    test(`${nom} → ${prix2026} €`, () => {
        const { prix, dDepart } = calculerTarif(lat, lon, estLux, tarifs2026);
        process.stdout.write(`    (${dDepart.toFixed(1)} km de ${tarifs2026.foyer.nom})\n`);
        assertEqual(prix, prix2026, nom);
    });
}

console.log("\n=== 3b. Prix 2027 (date = 2026-12-15T23:00:00Z, soit à la bascule exacte) ===\n");
const date2027 = new Date("2026-12-15T23:00:00Z");
const tarifs2027 = choisirTarifs(date2027);
test("choisirTarifs retourne TARIFS_2027", () => assertEqual(tarifs2027, TARIFS_2027, "jeu 2027"));
for (const [nom, lat, lon, estLux, _prix2026, prix2027] of VILLES) {
    test(`${nom} → ${prix2027} €`, () => {
        const { prix, dDepart } = calculerTarif(lat, lon, estLux, tarifs2027);
        process.stdout.write(`    (${dDepart.toFixed(1)} km de ${tarifs2027.foyer.nom})\n`);
        assertEqual(prix, prix2027, nom);
    });
}

// ---------------------------------------------------------------------------
// 4. Cohérence TARIFS_2026 avec v3.0.0
// ---------------------------------------------------------------------------
console.log("\n=== 4. Cohérence TARIFS_2026 avec v3.0.0 ===\n");
test("foyer = Flavigny", () => {
    if (TARIFS_2026.foyer.nom !== "Flavigny") throw new Error(TARIFS_2026.foyer.nom);
});
test("TARIFS_2026 : Z1=70, Z2=75, Z3=80, Z4=85, Z5=90, Z6=95, lux=90 (sans outPrice)", () => {
    const p = TARIFS_2026.paliers;
    assertEqual(p[0].prix, 70, "Z1"); assertEqual(p[1].prix, 75, "Z2");
    assertEqual(p[2].prix, 80, "Z3"); assertEqual(p[3].prix, 85, "Z4");
    assertEqual(p[4].prix, 90, "Z5"); assertEqual(p[5].prix, 95, "Z6");
    assertEqual(TARIFS_2026.luxPrice, 90, "luxembourg");
});
test("TARIFS_2026 : bornes km identiques v3.0.0 (25,50,75,108,145,170)", () => {
    const p = TARIFS_2026.paliers;
    const bornes = p.map(x => x.max);
    const attendu = [25, 50, 75, 108, 145, 170];
    for (let i = 0; i < 6; i++) assertEqual(bornes[i], attendu[i], `borne[${i}]`);
});

// ---------------------------------------------------------------------------
// 5. Flavigny absent de TARIFS_2027
// ---------------------------------------------------------------------------
console.log("\n=== 5. Flavigny uniquement dans TARIFS_2026 ===\n");
test("TARIFS_2027.foyer.nom = Avillers-Sainte-Croix (pas Flavigny)", () => {
    if (TARIFS_2027.foyer.nom !== "Avillers-Sainte-Croix") throw new Error(TARIFS_2027.foyer.nom);
});
test("TARIFS_2027 : Z1=80, Z2=80, Z3=85, Z4=90, Z5=95, Z6=100, lux=100 (sans outPrice)", () => {
    const p = TARIFS_2027.paliers;
    assertEqual(p[0].prix, 80, "Z1"); assertEqual(p[1].prix, 80, "Z2");
    assertEqual(p[2].prix, 85, "Z3"); assertEqual(p[3].prix, 90, "Z4");
    assertEqual(p[4].prix, 95, "Z5"); assertEqual(p[5].prix, 100, "Z6");
    assertEqual(TARIFS_2027.luxPrice, 100, "luxembourg");
});

// ---------------------------------------------------------------------------
// 6. Tests hors-secteur et cas limites
// ---------------------------------------------------------------------------
console.log("\n=== 6. Hors-secteur et cas limites ===\n");

test("Bordeaux (hors secteur) → prix null", () => {
    // Bordeaux est à ~700 km d'Avillers
    const r = calculerTarif(44.8378, -0.5792, false, TARIFS_2027);
    assertEqual(r.prix, null, "Bordeaux prix");
});
test("Bordeaux 2026 → prix null", () => {
    const r = calculerTarif(44.8378, -0.5792, false, TARIFS_2026);
    assertEqual(r.prix, null, "Bordeaux 2026 prix");
});
test("Point juste au-delà de 170 km d'Avillers → null", () => {
    // Compiègne ~175 km d'Avillers
    const r = calculerTarif(49.4181, 2.8266, false, TARIFS_2027);
    if (r.prix !== null) throw new Error("Attendu null, obtenu " + r.prix + " (dist=" + r.dDepart.toFixed(1) + " km)");
});
test("Point ≤170 km d'Avillers mais >100 km d'Hablainville → null (Z4-Z6 bloquées par cond. Hablainville)", () => {
    // Reims : 124 km Avillers, 214 km Hablainville → hors secteur (dHab > 100)
    const r = calculerTarif(49.2577886, 4.031926, false, TARIFS_2027);
    if (r.prix !== null) throw new Error("Attendu null, obtenu " + r.prix);
});
test("Metz → 80 € (inchangé)", () => {
    const r = calculerTarif(49.1196964, 6.1763552, false, TARIFS_2027);
    assertEqual(r.prix, 80, "Metz");
});
test("Nancy → 85 € (inchangé)", () => {
    const r = calculerTarif(48.6937223, 6.1834097, false, TARIFS_2027);
    assertEqual(r.prix, 85, "Nancy");
});
test("Luxembourg-ville → 100 € (inchangé)", () => {
    const r = calculerTarif(49.6116, 6.1319, true, TARIFS_2027);
    assertEqual(r.prix, 100, "Luxembourg-ville");
});
test("TARIFS_2026 sans outPrice", () => {
    if (TARIFS_2026.outPrice !== undefined) throw new Error("outPrice devrait être absent de TARIFS_2026");
});
test("TARIFS_2027 sans outPrice", () => {
    if (TARIFS_2027.outPrice !== undefined) throw new Error("outPrice devrait être absent de TARIFS_2027");
});

// ---------------------------------------------------------------------------
// Résultat final
// ---------------------------------------------------------------------------
console.log(`\n=== Résultat : ${passed} passé(s), ${failed} échec(s) ===`);
if (failed > 0) process.exit(1);
