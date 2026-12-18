"use strict";

const VERSION = "3.2.4";
const DATE = "18/12/2026";

// ---------------------------------------------------------------------------
// Jeux de tarifs 2026 et 2027
// ---------------------------------------------------------------------------

const TARIFS_2026 = {
    foyer: { nom: "Flavigny", lat: 49.0868385, lon: 5.9621080 },
    paliers: [
        { max: 25,  maxHablainville: null, prix: 70 },
        { max: 50,  maxHablainville: null, prix: 75 },
        { max: 75,  maxHablainville: null, prix: 80 },
        { max: 108, maxHablainville: 100,  prix: 85 },
        { max: 145, maxHablainville: 100,  prix: 90 },
        { max: 170, maxHablainville: 100,  prix: 95 },
    ],
    outPrice: 100,
    luxPrice: 90,
};

const TARIFS_2027 = {
    foyer: { nom: "Avillers-Sainte-Croix", lat: 49.0318305, lon: 5.7001575 },
    paliers: [
        { max: 25,  maxHablainville: null, prix: 80 },
        { max: 50,  maxHablainville: null, prix: 80 },
        { max: 75,  maxHablainville: null, prix: 85 },
        { max: 108, maxHablainville: 100,  prix: 90 },
        { max: 145, maxHablainville: 100,  prix: 95 },
        { max: 170, maxHablainville: 100,  prix: 100 },
    ],
    outPrice: 110,
    luxPrice: 100,
};

const FOYER_HABLAINVILLE = { nom: "Hablainville", lat: 48.5180357, lon: 6.7284065 };

// Bascule avancée au 16/12/2026 00:00 heure de Paris = 2026-12-15T23:00:00Z (demande Mylène 16/12)
const BASCULE_UTC = Date.UTC(2026, 11, 15, 23, 0, 0);

/**
 * Renvoie le jeu de tarifs (2026 ou 2027) selon la date fournie.
 * Fonction pure, testable hors navigateur.
 * @param {Date} date
 * @returns {typeof TARIFS_2026}
 */
function choisirTarifs(date) {
    return date.getTime() >= BASCULE_UTC ? TARIFS_2027 : TARIFS_2026;
}

// ---------------------------------------------------------------------------
// Forçage de date pour tests navigateur (localhost uniquement)
// ---------------------------------------------------------------------------

function dateEffective() {
    if (typeof window !== "undefined") {
        const allowedHosts = ["localhost", "127.0.0.1", "192.168.1.24"];
        if (allowedHosts.includes(window.location.hostname)) {
            const params = new URLSearchParams(window.location.search);
            const d = params.get("date");
            if (d) {
                const forced = new Date(d + "T00:00:00Z");
                if (!isNaN(forced)) return forced;
            }
        }
    }
    return new Date();
}

// ---------------------------------------------------------------------------
// Calcul de distance (Vincenty WGS84)
// ---------------------------------------------------------------------------

function distanceKm(lat1, lon1, lat2, lon2) {
    const a = 6378137.0;
    const f = 1 / 298.257223563;
    const b = a * (1 - f);
    const rad = Math.PI / 180;
    const L = (lon2 - lon1) * rad;
    const U1 = Math.atan((1 - f) * Math.tan(lat1 * rad));
    const U2 = Math.atan((1 - f) * Math.tan(lat2 * rad));
    const sinU1 = Math.sin(U1), cosU1 = Math.cos(U1);
    const sinU2 = Math.sin(U2), cosU2 = Math.cos(U2);

    let lambda = L, prev, sinSigma, cosSigma, sigma, cosSqAlpha, cos2SigmaM;
    let iter = 0;
    do {
        const sinLambda = Math.sin(lambda), cosLambda = Math.cos(lambda);
        sinSigma = Math.sqrt((cosU2 * sinLambda) ** 2 + (cosU1 * sinU2 - sinU1 * cosU2 * cosLambda) ** 2);
        if (sinSigma === 0) return 0;
        cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda;
        sigma = Math.atan2(sinSigma, cosSigma);
        const sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma;
        cosSqAlpha = 1 - sinAlpha ** 2;
        cos2SigmaM = cosSqAlpha !== 0 ? cosSigma - (2 * sinU1 * sinU2) / cosSqAlpha : 0;
        const C = (f / 16) * cosSqAlpha * (4 + f * (4 - 3 * cosSqAlpha));
        prev = lambda;
        lambda = L + (1 - C) * f * sinAlpha *
            (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM ** 2)));
    } while (Math.abs(lambda - prev) > 1e-12 && ++iter < 200);

    const uSq = (cosSqAlpha * (a * a - b * b)) / (b * b);
    const A = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
    const B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
    const deltaSigma = B * sinSigma * (cos2SigmaM + (B / 4) * (cosSigma * (-1 + 2 * cos2SigmaM ** 2) -
        (B / 6) * cos2SigmaM * (-3 + 4 * sinSigma ** 2) * (-3 + 4 * cos2SigmaM ** 2)));
    return (b * A * (sigma - deltaSigma)) / 1000;
}

