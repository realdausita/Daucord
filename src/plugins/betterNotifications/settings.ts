/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { DataStore } from "@api/index";
import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";

import { SoundSettings } from "./components/SoundSettings";

const KEY = "BetterNotifications_soundEntries";

export interface SoundEntry {
    id: string;
    type: "user" | "guild";
    userId: string;
    displayName?: string;
    userLabel?: string;
    guildId: string;
    guildName?: string;
    soundUrl: string;
    filename?: string;
    volume: number;
}

export interface SoundData {
    soundUrl: string;
    volume: number;
}

export const settings = definePluginSettings({
    soundSettings: {
        type: OptionType.COMPONENT,
        default: [],
        component: SoundSettings
    },
    preventOverlap: {
        type: OptionType.BOOLEAN,
        description: "Prevents notifications from overlapping",
        default: false
    }
});

let cachedEntries: SoundEntry[] | null = null;

export function getSoundEntries(): SoundEntry[] {
    return cachedEntries ?? [];
}

export async function loadSoundEntries(): Promise<void> {
    cachedEntries = (await DataStore.get<SoundEntry[]>(KEY)) ?? [];
}

export function saveSoundEntries(entries: SoundEntry[]): void {
    cachedEntries = entries;
    DataStore.set(KEY, entries);
}

export function buildSoundMap(entries: SoundEntry[]) {
    const userSounds: Record<string, SoundData> = {};
    const guildSounds: Record<string, SoundData> = {};

    for (const entry of entries) {
        const sound = { soundUrl: entry.soundUrl, volume: entry.volume };
        if (entry.type === "user" && entry.userId) userSounds[entry.userId] = sound;
        else if (entry.type === "guild" && entry.guildId) guildSounds[entry.guildId] = sound;
    }

    return { userSounds, guildSounds };
}
