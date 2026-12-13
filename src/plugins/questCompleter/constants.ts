/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export const FLUX_EVENTS = {
    RUNNING_GAMES: "RUNNING_GAMES_CHANGE"
} as const;

export const cdnBaseUrl = "https://cdn.discordapp.com/";
export const questAssetsBaseUrl = `${cdnBaseUrl}quests/`;

export const QUEST_TASKS = ["WATCH_VIDEO", "PLAY_ON_DESKTOP", "STREAM_ON_DESKTOP", "PLAY_ACTIVITY", "ACHIEVEMENT_IN_ACTIVITY", "WATCH_VIDEO_ON_MOBILE"] as const;
export type QuestTaskName = typeof QUEST_TASKS[number];

// Tasks whose config references an application (taskApplication.id)
export const APPLICATION_QUEST_TASKS = new Set<QuestTaskName>(["PLAY_ON_DESKTOP", "STREAM_ON_DESKTOP", "PLAY_ACTIVITY", "ACHIEVEMENT_IN_ACTIVITY"]);

export const QUEST_ERROR_MESSAGES: Record<QuestTaskName, string> = {
    WATCH_VIDEO: "Failed to update video progress",
    WATCH_VIDEO_ON_MOBILE: "Failed to update video progress",
    PLAY_ON_DESKTOP: "Failed to update game progress",
    STREAM_ON_DESKTOP: "Failed to update stream progress",
    PLAY_ACTIVITY: "Failed to update activity progress",
    ACHIEVEMENT_IN_ACTIVITY: "Failed to update activity objective progress"
};

// How often the desktop/stream quest watchers poll the quest store for
// completion while Discord's own heartbeat scheduler does the beating
export const QUEST_WATCH_INTERVAL_MS = 2000;

// Video progress posts mirror Discord's video modal: the current timestamp is posted
// on the first progress update, then again once video time passes the last posted
// timestamp + 6s plus up to 2s of jitter (aA/A6 in the official bundle)
export const VIDEO_FIRST_PROGRESS_DELAY_MS = 250;
export const VIDEO_PROGRESS_POST_INTERVAL_SEC = 6;
export const VIDEO_PROGRESS_JITTER_SEC = 2;
// The official ended handler posts duration + 1s, overshooting the required target
export const VIDEO_FINAL_TIMESTAMP_OVERSHOOT_SEC = 1;

// Discord's segment watcher emits a watched-segment event every 4s of playback,
// dropping segments shorter than 2s (KI/_4 in the official bundle)
export const VIDEO_SEGMENT_EMIT_INTERVAL_MS = 4 * 1000;
export const VIDEO_SEGMENT_MIN_DURATION_SEC = 2;

export const isApp = navigator.userAgent.includes("Electron/");
