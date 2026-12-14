/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, sendBotMessage } from "@api/Commands";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";
import { CommandArgument, CommandContext } from "@vencord/discord-types";
import { DraftType, UploadAttachmentStore, UploadHandler, UploadManager } from "@webpack/common";
import { applyPalette, GIFEncoder, quantize } from "gifenc";

const FRAMES = 1;

function loadImage(source: File | string) {
    const isFile = source instanceof File;
    const url = isFile ? URL.createObjectURL(source) : source;

    return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            if (isFile) URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = (event, _source, _lineno, _colno, err) => reject(err || event);
        img.crossOrigin = "Anonymous";
        img.src = url;
    });
}

async function resolveImage(options: CommandArgument[], ctx: CommandContext): Promise<{ image: File | null; width: number | null; height: number | null; }> {
    let image: File | null = null;
    let width: number | null = null;
    let height: number | null = null;

    for (const opt of options) {
        switch (opt.name) {
            case "image":
                const upload = UploadAttachmentStore.getUpload(ctx.channel.id, opt.name, DraftType.SlashCommand);
                if (upload) {
                    if (!upload.isImage) {
                        UploadManager.clearAll(ctx.channel.id, DraftType.SlashCommand);
                        throw "Upload is not an image";
                    }
                    image = upload.item.file;
                }
                break;
            case "width":
                width = Number(opt.value);
                break;
            case "height":
                height = Number(opt.value);
                break;
        }
    }

    UploadManager.clearAll(ctx.channel.id, DraftType.SlashCommand);
    return { image, width, height };
}

export default definePlugin({
    name: "ImgToGif",
    description: "Adds a /imgtogif slash command to create a gif from any image",
    authors: [Devs.zyqunix],
    commands: [
        {
            inputType: ApplicationCommandInputType.BUILT_IN,
            name: "imgtogif",
            description: "Allows you to turn an image to a gif",
            options: [
                {
                    name: "image",
                    description: "Image attachment to use",
                    type: ApplicationCommandOptionType.ATTACHMENT
                },
                {
                    name: "width",
                    description: "Width of the gif",
                    type: ApplicationCommandOptionType.INTEGER
                },
                {
                    name: "height",
                    description: "Height of the gif",
                    type: ApplicationCommandOptionType.INTEGER
                }
            ],
            execute: async (opts, cmdCtx) => {
                try {
                    const { image, width, height } = await resolveImage(opts, cmdCtx);
                    if (!image) throw "No Image specified!";

                    const avatar = await loadImage(image);

                    let gifWidth: number;
                    let gifHeight: number;

                    if (width && height) {
                        gifWidth = width;
                        gifHeight = height;
                    } else if (width) {
                        gifWidth = width;
                        gifHeight = Math.round((avatar.height / avatar.width) * width);
                    } else if (height) {
                        gifHeight = height;
                        gifWidth = Math.round((avatar.width / avatar.height) * height);
                    } else {
                        gifWidth = avatar.width;
                        gifHeight = avatar.height;
                    }

                    const gif = GIFEncoder();
                    const canvas = document.createElement("canvas");
                    canvas.width = gifWidth;
                    canvas.height = gifHeight;
                    const ctx = canvas.getContext("2d")!;

                    UploadManager.clearAll(cmdCtx.channel.id, DraftType.SlashCommand);

                    for (let i = 0; i < FRAMES; i++) {
                        ctx.clearRect(0, 0, canvas.width, canvas.height);
                        ctx.drawImage(avatar, 0, 0, avatar.width, avatar.height, 0, 0, canvas.width, canvas.height);

                        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
                        const palette = quantize(data, 256);
                        const index = applyPalette(data, palette);

                        gif.writeFrame(index, canvas.width, canvas.height, {
                            transparent: true,
                            palette,
                        });
                    }

                    gif.finish();
                    const originalName = image.name ? image.name.replace(/\.[^/.]+$/, "") : "converted";
                    const file = new File([new Uint8Array(gif.bytesView())], `${originalName}.gif`, { type: "image/gif" });
                    setTimeout(() => UploadHandler.promptToUpload([file], cmdCtx.channel, DraftType.ChannelMessage), 10);
                } catch (err) {
                    UploadManager.clearAll(cmdCtx.channel.id, DraftType.SlashCommand);
                    sendBotMessage(cmdCtx.channel.id, { content: String(err) });
                }
            },
        },
    ]
});
