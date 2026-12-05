/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { definePluginSettings,PlainSettings, Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { saveFile } from "@utils/web";
import { React } from "@webpack/common";

const settings = definePluginSettings({
    manager: {
        type: OptionType.COMPONENT,
        component: BackupManager
    }
});

function makeBackup() {
    return JSON.stringify({
        version: 1,
        at: new Date().toISOString(),
        settings: PlainSettings
    }, null, 2);
}

function download() {
    saveFile(new File([makeBackup()], "daucord-backup.json", { type: "application/json" }));
}

function applyText(text: string) {
    const data = JSON.parse(text);
    if (data?.version !== 1 || !data.settings || typeof data.settings !== "object" || Array.isArray(data.settings)) throw new Error("Invalid backup");
    Object.assign(Settings, data.settings);
    return Object.keys(data.settings).length;
}

function BackupManager() {
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [status, setStatus] = React.useState("");

    return (
        <Card className="dc-backup">
            <Heading tag="h3">Daucord backup</Heading>
            <Paragraph>Export your settings to a JSON file, or restore them from one.</Paragraph>
            <div className="dc-backup-row">
                <Button variant="secondary" onClick={download}>Export settings</Button>
                <Button variant="secondary" onClick={() => inputRef.current?.click()}>Import settings</Button>
            </div>
            <input
                ref={inputRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={async event => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    try {
                        const count = applyText(await file.text());
                        setStatus(`Restored ${count} settings entries. Reload Discord to apply everything.`);
                    } catch (error) {
                        setStatus(`Import failed: ${(error as Error).message}`);
                    }
                    event.target.value = "";
                }}
            />
            {status && <Paragraph>{status}</Paragraph>}
        </Card>
    );
}

export default definePlugin({
    name: "DaucordBackup",
    description: "Export and restore Daucord settings from a JSON file",
    tags: ["Utility"],
    authors: [Devs.Daucord],
    dependencies: ["CommandsAPI"],
    settings,

    commands: [{
        name: "dcbackup",
        description: "Export Daucord settings to a file",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [{
            name: "action",
            description: "export",
            type: ApplicationCommandOptionType.STRING,
            required: true,
            choices: [{ name: "export", value: "export", label: "Export" }]
        }],
        execute(args, ctx) {
            if (String(findOption(args, "action", "")) !== "export") return;
            download();
            sendBotMessage(ctx.channel.id, { content: "Daucord settings exported." });
        }
    }]
});
