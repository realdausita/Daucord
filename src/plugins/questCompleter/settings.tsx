/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Span } from "@components/Span";
import { Text } from "@components/Text";
import { isApp } from "@plugins/questCompleter/constants";
import { stopQuest, useRunningQuests } from "@plugins/questCompleter/state";

export function QuestCompleterSettings() {
    const quests = useRunningQuests();

    return (
        <>
            {isApp ? (
                <Text size="lg" weight="bold">
                    The plugin should work properly because you are on the Desktop Client.
                </Text>
            ) : (
                <Text size="lg" weight="bold" style={{ color: "var(--text-danger)" }}>
                    Error: This plugin only works for non-video quests in the browser.
                </Text>
            )}
            <div style={{ marginTop: "10px" }}>
                <Text size="md" weight="bold">Currently running quests:</Text>
                {quests.map(quest => (
                    <div key={quest.questId} style={{ display: "flex", alignItems: "center", marginTop: "5px" }}>
                        <Span size="md">{quest.questName} ({quest.taskName})</Span>
                        <button
                            onClick={() => stopQuest(quest.questId)}
                            style={{ marginLeft: "10px", padding: "2px 5px" }}
                        >
                            Stop
                        </button>
                    </div>
                ))}
            </div>
        </>
    );
}
