/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "NoMirroredCamera",
    description: "Prevents your own camera preview from being mirrored on screen.",
    authors: [Devs.Daucord, Devs.Daucord],
    tags: ["Utility"],

    patches: [
        // When focused on voice channel or group chat voice call
        {
            find: ".STATUS_WARNING_BACKGROUND})})",
            replacement: {
                match: /mirror:\i/,
                replace: "mirror:!1"
            }
        },
        // Popout camera when not focused on voice channel
        {
            find: "this.handleReady})",
            replacement: {
                match: /(\[\i\.\i\]:)\i/,
                replace: "$1!1"
            }
        },
        // Overriding css on Preview Camera/Change Video Background popup
        {
            find: ".PREVIEW_CAMERA_MODAL,",
            replacement: {
                match: /className:\i.\i,(?=children:\()/,
                replace: "$&style:{transform: \"scalex(1)\"},"
            }
        }
    ]
});
