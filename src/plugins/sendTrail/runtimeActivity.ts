/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export const SEND_TRAIL_PURGE_TASK_ID = "send-trail-purge";

export interface SendTrailRuntimeTask {
    id: string;
    toolId?: string;
    name?: string;
    status: string;
    subtitle?: string;
    detail?: string;
    progressCurrent?: number;
    progressTotal?: number | null;
    startedAt?: number;
}

const tasks = new Map<string, SendTrailRuntimeTask>();
const listeners = new Set<() => void>();

function emit() {
    listeners.forEach(listener => listener());
}

export function subscribeKamidereRuntimeActivity(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getKamidereRuntimeTask(id: string): SendTrailRuntimeTask | undefined {
    return tasks.get(id);
}

export function upsertKamidereRuntimeTask(task: SendTrailRuntimeTask): void {
    tasks.set(task.id, task);
    emit();
}

export function removeKamidereRuntimeTask(id: string, startedAt?: number): void {
    const current = tasks.get(id);
    if (!current) return;
    if (startedAt != null && current.startedAt !== startedAt) return;
    tasks.delete(id);
    emit();
}
