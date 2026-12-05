#!/usr/bin/env node
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * Daucord Installer — lightweight, dependency-free installer for Daucord (a Vencord fork).
 * It patches Discord's resources/app.asar entry point, keeping a backup
 * of the original files so everything can be undone cleanly.
 *
 * It NEVER starts, stops or restarts Discord. Restart Discord yourself
 * after installing/uninstalling to apply the changes.
 *
 * Usage:
 *   node daucord-installer.mjs                 -> interactive menu
 *   node daucord-installer.mjs install         -> install into Discord Stable
 *   node daucord-installer.mjs install --branch all
 *   node daucord-installer.mjs uninstall [--branch all]
 *   node daucord-installer.mjs status [--branch all]
 *   node daucord-installer.mjs verify [--branch all]
 *   node daucord-installer.mjs rollback [--branch all]
 *   node daucord-installer.mjs repair          -> re-write the injector
 *   Flags: --dry-run (show what would happen, change nothing),
 *          --discord-dir <path> (custom Discord base dir),
 *          --force (uninstall even if the injector is not Daucord's),
 *          --no-migrate (do not import Equicord/Vencord settings)
 *
 * On first install it automatically imports the settings, enabled plugins and
 * themes of an existing Equicord/Vencord installation (one-way copy; the
 * source folder is never modified).
 */

import { createHash } from "crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "fs";
import { homedir } from "os";
import { dirname, join, resolve } from "path";
import { createInterface } from "readline";
import { fileURLToPath } from "url";

import { migrateSettings } from "./migrate-equicord.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIST = join(ROOT, "dist");
const SOURCE_PATCHER = join(SOURCE_DIST, "patcher.js");

function dataHome() {
    if (process.platform === "win32") return join(process.env.APPDATA || join(homedir(), "AppData", "Roaming"), "Daucord");
    if (process.platform === "darwin") return join(homedir(), "Library", "Application Support", "Daucord");
    return join(process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"), "Daucord");
}

const DATA_HOME = dataHome();
const DATA_DIST = join(DATA_HOME, "dist");
const PATCHER = join(DATA_DIST, "patcher.js");
const SUMS = join(SOURCE_DIST, "SHA256SUMS.txt");
const PAYLOAD_FILES = ["patcher.js", "preload.js", "renderer.js", "renderer.css", "patcher.js.LEGAL.txt", "renderer.js.LEGAL.txt"];
const MARKER = "Daucord";

const BRANCHES = {
    stable: { name: "Discord Stable", dir: "Discord" },
    ptb: { name: "Discord PTB", dir: "DiscordPTB" },
    canary: { name: "Discord Canary", dir: "DiscordCanary" },
    dev: { name: "Discord Development", dir: "DiscordDevelopment" }
};

const args = process.argv.slice(2);
const command = args.find(a => !a.startsWith("--")) ?? "menu";
const dryRun = args.includes("--dry-run");
const force = args.includes("--force");
const noMigrate = args.includes("--no-migrate");
const branchArg = getFlagValue("--branch") ?? "stable";
const customDir = getFlagValue("--discord-dir");

const DAUCORD_SETTINGS = join(DATA_HOME, "settings", "settings.json");

function getFlagValue(flag) {
    const i = args.indexOf(flag);
    return i !== -1 ? args[i + 1] : undefined;
}

function log(msg) { console.log(msg); }
function ok(msg) { console.log("  [OK] " + msg); }
function warn(msg) { console.log("  [!] " + msg); }
function fail(msg) { console.error("  [ERROR] " + msg); }

function sha256(file) {
    return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function expectedSum() {
    if (!existsSync(SUMS)) return null;
    for (const line of readFileSync(SUMS, "utf8").split(/\r?\n/)) {
        const match = /^([0-9a-f]{64})\s+\*?patcher\.js$/i.exec(line.trim());
        if (match) return match[1].toLowerCase();
    }
    return null;
}

function injectorScript() {
    return `// ${MARKER} injector - https://github.com/Vendicated/Vencord (fork)\nrequire(${JSON.stringify(PATCHER)});\n`;
}

function syncPayload() {
    if (!existsSync(SOURCE_PATCHER)) return false;
    if (dryRun) return true;

    mkdirSync(DATA_DIST, { recursive: true });
    for (const file of PAYLOAD_FILES) {
        const source = join(SOURCE_DIST, file);
        if (existsSync(source)) copyFileSync(source, join(DATA_DIST, file));
    }
    return true;
}

// ---------- discovery ----------

function compareVersions(a, b) {
    const pa = a.slice(4).split(".").map(Number);
    const pb = b.slice(4).split(".").map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] ?? 0) - (pb[i] ?? 0);
        if (d !== 0) return d;
    }
    return 0;
}

