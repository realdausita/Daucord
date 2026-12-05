/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings, PlainSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { useState } from "@webpack/common";

const Native = VencordNative.pluginHelpers.AutoBackup as PluginNative<typeof import("./native")>;

let timer = 0;

function createBackup() {
    if (!Native) return "Unavailable on web";

    const json = JSON.stringify({
        version: 1,
        at: new Date().toISOString(),
        settings: PlainSettings
    }, null, 2);
    return Native.writeBackup(json, settings.store.keep);
}

function schedule() {
    if (timer) {
        window.clearInterval(timer);
        timer = 0;
    }
    if (settings.store.enabled) {
        timer = window.setInterval(() => {
            void Promise.resolve(createBackup()).catch(() => { });
        }, settings.store.intervalMinutes * 60_000);
    }
}

function BackupPanel() {
    const [status, setStatus] = useState("");

    return (
        <Card className="dc-auto-backup">
            <Paragraph>Saved to %APPDATA%\Daucord\backups as JSON. No network access.</Paragraph>
            <Button variant="secondary" onClick={async () => {
                try {
                    setStatus(`Saved: ${await createBackup()}`);
                } catch (error) {
                    setStatus(`Failed: ${(error as Error).message}`);
                }
            }}>Back up now</Button>
            {status && <Paragraph>{status}</Paragraph>}
        </Card>
    );
}

const settings = definePluginSettings({
    enabled: {
        type: OptionType.BOOLEAN,
        description: "Create a local settings backup on an interval",
        default: false,
        onChange: schedule
    },
    intervalMinutes: {
        type: OptionType.SLIDER,
        description: "Minutes between automatic backups",
        markers: [60, 360, 720, 1440],
        min: 30,
        max: 2880,
        default: 360,
        stickToMarkers: false,
        onChange: schedule
    },
    keep: {
        type: OptionType.SLIDER,
        description: "How many backup files to keep",
        markers: [2, 5, 10, 20],
        min: 1,
        max: 30,
        default: 5,
        stickToMarkers: false
    },
    backup: {
        type: OptionType.COMPONENT,
        component: BackupPanel
    }
});

export default definePlugin({
    name: "AutoBackup",
    description: "Create local JSON backups of Daucord settings on an interval",
    tags: ["Utility"],
    authors: [Devs.Daucord],

    start: schedule,

    stop() {
        if (timer) window.clearInterval(timer);
        timer = 0;
    }
});
