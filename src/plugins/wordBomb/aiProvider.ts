/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface WordBombModelOption {
    value: string;
    label: string;
}

export const LOCAL_PROVIDER_OPTIONS: WordBombModelOption[] = [
    { value: "kernixcord", label: "None (offline dictionary only)" }
];

export const HOMELANDER_MODEL_OPTIONS: WordBombModelOption[] = [];
export const SWISHAI_MODEL_OPTIONS: WordBombModelOption[] = [];
export const SURF_MODEL_OPTIONS: WordBombModelOption[] = [];

interface WordBombChatOptions {
    provider?: string;
    groqModel?: string;
    homelanderModel?: string;
    swishAiModel?: string;
    surfModel?: string;
    temperature?: number;
    maxTokens?: number;
    messages?: { role: string; content: string; }[];
}

// Daucord does not ship external AI providers. The overlay's local dictionary
// suggestions keep working; AI definitions report as unavailable.
export async function KernixcordChat(_options: WordBombChatOptions): Promise<string> {
    throw new Error("AI definitions are not available in Daucord's WordBomb. Dictionary suggestions still work.");
}
