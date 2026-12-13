/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

import css from "./styles.css?managed";

export default definePlugin({
    name: "ThreadHider",
    tags: ["Appearance", "Chat"],
    description: "Hides channel threads and shows them upon hovering over the channel",
    authors: [Devs.Zarak],
    managedStyle: css
});
