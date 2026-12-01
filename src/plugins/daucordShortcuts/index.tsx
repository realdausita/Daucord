/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import SettingsPlugin from "@plugins/_core/settings";
import { getVisibleCommands, subscribePalette } from "@plugins/commandPalette/api/registry";
import { getHotkey, setHotkey } from "@plugins/commandPalette/state/hotkeys";
import { comboFromEvent, formatCombo, setHotkeysSuspended } from "@plugins/commandPalette/ui/keyboard";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";
import { useEffect, useState } from "@webpack/common";

function ShortcutsPanel() {
    const [revision, setRevision] = useState(0);
    const [recording, setRecording] = useState<string | null>(null);
    const commands = getVisibleCommands();

    useEffect(() => subscribePalette(() => setRevision(value => value + 1)), []);
    void revision;

    useEffect(() => {
        if (!recording) return;

        setHotkeysSuspended(true);

        function onKeyDown(event: KeyboardEvent) {
            event.preventDefault();
            event.stopPropagation();

            if (event.key === "Escape") {
                setRecording(null);
                return;
            }

            if (event.key === "Backspace") {
                setHotkey(recording!, null);
                setRecording(null);
                return;
            }

            const combo = comboFromEvent(event);
            if (!combo) return;

            setHotkey(recording!, combo);
            setRecording(null);
        }

        function onBlur() {
            setRecording(null);
        }

        document.addEventListener("keydown", onKeyDown, true);
        window.addEventListener("blur", onBlur);

        return () => {
            setHotkeysSuspended(false);
            document.removeEventListener("keydown", onKeyDown, true);
            window.removeEventListener("blur", onBlur);
        };
    }, [recording]);

    return (
        <Card className="dc-shortcuts">
            <Heading tag="h3">Keyboard shortcuts</Heading>
            <Paragraph>Assign a global key combination to any command palette action. Backspace removes a shortcut, Escape cancels recording.</Paragraph>
            {commands.length === 0 && <Paragraph>No palette commands are registered. Enable the Command Palette plugin.</Paragraph>}
            {commands.map(command => {
                const hotkey = getHotkey(command.id);
                return (
                    <div className="dc-shortcuts-row" key={command.id}>
                        <div>
                            <span className="dc-shortcuts-title">{command.title}</span>
                            <span className="dc-shortcuts-section">{command.section}</span>
                        </div>
                        <Button variant="secondary" onClick={() => setRecording(command.id)}>
                            {recording === command.id ? "Press keys..." : hotkey ? formatCombo(hotkey) : "Unassigned"}
                        </Button>
                    </div>
                );
            })}
        </Card>
    );
}

export default definePlugin({
    name: "DaucordShortcuts",
    description: "Manage global keyboard shortcuts for command palette actions",
    tags: ["Utility", "Shortcuts"],
    authors: [Devs.Daucord],
    dependencies: ["CommandPalette"],
    enabledByDefault: true,

    start() {
        SettingsPlugin.customEntries.push({
            key: "daucord_shortcuts",
            title: "Keyboard Shortcuts",
            panelTitle: "Keyboard Shortcuts",
            Component: ShortcutsPanel,
            Icon: () => (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M3 6h18v12H3V6Zm2 2v8h14V8H5Zm2 2h2v2H7v-2Zm3 0h2v2h-2v-2Zm3 0h2v2h-2v-2Zm3 0h2v2h-2v-2ZM7 12h2v2H7v-2Zm10 0h2v2h-2v-2ZM9 14h6v2H9v-2Z" />
                </svg>
            )
        });
    },

    stop() {
        const entries = SettingsPlugin.customEntries as any[];
        const index = entries.findIndex(entry => entry.key === "daucord_shortcuts");
        if (index !== -1) entries.splice(index, 1);
    }
});
