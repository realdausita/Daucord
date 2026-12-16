/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "AmITyping",
    description: "Shows you if other people can see you typing.",
    authors: [Devs.MrDiamond],

    patches: [
        {
            find: "this.handleDismissInviteEducation",
            replacement: {
                match: /\.filter\((\i)=>\1!==\i\?\.id\)/,
                replace: ""
            }
        }
    ]
});
