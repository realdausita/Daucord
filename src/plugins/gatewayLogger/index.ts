/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import { Logger } from "@utils/Logger";
import definePlugin from "@utils/types";

const logger = new Logger("GatewayLogger");

export default definePlugin({
    name: "GatewayLogger",
    description: "logs gateway events to the console",
    authors: [Devs.zastix, Devs.Death],
    patches: [
        {
            find: "[FAST CONNECT] successfully took over websocket",
            replacement: [{
                // i know its bad but i do not care
                match: /(\i)\.unpack\(e\)(.*?)case (\i)\.(\i)\.DISPATCH:/,
                replace: "$1.unpack(e)$2case $3.$4.DISPATCH:$self.log($1.unpack(e));"
            }]
        }
    ],
    log: logger.log.bind(logger)
});
