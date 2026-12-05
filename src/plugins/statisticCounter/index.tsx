/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { useEffect, UserStore,useState } from "@webpack/common";

const stats = { seen: 0, sent: 0, deleted: 0, reactions: 0 };
const listeners = new Set<() => void>();

function emit() {
    for (const listener of listeners) listener();
}

function StatsPanel() {
    const [, setRevision] = useState(0);

    useEffect(() => {
        listeners.add(emitListener);
        return () => void listeners.delete(emitListener);

        function emitListener() { setRevision(value => value + 1); }
    }, []);

    return (
        <Card className="dc-stats">
            <Paragraph>Messages seen: {stats.seen}</Paragraph>
            <Paragraph>Messages sent: {stats.sent}</Paragraph>
            <Paragraph>Messages deleted: {stats.deleted}</Paragraph>
            <Paragraph>Reactions added: {stats.reactions}</Paragraph>
            <Button variant="secondary" onClick={() => {
                stats.seen = 0;
                stats.sent = 0;
                stats.deleted = 0;
                stats.reactions = 0;
                emit();
            }}>Reset</Button>
        </Card>
    );
}

const settings = definePluginSettings({
    stats: {
        type: OptionType.COMPONENT,
        component: StatsPanel
    }
});

export default definePlugin({
    name: "StatisticCounter",
    description: "Counts messages and reactions during the current session",
    tags: ["Utility"],
    authors: [Devs.Daucord],
    settings,

    flux: {
        MESSAGE_CREATE(message) {
            stats.seen++;
            if (message.author?.id === UserStore.getCurrentUser()?.id) stats.sent++;
            emit();
        },
        MESSAGE_DELETE() {
            stats.deleted++;
            emit();
        },
        MESSAGE_REACTION_ADD() {
            stats.reactions++;
            emit();
        }
    }
});
