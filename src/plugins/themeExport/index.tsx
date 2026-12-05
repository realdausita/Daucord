/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings, Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Paragraph } from "@components/Paragraph";
import { DaucordThemeList } from "@plugins/daucordThemes/themes";
import { getThemeCss } from "@plugins/themeStudio";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { saveFile } from "@utils/web";

function buildCss() {
    const id = Settings.plugins.DaucordThemes?.theme as string | undefined;
    const theme = id ? DaucordThemeList[id] : undefined;
    const lines: string[] = ["/* Daucord theme export */", ""];

    if (theme) {
        lines.push(".theme-dark, .theme-light {");
        lines.push(`    --dc-neutral-hue: ${theme.hue};`);
        lines.push(`    --dc-neutral-saturation: ${theme.saturation}%;`);
        lines.push(`    --dc-accent-hue: ${theme.accentHue};`);
        lines.push(`    --dc-accent-saturation: ${theme.accentSaturation}%;`);
        lines.push("}");
        lines.push("");
    }

    const design = Settings.plugins.ThemeStudio?.design;
    if (design) lines.push(getThemeCss(design));

    return lines.join("\n");
}

function ExportPanel() {
    return (
        <Card className="dc-theme-export">
            <Paragraph>Export the active Daucord theme and Theme Studio design as a CSS file for QuickCSS.</Paragraph>
            <Button variant="secondary" onClick={() => {
                saveFile(new File([buildCss()], "daucord-theme.css", { type: "text/css" }));
            }}>Export CSS</Button>
        </Card>
    );
}

const settings = definePluginSettings({
    export: {
        type: OptionType.COMPONENT,
        component: ExportPanel
    }
});

export default definePlugin({
    name: "DaucordThemeExport",
    description: "Export the active Daucord theme and Theme Studio design as CSS",
    tags: ["Appearance", "Utility"],
    authors: [Devs.Daucord],
    dependencies: ["DaucordThemes", "ThemeStudio"],
    settings
});
