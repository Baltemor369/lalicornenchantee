#!/usr/bin/env node
"use strict";
// Serveur de test pour lalicornenchantee v3.2.0 — port 8743
// Reproduit la logique CSP du Caddyfile (différenciée embed.html vs reste)
// + pour test uniquement : ajoute http://192.168.1.24:8744 dans frame-ancestors de embed.html

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 8743;
const PUBLIC = path.join(__dirname, "public");

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css":  "text/css; charset=utf-8",
    ".js":   "application/javascript; charset=utf-8",
    ".png":  "image/png",
    ".webmanifest": "application/manifest+json",
    ".ico":  "image/x-icon",
};

const CSP_DEFAULT = [
    "default-src 'self'",
    "connect-src https://api-adresse.data.gouv.fr https://nominatim.openstreetmap.org",
    "img-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self'",
    "frame-ancestors 'none'",
].join("; ");

// embed.html : frame-ancestors prod + 8744 (test uniquement)
const CSP_EMBED = [
    "default-src 'self'",
    "connect-src https://api-adresse.data.gouv.fr https://nominatim.openstreetmap.org",
    "img-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self'",
    "frame-ancestors https://equiselle54.fr https://www.equiselle54.fr http://192.168.1.24:8744",
].join("; ");

const server = http.createServer((req, res) => {
    let urlPath = req.url.split("?")[0];
    if (urlPath === "/") urlPath = "/index.html";

    const filePath = path.join(PUBLIC, urlPath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeType = MIME[ext] || "application/octet-stream";
    const isEmbed = urlPath === "/embed.html";

    if (!filePath.startsWith(PUBLIC)) {
        res.writeHead(403); res.end("Forbidden"); return;
    }

    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404); res.end("Not Found"); return;
        }
        const headers = {
            "Content-Type": mimeType,
            "Content-Security-Policy": isEmbed ? CSP_EMBED : CSP_DEFAULT,
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Cache-Control": "no-cache",
        };
        // Pas de X-Frame-Options sur embed.html
        if (!isEmbed) headers["X-Frame-Options"] = "DENY";
        res.writeHead(200, headers);
        res.end(data);
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log(`Serveur lalicornenchantee test : http://192.168.1.24:${PORT}`);
    console.log(`embed.html : http://192.168.1.24:${PORT}/embed.html`);
});