function defaultBases(key) {
    if (process.platform === "win32") {
        const localAppData = process.env.LOCALAPPDATA;
        return localAppData ? [join(localAppData, BRANCHES[key].dir)] : [];
    }

    if (process.platform === "darwin") {
        const apps = {
            stable: "Discord.app",
            ptb: "Discord PTB.app",
            canary: "Discord Canary.app",
            dev: "Discord Development.app"
        };
        return [join("/Applications", apps[key], "Contents", "Resources")];
    }

    const configHome = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
    const names = { stable: "discord", ptb: "discordptb", canary: "discordcanary", dev: "discorddevelopment" };
    const flatpakNames = { stable: "com.discordapp.Discord", ptb: "com.discordapp.DiscordPTB", canary: "com.discordapp.DiscordCanary" };

    const bases = [join(configHome, names[key])];
    if (flatpakNames[key]) {
        bases.push(join(homedir(), ".local", "share", "flatpak", "app", flatpakNames[key], "current", "active", "files", "discord"));
    }
    return bases;
}

function findInstalls() {
    const wanted = branchArg === "all" ? Object.keys(BRANCHES) : [branchArg];
    const installs = [];
    const seenResources = new Set();

    const pushInstall = (key, branch, base, version, resources) => {
        // With --discord-dir every branch resolves to the same folder; never report it twice
        const resourceKey = resolve(resources).toLowerCase();
        if (seenResources.has(resourceKey)) return false;
        seenResources.add(resourceKey);
        installs.push({ key, branch: branch.name, base, version, resources });
        return true;
    };

    for (const key of wanted) {
        const branch = BRANCHES[key];
        if (!branch) {
            fail(`Unknown branch: ${key}. Options: stable, ptb, canary, dev, all`);
            process.exit(1);
        }

        const bases = customDir ? [customDir] : defaultBases(key);
        for (const base of bases) {
            if (!existsSync(base)) continue;

            // macOS layout: the Resources folder holds app.asar directly, with no app-* versions.
            if (existsSync(join(base, "app.asar"))) {
                if (pushInstall(key, branch, base, "app.asar", base)) break;
                continue;
            }

            let versions;
            try {
                versions = readdirSync(base).filter(d => d.startsWith("app-") && statSync(join(base, d)).isDirectory());
            } catch { continue; }

            if (!versions.length) continue;
            versions.sort(compareVersions);
            const latest = versions[versions.length - 1];
            const resources = join(base, latest, "resources");
            if (!existsSync(resources)) continue;

            if (pushInstall(key, branch, base, latest, resources)) break;
        }
    }

    return installs;
}

// ---------- state ----------

function inspect(install) {
    const appAsar = join(install.resources, "app.asar");
    const backupAsar = join(install.resources, "_app.asar");
    const state = { appAsar, backupAsar, kind: "vanilla", injector: null, isDaucord: false };

    if (!existsSync(appAsar)) {
        state.kind = "missing";
        return state;
    }

    if (statSync(appAsar).isDirectory()) {
        state.kind = "folder";
        try {
            state.injector = readFileSync(join(appAsar, "index.js"), "utf-8");
        } catch { /* empty folder */ }
    } else {
        state.kind = "file";
        if (existsSync(backupAsar)) state.injector = "(asar archive)";
    }

    const escapedPatcher = JSON.stringify(PATCHER).slice(1, -1);
    state.isDaucord = !!state.injector && (state.injector.includes(escapedPatcher) || state.injector.includes(PATCHER));

    state.isPatched = state.kind === "folder" || (state.kind === "file" && existsSync(backupAsar));
    return state;
}

// ---------- patch / unpatch ----------

function writeInjector(appAsarDir) {
    mkdirSync(appAsarDir, { recursive: true });
    const indexJs = injectorScript();
    const packageJson = JSON.stringify({ name: "discord", main: "index.js" }, null, 2) + "\n";

    if (dryRun) {
        log(`  [dry-run] would write: ${join(appAsarDir, "index.js")}`);
        return;
    }

    writeFileSync(join(appAsarDir, "index.js"), indexJs);
    writeFileSync(join(appAsarDir, "package.json"), packageJson);
}

