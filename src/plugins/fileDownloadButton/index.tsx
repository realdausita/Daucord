/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

export default definePlugin({
    name: "FileDownloadButton",
    description: "Adds a download button to the top-right of file attachments.",
    authors: [Devs.Daucord],
    tags: ["Utility"],

    patches: [
        {
            find: '"VISUAL_PLACEHOLDER":',
            replacement: {
                match: /(\.downloadUrl,showDownload:)\i/,
                replace: "$1!0"
            }
        },
    ]
});
