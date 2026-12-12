/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import ErrorBoundary from "@components/ErrorBoundary";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

import { makeDevBanner, settings } from "./components";

export default definePlugin({
    name: "DiscordDevBanner",
    description: "Enables Discord's developer banner, which shows the build ID",
    tags: ["Appearance", "Console", "Developers"],
    authors: [Devs.Daucord, Devs.Daucord, Devs.Daucord],
    settings,
    patches: [
        {
            find: '"isHideDevBanner"',
            replacement: [
                {
                    match: '"staging"===window.GLOBAL_ENV.RELEASE_CHANNEL',
                    replace: "true"
                },
                {
                    match: /children:\[.{0,60}(?:#{intl::BUILD_OVERRIDE}|#{intl::uyrfYF::raw}).{0,40}\{\}\)\]/g,
                    replace: "children:$self.renderDevBanner()"
                }
            ]
        }
    ],
    renderDevBanner: ErrorBoundary.wrap(() => makeDevBanner(), { noop: true }),
});
