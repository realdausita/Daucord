/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { app, type BrowserWindow } from "electron";

// Ported from Endcord (the Endcord Desktop working-set helper is not part of Daucord):
// ask Chromium to behave as if the system were low on memory, so it drops decoded
// images and Blink caches and runs a full V8 garbage collection in every process.
// Nothing visible changes; the memory is simply returned to the OS until the
// window is used again.
const SETTLE_TIME = 3_000;

const usedKilobytes = () => app.getAppMetrics().reduce((total, { memory }) => total + memory.workingSetSize, 0);

async function trim(win: BrowserWindow) {
    if (win.isDestroyed()) return;

    const { debugger: dbg } = win.webContents;
    const wasAttached = dbg.isAttached();
    try {
        if (!wasAttached) dbg.attach("1.3");
        await dbg.sendCommand("Memory.simulatePressureNotification", { level: "critical" });
        await dbg.sendCommand("HeapProfiler.collectGarbage");
    } catch {
        // DevTools or another client may own the debugger; trimming is best effort
    } finally {
        if (!wasAttached && dbg.isAttached()) {
            try { dbg.detach(); } catch { /* best effort */ }
        }
    }
}

/** Trims the window's processes and returns the megabytes this gave back. */
export async function trimAndMeasure(win: BrowserWindow) {
    const before = usedKilobytes();

    await trim(win);
    // The system takes a moment to reclaim pages after Chromium lets go of them
    await new Promise(resolve => setTimeout(resolve, SETTLE_TIME));

    return Math.round(Math.max(0, before - usedKilobytes()) / 1024);
}
