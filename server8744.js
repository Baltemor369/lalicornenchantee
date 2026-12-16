#!/usr/bin/env node
"use strict";
// Serveur démo "faux site Mylène" — port 8744
// Sert une page avec l'iframe embed.html intégrée (simule one.com/equiselle54.fr)

const http = require("http");
const PORT = 8744;
const EMBED_SRC = "http://192.168.1.24:8743/embed.html";
const IFRAME_HEIGHT = 520;

const HTML = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Equiselle54 — Tarif déplacement (démo iframe)</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 700px; margin: 40px auto; padding: 0 20px; color: #333; }
    h1 { color: #8a4fd8; }
    p { line-height: 1.6; }
    .iframe-wrapper { margin-top: 24px; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
    iframe { display: block; border: none; width: 100%; }
  </style>
</head>
<body>
  <h1>Equiselle — Sellerie &amp; Maréchalerie</h1>
  <p>
    Bienvenue sur le site d'Equiselle, votre sellière professionnelle en Lorraine.
    Utilisez le calculateur ci-dessous pour estimer le tarif de déplacement selon votre commune.
  </p>
  <div class="iframe-wrapper">
    <iframe
      src="${EMBED_SRC}"
      width="100%"
      height="${IFRAME_HEIGHT}"
      title="Calculateur de tarif de déplacement Equiselle"
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
    ></iframe>
  </div>
  <p style="font-size:13px;color:#999;margin-top:12px;">
    Cette démo simule l'intégration iframe dans www.equiselle54.fr — Page servie sur http://192.168.1.24:8744
  </p>
</body>
</html>`;

http.createServer((req, res) => {
    res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache",
    });
    res.end(HTML);
}).listen(PORT, "0.0.0.0", () => {
    console.log(`Serveur démo Mylène : http://192.168.1.24:${PORT}`);
});
