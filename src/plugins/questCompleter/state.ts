/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { RunningQuest } from "@plugins/questCompleter/types";
import { showToast, useEffect, useState } from "@webpack/common";

export const runningQuests = new Map<string, RunningQuest>();
const runningQuestListeners = new Set<() => void>();

function getRunningQuestsSnapshot() {
    return Array.from(runningQuests.values());
}

export function emitRunningQuestsChange() {
    for (const listener of runningQuestListeners) listener();
}

export function useRunningQuests() {
    const [quests, setQuests] = useState<RunningQuest[]>(getRunningQuestsSnapshot);

    useEffect(() => {
        const listener = () => setQuests(getRunningQuestsSnapshot());
        runningQuestListeners.add(listener);

        return () => void runningQuestListeners.delete(listener);
    }, []);

    return quests;
}

export function isQuestRunning(questId: string) {
    return runningQuests.has(questId) && !runningQuests.get(questId)?.cancelled;
}

export function endQuest(questId: string) {
    const questData = runningQuests.get(questId);
    if (!questData) return null;

    console.log("[Quest] Ending quest:", questData.questName);
    questData.cancelled = true;

    if (questData.progressTimeout) {
        clearTimeout(questData.progressTimeout);
        console.log("[Quest] Cleared progress timeout");
    }

    if (questData.cleanup) {
        console.log("[Quest] Executing cleanup");
        try {
            questData.cleanup();
        } catch (error) {
            console.error("[Quest] Cleanup failed:", error);
        }
    }

    runningQuests.delete(questId);
    emitRunningQuestsChange();
    console.log("[Quest] Removed from tracking");

    return questData;
}

export function stopQuest(questId: string) {
    const questData = endQuest(questId);
    if (!questData) return;

    showToast({ text: `Stopped quest: ${questData.questName}` });
}
