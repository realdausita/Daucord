/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { Settings } from "@api/Settings";
import { DaucordThemeList } from "@plugins/daucordThemes/themes";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "DaucordCommands",
    description: "Quick Daucord commands: performance presets, themes and a short status summary",
    tags: ["Utility", "Commands"],
    authors: [Devs.Daucord],
    dependencies: ["CommandsAPI", "DaucordPerf", "DaucordThemes"],

    commands: [
        {
            name: "dcstatus",
            description: "Show Daucord plugin count and memory use",
            inputType: ApplicationCommandInputType.BUILT_IN,
            execute(_args, ctx) {
                const memory = (performance as any).memory?.usedJSHeapSize as number | undefined;
                const used = memory == null ? "unavailable" : `${Math.round(memory / 1024 / 1024)} MB`;
                sendBotMessage(ctx.channel.id, { content: `Daucord · JS heap: ${used}` });
            }
        },
        {
            name: "dcperf",
            description: "Switch the DaucordPerf preset",
            inputType: ApplicationCommandInputType.BUILT_IN,
            options: [{
                name: "preset",
                description: "low or custom",
                type: ApplicationCommandOptionType.STRING,
                required: true,
                choices: [
                    { name: "low", value: "low", label: "Low RAM" },
                    { name: "custom", value: "custom", label: "Custom" }
                ]
            }],
            execute(args, ctx) {
                const preset = String(findOption(args, "preset", "custom"));
                Settings.plugins.DaucordPerf.preset = preset;
                sendBotMessage(ctx.channel.id, { content: `DaucordPerf preset: ${preset}` });
            }
        },
        {
            name: "dctheme",
            description: "Switch a built-in Daucord theme",
            inputType: ApplicationCommandInputType.BUILT_IN,
            options: [{
                name: "theme",
                description: "Theme id",
                type: ApplicationCommandOptionType.STRING,
                required: true,
                choices: Object.entries(DaucordThemeList).map(([id, theme]) => ({ name: id, value: id, label: theme.label }))
            }],
            execute(args, ctx) {
                const theme = String(findOption(args, "theme", "midnight"));
                if (!DaucordThemeList[theme]) {
                    sendBotMessage(ctx.channel.id, { content: "Unknown theme." });
                    return;
                }
                Settings.plugins.DaucordThemes.theme = theme;
                sendBotMessage(ctx.channel.id, { content: `Theme: ${DaucordThemeList[theme].label}` });
            }
        }
    ]
});