function install(install, repair = false) {
    log(`\n>> ${install.branch} (${install.version})`);
    const s = inspect(install);

    if (s.kind === "missing") {
        fail("app.asar not found; this installation is not recognised.");
        return false;
    }

    if (s.isDaucord && !repair) {
        ok("Daucord is already installed. Use repair to rewrite the injector.");
        return true;
    }

    if (!syncPayload()) {
        fail("dist/patcher.js not found. Build it first: pnpm build");
        return false;
    }

    const renames = [];
    try {
        if (s.kind === "file" && !existsSync(s.backupAsar)) {
            log("  backing up: app.asar -> _app.asar");
            if (!dryRun) {
                renameSync(s.appAsar, s.backupAsar);
                renames.push([s.appAsar, s.backupAsar]);
            }
        } else if (s.isPatched && !s.isDaucord) {
            const backupName = `app.asar.backup-${Date.now()}`;
            const backupPath = join(install.resources, backupName);
            warn(`Another mod is installed. Backing up its injector: ${backupName}`);
            if (!dryRun) {
                renameSync(s.appAsar, backupPath);
                renames.push([s.appAsar, backupPath]);
            }
            if (!existsSync(s.backupAsar)) {
                fail("_app.asar (original Discord) is missing. Stopping for safety.");
                throw new Error("missing original");
            }
        } else if (s.isDaucord && repair) {
            log("  rewriting the existing Daucord injector");
            if (!dryRun) rmSync(s.appAsar, { recursive: true, force: true });
        }

        writeInjector(s.appAsar);
        ok(repair ? "Daucord repaired." : "Daucord installed.");
        log("  RESTART DISCORD YOURSELF to apply the change.");
        return true;
    } catch (err) {
        fail(err.message);
        if (isBusyError(err)) {
            warn("Files may be locked by Discord. Close Discord and try again.");
        }
        for (const [from, to] of renames.reverse()) {
            try { if (!dryRun && existsSync(to)) renameSync(to, from); } catch { /* best effort */ }
        }
        return false;
    }
}

function autoMigrate() {
    if (noMigrate) {
        log("\n  Settings migration skipped with --no-migrate.");
        return;
    }

    if (dryRun) {
        log("\n  [dry-run] would import Equicord/Vencord settings if present.");
        return;
    }

    if (existsSync(DAUCORD_SETTINGS)) {
        log("\n  Daucord settings already exist; automatic migration skipped.");
        return;
    }

    log("\n  Looking for Equicord/Vencord settings...");
    try {
        const migrated = migrateSettings({ log: msg => log("  " + msg) });
        if (migrated) log("  Settings migrated to Daucord (source folder untouched).");
    } catch (err) {
        warn("Settings migration failed: " + err.message);
    }
}

function uninstall(install) {
    log(`\n>> ${install.branch} (${install.version})`);
    const s = inspect(install);

    if (!s.isPatched) {
        ok("This installation is already clean (no mod).");
        return true;
    }

    if (!s.isDaucord && !force) {
        warn("The installed injector is not Daucord. Use --force to remove it.");
        return false;
    }

    if (!existsSync(s.backupAsar)) {
        fail("_app.asar backup is missing. Manual repair may be needed; stopping.");
        return false;
    }

    const tmp = join(install.resources, `app.asar.tmp-${Date.now()}`);
    try {
        if (!dryRun) {
            renameSync(s.appAsar, tmp);
            renameSync(s.backupAsar, s.appAsar);
            rmSync(tmp, { recursive: true, force: true });
        } else {
            log("  [dry-run] would remove the injector and restore the original app.asar");
        }
        ok("Daucord removed; original Discord restored.");
        log("  RESTART DISCORD YOURSELF to apply the change.");

        const backups = readdirSync(install.resources).filter(f => f.startsWith("app.asar.backup-"));
        if (backups.length) {
            warn(`A backup of the previous mod remains: ${backups.join(", ")}`);
            log("  Run its installer again to restore that mod.");
        }
        return true;
    } catch (err) {
        fail(err.message);
        if (isBusyError(err)) {
            warn("Files may be locked by Discord. Close Discord and try again.");
        }
        return false;
    }
}

function verify(install) {
    log(`\n>> ${install.branch} (${install.version})`);
    let okAll = true;

    if (!existsSync(PATCHER)) {
        fail("dist/patcher.js not found.");
        okAll = false;
    } else {
        const actual = sha256(PATCHER);
        const expected = expectedSum();
        if (expected && actual !== expected) {
            fail(`patcher.js SHA-256 mismatch: ${actual} != ${expected}`);
            okAll = false;
        } else {
            ok(`patcher.js SHA-256 ${actual}${expected ? " (matches SHA256SUMS.txt)" : " (no local checksum file)"}`);
        }
    }

    const s = inspect(install);
    if (s.kind === "missing") {
        fail("app.asar not found; this installation is not recognised.");
        return false;
    }

    if (s.isDaucord && s.kind === "folder") {
        const expected = injectorScript();
        if (s.injector?.trim() !== expected.trim()) {
            fail("Injector content does not match Daucord's loader. Run repair.");
            okAll = false;
        } else {
            ok("Injector matches Daucord's loader.");
        }
    } else {
        fail("Daucord injector not found on this installation.");
        okAll = false;
    }

    if (!existsSync(s.backupAsar)) {
        fail("_app.asar backup is missing; rollback is not available.");
        okAll = false;
    } else {
        ok("_app.asar backup is present.");
    }

    return okAll;
}

