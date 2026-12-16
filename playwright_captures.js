#!/usr/bin/env node
"use strict";
// Captures Playwright réelles pour v3.2.0

const { chromium } = require("playwright");
const path = require("path");
const BASE = "http://192.168.1.24:8743";

async function capture(browser, name, url, viewport, darkMode, action) {
    const context = await browser.newContext({
        viewport,
        colorScheme: darkMode ? "dark" : "light",
    });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15000 });
    await page.waitForTimeout(800);
    if (action) await action(page);
    const p = path.join(__dirname, name);
    await page.screenshot({ path: p });
    console.log("Capture:", p);
    await context.close();
}

(async () => {
    const browser = await chromium.launch({ headless: true });

    // 1. Page principale - avant bascule (?date=2026-12-20), Metz, 1280px
    await capture(browser, "tests/cap_01_avant_bascule_1280.png",
        `${BASE}/?date=2026-12-20`, { width: 1280, height: 800 }, false,
        async (page) => {
            await page.fill("#ville", "Metz");
            await page.waitForTimeout(1500);
            const li = page.locator("#suggestions li").first();
            if (await li.isVisible()) await li.click();
            await page.waitForTimeout(800);
        }
    );

    // 2. Page principale - après bascule (?date=2027-01-01), Metz, 1280px
    await capture(browser, "tests/cap_02_apres_bascule_1280.png",
        `${BASE}/?date=2027-01-01`, { width: 1280, height: 800 }, false,
        async (page) => {
            await page.fill("#ville", "Metz");
            await page.waitForTimeout(1500);
            const li = page.locator("#suggestions li").first();
            if (await li.isVisible()) await li.click();
            await page.waitForTimeout(800);
        }
    );

    // 3. Page principale - avant bascule, Metz, 375px
    await capture(browser, "tests/cap_03_avant_bascule_375.png",
        `${BASE}/?date=2026-12-20`, { width: 375, height: 812 }, false,
        async (page) => {
            await page.fill("#ville", "Metz");
            await page.waitForTimeout(1500);
            const li = page.locator("#suggestions li").first();
            if (await li.isVisible()) await li.click();
            await page.waitForTimeout(800);
        }
    );

    // 4. Mode sombre forcé - page principale
    await capture(browser, "tests/cap_04_mode_sombre.png",
        `${BASE}/?date=2026-12-20`, { width: 1280, height: 800 }, true,
        async (page) => {
            await page.fill("#ville", "Metz");
            await page.waitForTimeout(1500);
            const li = page.locator("#suggestions li").first();
            if (await li.isVisible()) await li.click();
            await page.waitForTimeout(800);
        }
    );

    // 5. Démo 8744 - Metz saisi, suggestions ouvertes
    await capture(browser, "tests/cap_05_demo8744_suggestions.png",
        "http://192.168.1.24:8744/", { width: 1280, height: 800 }, false,
        async (page) => {
            // L'iframe charge l'embed depuis 8743
            const iframe = page.frameLocator("iframe");
            await page.waitForTimeout(1500);
            const input = iframe.locator("#ville");
            await input.fill("Metz");
            await page.waitForTimeout(1500);
            // Capture suggestions ouvertes
        }
    );

    // 6. Démo 8744 - résultat Metz
    await capture(browser, "tests/cap_06_demo8744_resultat.png",
        "http://192.168.1.24:8744/", { width: 1280, height: 800 }, false,
        async (page) => {
            const iframe = page.frameLocator("iframe");
            await page.waitForTimeout(1500);
            const input = iframe.locator("#ville");
            await input.fill("Metz");
            await page.waitForTimeout(1500);
            const li = iframe.locator("#suggestions li").first();
            if (await li.isVisible()) await li.click();
            await page.waitForTimeout(1000);
        }
    );

    // 7. Démo 8744, 375px
    await capture(browser, "tests/cap_07_demo8744_375.png",
        "http://192.168.1.24:8744/", { width: 375, height: 812 }, false,
        async (page) => {
            const iframe = page.frameLocator("iframe");
            await page.waitForTimeout(1500);
            const input = iframe.locator("#ville");
            await input.fill("Metz");
            await page.waitForTimeout(1500);
            const li = iframe.locator("#suggestions li").first();
            if (await li.isVisible()) await li.click();
            await page.waitForTimeout(1000);
        }
    );

    await browser.close();
    console.log("=== Captures terminées ===");
})().catch(e => { console.error(e); process.exit(1); });
