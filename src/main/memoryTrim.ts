/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { app, BrowserWindow } from "electron";

// Ported from Endcord (the Endcord Desktop working-set helper is not part of Daucord):
// ask Chromium to behave as if the system were low on memory, so it drops decoded
// images and Blink caches and runs a full V8 garbage collection in every process.
// Nothing visible changes; the memory is simply returned to the OS until the
// window is used again.
const SETTLE_TIME = 3_000;
const FIRST_TRIM_DELAY = 60_000;
const REPEAT_TRIM_INTERVAL = 10 * 60_000;
const VISIBILITY_POLL_MS = 5_000;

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

let idleTrimStarted = false;

/**
 * While every Discord window is out of sight (tray/minimized), periodically ask
 * Chromium to release cached memory. Nothing visible changes; the work only
 * runs while the client is not on screen.
 */
export function initIdleTrim() {
    if (idleTrimStarted) return;
    idleTrimStarted = true;

    let hiddenSince: number | null = null;
    let lastTrimAt = 0;
    let trimming = false;

    const isOutOfSight = () => {
        const windows = BrowserWindow.getAllWindows().filter(win => !win.isDestroyed());
        return windows.length > 0 && windows.every(win => !win.isVisible() || win.isMinimized());
    };

    setInterval(async () => {
        if (!isOutOfSight()) {
            hiddenSince = null;
            lastTrimAt = 0;
            return;
        }

        const now = Date.now();
        hiddenSince ??= now;
        const dueAt = lastTrimAt === 0 ? hiddenSince + FIRST_TRIM_DELAY : lastTrimAt + REPEAT_TRIM_INTERVAL;
        if (trimming || now < dueAt) return;

        trimming = true;
        try {
            for (const win of BrowserWindow.getAllWindows()) {
                if (!win.isDestroyed()) await trimAndMeasure(win);
            }
            lastTrimAt = Date.now();
        } finally {
            trimming = false;
        }
    }, VISIBILITY_POLL_MS);
}

/** Trims the window's processes and returns the megabytes this gave back. */
export async function trimAndMeasure(win: BrowserWindow) {
    const before = usedKilobytes();

    await trim(win);
    // The system takes a moment to reclaim pages after Chromium lets go of them
    await new Promise(resolve => setTimeout(resolve, SETTLE_TIME));

    return Math.round(Math.max(0, before - usedKilobytes()) / 1024);
}
