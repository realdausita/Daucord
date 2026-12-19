/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { applyPreset, type Preset } from "@plugins/pluginPresets/presets";
import { Devs } from "@utils/constants";
import { ModalCloseButton, ModalContent, ModalFooter, ModalHeader, type ModalProps,ModalRoot, ModalSize, openModal } from "@utils/modal";
import definePlugin from "@utils/types";
import { useState } from "@webpack/common";

const DONE_KEY = "DaucordFirstRun_v1_done";

/** Plugins that ship enabled out of the box. */
const DEFAULT_ON = ["CrashHandler", "DaucordThemes", "WebContextMenus", "WebKeybinds", "WebScreenShareFixes", "WebPWA", "WebScreenShare"];

/** Mirrors DaucordPerf's own Low RAM preset values. */
const PERF_LOW_RAM: Record<string, unknown> = {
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

const LOW_RAM_PRESET: Omit<Preset, "created"> = {
    id: "daucord-first-run-low-ram",
    name: "Low RAM",
    enabled: [...DEFAULT_ON, "DaucordPerf", "PerformanceMode", "Hisako's Optimizations"],
    settings: {},
    bd: null
};

const BALANCED_PRESET: Omit<Preset, "created"> = {
    id: "daucord-first-run-balanced",
    name: "Balanced",
    enabled: [...DEFAULT_ON],
    settings: {},
    bd: null
};

function applyLowRamPerfSettings() {
    const perf = (Settings.plugins as any)?.DaucordPerf;
    if (!perf) return;
    for (const [key, value] of Object.entries(PERF_LOW_RAM)) perf[key] = value;
}

function WizardModal(props: ModalProps) {
    const [result, setResult] = useState("");
    const [busy, setBusy] = useState(false);

    const finish = () => {
        void DataStore.set(DONE_KEY, true);
        try { (Settings.plugins as any).DaucordFirstRun.enabled = false; } catch { }
        props.onClose?.();
    };

    const choose = (preset: Omit<Preset, "created">, lowRam: boolean) => {
        if (busy) return;
        setBusy(true);
        try {
            const applied = applyPreset({ ...preset, created: Date.now() });
            if (lowRam) applyLowRamPerfSettings();
            void DataStore.set(DONE_KEY, true);
            try { (Settings.plugins as any).DaucordFirstRun.enabled = false; } catch { }

            const notes: string[] = [];
            if (applied.failed.length)
                notes.push(`Some plugins could not be changed: ${applied.failed.slice(0, 3).join("; ")}`);
            if (applied.restart.length)
                notes.push(`Restart Discord to finish switching: ${applied.restart.slice(0, 5).join(", ")}`);
            setResult(notes.length ? notes.join("\n") : "Done. You can change all of this later in Daucord settings.");
        } catch {
            setResult("Something went wrong while applying that preset. Nothing was changed on purpose, check Plugin Health for details.");
        }
        setBusy(false);
    };

    return (
        <ModalRoot {...props} size={ModalSize.MEDIUM}>
            <ModalHeader>
                <Heading tag="h4" style={{ flexGrow: 1 }}>Welcome to Daucord</Heading>
                <ModalCloseButton onClick={finish} />
            </ModalHeader>
            <ModalContent>
                <Paragraph>
                    Pick how lean you want this install to be. You can change everything later in Daucord settings, and this setup helper can be turned off like any other plugin.
                </Paragraph>
                <Paragraph>
                    <strong>Low RAM</strong> turns on PerformanceMode (stills decorations, pauses effects, trims old channel caches), Hisako's Optimizations (cheaper emoji and member updates) and DaucordPerf with its 60fps low-RAM values. Best for weak machines.
                </Paragraph>
                <Paragraph>
                    <strong>Balanced</strong> keeps only the plugins that ship enabled out of the box.
                </Paragraph>
                {result && <Paragraph>{result}</Paragraph>}
            </ModalContent>
            <ModalFooter>
                <Button variant="secondary" disabled={busy} onClick={finish}>Skip</Button>
                <Button variant="secondary" disabled={busy} onClick={() => choose(BALANCED_PRESET, false)}>Balanced</Button>
                <Button disabled={busy} onClick={() => choose(LOW_RAM_PRESET, true)}>Low RAM</Button>
            </ModalFooter>
        </ModalRoot>
    );
}

function openWizard() {
    openModal(modalProps => <WizardModal {...modalProps} />);
}

let timer: ReturnType<typeof setTimeout> | undefined;

export default definePlugin({
    name: "DaucordFirstRun",
    description: "One-time setup wizard on first launch: Low RAM or Balanced preset",
    tags: ["Utility"],
    authors: [Devs.Daucord],
    enabledByDefault: true,

    toolboxActions: {
        "First-run setup": () => openWizard()
    },

    start() {
        timer = setTimeout(async () => {
            try {
                if (!await DataStore.get<boolean>(DONE_KEY)) openWizard();
            } catch { }
        }, 2500);
    },

    stop() {
        if (timer) clearTimeout(timer);
    }
});
