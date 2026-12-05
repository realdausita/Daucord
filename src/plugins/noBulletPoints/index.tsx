/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";
export default definePlugin({
    name: "NoBulletPoints",
    description: "Stops the chat input from turning lines into Markdown bullet points.",
    authors: [Devs.Daucord],
    tags: ["Utility"],
    onBeforeMessageSend(channelId, msg) {
        msg.content = textProcessing(msg.content);
    },
});

function textProcessing(text: string): string {
    return text.replace(/(^|\n)(\s*)([*+-])\s+/g, "$1$2\\$3 ");
}
