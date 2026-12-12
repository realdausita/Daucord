/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Compatibility stub for plugins ported from Endcord.
export const playAudio: any = (..._args: any[]) => ({});
export const AudioProcessor: any = (..._args: any[]) => ({});
export const PreprocessAudioData: any = (..._args: any[]) => ({});
export const AudioPlayerInterface: any = (..._args: any[]) => ({});
export const createAudioPlayer: any = (..._args: any[]) => ({});
export type AudioPlayerInterface = any;

export type playAudio = any;

export type AudioProcessor = any;

export type PreprocessAudioData = any;

export type createAudioPlayer = any;

let defaultSounds: string[] | null = null;

/** Returns an array of all internal Discord audio filenames (empty in this stub). */
export function defaultAudioNames(): string[] {
    defaultSounds ??= [];
    return defaultSounds;
}
