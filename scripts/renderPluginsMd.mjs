/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { readFileSync, writeFileSync } from "fs";

const input = process.argv[2] ?? "dist/plugins.json";
const output = process.argv[3] ?? "PLUGINS.md";

const plugins = JSON.parse(readFileSync(input, "utf8"));
plugins.sort((a, b) => a.name.localeCompare(b.name));

const cell = value => String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ").trim();

const lines = [
    "# Daucord plugins",
    "",
    `All ${plugins.length} bundled plugins. Generated from the plugin sources; regenerate with \`pnpm generatePluginJson dist/plugins.json dist/plugin-readmes.json\` followed by \`node scripts/renderPluginsMd.mjs\` before a release.`,
    "",
    "| Plugin | Description | Default | Authors |",
    "| --- | --- | --- | --- |"
];

for (const plugin of plugins) {
    const authors = (plugin.authors ?? []).map(author => author.name).join(", ");
    const byDefault = plugin.enabledByDefault ? "**on**" : plugin.required ? "required" : "";
    lines.push(`| ${cell(plugin.name)} | ${cell(plugin.description)} | ${byDefault} | ${cell(authors)} |`);
}

lines.push("");
writeFileSync(output, lines.join("\n"), "utf8");
console.log(`Wrote ${plugins.length} plugins to ${output}`);
