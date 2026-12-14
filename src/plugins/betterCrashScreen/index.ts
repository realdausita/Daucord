/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import ErrorBoundary from "@components/ErrorBoundary";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

import CrashMenu from "./CrashMenu";

export default definePlugin({
    name: "BetterCrashScreen",
    description: "Improves the react crash screen menu",
    authors: [Devs.RoScripter999],


    CrashMenu: ErrorBoundary.wrap(CrashMenu, { noop: true }),

    patches: [{
        find: "#{intl::ERRORS_ACTION_TO_TAKE}",
        replacement: {
            match: /(?<=render\(\)\s*\{\s*let\s*\{\s*children\s*:\s*\w+\s*,\s*renderCustomMessage\s*:\s*\w+\s*\}\s*=\s*this\.props\s*;)/,
            replace: "if(null!==this.state.error){return $self.CrashMenu({ error: this.state.error })}"
        }
    }]
});
