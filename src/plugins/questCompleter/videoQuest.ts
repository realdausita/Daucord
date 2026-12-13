/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { postVideoProgress, startVideoQuestAnalytics } from "@plugins/questCompleter/analytics";
import { completeQuest, runQuestStep } from "@plugins/questCompleter/completion";
import {
    VIDEO_FINAL_TIMESTAMP_OVERSHOOT_SEC,
    VIDEO_FIRST_PROGRESS_DELAY_MS,
    VIDEO_PROGRESS_JITTER_SEC,
    VIDEO_PROGRESS_POST_INTERVAL_SEC
} from "@plugins/questCompleter/constants";
import { getQuestProgress, isQuestCompleted } from "@plugins/questCompleter/quests";
import { isQuestRunning } from "@plugins/questCompleter/state";
import type { QuestCompletionContext } from "@plugins/questCompleter/types";

export async function completeVideoQuest(context: QuestCompletionContext) {
    const { quest, questName, secondsNeeded, taskName } = context;
    const progressAtStart = getQuestProgress(quest, taskName);
    const startTime = Date.now();

    console.log(`[Quest] Starting ${taskName}: ${questName} at ${progressAtStart}/${secondsNeeded}s`);

    // Fractional timestamps, like the video.currentTime values the official modal posts
    const getCurrentProgress = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        return Math.min(progressAtStart + elapsed, secondsNeeded);
    };

    const analytics = startVideoQuestAnalytics(context, getCurrentProgress);
    context.runningQuest.cleanup = () => analytics.stop();

    // The official modal posts on the first progress update and then whenever video
    // time passes the last posted timestamp + 6s + up to 2s of jitter; nextPostAt is
    // the progress-clock gate, starting at 0 so the first post goes out immediately
    let lastSubmittedProgress = progressAtStart;
    let nextPostAt = 0;

    const scheduleNextPost = (delaySec: number) => {
        context.runningQuest.progressTimeout = setTimeout(() => {
            void runQuestStep(context, saveProgress);
        }, Math.max(0, delaySec) * 1000);
    };

    const saveProgress = async () => {
        if (!isQuestRunning(quest.id)) return;

        // The ended request adds 1s, while media telemetry stays at the video duration.
        const isFinal = getCurrentProgress() >= secondsNeeded;
        const timestamp = isFinal
            ? secondsNeeded + VIDEO_FINAL_TIMESTAMP_OVERSHOOT_SEC
            : Math.max(getCurrentProgress(), lastSubmittedProgress);

        if (!isFinal && timestamp < nextPostAt) {
            scheduleNextPost(nextPostAt - timestamp);
            return;
        }

        const response = await postVideoProgress(quest.id, timestamp);

        if (!isQuestRunning(quest.id)) return;

        lastSubmittedProgress = timestamp;
        analytics.trackProgressed(getCurrentProgress());

        if (isQuestCompleted(context, response)) {
            console.log("[Quest] Server confirmed video completion.");
            analytics.markCompleted();
            completeQuest(context);
            return;
        }

        console.log(`[Quest] Saved video progress at ${timestamp.toFixed(2)}/${secondsNeeded}s.`);
        nextPostAt = timestamp + VIDEO_PROGRESS_POST_INTERVAL_SEC + Math.random() * VIDEO_PROGRESS_JITTER_SEC;
        scheduleNextPost(nextPostAt - getCurrentProgress());
    };

    scheduleNextPost(VIDEO_FIRST_PROGRESS_DELAY_MS / 1000);
}
