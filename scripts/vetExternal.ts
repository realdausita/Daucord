/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const manifest = args.includes("--manifest");
const target = args.find(a => !a.startsWith("--")) ?? join(process.cwd(), "src", "plugins");

const BAD: [RegExp, string][] = [
    [/child_process/, "child process"],
    [/execSync\s*\(|spawnSync\s*\(/, "process execution"],
    [/\beval\s*\(|new\s+Function\s*\(/, "dynamic code"],
    [/\batob\s*\(|Buffer\.from\([^)]*base64/, "base64 decoding"],
    [/https?:\/\/(?!\$\{|discord|cdn\.discordapp|raw\.githubusercontent|github\.com|api\.github|www\.w3\.org|support\.discord|www\.gnu\.org)/i, "external URL"],
    [/fs\.writeFile|writeFileSync|createWriteStream|appendFileSync/, "filesystem write"],
    [/process\.env\.[A-Z_]*(TOKEN|KEY|SECRET|PASSWORD|COOKIE)/i, "credential access"],
    [/selfbot/i, "selfbot"],
    [/WebAssembly|@ffmpeg|@huggingface|transformers/i, "WASM or model runtime"],
    [/\.node['"]/, "native module"],
    [/puppeteer|playwright/i, "browser automation"],
    [/webhook/i, "webhook"]
];

function* files(dir: string): Generator<string> {
    if (!statSync(dir).isDirectory()) {
        if (/\.(ts|tsx|css)$/.test(dir)) yield dir;
        return;
    }
    for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) yield* files(path);
        else if (/\.(ts|tsx|css)$/.test(entry)) yield path;
    }
}

const names = new Map<string, string>();
const imports = new Map<string, string[]>();
const findings: string[] = [];

for (const file of files(target)) {
    const source = readFileSync(file, "utf8");
    const rel = relative(process.cwd(), file).replace(/\\/g, "/");

    const name = /name:\s*["']([^"']+)["']/.exec(source)?.[1];
    if (name) {
        const seen = names.get(name);
        if (seen && seen !== rel) findings.push(`duplicate plugin name ${name}: ${seen}, ${rel}`);
        else names.set(name, rel);
    }

    if (name && !imports.has(name)) {
        imports.set(name, [...new Set([...source.matchAll(/from\s+["']([^"']+)["']/g)].map(match => match[1]))].sort());
    }

    source.split("\n").forEach((line, i) => {
        for (const [pattern, label] of BAD) {
            if (pattern.test(line)) findings.push(`${rel}:${i + 1} flagged ${label}`);
        }
    });
}

if (manifest) {
    console.log(JSON.stringify(Object.fromEntries(imports), null, 2));
}

if (findings.length) {
    console.error(`vet: ${findings.length} finding(s)`);
    for (const finding of findings) console.error("  " + finding);
    if (strict) process.exit(1);
} else {
    console.log(`vet: clean (${names.size} plugins scanned)`);
}
