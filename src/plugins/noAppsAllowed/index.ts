/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "NoAppsAllowed",
    description: "Restores a bot's original tag in places Discord replaces it.",
    authors: [Devs.Daucord, Devs.Daucord],
    tags: ["Utility"],
    patches: [
        {
            find: '"#{intl::APP_TAG::hash}":',
            replacement: {
                match: /(#{intl::APP_TAG::hash}":\[").{0,30}("\])/,
                replace: "$1BOT$2"
            }
        }
    ]
});
