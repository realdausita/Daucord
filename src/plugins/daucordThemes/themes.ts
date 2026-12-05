/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface DaucordTheme {
    label: string;
    /** Hue of the neutral (background) palette */
    hue: number;
    /** Saturation of the neutral palette, in percent */
    saturation: number;
    /** Lightness of the darkest main background, in percent */
    baseLightness: number;
    /** Hue of the accent (brand) palette */
    accentHue: number;
    /** Saturation of the accent palette, in percent */
    accentSaturation: number;
}

export const DaucordThemeList: Record<string, DaucordTheme> = {
    midnight: {
        label: "Daucord Midnight",
        hue: 235,
        saturation: 24,
        baseLightness: 11,
        accentHue: 250,
        accentSaturation: 70
    },
    amoled: {
        label: "Daucord AMOLED",
        hue: 240,
        saturation: 4,
        baseLightness: 3,
        accentHue: 250,
        accentSaturation: 65
    },
    ocean: {
        label: "Daucord Ocean",
        hue: 210,
        saturation: 34,
        baseLightness: 12,
        accentHue: 195,
        accentSaturation: 75
    },
    forest: {
        label: "Daucord Forest",
        hue: 150,
        saturation: 18,
        baseLightness: 11,
        accentHue: 145,
        accentSaturation: 55
    },
    sakura: {
        label: "Daucord Sakura",
        hue: 330,
        saturation: 20,
        baseLightness: 13,
        accentHue: 325,
        accentSaturation: 60
    },
    ember: {
        label: "Daucord Ember",
        hue: 18,
        saturation: 28,
        baseLightness: 12,
        accentHue: 22,
        accentSaturation: 80
    },
    slate: {
        label: "Daucord Slate",
        hue: 220,
        saturation: 10,
        baseLightness: 10,
        accentHue: 215,
        accentSaturation: 45
    },
    mint: {
        label: "Daucord Mint",
        hue: 165,
        saturation: 26,
        baseLightness: 12,
        accentHue: 160,
        accentSaturation: 65
    },
    grape: {
        label: "Daucord Grape",
        hue: 275,
        saturation: 26,
        baseLightness: 12,
        accentHue: 285,
        accentSaturation: 70
    },
    sand: {
        label: "Daucord Sand",
        hue: 38,
        saturation: 18,
        baseLightness: 13,
        accentHue: 35,
        accentSaturation: 60
    },
    aurora: {
        label: "Daucord Aurora",
        hue: 250,
        saturation: 20,
        baseLightness: 11,
        accentHue: 170,
        accentSaturation: 70
    },
    copper: {
        label: "Daucord Copper",
        hue: 25,
        saturation: 22,
        baseLightness: 12,
        accentHue: 12,
        accentSaturation: 75
    },
    indigo: {
        label: "Daucord Indigo",
        hue: 245,
        saturation: 26,
        baseLightness: 10,
        accentHue: 255,
        accentSaturation: 70
    },
    rosewood: {
        label: "Daucord Rosewood",
        hue: 345,
        saturation: 18,
        baseLightness: 12,
        accentHue: 340,
        accentSaturation: 65
    },
    frost: {
        label: "Daucord Frost",
        hue: 200,
        saturation: 12,
        baseLightness: 14,
        accentHue: 205,
        accentSaturation: 60
    }
};
