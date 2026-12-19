/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Checks plugin patch "find" anchors against the current Discord web bundle.
// Static approximation: string finds must appear verbatim in the bundle, regex finds
// must match somewhere in it. Intl-hash finds (#{intl::...}) are skipped because the
// build replaces them with hashed strings. Usage: node scripts/checkPatchMatches.mjs [--strict]

import { mkdirSync,readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const strict = process.argv.includes("--strict");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
const LANDING_URLS = ["https://discord.com/channels/@me", "https://discord.com/login", "https://discord.com/app"];

async function fetchText(url, timeoutMs = 30000) {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
    return await res.text();
}

async function getBundle() {
    let html = "";
    let lastErr;
    for (const url of LANDING_URLS) {
        try { html = await fetchText(url); break; } catch (e) { lastErr = e; }
    }
    if (!html) throw lastErr ?? new Error("could not fetch Discord landing page");

    const urls = new Set();
    for (const m of html.matchAll(/(?:https:\/\/cdn\.discordapp\.com)?\/assets\/[A-Za-z0-9._-]+\.js/g)) {
        const u = m[0].startsWith("http") ? m[0] : `https://discord.com${m[0]}`;
        urls.add(u);
    }
    if (!urls.size) throw new Error("no asset urls found on the landing page");

    const list = [...urls];
    const parts = new Array(list.length);
    let next = 0;
    async function worker() {
        while (next < list.length) {
            const i = next++;
            try { parts[i] = await fetchText(list[i], 60000); }
            catch { parts[i] = ""; }
        }
    }
    await Promise.all(Array.from({ length: 6 }, worker));
    return { text: parts.join("\n"), count: list.length };
}

function* walk(dir) {
    for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) yield* walk(p);
        else if (p.endsWith(".ts") || p.endsWith(".tsx")) yield p;
    }
}

const FIND_RE = /find:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\/(?:\\.|[^/\\\n])+\/[a-z]*)/g;

function unescapeString(raw) {
    const quote = raw[0];
    const inner = raw.slice(1, -1);
    if (quote === '"') {
        try { return JSON.parse(raw); } catch { /* fall through */ }
    }
    return inner.replace(/\\(.)/g, (_, c) => c === "n" ? "\n" : c === "t" ? "\t" : c === "r" ? "\r" : c);
}

function classify(raw) {
    if (raw.startsWith("/")) {
        const lastSlash = raw.lastIndexOf("/");
        const body = raw.slice(1, lastSlash);
        const flags = raw.slice(lastSlash + 1).replace(/g/g, "");
        try {
            return { kind: "regex", regex: new RegExp(body, flags), shown: raw };
        } catch {
            return { kind: "invalid", shown: raw };
        }
    }
    const value = unescapeString(raw);
    if (value.includes("#{intl::")) return { kind: "intl", shown: value };
    if (value.includes("${")) return { kind: "template", shown: value };
    return { kind: "string", value, shown: value };
}

function pluginOf(file) {
    const rel = relative("src/plugins", file);
    return rel.split(/[\\/]/)[0];
}

async function main() {
    console.log("Fetching Discord web bundle...");
    const { text: bundle, count } = await getBundle();
    console.log(`Bundle: ${count} assets, ${(bundle.length / 1024 / 1024).toFixed(1)} MB`);

    const perPlugin = new Map();
    let total = 0, checked = 0, skippedIntl = 0, skippedOther = 0;

    for (const file of walk("src/plugins")) {
        const source = readFileSync(file, "utf8");
        const plugin = pluginOf(file);
        for (const m of source.matchAll(FIND_RE)) {
            total++;
            const item = classify(m[1]);
            if (item.kind === "intl") { skippedIntl++; continue; }
            if (item.kind === "template" || item.kind === "invalid") { skippedOther++; continue; }
            checked++;
            const found = item.kind === "string" ? bundle.includes(item.value) : item.regex.test(bundle);
            if (!found) {
                if (!perPlugin.has(plugin)) perPlugin.set(plugin, []);
                perPlugin.get(plugin).push(item.shown);
            }
        }
    }

    const missingTotal = [...perPlugin.values()].reduce((n, arr) => n + arr.length, 0);
    const lines = [];
    lines.push("## Patch match check");
    lines.push("");
    lines.push(`- Bundle assets: ${count}`);
    lines.push(`- Patch finds seen: ${total} (checked ${checked}, skipped intl ${skippedIntl}, skipped other ${skippedOther})`);
    lines.push(`- Missing finds: ${missingTotal} across ${perPlugin.size} plugins`);
    lines.push("");
    if (missingTotal) {
        lines.push("| Plugin | Missing finds |");
        lines.push("| --- | --- |");
        for (const [plugin, finds] of [...perPlugin.entries()].sort((a, b) => b[1].length - a[1].length)) {
            const sample = finds[0].length > 90 ? finds[0].slice(0, 90) + "..." : finds[0];
            lines.push(`| ${plugin} (${finds.length}) | \`${sample.replace(/\|/g, "\\|")}\` |`);
        }
    }
    const summary = lines.join("\n");
    console.log("\n" + summary);

    mkdirSync("dist", { recursive: true });
    writeFileSync("dist/patch-match-report.json", JSON.stringify({
        generatedAt: new Date().toISOString(),
        bundleAssets: count,
        total, checked, skippedIntl, skippedOther, missingTotal,
        perPlugin: Object.fromEntries(perPlugin)
    }, null, 2));

    if (strict && missingTotal > 0) process.exit(1);
}

main().catch(err => {
    console.error("checkPatchMatches failed:", err?.message ?? err);
    process.exit(2);
});
