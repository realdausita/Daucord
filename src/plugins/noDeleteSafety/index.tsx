/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { Guild } from "@vencord/discord-types";
import { findByPropsLazy } from "@webpack";
import { Alerts, GuildStore } from "@webpack/common";

const DeleteGuild = (findByPropsLazy("deleteGuild", "sendTransferOwnershipPincode") as { deleteGuild: (id: string, name: string) => void; }).deleteGuild;

function GetPropsAndDeleteGuild(id: string) {
    const GotGuild = GuildStore.getGuild(id);
    if (!GotGuild) return;

    DeleteGuild(id, GotGuild.name);
}

const settings = definePluginSettings(
    {
        confirmModal: {
            label: "Confirm Modal",
            description: "Should a 'are you sure you want to delete' modal be shown?",
            type: OptionType.BOOLEAN,
            default: true
        },
    });

export default definePlugin({
    name: "NoDeleteSafety",
    description: "Removes the enter-server-name requirement when deleting a server, replacing it with a simple confirm modal.",
    authors: [Devs.Samwich],
    tags: ["Servers", "Utility"],
    settings,

    async HandleGuildDeleteModal(server: Guild) {
        if (settings.store.confirmModal) {
            return Alerts.show({
                title: "Delete server?",
                body: <p>It's permanent, if that wasn't obvious.</p>,
                confirmColor: "danger",
                confirmText: "Delete",
                onConfirm: () => GetPropsAndDeleteGuild(server.id),
                cancelText: "Cancel"
            });
        } else {
            return GetPropsAndDeleteGuild(server.id);
        }
    },
    patches: [
        {
            find: ".DELETE,onClick(){let",
            replacement: {
                match: /let\{name:\i\}=(\i)\.guild/,
                replace: "$self.HandleGuildDeleteModal($1);$&"
            }
        }
    ]
});
