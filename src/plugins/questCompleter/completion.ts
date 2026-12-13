/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { QUEST_ERROR_MESSAGES } from "@plugins/questCompleter/constants";
import { endQuest, isQuestRunning, runningQuests } from "@plugins/questCompleter/state";
import type { QuestCompletionContext } from "@plugins/questCompleter/types";
import { showToast } from "@webpack/common";

function getQuestErrorMessage(context: QuestCompletionContext, error: unknown) {
    if (error instanceof Error && error.message) return error.message;

    return QUEST_ERROR_MESSAGES[context.taskName];
}

export function completeQuest(context: QuestCompletionContext) {
    if (runningQuests.get(context.quest.id) !== context.runningQuest || context.runningQuest.cancelled) return;
    if (!endQuest(context.quest.id)) return;

    context.showQuestNotification("Completed", "Quest finished!");
    console.log(`[Quest] ${context.questName} completed.`);
}

export function failQuest(context: QuestCompletionContext, error: unknown) {
    if (runningQuests.get(context.quest.id) !== context.runningQuest || context.runningQuest.cancelled) return;
    if (!endQuest(context.quest.id)) return;

    console.error(`[Quest] ${context.taskName} failed:`, error);
    showToast({ text: getQuestErrorMessage(context, error), variant: "critical" });
}

export async function runQuestStep(context: QuestCompletionContext, step: () => Promise<void> | void) {
    if (!isQuestRunning(context.quest.id) || runningQuests.get(context.quest.id) !== context.runningQuest) return;

    try {
        await step();
    } catch (error) {
        failQuest(context, error);
    }
}
