/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import ErrorBoundary from "@components/ErrorBoundary";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import SettingsPlugin from "@plugins/_core/settings";
import { Devs } from "@utils/constants";
import { classes } from "@utils/misc";
import definePlugin from "@utils/types";

import Plugins from "~plugins";

const CHANGES = [
    "v1.1.44 — 15 more plugins, compatibility layer for fork imports.",
    "v1.1.43 — 17 plugins, deeper settings, lyrics controls, pnpm vet.",
    "v1.1.42 — lyrics clear sooner when Spotify disconnects.",
    "v1.1.41 — adaptive Spotify watch, faster panel updates.",
    "v1.1.40 — lyrics close when Spotify is closed."
];

function Hub() {
    const memory = (performance as any).memory?.usedJSHeapSize as number | undefined;
    const usedMb = memory == null ? "unavailable" : `${Math.round(memory / 1024 / 1024)} MB`;
    const pluginCount = Object.keys(Plugins).length;

    return (
        <ErrorBoundary noop>
            <Card className="dc-hub-card">
                <Heading tag="h3">Daucord Hub</Heading>
                <Paragraph>Plugins: {pluginCount} · JS heap: {usedMb}</Paragraph>
                <div className="dc-hub-actions">
                    <Button
                        variant="secondary"
                        onClick={() => {
                            Settings.plugins.DaucordPerf.preset = "low";
                        }}
                    >
                        Apply Low RAM
                    </Button>
                    <Button
                        variant="secondary"
                        onClick={() => {
                            Settings.plugins.DaucordPerf.preset = "custom";
                        }}
                    >
                        Restore settings
                    </Button>
                </div>
                <Heading tag="h4" className="dc-hub-changes-title">Recent changes</Heading>
                <div className={classes("dc-hub-changes")}>
                    {CHANGES.map(change => <Paragraph key={change}>{change}</Paragraph>)}
                </div>
            </Card>
        </ErrorBoundary>
    );
}

export default definePlugin({
    name: "DaucordHub",
    description: "A small home panel with Daucord stats, quick performance actions and recent changes",
    tags: ["Utility"],
    authors: [Devs.Daucord],
    enabledByDefault: true,

    start() {
        SettingsPlugin.customEntries.push({
            key: "daucord_hub",
            title: "Daucord Hub",
            panelTitle: "Daucord Hub",
            Component: Hub,
            Icon: () => (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M12 2 2 12h3v8h6v-6h2v6h6v-8h3L12 2Z" />
                </svg>
            )
        });
    },

    stop() {
        const entries = SettingsPlugin.customEntries as any[];
        const index = entries.findIndex(entry => entry.key === "daucord_hub");
        if (index !== -1) entries.splice(index, 1);
    }
});
