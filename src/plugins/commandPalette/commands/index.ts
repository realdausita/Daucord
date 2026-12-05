/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { registerCommands } from "@plugins/commandPalette/api/registry";

import { loadCustomCommands, registerCustomCommands } from "./custom";
import { daucordThemeCommands } from "./daucordThemes";
import { discordCommands } from "./discordActions";
import { equicordCommands } from "./equicord";
import { navigationCommands } from "./navigation";
import { pluginCommands } from "./pluginManagement";
import { sendDmCommand } from "./sendDm";

export async function registerBuiltinCommands() {
    registerCommands("CommandPalette.builtin", [
        ...navigationCommands,
        ...discordCommands,
        ...pluginCommands,
        ...equicordCommands,
        ...daucordThemeCommands,
        sendDmCommand
    ]);

    await loadCustomCommands();
    registerCustomCommands();
}
