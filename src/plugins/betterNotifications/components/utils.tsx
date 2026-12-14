/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { SoundEntry } from "@plugins/betterNotifications/settings";

export const convertFileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

export const getEntryDisplay = (entry: SoundEntry, isUserTab: boolean) => {
    if (isUserTab) {
        return entry.userLabel || (entry.userId ? entry.displayName || entry.userId : entry.displayName);
    }
    return entry.guildName || entry.guildId;
};

export const getEntrySubtext = (entry: SoundEntry, isUserTab: boolean) => {
    if (isUserTab) {
        return entry.userId ? `User ID: ${entry.userId}` : `Display Name: ${entry.displayName}`;
    }
    return entry.guildName ? `User ID: ${entry.guildId}` : "";
};

export const makeEmptyForm = () => ({ id: "", name: "", note: "", soundUrl: "", filename: "", volume: 0.5, displayNameMode: false, error: false });
