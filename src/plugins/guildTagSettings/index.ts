/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import { plugin,t } from "@utils/i18n";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    disableAdoptTagPrompt: {
        label: () => t(plugin.guildTagSettings.option.disableAdoptTagPrompt.label),
        description: "Adds settings for guild tags, such as hiding them or disabling the adopt prompt.",
        type: OptionType.BOOLEAN,
        default: true,
        restartNeeded: true
    }
});

export default definePlugin({
    name: "GuildTagSettings",
    description: "Adds settings for guild tags, such as hiding them or disabling the adopt prompt.",
    authors: [Devs.Daucord, Devs.Daucord],
    tags: ["Utility"],
    settings,
    patches: [
        {
            find: "GuildTagAvailableCoachmark",
            replacement: {
                match: /return.{0,200}GUILD_TAG_COACHMARK_ASSET/g,
                replace: "return null;$&"
            },
            predicate: () => settings.store.disableAdoptTagPrompt
        }
    ]
});
