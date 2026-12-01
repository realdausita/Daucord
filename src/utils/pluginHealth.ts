/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface PluginStartRecord {
    name: string;
    ms: number;
    ok: boolean;
    at: number;
}

const records = new Map<string, PluginStartRecord>();

export function recordPluginStart(name: string, ms: number, ok: boolean) {
    records.set(name, { name, ms, ok, at: Date.now() });
}

export function getPluginStartRecords(): PluginStartRecord[] {
    return [...records.values()].sort((a, b) => b.ms - a.ms);
}
