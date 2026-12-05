/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings, PlainSettings, Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { TextInput, useState } from "@webpack/common";

interface Profile {
    name: string;
    at: string;
    settings: Record<string, unknown>;
}

function snapshot(name: string): Profile {
    return { name, at: new Date().toISOString(), settings: JSON.parse(JSON.stringify(PlainSettings)) };
}

function applyProfile(profile: Profile) {
    const currentProfiles = Settings.plugins.DaucordProfiles?.profiles;
    Object.assign(Settings, profile.settings);
    if (currentProfiles) Settings.plugins.DaucordProfiles.profiles = currentProfiles;
}

function ProfilesPanel() {
    const [name, setName] = useState("");
    const { profiles } = settings.store;

    return (
        <Card className="dc-profiles">
            <Heading tag="h3">Daucord profiles</Heading>
            <Paragraph>Save and restore full local snapshots: plugins, themes, keybinds, QuickCSS, performance and Daucord settings. No network.</Paragraph>
            <div style={{ display: "flex", gap: 8 }}>
                <TextInput placeholder="Profile name" value={name} onChange={setName} />
                <Button disabled={!name.trim()} onClick={() => {
                    settings.store.profiles = [...profiles.filter(profile => profile.name !== name.trim()), snapshot(name.trim())];
                    setName("");
                }}>Save snapshot</Button>
            </div>
            {profiles.map(profile => (
                <div key={profile.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: 6 }}>
                    <span>{profile.name} · {new Date(profile.at).toLocaleString()}</span>
                    <span style={{ display: "flex", gap: 6 }}>
                        <Button variant="secondary" onClick={() => applyProfile(profile)}>Restore</Button>
                        <Button variant="secondary" onClick={() => { settings.store.profiles = profiles.filter(item => item.name !== profile.name); }}>Delete</Button>
                    </span>
                </div>
            ))}
            {profiles.length === 0 && <Paragraph>No saved profiles.</Paragraph>}
        </Card>
    );
}

const settings = definePluginSettings({
    profiles: { type: OptionType.CUSTOM, default: [] as Profile[] },
    panel: { type: OptionType.COMPONENT, component: ProfilesPanel }
});

export default definePlugin({
    name: "DaucordProfiles",
    description: "Save and restore full local Daucord profile snapshots",
    tags: ["Utility"],
    authors: [Devs.Daucord],
    enabledByDefault: false,
    settings
});
