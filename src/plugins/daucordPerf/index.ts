/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings,Settings } from "@api/Settings";
import { managedStyleRootNode } from "@api/Styles";
import { Devs } from "@utils/constants";
import { createAndAppendStyle } from "@utils/css";
import { setFrameRate } from "@utils/frameLimiter";
import definePlugin, { OptionType } from "@utils/types";

let style: HTMLStyleElement | null = null;
let memoryWatch = 0;

const settings = definePluginSettings({
    preset: {
        type: OptionType.SELECT,
        description: "Low RAM applies a one-click preset. Custom restores the values you had before it",
        options: [
            { label: "Custom", value: "custom", default: true },
            { label: "Low RAM", value: "low" }
        ],
        onChange: applyPreset
    },
    savedPreset: {
        type: OptionType.STRING,
        description: "Values saved by the preset for restoration",
        default: ""
    },
    frameRateLimit: {
        type: OptionType.SELECT,
        description: "Cap how often Discord redraws its interface (video and streams keep their own speed)",
        options: [
            { label: "Off", value: 0, default: true },
            { label: "30 FPS", value: 30 },
            { label: "60 FPS", value: 60 },
            { label: "120 FPS", value: 120 }
        ],
        onChange: applyFrameRateLimit
    },
    disableAnimations: {
        type: OptionType.BOOLEAN,
        description: "Disable animations and transitions (less CPU/GPU usage, snappier UI)",
        default: true,
        onChange: setCss
    },
    hideTypingIndicators: {
        type: OptionType.BOOLEAN,
        description: "Hide the 'someone is typing...' indicator (less network-driven re-renders)",
        default: false,
        onChange: setCss
    },
    hideAvatarDecorations: {
        type: OptionType.BOOLEAN,
        description: "Hide animated avatar decorations (less memory and GPU usage)",
        default: false,
        onChange: setCss
    },
    hideProfileEffects: {
        type: OptionType.BOOLEAN,
        description: "Hide profile effects (less memory and GPU usage)",
        default: false,
        onChange: setCss
    },
    disableBlur: {
        type: OptionType.BOOLEAN,
        description: "Remove backdrop blur, which keeps large offscreen surfaces in GPU memory",
        default: false,
        onChange: setCss
    },
    removeWillChange: {
        type: OptionType.BOOLEAN,
        description: "Ignore will-change hints so the browser keeps fewer compositing layers",
        default: true,
        onChange: setCss
    },
    hideNameplates: {
        type: OptionType.BOOLEAN,
        description: "Hide animated nameplates in chat and profiles",
        default: false,
        onChange: setCss
    },
    flatShadows: {
        type: OptionType.BOOLEAN,
        description: "Remove box shadows, which are expensive to repaint",
        default: false,
        onChange: setCss
    },
    autoLowRam: {
        type: OptionType.BOOLEAN,
        description: "Apply the Low RAM preset automatically when the JS heap passes the limit below",
        default: false,
        onChange: watchMemory
    },
    ramLimitMb: {
        type: OptionType.SLIDER,
        description: "JS heap size that triggers the Low RAM preset",
        markers: [300, 450, 600, 800],
        min: 200,
        max: 2000,
        default: 600,
        stickToMarkers: false
    },
    disableAnimatedEmoji: {
        type: OptionType.BOOLEAN,
        description: "Stop animated emoji from looping",
        default: false,
        onChange: setCss
    },
    hideShopTab: {
        type: OptionType.BOOLEAN,
        description: "Hide the Discord shop tab",
        default: false,
        onChange: setCss
    }
});

const PRESET_TARGETS: Record<string, Record<string, unknown>> = {
    DaucordSnowy: { density: 50 },
    BetterBackreading: { messageLoadBuffer: "500", imageScrollMargin: "400" }
};

const PRESET_OWN = {
    frameRateLimit: 60,
    disableAnimations: true,
    hideTypingIndicators: true,
    hideAvatarDecorations: true,
    hideProfileEffects: true,
    disableBlur: true,
    removeWillChange: true,
    hideNameplates: true,
    flatShadows: true,
    disableAnimatedEmoji: true,
    hideShopTab: true
};

