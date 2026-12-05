/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { get as dsGet, set as dsSet } from "@api/DataStore";

export interface PluginStartRecord {
    name: string;
    ms: number;
    ok: boolean;
    at: number;
}

const STORAGE_KEY = "Daucord_pluginHealth";
const records = new Map<string, PluginStartRecord>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

export async function loadPluginHealth() {
    try {
        const stored = await dsGet<PluginStartRecord[]>(STORAGE_KEY);
        if (!stored) return;
        for (const record of stored) {
            if (record?.name) records.set(record.name, record);
        }
    } catch { }
}

function persist() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
        saveTimer = undefined;
        void dsSet(STORAGE_KEY, [...records.values()]).catch(() => { });
    }, 500);
}

export function recordPluginStart(name: string, ms: number, ok: boolean) {
    records.set(name, { name, ms, ok, at: Date.now() });
    persist();
}

export function getPluginStartRecords(): PluginStartRecord[] {
    return [...records.values()].sort((a, b) => b.ms - a.ms);
}
