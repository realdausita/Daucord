/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { comboEquals } from "@plugins/commandPalette/ui/keyboard";

import { createPersistedValue } from "./persist";

export type Combo = string[];
export type HotkeyMap = Record<string, Combo[]>;

const STORAGE_KEY = "hotkeys_v2";
const LEGACY_KEY = "CommandPalette_hotkeys";

const hotkeys = createPersistedValue<HotkeyMap>(STORAGE_KEY, {});

export async function loadHotkeys() {
    await hotkeys.load();

    const legacy = await DataStore.get<Record<string, Combo>>(LEGACY_KEY);
    if (!legacy) return;

    const migrated: HotkeyMap = { ...hotkeys.get() };
    let changed = false;

    for (const [id, combo] of Object.entries(legacy)) {
        if (migrated[id]?.length) continue;
        if (!Array.isArray(combo) || !combo.length) continue;
        migrated[id] = [combo];
        changed = true;
    }

    if (changed) hotkeys.set(migrated);
}

export function getHotkeys(commandId: string): Combo[] {
    return hotkeys.get()[commandId] ?? [];
}

export function getHotkey(commandId: string): Combo | undefined {
    return getHotkeys(commandId)[0];
}

export function getAllHotkeys(): HotkeyMap {
    return hotkeys.get();
}

export function setHotkeys(commandId: string, combos: Combo[]) {
    const next = { ...hotkeys.get() };
    const deduped: Combo[] = [];
    for (const combo of combos) {
        if (combo.length && !deduped.some(existing => comboEquals(existing, combo))) deduped.push(combo);
    }

    if (deduped.length) next[commandId] = deduped;
    else delete next[commandId];
    hotkeys.set(next);
}

export function setHotkey(commandId: string, combo: Combo | null) {
    setHotkeys(commandId, combo?.length ? [combo] : []);
}

export function addHotkey(commandId: string, combo: Combo) {
    setHotkeys(commandId, [...getHotkeys(commandId), combo]);
}

export function findComboOwner(combo: Combo, exceptCommandId?: string): string | null {
    for (const [id, combos] of Object.entries(hotkeys.get())) {
        if (id === exceptCommandId) continue;
        if (combos.some(existing => comboEquals(existing, combo))) return id;
    }
    return null;
}