/**
 * Calcule le tarif pour des coordonnées, en utilisant le jeu fourni.
 * @param {number} lat
 * @param {number} lon
 * @param {boolean} estLuxembourgVille
 * @param {typeof TARIFS_2026} tarifs - jeu de tarifs à utiliser
 */
function calculerTarif(lat, lon, estLuxembourgVille = false, tarifs = null) {
    if (!tarifs) tarifs = choisirTarifs(dateEffective());
    const dDepart = distanceKm(lat, lon, tarifs.foyer.lat, tarifs.foyer.lon);
    const dHablainville = distanceKm(lat, lon, FOYER_HABLAINVILLE.lat, FOYER_HABLAINVILLE.lon);
    let prix = null; // null = hors secteur si pas de palier et pas Luxembourg-ville
    let horsSecteur = false;
    if (estLuxembourgVille) {
        prix = tarifs.luxPrice;
    } else {
        const palier = tarifs.paliers.find(p =>
            dDepart <= p.max && (p.maxHablainville === null || dHablainville <= p.maxHablainville));
        if (palier) { prix = palier.prix; } else { horsSecteur = true; }
    }
    return { prix, horsSecteur, outPrice: tarifs.outPrice, dDepart, dHablainville, foyer: tarifs.foyer };
}

if (typeof module !== "undefined") {
    module.exports = { distanceKm, calculerTarif, choisirTarifs, TARIFS_2026, TARIFS_2027, BASCULE_UTC };
}

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

