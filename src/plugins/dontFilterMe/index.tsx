/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addMessagePreSendListener, removeMessagePreSendListener } from "@api/MessageEvents";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import { plugin,t } from "@utils/i18n";
import definePlugin from "@utils/types";
import { Alerts, ChannelStore, PermissionsBits, PermissionStore } from "@webpack/common";

import filterList from "./constants";

function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function warningEmbedNotice(trigger) {
    return new Promise<boolean>(resolve => {
        Alerts.show({
            title: t(plugin.dontFilterMe.alert.title),
            body: <div>
                <Paragraph>
                    {t(plugin.dontFilterMe.alert.content, { trigger })}
                </Paragraph>
                <Paragraph>
                    {t(plugin.dontFilterMe.alert.content2)}
                </Paragraph>
            </div>,
            confirmText: t(plugin.dontFilterMe.alert.confirm),
            cancelText: t(plugin.dontFilterMe.alert.cancel),
            onConfirm: () => resolve(true),
            onCloseCallback: () => setImmediate(() => resolve(false)),
        });
    });
}

const handleMessage = async (channelId, messageObj) => {
    const channel = ChannelStore.getChannel(channelId);
    if (channel.isDM()) return { cancel: false };
    if (PermissionStore.can(PermissionsBits.ADMINISTRATOR, channel) || PermissionStore.can(PermissionsBits.MANAGE_GUILD, channel)) return { cancel: false };

    const escapedStrings = filterList.map(escapeRegex);
    const regexString = escapedStrings.join("|");
    const regex = new RegExp(`(${regexString})`, "i");

    const matches = regex.exec(messageObj.content);
    console.log(matches);
    if (matches) {
        if (!await warningEmbedNotice(matches[0])) {
            return { cancel: true };
        }
    }

    return { cancel: false };
};

export default definePlugin({
    name: "DontFilterMe",
    description: "Warns you before sending a message that Discord's automod word list would filter.",
    authors: [Devs.Daucord],
    tags: ["Utility"],
    dependencies: ["MessageEventsAPI"],

    start() {
        addMessagePreSendListener(handleMessage);
    },
    stop() {
        removeMessagePreSendListener(handleMessage);
    }
});
