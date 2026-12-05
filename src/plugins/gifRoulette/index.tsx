/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { Devs, VENCORD_GUILD_ID } from "@utils/constants";
import { plugin,t } from "@utils/i18n";
import definePlugin, { OptionType } from "@utils/types";
import { UserSettingsActionCreators } from "@webpack/common";

function getMessage(opts, other) {
    const frecencyStore = UserSettingsActionCreators.FrecencyUserSettingsActionCreators.getCurrentValue();

    const gifsArray = Object.keys(frecencyStore.favoriteGifs.gifs);

    const chosenGifUrl = gifsArray[Math.floor(Math.random() * gifsArray.length)];

    let ownerPing = "";

    if (other.guild != null) {
        if (other.guild.ownerId != null && settings.store.pingOwnerChance && Math.random() <= 0.1) {
            ownerPing = `<@${other.guild.ownerId}>`;
        }
    }

    return `${chosenGifUrl} ${ownerPing}`;
}

const settings = definePluginSettings({
    pingOwnerChance: {
        label: () => t(plugin.gifRoulette.option.pingOwnerChance.label),
        description: "Sends a random GIF from your favourites with a small chance to ping the server owner.",
        type: OptionType.BOOLEAN,
        default: true
    }
});

export default definePlugin({
    name: "GifRoulette",
    description: "Sends a random GIF from your favourites with a small chance to ping the server owner.",
    authors: [Devs.Daucord, Devs.Daucord],
    tags: ["Utility"],
    settings,
    commands: [
        {
            name: "gifroulette",
            description: "Sends a random GIF from your favourites with a small chance to ping the server owner.",
            execute: (opts, other) => {
                if (other?.guild?.id === VENCORD_GUILD_ID) return sendBotMessage(other.channel.id, {
                    content: t(plugin.gifRoulette.command.gifRoulette.restricted)
                });

                return {
                    content: getMessage(opts, other)
                };
            },
        }
    ]
});
