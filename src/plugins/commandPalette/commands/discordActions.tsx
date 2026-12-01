/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { getUserSettingLazy } from "@api/UserSettings";
import type { PaletteCommand } from "@plugins/commandPalette/api/types";
import { CircleIcon, HeadphonesIcon, KeyboardIcon, MicIcon, MoonIcon } from "@plugins/commandPalette/ui/icons";
import type { Theme } from "@vencord/discord-types";
import { findByCodeLazy } from "@webpack";
import { showToast, ThemeStore, VoiceActions } from "@webpack/common";

import { openSettingsPage } from "./openSettings";

const SECTION = "Discord";

const StatusSetting = getUserSettingLazy<string>("status", "status");
const updateDiscordTheme = findByCodeLazy('type:"UNSYNCED_USER_SETTINGS_UPDATE', '"system"===');

const THEMES = [
    { value: "light", label: "Light" },
    { value: "darker", label: "Ash" },
    { value: "dark", label: "Dark" },
    { value: "midnight", label: "Onyx" }
] as const satisfies ReadonlyArray<{ value: Theme; label: string; }>;

function setStatus(value: string, label: string) {
    StatusSetting?.updateSetting(value);
    showToast({ text: `Status set to ${label}.`, variant: "success" });
}

function setDiscordTheme(value: Theme, label: string) {
    updateDiscordTheme({ theme: value });
    showToast({ text: `Theme set to ${label}.`, variant: "success" });
}

const STATUSES = [
    { value: "online", label: "Online" },
    { value: "idle", label: "Idle" },
    { value: "dnd", label: "Do Not Disturb" },
    { value: "invisible", label: "Invisible" }
];

export const discordCommands: PaletteCommand[] = [
    {
        id: "discord.toggleMute",
        title: "Toggle Mute",
        section: SECTION,
        keywords: ["mute", "microphone", "voice"],
        icon: MicIcon,
        actions: [{
            id: "run",
            label: "Toggle Mute",
            run: () => VoiceActions.toggleSelfMute()
        }]
    },
    {
        id: "discord.toggleDeafen",
        title: "Toggle Deafen",
        section: SECTION,
        keywords: ["deafen", "audio", "voice"],
        icon: HeadphonesIcon,
        actions: [{
            id: "run",
            label: "Toggle Deafen",
            run: () => VoiceActions.toggleSelfDeaf()
        }]
    },
    {
        id: "discord.setStatus",
        title: "Set Status",
        section: SECTION,
        keywords: ["status", "online", "idle", "dnd", "invisible", "presence"],
        icon: CircleIcon,
        page: () => ({
            title: "Set Status",
            icon: CircleIcon,
            spec: {
                type: "list",
                placeholder: "Search statuses...",
                items: () => STATUSES.map(status => ({
                    id: status.value,
                    label: status.label,
                    sublabel: StatusSetting?.getSetting() === status.value ? "Current" : undefined,
                    icon: CircleIcon,
                    actions: [{
                        id: "set",
                        label: `Set ${status.label}`,
                        run() {
                            StatusSetting?.updateSetting(status.value);
                            showToast({ text: `Status set to ${status.label}.`, variant: "success" });
                        }
                    }]
                }))
            }
        })
    },
    {
        id: "discord.toggleTheme",
        title: "Toggle Theme",
        section: SECTION,
        keywords: ["theme", "light", "ash", "dark", "onyx", "appearance"],
        icon: MoonIcon,
        actions: [{
            id: "run",
            label: "Toggle Theme",
            run() {
                const currentIdx = THEMES.findIndex(theme => theme.value === ThemeStore.theme);
                const next = THEMES[(currentIdx + 1) % THEMES.length];
                updateDiscordTheme({ theme: next.value });
                showToast({ text: `Theme set to ${next.label}.`, variant: "success" });
            }
        }]
    },
    {
        id: "discord.openKeybinds",
        title: "Open Keybinds Settings",
        section: SECTION,
        keywords: ["keybinds", "shortcuts", "hotkeys", "keys"],
        icon: KeyboardIcon,
        actions: [{ id: "run", label: "Open Keybinds Settings", run: () => void openSettingsPage("keybinds") }]
    },
    {
        id: "discord.status.online",
        title: "Set Status Online",
        section: SECTION,
        keywords: ["status", "online", "presence"],
        icon: CircleIcon,
        actions: [{ id: "run", label: "Online", run: () => setStatus("online", "Online") }]
    },
    {
        id: "discord.status.idle",
        title: "Set Status Idle",
        section: SECTION,
        keywords: ["status", "idle", "away", "presence"],
        icon: CircleIcon,
        actions: [{ id: "run", label: "Idle", run: () => setStatus("idle", "Idle") }]
    },
    {
        id: "discord.status.dnd",
        title: "Set Status Do Not Disturb",
        section: SECTION,
        keywords: ["status", "dnd", "do not disturb", "presence"],
        icon: CircleIcon,
        actions: [{ id: "run", label: "Do Not Disturb", run: () => setStatus("dnd", "Do Not Disturb") }]
    },
    {
        id: "discord.status.invisible",
        title: "Set Status Invisible",
        section: SECTION,
        keywords: ["status", "invisible", "offline", "presence"],
        icon: CircleIcon,
        actions: [{ id: "run", label: "Invisible", run: () => setStatus("invisible", "Invisible") }]
    },
    {
        id: "discord.theme.light",
        title: "Discord Theme Light",
        section: SECTION,
        keywords: ["theme", "light", "appearance"],
        icon: MoonIcon,
        actions: [{ id: "run", label: "Light", run: () => setDiscordTheme("light", "Light") }]
    },
    {
        id: "discord.theme.ash",
        title: "Discord Theme Ash",
        section: SECTION,
        keywords: ["theme", "ash", "darker", "appearance"],
        icon: MoonIcon,
        actions: [{ id: "run", label: "Ash", run: () => setDiscordTheme("darker", "Ash") }]
    },
    {
        id: "discord.theme.dark",
        title: "Discord Theme Dark",
        section: SECTION,
        keywords: ["theme", "dark", "appearance"],
        icon: MoonIcon,
        actions: [{ id: "run", label: "Dark", run: () => setDiscordTheme("dark", "Dark") }]
    },
    {
        id: "discord.theme.onyx",
        title: "Discord Theme Onyx",
        section: SECTION,
        keywords: ["theme", "onyx", "midnight", "appearance"],
        icon: MoonIcon,
        actions: [{ id: "run", label: "Onyx", run: () => setDiscordTheme("midnight", "Onyx") }]
    }
];
