/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

import style from "./style.css?managed";

let observer: MutationObserver | null = null;
let scheduled = false;

function names() {
    return settings.store.names.split(",").map(name => name.trim()).filter(Boolean);
}

function apply() {
    scheduled = false;
    const dividers = names();
    if (!dividers.length) return;

    const roots = document.querySelectorAll('[class*="memberList"], [class*="member-list"]');
    for (const root of roots) {
        for (const element of root.querySelectorAll('[class*="header"], [role="heading"]')) {
            const text = (element.textContent ?? "").trim();
            if (!text) continue;
            const isDivider = dividers.some(name => text.includes(name));
            element.classList.toggle("dc-role-divider", isDivider);
        }
    }
}

function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(apply);
}

const settings = definePluginSettings({
    names: {
        type: OptionType.STRING,
        description: "Comma separated role names that should render as dividers",
        default: "────────, ————, ====",
        onChange: schedule
    }
});

export default definePlugin({
    name: "RoleDividers",
    description: "Turn separator roles into divider lines in the member list",
    tags: ["Appearance"],
    authors: [Devs.Daucord],
    managedStyle: style,
    settings,

    start() {
        observer = new MutationObserver(schedule);
        observer.observe(document.body, { childList: true, subtree: true });
        schedule();
    },

    stop() {
        observer?.disconnect();
        observer = null;
        for (const element of document.querySelectorAll(".dc-role-divider")) {
            element.classList.remove("dc-role-divider");
        }
    }
});