if (typeof document !== "undefined") {
    const BAN_URL = "https://api-adresse.data.gouv.fr/search/";
    const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

    const input = document.getElementById("ville");
    const liste = document.getElementById("suggestions");
    const resultat = document.getElementById("resultat");

    let suggestions = [];
    let actif = -1;
    let debounce = null;
    let requeteBan = null;

    const vEl = document.getElementById("version"); if (vEl) vEl.textContent = `v${VERSION} · mise à jour le ${DATE}`;

    const tarifsActuels = choisirTarifs(dateEffective());
    remplirGrille(tarifsActuels);

    input.addEventListener("input", () => {
        clearTimeout(debounce);
        resultat.hidden = true;
        suggestions = [];
        const q = input.value.trim();
        if (q.length < 2) return fermerListe();
        debounce = setTimeout(() => chercherCommunes(q), 200);
    });

    input.addEventListener("keydown", e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            if (!suggestions.length) return;
            e.preventDefault();
            const n = suggestions.length;
            actif = e.key === "ArrowDown" ? (actif + 1) % n : (actif <= 0 ? n - 1 : actif - 1);
            afficherListe();
        } else if (e.key === "Enter") {
            e.preventDefault();
            validerSaisie();
        } else if (e.key === "Escape") {
            fermerListe();
        }
    });

    input.addEventListener("blur", () => setTimeout(fermerListe, 150));
    input.addEventListener("focus", () => { if (suggestions.length) afficherListe(); });

    async function validerSaisie() {
        if (!suggestions.length) {
            const q = input.value.trim();
            if (q.length < 2) return;
            clearTimeout(debounce);
            await chercherCommunes(q);
        }
        if (suggestions.length) choisir(suggestions[Math.max(actif, 0)]);
    }

    const normaliser = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[-']/g, " ").toLowerCase().trim();

    async function chercherCommunes(q) {
        requeteBan?.abort();
        requeteBan = new AbortController();
        const params = new URLSearchParams({
            q, type: "municipality", autocomplete: "1", limit: "6",
            lat: "48.8", lon: "6.3",
        });
        let communes = [];
        try {
            const rep = await fetch(`${BAN_URL}?${params}`, { signal: requeteBan.signal });
            if (rep.ok) {
                const data = await rep.json();
                communes = data.features.map(f => ({
                    type: "fr",
                    nom: f.properties.city,
                    cp: f.properties.postcode,
                    detail: f.properties.context.split(",").slice(1).join(",").trim(),
                    lat: f.geometry.coordinates[1],
                    lon: f.geometry.coordinates[0],
                }));
            }
        } catch (err) {
            if (err.name === "AbortError") return;
        }
        const lu = { type: "lu", nom: q };
        const correspond = communes.some(c => normaliser(c.nom).startsWith(normaliser(q)));
        suggestions = correspond ? [...communes, lu] : [lu, ...communes];
        actif = -1;
        afficherListe();
    }

    function afficherListe() {
        liste.innerHTML = "";
        suggestions.forEach((s, i) => {
            const li = document.createElement("li");
            li.id = `sugg-${i}`;
            li.setAttribute("role", "option");
            li.setAttribute("aria-selected", i === actif ? "true" : "false");
            if (s.type === "fr") {
                li.innerHTML = `<span class="nom"></span> <span class="cp"></span><span class="detail"></span>`;
                li.querySelector(".nom").textContent = s.nom;
                li.querySelector(".cp").textContent = s.cp;
                li.querySelector(".detail").textContent = s.detail;
            } else {
                li.className = "lu";
                li.textContent = `Rechercher « ${s.nom} » au Luxembourg`;
            }
            li.addEventListener("mousedown", e => { e.preventDefault(); choisir(s); });
            liste.appendChild(li);
        });
        liste.hidden = false;
        input.setAttribute("aria-expanded", "true");
        input.setAttribute("aria-activedescendant", actif >= 0 ? `sugg-${actif}` : "");
    }

    function fermerListe() {
        liste.hidden = true;
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
    }

    async function nominatim(params) {
        const rep = await fetch(`${NOMINATIM_URL}?${new URLSearchParams({ ...params, format: "json", limit: "1" })}`);
        if (!rep.ok) throw new Error(`Nominatim ${rep.status}`);
        return (await rep.json())[0] || null;
    }

    async function choisir(s) {
        fermerListe();
        suggestions = [];
        afficherChargement();
        try {
            const tarifs = choisirTarifs(dateEffective());
            if (s.type === "fr") {
                input.value = `${s.nom} (${s.cp})`;
                let lat = s.lat, lon = s.lon;
                try {
                    const osm = await nominatim({ city: s.nom, postalcode: s.cp, country: "France" });
                    if (osm) { lat = +osm.lat; lon = +osm.lon; }
                } catch { /* coordonnées BAN */ }
                afficherResultat(`${s.nom} (${s.cp})`, calculerTarif(lat, lon, false, tarifs));
            } else {
                const osm = await nominatim({ q: s.nom, countrycodes: "lu", featureType: "settlement" });
                if (!osm) return afficherErreur(`Aucune localité « ${s.nom} » trouvée au Luxembourg.`);
                const estVille = osm.addresstype === "city" && /^(luxembourg|lëtzebuerg|luxemburg)$/i.test(osm.name);
                input.value = `${osm.name} (Luxembourg)`;
                afficherResultat(`${osm.name} (Luxembourg)`, calculerTarif(+osm.lat, +osm.lon, estVille, tarifs));
            }
        } catch {
            afficherErreur("Service de localisation indisponible, réessayez dans un instant.");
        }
    }

    function afficherChargement() {
        resultat.hidden = false;
        resultat.className = "resultat chargement";
        resultat.textContent = "Calcul en cours…";
    }

    function afficherErreur(message) {
        resultat.hidden = false;
        resultat.className = "resultat erreur";
        resultat.textContent = message;
    }

    function afficherResultat(lieu, { prix, horsSecteur, outPrice, dDepart, dHablainville, foyer }) {
        const km = d => d.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
        resultat.hidden = false;
        resultat.className = "resultat";
        let prixHTML;
        if (!horsSecteur) {
            prixHTML = `<p class="prix">${prix}&nbsp;\u20ac</p>`;
        } else if (document.body.dataset.mode === "embed") {
            prixHTML = `<p class="prix nous-consulter">Nous consulter</p>`;
        } else {
            prixHTML = `<p class="prix nous-consulter">Hors secteur - ${outPrice}\u20ac</p>`;
        }
        const distHTML = document.body.dataset.mode !== "embed" && !horsSecteur
            ? `<p class="distances">${km(dDepart)} km de ${foyer.nom} \xb7 ${km(dHablainville)} km d'${FOYER_HABLAINVILLE.nom}</p>`
            : "";
        resultat.innerHTML = `<p class="lieu"></p>${prixHTML}${distHTML}`;
        resultat.querySelector(".lieu").textContent = lieu;
    }

    function remplirGrille(tarifs) {
        const tbody = document.querySelector("#grille tbody");
        if (!tbody) return;
        tbody.innerHTML = "";
        let min = 0;
        for (const p of tarifs.paliers) {
            const tr = document.createElement("tr");
            const cond = p.maxHablainville ? ` et \u2264 ${p.maxHablainville} km d'Hablainville` : "";
            tr.innerHTML = `<td>${min}\u2013${p.max} km de ${tarifs.foyer.nom}${cond}</td><td>${p.prix} \u20ac</td>`;
            tbody.appendChild(tr);
            min = p.max;
        }
        tbody.insertAdjacentHTML("beforeend",
            `<tr><td>Luxembourg (ville)</td><td>${tarifs.luxPrice} \u20ac</td></tr>
             <tr><td>Au-del\u00e0</td><td>${tarifs.outPrice} \u20ac</td></tr>`);
    }
}
