/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { disableStyle, enableStyle } from "@api/Styles";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

import style from "./style.css?managed";

export default definePlugin({
    name: "VaporScrollbar",
    description: "Replaces scrollbars with a neon pink-to-cyan vaporwave gradient.",
    authors: [Devs.Sharp],
    start: () => enableStyle(style),
    stop: () => disableStyle(style),
});
