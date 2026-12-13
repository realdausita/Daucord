/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { QuestTaskName } from "@plugins/questCompleter/constants";

export type { QuestTaskName };

export interface RunningQuest {
    cleanup?: () => void;
    questId: string;
    applicationName: string;
    questName: string;
    taskName: QuestTaskName;
    gameInstance?: any;
    progressTimeout?: ReturnType<typeof setTimeout>;
    cancelled?: boolean;
}

export interface QuestCompletionContext {
    quest: any;
    currentStream: any;
    runningQuest: RunningQuest;
    applicationId: string;
    applicationName: string;
    questName: string;
    secondsNeeded: number;
    taskName: QuestTaskName;
    showQuestNotification(title: string, body: string): void;
}

export interface QuestHeartbeatOptions {
    questId: string;
    streamKey?: string;
    applicationId?: string;
    terminal?: boolean;
    executablePath?: string;
    executableFingerprint?: string;
}
