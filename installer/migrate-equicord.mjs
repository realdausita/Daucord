#!/usr/bin/env node
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * Daucord settings migration — copies Equicord/Vencord settings to Daucord.
 *
 * The source folder (Equicord/Vencord) is READ ONLY.
 * No file there is deleted, modified or moved.
 *
 * Copied:
 *   settings\settings.json        -> plugin settings (enabled/disabled plugins), themes, QuickCSS setting
 *   settings\quickCss.css         -> QuickCSS
 *   settings\native-settings.json -> native settings
 *   themes\*.css                  -> local theme files
 *
 * Usage:
 *   node migrate-equicord.mjs            -> migrate from Equicord to Daucord
 *   node migrate-equicord.mjs --dry-run  -> show only, write nothing
 *   node migrate-equicord.mjs --from "%APPDATA%\Vencord" --to "%APPDATA%\Daucord"
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "fs";
import { homedir } from "os";
import { join, resolve } from "path";
import { fileURLToPath } from "url";

const APPDATA = process.platform === "win32"
    ? (process.env.APPDATA ?? join(homedir(), "AppData", "Roaming"))
    : process.platform === "darwin"
        ? join(homedir(), "Library", "Application Support")
        : (process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"));

/** Finds the most recently used Equicord/Vencord settings folder. */
export function detectSource() {
    let best;
    let bestTime = -1;

    for (const name of ["Equicord", "Vencord"]) {
        const dir = join(APPDATA, name);
        const file = join(dir, "settings", "settings.json");
        if (!existsSync(file)) continue;

        const time = statSync(file).mtimeMs;
        if (time > bestTime) {
            bestTime = time;
            best = dir;
        }
    }

    return best;
}

function countEnabledPlugins(file) {
    try {
        const settings = JSON.parse(readFileSync(file, "utf8"));
        return Object.values(settings.plugins ?? {}).filter(p => p?.enabled).length;
    } catch {
        return 0;
    }
}

/**
 * Copies settings in one direction. Never writes to the source folder.
 * @returns {boolean} true if at least one file was copied
 */
export function migrateSettings({ from, to, dryRun = false, log = console.log } = {}) {
    const source = from ?? detectSource();
    const target = to ?? join(APPDATA, "Daucord");

    if (!source || !existsSync(source)) {
        log("No Equicord/Vencord settings folder found.");
        return false;
    }

    log("Source : " + source + "  (read only)");
    log("Target : " + target);

    const srcSettings = join(source, "settings");
    const dstSettings = join(target, "settings");
    if (!dryRun) {
        mkdirSync(dstSettings, { recursive: true });
        mkdirSync(join(target, "themes"), { recursive: true });
    }

    const dstJson = join(dstSettings, "settings.json");
    if (existsSync(dstJson)) {
        const stamp = new Date().toISOString().replace(/[:.]/g, "-");
        const backup = join(dstSettings, `settings.json.bak-${stamp}`);
        if (!dryRun) copyFileSync(dstJson, backup);
        log("Existing Daucord settings backed up: " + backup);
    }

    let copied = 0;

    const copyFile = (relPath, label) => {
        const src = join(source, relPath);
        if (!existsSync(src)) {
            log(`  - ${label}: not present in source, skipped`);
            return;
        }

        if (!dryRun) {
            copyFileSync(src, join(target, relPath));
        }

        log(`  + ${label}`);
        copied++;
    };

    const srcJson = join(srcSettings, "settings.json");
    const enabled = existsSync(srcJson) ? countEnabledPlugins(srcJson) : 0;

    copyFile(join("settings", "settings.json"), `plugin settings (${enabled} enabled plugins)`);
    copyFile(join("settings", "quickCss.css"), "QuickCSS");
    copyFile(join("settings", "native-settings.json"), "native settings");

    const themesSrc = join(source, "themes");
    if (existsSync(themesSrc)) {
        const themes = readdirSync(themesSrc).filter(f => f.endsWith(".css"));
        if (!themes.length) log("  - themes: no .css files, skipped");
        for (const f of themes) copyFile(join("themes", f), "theme: " + f);
    } else {
        log("  - themes: no folder, skipped");
    }

    return copied > 0;
}

// ---------- CLI ----------

function isDirectRun() {
    return process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isDirectRun()) {
    const args = process.argv.slice(2);
    const flag = name => {
        const i = args.indexOf(name);
        return i !== -1 && i + 1 < args.length ? args[i + 1] : undefined;
    };

    const dryRun = args.includes("--dry-run");

    console.log("Daucord settings migration");
    console.log("");
    if (dryRun) console.log("Mode   : DRY-RUN (nothing will be written)");
    console.log("");

    const ok = migrateSettings({
        from: flag("--from"),
        to: flag("--to"),
        dryRun
    });

    console.log("");
    if (!ok) {
        console.log("No settings found to migrate. Are Equicord/Vencord installed?");
        process.exit(1);
    }

    if (dryRun) {
        console.log("Dry run complete. Run without --dry-run to actually migrate.");
    } else {
        console.log("Done. The source folder is untouched; nothing was deleted.");
        console.log("Daucord will start with these settings on first launch.");
    }
}
