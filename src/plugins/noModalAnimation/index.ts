/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "NoModalAnimation",
    description: "Removes the 300 ms open/close animation on modals.",
    authors: [Devs.Daucord, Devs.Daucord],
    tags: ["Utility"],

    patches: [
        {
            find: "DURATION_IN:",
            replacement: {
                match: /300,/,
                replace: "0,",
            }
        },
        {
            find: '="ABOVE"',
            replacement: {
                match: /\?\?300/,
                replace: "??0",
            }
        },
        {
            find: ".SWITCH_THUMB_BACKGROUND_SELECTED_DEFAULT)",
            replacement: {
                match: /200:300/g,
                replace: "0:0",
            },
        }
    ]
});
