/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import type { Message } from "@vencord/discord-types";
import { PresenceStore, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    whitelistedUserIds: {
        type: OptionType.STRING,
        description: "Comma-separated user IDs to always notify, even in Do Not Disturb.",
        default: ""
    }
});

export default definePlugin({
    name: "DNDWhitelist",
    description: "Receive notifications from whitelisted users even in Do Not Disturb.",
    authors: [Devs.RoScripter999],
    settings,

    patches: [{
        find: '"NotificationStore"',
        replacement: {
            match: /let (\i)=(\(0,\i\.\i\)\((\i),\i,!\i\))/,
            replace: "let $1=$self.shouldNotify($2,$3)"
        }
    }],

    shouldNotify(result: boolean, message: Message): boolean {
        if (result) return true;
        if (PresenceStore.getStatus(UserStore.getCurrentUser()?.id) !== "dnd") return false;
        return settings.store.whitelistedUserIds.split(",").some(s => s.trim() === message.author.id);
    }
});