function applyPreset(mode: string) {
    if (mode === "low") {
        const saved: Record<string, Record<string, unknown>> = {};

        for (const [plugin, values] of Object.entries(PRESET_TARGETS)) {
            const target = (Settings.plugins as any)?.[plugin];
            if (!target) continue;
            saved[plugin] = {};
            for (const [key, value] of Object.entries(values)) {
                saved[plugin][key] = target[key];
                target[key] = value;
            }
        }

        saved.DaucordPerf = {};
        for (const [key, value] of Object.entries(PRESET_OWN)) {
            saved.DaucordPerf[key] = (settings.store as any)[key];
            (settings.store as any)[key] = value;
        }

        settings.store.savedPreset = JSON.stringify(saved);
    } else {
        try {
            const saved = JSON.parse(settings.store.savedPreset || "{}") as Record<string, Record<string, unknown>>;
            for (const [plugin, values] of Object.entries(saved)) {
                const target = plugin === "DaucordPerf" ? settings.store as any : (Settings.plugins as any)?.[plugin];
                if (!target) continue;
                for (const [key, value] of Object.entries(values)) target[key] = value;
            }
            settings.store.savedPreset = "";
        } catch { }
    }

    setCss();
    applyFrameRateLimit();
}

function applyFrameRateLimit() {
    setFrameRate(settings.store.frameRateLimit || 0);
}

function checkMemory() {
    if (!settings.store.autoLowRam) return;
    const { memory } = (performance as any);
    const used = memory?.usedJSHeapSize as number | undefined;
    if (used == null) return;
    if (used > settings.store.ramLimitMb * 1024 * 1024 && settings.store.preset !== "low") {
        applyPreset("low");
    }
}

function watchMemory() {
    if (memoryWatch) window.clearInterval(memoryWatch);
    memoryWatch = 0;
    if (!settings.store.autoLowRam) return;
    memoryWatch = window.setInterval(checkMemory, 10_000);
}

function setCss() {
    if (!style) return;

    const {
        disableAnimations, hideTypingIndicators, hideAvatarDecorations,
        hideProfileEffects, disableBlur, removeWillChange, hideNameplates, flatShadows,
        disableAnimatedEmoji, hideShopTab
    } = settings.store;
    const rules: string[] = [];

    if (disableAnimations) {
        rules.push(`
            *, *::before, *::after {
                animation-duration: 0s !important;
                animation-delay: 0s !important;
                transition-duration: 0s !important;
                transition-delay: 0s !important;
                scroll-behavior: auto !important;
            }
        `);
    }

    if (hideTypingIndicators) {
        rules.push(`
            div[class*="typing-"] {
                display: none !important;
            }
        `);
    }

    if (hideAvatarDecorations) {
        rules.push(`
            [class*="avatarDecoration"] {
                display: none !important;
            }
        `);
    }

    if (hideProfileEffects) {
        rules.push(`
            [class*="profileEffect"] {
                display: none !important;
            }
        `);
    }

    if (disableBlur) {
        rules.push(`
            *, *::before, *::after {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
            }
        `);
    }

    if (removeWillChange) {
        rules.push(`
            *, *::before, *::after {
                will-change: auto !important;
            }
        `);
    }

    if (hideNameplates) {
        rules.push(`
            [class*="nameplate"] {
                display: none !important;
            }
        `);
    }

    if (flatShadows) {
        rules.push(`
            *, *::before, *::after {
                box-shadow: none !important;
            }
        `);
    }

    if (disableAnimatedEmoji) {
        rules.push(`
            img[src$=".gif"] {
                animation: none !important;
            }
        `);
    }

    if (hideShopTab) {
        rules.push(`
            [class*="shopIcon"], [class*="shop-tab"] {
                display: none !important;
            }
        `);
    }

    style.textContent = rules.join("\n");
}

export default definePlugin({
    name: "DaucordPerf",
    description: "Daucord performance mode: trim animations, decorative effects and interface frame rate for lower CPU, GPU and RAM usage",
    tags: ["Appearance", "Utility"],
    authors: [Devs.Daucord],
    requiresRestart: false,
    settings,

    start() {
        style = createAndAppendStyle("DaucordPerf", managedStyleRootNode);
        setCss();
        applyFrameRateLimit();
        watchMemory();
    },

    stop() {
        if (memoryWatch) window.clearInterval(memoryWatch);
        memoryWatch = 0;
        setFrameRate(0);
        style?.remove();
        style = null;
    }
});
