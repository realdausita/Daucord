/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addMessagePreSendListener, removeMessagePreSendListener } from "@api/MessageEvents";
import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import { plugin,t } from "@utils/i18n";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    replace: {
        label: t(plugin.questionMarkReplacement.option.replace.label),
        description: "Replaces a message made only of question marks with a chosen string.",
        type: OptionType.STRING,
        default: ":face_with_monocle:"
    },
});

function replaceQuestionMarks(content: string): string {
    const allQuestionMarks = content.split("").every(char => char === "?");

    if (allQuestionMarks) {
        return content.replace(/\?/g, settings.store.replace);
    } else {
        return content;
    }
}

export default definePlugin({
    name: "QuestionMarkReplacement",
    description: "Replaces a message made only of question marks with a chosen string.",
    authors: [Devs.Daucord, Devs.Daucord],
    tags: ["Utility"],
    settings,

    start() {
        this.preSend = addMessagePreSendListener((_, msg) => {
            msg.content = replaceQuestionMarks(msg.content);
        });
    },

    stop() {
        removeMessagePreSendListener(this.preSend);
    }
});
