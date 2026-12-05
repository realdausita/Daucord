/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { get, set } from "@api/DataStore";
import { addMessageDecoration, removeMessageDecoration } from "@api/MessageDecorations";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";
import { Parser, Text } from "@webpack/common";

interface FlagEntry {
    text: string;
    color?: string;
}

type Flag = Record<string, FlagEntry>;

let userFlags: Flag = {};

const KEY = "vc-userflags";

function UserFlag({ id }: { id: string; }) {
    const flag = userFlags[id];
    if (!flag) return null;

    return (
        <Text variant="body-md/semibold" style={{ color: flag.color, marginLeft: "4px" }}>
            {Parser.parse(flag.text)}
        </Text>
    );
}

export default definePlugin({
    name: "UserFlags",
    description: "Add custom flags to users in messages",
    tags: ["Chat", "Fun", "Friends", "Appearance"],
    authors: [Devs.Daucord],
    dependencies: ["MessageDecorationsAPI"],

    async start() {
        const saved = await get(KEY);
        if (saved) {
            userFlags = typeof saved === "string" ? JSON.parse(saved) : saved;
        }

        addMessageDecoration("user-flags", props => {
            return props.message?.author ? <UserFlag id={props.message.author.id} /> : null;
        });
    },

    stop() {
        removeMessageDecoration("user-flags");
    },

    commands: [
        {
            name: "userflag",
            description: "Add or remove flags on users",
            inputType: ApplicationCommandInputType.BUILT_IN,
            options: [
                {
                    name: "set",
                    description: "Set a flag on a user",
                    type: ApplicationCommandOptionType.SUB_COMMAND,
                    options: [
                        {
                            name: "user",
                            type: ApplicationCommandOptionType.USER,
                            description: "User to flag",
                            required: true
                        },
                        {
                            name: "text",
                            type: ApplicationCommandOptionType.STRING,
                            description: "Flag text",
                            required: true
                        },
                        {
                            name: "color",
                            type: ApplicationCommandOptionType.STRING,
                            description: "Hex color",
                            required: false
                        }
                    ]
                },
                {
                    name: "remove",
                    type: ApplicationCommandOptionType.SUB_COMMAND,
                    description: "Remove flag from user",
                    options: [{
                        name: "user",
                        type: ApplicationCommandOptionType.USER,
                        description: "User to remove flag from",
                        required: true
                    }]
                },
                {
                    name: "list",
                    type: ApplicationCommandOptionType.SUB_COMMAND,
                    description: "List all flagged users"
                }
            ],
            execute: async (args, ctx) => {
                const interaction = {
                    getSubcommand: () => String(args[0] ?? ""),
                    options: { getString: (name: string, required?: boolean) => findOption(args, name, required ? "" : undefined) },
                    reply: ({ content }: { content: string; }) => sendBotMessage(ctx.channel.id, { content })
                };
                const subcommand = interaction.getSubcommand();

                switch (subcommand) {
                    case "set": {
                        const userId = interaction.options.getString("user", true);
                        const text = interaction.options.getString("text", true);
                        const color = interaction.options.getString("color");

                        if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) {
                            interaction.reply({ content: "Invalid color — use hex format: `#RRGGBB`" });
                            break;
                        }

                        userFlags[userId] = { text, ...(color ? { color } : {}) };
                        await set(KEY, userFlags);

                        interaction.reply({
                            content: `Flag set on <@${userId}>: \`${text}\`${color ? ` (${color})` : ""}`
                        });
                        break;
                    }
                    case "remove": {
                        const userId = interaction.options.getString("user", true);

                        if (!userFlags[userId]) {
                            interaction.reply({ content: `<@${userId}> has no flag set.` });
                            break;
                        }

                        delete userFlags[userId];
                        await set(KEY, userFlags);

                        interaction.reply({ content: `Flag removed from <@${userId}>` });
                        break;
                    }
                    case "list": {
                        const entries = Object.entries(userFlags);
                        if (!entries.length) {
                            interaction.reply({ content: "No user flags set." });
                            break;
                        }

                        const lines = entries
                            .map(([id, f]) => `• <@${id}> — \`${f.text}\`${f.color ? ` (${f.color})` : ""}`)
                            .join("\n");

                        interaction.reply({ content: `**User Flags:**\n${lines}` });
                        break;
                    }
                }
            }
        }
    ]
});
