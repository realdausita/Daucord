/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { del, get, set } from "@api/DataStore";

export function createKeyedStore<T>(key: string, _options?: { legacyKey?: string; }) {
    const known = new Set<string>();
    const storeKey = (id: string) => `${key}:${id}`;

    return {
        async get(id: string) {
            return get<T>(storeKey(id));
        },
        async set(id: string, value: T) {
            known.add(id);
            return set(storeKey(id), value);
        },
        async clear() {
            for (const id of known) await del(storeKey(id));
            known.clear();
        }
    };
}
