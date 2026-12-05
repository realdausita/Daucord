/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import { sendMessage } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import { showToast, useEffect, useState } from "@webpack/common";

interface Pending {
    id: string;
    channelId: string;
    content: string;
    timer: number;
}

const pending = new Map<string, Pending>();
const listeners = new Set<() => void>();
let sendingInternally = false;

function emit() { for (const listener of listeners) listener(); }

function cancel(id: string) {
    const item = pending.get(id);
    if (!item) return;
    window.clearTimeout(item.timer);
    pending.delete(id);
    emit();
}

function send(id: string) {
    const item = pending.get(id);
    if (!item) return;
    window.clearTimeout(item.timer);
    pending.delete(id);
    emit();
    sendingInternally = true;
    void Promise.resolve(sendMessage(item.channelId, { content: item.content })).finally(() => {
        sendingInternally = false;
    });
}

function PendingPanel() {
    const [, setRevision] = useState(0);
    useEffect(() => {
        function onChange() { setRevision(value => value + 1); }
        listeners.add(onChange);
        return () => { listeners.delete(onChange); };
    }, []);


    const items = [...pending.values()];
    return (
        <Card>
            <Paragraph>{items.length} pending message{items.length === 1 ? "" : "s"}</Paragraph>
            {items.map(item => (
                <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: 4 }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{item.content}</span>
                    <span style={{ display: "flex", gap: 6 }}>
                        <Button variant="secondary" onClick={() => send(item.id)}>Send now</Button>
                        <Button variant="secondary" onClick={() => cancel(item.id)}>Undo</Button>
                    </span>
                </div>
            ))}
        </Card>
    );
}

const settings = definePluginSettings({
    enabled: { type: OptionType.BOOLEAN, description: "Hold messages before sending", default: true },
    delaySeconds: { type: OptionType.SLIDER, description: "Seconds before a held message sends", markers: [1, 3, 5, 10, 30], min: 1, max: 60, default: 5, stickToMarkers: false },
    panel: { type: OptionType.COMPONENT, component: PendingPanel }
});

export default definePlugin({
    name: "DaucordUndoSend",
    description: "Briefly hold messages before sending, with undo",
    tags: ["Chat", "Utility"],
    authors: [Devs.Daucord],
    enabledByDefault: false,
    settings,

    onBeforeMessageSend(channelId, message) {
        if (!settings.store.enabled || sendingInternally) return;
        const content = String(message.content ?? "").trim();
        if (!content) return;

        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const timer = window.setTimeout(() => send(id), Math.max(1, settings.store.delaySeconds) * 1000);
        pending.set(id, { id, channelId, content, timer });
        emit();

        showToast({ text: `Sending in ${settings.store.delaySeconds}s. Open settings to undo.` });
        return { cancel: true };
    },

    stop() {
        for (const item of pending.values()) window.clearTimeout(item.timer);
        pending.clear();
    }
});
