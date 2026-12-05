/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findGroupChildrenByChildId, type NavContextMenuPatchCallback } from "@api/ContextMenu";
import { Devs } from "@utils/constants";
import { Logger } from "@utils/Logger";
import definePlugin from "@utils/types";
import { Constants, Menu, PermissionsBits, PermissionStore, RestAPI, showToast, VoiceStateStore } from "@webpack/common";

const disconnectAllPatch: NavContextMenuPatchCallback = (children, props) => {
    if (!props.channel.isGuildVoice()) return;

    const canDisconnect = PermissionStore.can(PermissionsBits.MOVE_MEMBERS, props.channel);
    if (!canDisconnect) return;

    const voiceStates = VoiceStateStore.getVoiceStatesForChannel(props.channel.id);
    if (Object.keys(voiceStates).length === 0) return;

    const group = findGroupChildrenByChildId("hide-voice-names", children) ?? children;

    group.push(
        <>
            <Menu.MenuItem
                id="vc-da-disconnect-all"
                label="Disconnect All"
                action={async () => {
                    let disconnectedCount = 0;
                    for (const userId in voiceStates) {
                        try {
                            await RestAPI.patch({
                                url: Constants.Endpoints.GUILD_MEMBER(props.channel.guild_id, userId),
                                body: { channel_id: null }
                            });
                            disconnectedCount++;
                        } catch (error) {
                            new Logger("DisconnectAll").error(`Failed to disconnect user ${userId}: `, error);
                        }
                    }
                    if (disconnectedCount > 0) {
                        showToast({ text: `Disconnected ${disconnectedCount} users`, variant: "success" });
                    }
                }}
            />
        </>
    );
};

export default definePlugin({
    name: "DisconnectAll",
    description: "Adds a button to disconnect all users from a voice channel.",
    tags: ["Voice", "Shortcuts", "Utility"],
    authors: [Devs.Daucord],

    contextMenus: {
        "channel-context": disconnectAllPatch
    }
});
