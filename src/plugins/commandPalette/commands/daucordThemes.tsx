/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import type { PaletteCommand } from "@plugins/commandPalette/api/types";
import { MoonIcon } from "@plugins/commandPalette/ui/icons";
import { DaucordThemeList } from "@plugins/daucordThemes/themes";

const SECTION = "Daucord";

export const daucordThemeCommands: PaletteCommand[] = [{
    id: "daucord.setTheme",
    title: "Switch Daucord Theme",
    subtitle: "Search built-in Daucord themes",
    section: SECTION,
    keywords: ["daucord", "theme", "color", "appearance"],
    icon: MoonIcon,
    page: () => ({
        title: "Switch Daucord Theme",
        icon: MoonIcon,
        spec: {
            type: "list",
            placeholder: "Search themes...",
            items: query => Object.entries(DaucordThemeList)
                .filter(([id, theme]) => !query || `${id} ${theme.label}`.toLowerCase().includes(query.toLowerCase()))
                .map(([id, theme]) => ({
                    id,
                    label: theme.label,
                    sublabel: Settings.plugins.DaucordThemes?.theme === id ? "Current" : id,
                    icon: MoonIcon,
                    actions: [{
                        id: "set",
                        label: `Use ${theme.label}`,
                        run() {
                            Settings.plugins.DaucordThemes.theme = id;
                        }
                    }]
                }))
        }
    })
}];
