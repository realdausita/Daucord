/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

import { Manager } from "./Manager";
import { addPreset, applyPreset, captureCurrent, deletePreset, isManaged, isOfficial, loadPresets, planApply, savePreset } from "./presets";
import { buildExport, prepareImport, toCode } from "./share";

const settings = definePluginSettings({
    manager: {
        type: OptionType.COMPONENT,
        component: () => <ErrorBoundary><Manager /></ErrorBoundary>,
    },
});

export default definePlugin({
    name: "PluginPresets",
    description: "Save which plugins are on, with their settings, as named presets. Switch between them, and share them with private settings left out.",
    authors: [Devs.nolifepops],
    settings,

    // Reachable as Vencord.Plugins.plugins.PluginPresets.* for scripting and tests.
    captureCurrent,
    isManaged,
    isOfficial,
    planApply,
    applyPreset,
    buildExport,
    prepareImport,
    loadPresets,
    savePreset,
    addPreset,
    deletePreset,
    toCode,
});
