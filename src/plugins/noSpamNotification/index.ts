/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "NoSpamNotification",
    description: "Removes the modal that appears when you repeatedly spam messages",
    authors: [Devs.RoScripter999],

    patches: [{
        find: ".SEND_MESSAGE_QUEUED,",
        replacement: {
            match: /this\.maxSize=/,
            replace: "this.maxSize=Number.MAX_SAFE_INTEGER"
        }
    }]
});
