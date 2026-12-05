/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";

const root = join(process.cwd(), "src", "plugins");
const names = new Map();

function isPluginFile(name) {
    return name !== "index.ts" && !name.startsWith("_") && !name.startsWith(".");
}

function add(path) {
    const source = readFileSync(path, "utf8");
    const match = /definePlugin\(\{[\s\S]{0,6000}?\bname:\s*["']([^"']+)["']/.exec(source);
    if (!match) return;

    const existing = names.get(match[1]) ?? [];
    existing.push(path.slice(root.length + 1).replaceAll("\\", "/"));
    names.set(match[1], existing);
}

for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const file of ["index.ts", "index.tsx"]) {
        const path = join(root, entry.name, file);
        if (existsSync(path)) add(path);
    }
}

const core = join(root, "_core");
for (const entry of readdirSync(core, { withFileTypes: true })) {
    if (entry.isDirectory() || !isPluginFile(entry.name)) continue;
    add(join(core, entry.name));
}

const duplicates = [...names].filter(([, paths]) => paths.length > 1);
if (duplicates.length) {
    for (const [name, paths] of duplicates) {
        console.error(`duplicate plugin name ${name}: ${paths.join(", ")}`);
    }
    process.exit(1);
}

console.log(`plugin names: ${names.size}, duplicates: 0`);