function rollback(install) {
    log(`\n>> ${install.branch} (${install.version})`);
    const s = inspect(install);
    if (!s.isPatched) {
        ok("Nothing to roll back; no mod is installed.");
        return true;
    }

    const backups = readdirSync(install.resources)
        .filter(f => /^app\.asar\.backup-\d+$/.test(f))
        .sort()
        .reverse();
    const target = backups.length ? join(install.resources, backups[0]) : s.backupAsar;
    if (!existsSync(target)) {
        fail("No previous injector or original app.asar backup was found.");
        return false;
    }

    const tmp = join(install.resources, `app.asar.tmp-${Date.now()}`);
    try {
        if (!dryRun) {
            renameSync(s.appAsar, tmp);
            renameSync(target, s.appAsar);
            rmSync(tmp, { recursive: true, force: true });
        } else {
            log(`  [dry-run] would restore ${backups.length ? backups[0] : "_app.asar"}`);
        }
        ok(`Rolled back to ${backups.length ? backups[0] : "original Discord"}.`);
        log("  RESTART DISCORD YOURSELF to apply the change.");
        return true;
    } catch (err) {
        fail(err.message);
        if (isBusyError(err)) {
            warn("Files may be locked by Discord. Close Discord and try again.");
        }
        return false;
    }
}

function status(install) {
    const s = inspect(install);
    let label;
    if (s.kind === "missing") label = "not recognised (no app.asar)";
    else if (s.isDaucord) label = "DAUCORD INSTALLED";
    else if (s.isPatched) label = "another mod installed" + (s.injector && s.kind === "folder" ? ` (${s.injector.trim().split("\n").pop()})` : "");
    else label = "clean (no mod)";

    log(`  ${install.branch.padEnd(22)} ${install.version.padEnd(14)} ${label}`);
}

function isBusyError(err) {
    return ["EBUSY", "EPERM", "EACCES"].includes(err?.code);
}

// ---------- interactive menu ----------

async function menu() {
    log("");
    log("  ╔══════════════════════════════════════╗");
    log("  ║           DAUCORD INSTALLER          ║");
    log("  ╚══════════════════════════════════════╝");
    log("");

    const installs = findInstalls();
    if (!installs.length) {
        fail("No Discord installation found.");
        process.exit(1);
    }

    log("  Found installations:");
    for (const i of installs) status(i);
    log("");
    log("  1) Install Daucord (Discord Stable)");
    log("  2) Install Daucord (all detected branches)");
    log("  3) Show status");
    log("  4) Uninstall Daucord");
    log("  5) Repair (rewrite injector)");
    log("  6) Verify checksum and injector");
    log("  7) Roll back to the previous injector");
    log("  8) Exit");
    log("");
    log("  Note: this installer never closes or restarts Discord.");
    log("  Restart Discord yourself after installing or removing.");
    log("");

    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await new Promise(r => rl.question("  Choice (1-8): ", r));
    rl.close();

    const target = answer.trim() === "2" ? installs : installs.filter(i => i.key === "stable");
    const list = target.length ? target : installs;

    switch (answer.trim()) {
        case "1": case "2": {
            let any = false;
            for (const i of list) any = install(i) || any;
            if (any) autoMigrate();
            break;
        }
        case "3":
            for (const i of installs) status(i);
            break;
        case "4":
            for (const i of list) uninstall(i);
            break;
        case "5": {
            let any = false;
            for (const i of list) any = install(i, true) || any;
            if (any) autoMigrate();
            break;
        }
        case "6":
            for (const i of installs) verify(i);
            break;
        case "7":
            for (const i of list) rollback(i);
            break;
        default:
            log("  Exiting.");
    }
}

// ---------- main ----------

if (command === "menu") {
    await menu();
} else {
    const installs = findInstalls();
    if (!installs.length) {
        fail("No Discord installation found." + (customDir ? "" : " Try --discord-dir."));
        process.exit(1);
    }

    let success = true;
    let installedAny = false;
    for (const i of installs) {
        switch (command) {
            case "install":
                if (install(i)) installedAny = true;
                else success = false;
                break;
            case "repair":
                if (install(i, true)) installedAny = true;
                else success = false;
                break;
            case "uninstall": success = uninstall(i) && success; break;
            case "verify": success = verify(i) && success; break;
            case "rollback": success = rollback(i) && success; break;
            case "status": status(i); break;
            default:
                fail(`Unknown command: ${command}`);
                process.exit(1);
        }
    }

    if (installedAny && (command === "install" || command === "repair")) autoMigrate();
    process.exit(success ? 0 : 1);
}
