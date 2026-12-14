/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Devs } from "@utils/constants";
import { Logger } from "@utils/Logger";
import definePlugin from "@utils/types";
import type { Guild, Message } from "@vencord/discord-types";

import { buildSoundMap, getSoundEntries, loadSoundEntries, settings } from "./settings";

function getCustomSoundUrl(message: Message, guild: Guild) {
    if (!message.author) return null;

    const soundEntries = getSoundEntries();
    const { userSounds, guildSounds } = buildSoundMap(soundEntries);

    const guildId = guild?.id;

    if (guildId && guildSounds[guildId]) {
        const sound = guildSounds[guildId];
        return { url: sound.soundUrl, volume: sound.volume };
    }

    if (guildSounds["*"]) {
        const sound = guildSounds["*"];
        return { url: sound.soundUrl, volume: sound.volume };
    }

    if (userSounds[message.author.id]) {
        const sound = userSounds[message.author.id];
        return { url: sound.soundUrl, volume: sound.volume };
    }

    return null;
}

export default definePlugin({
    name: "BetterNotifications",
    description: "Customize notification sounds by user or server",
    authors: [Devs.RoScripter999],
    tags: ["Fun", "Notifications"],
    settings,

    patches: [
        {
            find: ".playNotificationSound(",
            replacement: {
                match: /sound:(\i)\?(\i):void 0,volume:([^,]+),onClick/,
                replace: "sound:($self.handleSoundLogic(arguments[0]?.message, { id: arguments[0]?.guildId }))?undefined:($1?$2:void 0),volume:$3,onClick"
            }
        }
    ],

    async start() {
        await loadSoundEntries();
    },

    handleSoundLogic(message: Message, guild: Guild) {
        const customSound = getCustomSoundUrl(message, guild);
        if (customSound) {
            if (settings.store.preventOverlap && this.currentAudio) {
                this.currentAudio.pause();
                this.currentAudio = null;
            }

            const audio = new Audio(customSound.url);
            audio.volume = customSound.volume;

            if (settings.store.preventOverlap) {
                this.currentAudio = audio;
                audio.onended = () => {
                    this.currentAudio = null;
                };
            }

            audio.play().catch(err => {
                new Logger("BetterNotifications").error("Playback failed:", err);
            });

            return true;
        }
        return false;
    }
});
