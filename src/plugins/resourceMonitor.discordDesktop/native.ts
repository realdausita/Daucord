/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { app, IpcMainInvokeEvent } from "electron";

export interface ResourceMetrics {
    cpuPercent: number;
    memoryMB: number;
    gpuMemoryMB: number;
    gpuCpuPercent: number;
    processCount: number;
}

export function getMetrics(_event: IpcMainInvokeEvent): ResourceMetrics {
    let cpuPercent = 0;
    let memoryMB = 0;
    let gpuMemoryMB = 0;
    let gpuCpuPercent = 0;
    let processCount = 0;

    try {
        for (const metrics of app.getAppMetrics()) {
            processCount++;
            const cpu = metrics.cpu?.percentCPUUsage ?? 0;
            // privateBytes (win32) excludes pages shared with other processes; summing plain
            // working sets counts shared Chromium pages once per process and inflates the total.
            const memMB = ((metrics.memory?.privateBytes ?? metrics.memory?.workingSetSize) ?? 0) / 1024;
            if (metrics.type === "GPU") {
                // Reported in its own segment; counting it in the RAM total as well would
                // double-count it against the per-process sums in Task Manager.
                gpuMemoryMB += memMB;
                gpuCpuPercent += cpu;
            } else {
                cpuPercent += cpu;
                memoryMB += memMB;
            }
        }
    } catch { }

    return { cpuPercent, memoryMB, gpuMemoryMB, gpuCpuPercent, processCount };
}
