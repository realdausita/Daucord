/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { Card } from "@components/Card";
import ErrorBoundary from "@components/ErrorBoundary";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import SettingsPlugin from "@plugins/_core/settings";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

const CHANGES = [
    "v1.1.45: 3 new plugins, 5 new themes, auto Low RAM, settings backup, installer self-test.",
    "v1.1.44: last 15 fork plugins ported with a compatibility layer.",
    "v1.1.43: 17 plugins, edit diffs, hidden-channel modes, lyrics controls, pnpm vet.",
    "v1.1.42: lyrics clear when Spotify disconnects.",
    "v1.1.41: faster Spotify state tracking."
];

function Changelog() {
    return (
        <ErrorBoundary noop>
            <Card className="dc-changelog">
                <Heading tag="h3">Daucord changelog</Heading>
                {CHANGES.map(change => <Paragraph key={change}>{change}</Paragraph>)}
            </Card>
        </ErrorBoundary>
    );
}

export default definePlugin({
    name: "DaucordChangelog",
    description: "Shows recent Daucord changes in settings",
    tags: ["Utility"],
    authors: [Devs.Daucord],
    enabledByDefault: true,

    start() {
        SettingsPlugin.customEntries.push({
            key: "daucord_changelog",
            title: "Daucord Changelog",
            panelTitle: "Daucord Changelog",
            Component: Changelog,
            Icon: () => (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M6 2h9l5 5v15H6V2Zm9 2v4h4V4h-4ZM8 12h9v2H8v-2Zm0 4h9v2H8v-2Z" />
                </svg>
            )
        });
    },

    stop() {
        const entries = SettingsPlugin.customEntries as any[];
        const index = entries.findIndex(entry => entry.key === "daucord_changelog");
        if (index !== -1) entries.splice(index, 1);
    }
});
