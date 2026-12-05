/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import SettingsPlugin from "@plugins/_core/settings";
import { getCommandById, getVisibleCommands, notifyPaletteChange, registerCommands, subscribePalette, unregisterOwner } from "@plugins/commandPalette/api/registry";
import type { PaletteCommand, PaletteContext } from "@plugins/commandPalette/api/types";
import { DEFAULT_HOTKEY, settings as paletteSettings } from "@plugins/commandPalette/settings";
import { findComboOwner, getHotkeys, setHotkeys } from "@plugins/commandPalette/state/hotkeys";
import { comboEquals, comboFromEvent, formatCombo, setHotkeysSuspended } from "@plugins/commandPalette/ui/keyboard";
import { Devs } from "@utils/constants";
import { sendMessage } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import { SelectedChannelStore, showToast, TextInput, useEffect, useState } from "@webpack/common";

type CustomActionType = "url" | "message" | "command";

interface CustomShortcut {
    id: string;
    label: string;
    type: CustomActionType;
    value: string;
}

const OWNER = "DaucordShortcuts.custom";

const headlessCtx: PaletteContext = {
    close() { },
    pop() { },
    push() { },
    setQuery() { }
};

function paletteOpenCombo(): string[] {
    const stored = paletteSettings.store.hotkey as string[] | undefined;
    return Array.isArray(stored) && stored.length ? stored : DEFAULT_HOTKEY;
}

function runCustom(shortcut: CustomShortcut) {
    if (shortcut.type === "url") {
        window.open(shortcut.value, "_blank", "noopener,noreferrer");
        return;
    }
    if (shortcut.type === "message") {
        const channel = SelectedChannelStore.getChannelId();
        if (channel) sendMessage(channel, { content: shortcut.value });
        return;
    }
    if (shortcut.type === "command") {
        void getCommandById(shortcut.value)?.actions?.[0]?.run(headlessCtx);
    }
}

function registerCustomCommands() {
    const commands: PaletteCommand[] = settings.store.shortcuts.map(shortcut => ({
        id: `${OWNER}.${shortcut.id}`,
        title: shortcut.label || "Custom shortcut",
        section: "Custom",
        keywords: [shortcut.label, shortcut.type, shortcut.value],
        actions: [{ id: "run", label: "Run", run: () => runCustom(shortcut) }]
    }));
    registerCommands(OWNER, commands);
}

function conflictName(combo: string[], commandId: string): string | null {
    if (comboEquals(combo, paletteOpenCombo())) return "Open palette";
    const owner = findComboOwner(combo, commandId);
    if (owner) return getCommandById(owner)?.title ?? owner;
    return null;
}

function assign(commandId: string, combo: string[], append: boolean) {
    const conflict = conflictName(combo, commandId);
    if (conflict) {
        showToast({ text: `Already used by ${conflict}.`, variant: "critical" });
        return;
    }
    const existing = getHotkeys(commandId);
    setHotkeys(commandId, append ? [...existing, combo] : [combo]);
}

interface RowProps {
    id: string;
    title: string;
    section: string;
}

function HotkeyRow({ id, title, section }: RowProps) {
    const [recording, setRecording] = useState<"replace" | "append" | null>(null);
    const hotkeys = getHotkeys(id);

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
                setHotkeys(id, hotkeys.slice(0, -1));
                setRecording(null);
                return;
            }

            const combo = comboFromEvent(event);
            if (!combo || combo.length < 2) return;

            assign(id, combo, recording === "append");
            setRecording(null);
        }

        function onBlur() { setRecording(null); }

        document.addEventListener("keydown", onKeyDown, true);
        window.addEventListener("blur", onBlur);

        return () => {
            setHotkeysSuspended(false);
            document.removeEventListener("keydown", onKeyDown, true);
            window.removeEventListener("blur", onBlur);
        };
    }, [recording, id, hotkeys]);

    return (
        <div className="dc-shortcuts-row" key={id}>
            <div>
                <span className="dc-shortcuts-title">{title}</span>
                <span className="dc-shortcuts-section">{section}</span>
                <div className="dc-shortcuts-combos">
                    {hotkeys.length === 0 && <span className="dc-shortcuts-unassigned">Unassigned</span>}
                    {hotkeys.map((combo, index) => (
                        <span className="dc-combo" key={index}>{formatCombo(combo)}</span>
                    ))}
                </div>
            </div>
            <div className="dc-shortcuts-actions">
                <Button variant="secondary" size="small" onClick={() => setRecording("replace")}>
                    {recording === "replace" ? "Press keys..." : "Set"}
                </Button>
                <Button variant="secondary" size="small" onClick={() => setRecording("append")}>
                    {recording === "append" ? "Press keys..." : "Add"}
                </Button>
                {hotkeys.length > 0 && <Button variant="secondary" size="small" onClick={() => setHotkeys(id, [])}>Clear</Button>}
            </div>
        </div>
    );
}

function CustomShortcutsEditor() {
    const [label, setLabel] = useState("");
    const [type, setType] = useState<CustomActionType>("command");
    const [value, setValue] = useState("");

    function addShortcut() {
        if (!label.trim() || !value.trim()) return;
        const shortcut: CustomShortcut = { id: `${Date.now()}`, label: label.trim(), type, value: value.trim() };
        settings.store.shortcuts = [...settings.store.shortcuts, shortcut];
        registerCustomCommands();
        setLabel("");
        setValue("");
    }

    function removeShortcut(id: string) {
        settings.store.shortcuts = settings.store.shortcuts.filter(shortcut => shortcut.id !== id);
        setHotkeys(`${OWNER}.${id}`, []);
        registerCustomCommands();
    }

    return (
        <div className="dc-custom">
            <Heading tag="h4">Custom shortcuts</Heading>
            {settings.store.shortcuts.map(shortcut => (
                <div className="dc-shortcuts-row" key={shortcut.id}>
                    <div>
                        <span className="dc-shortcuts-title">{shortcut.label}</span>
                        <span className="dc-shortcuts-section">{shortcut.type}: {shortcut.value}</span>
                    </div>
                    <Button variant="secondary" size="small" onClick={() => removeShortcut(shortcut.id)}>Remove</Button>
                </div>
            ))}
            <div className="dc-add-form">
                <TextInput placeholder="Label" value={label} onChange={setLabel} />
                <select value={type} onChange={event => setType(event.currentTarget.value as CustomActionType)} aria-label="Action type">
                    <option value="command">Run command</option>
                    <option value="url">Open URL</option>
                    <option value="message">Send message</option>
                </select>
                <TextInput
                    placeholder={type === "command" ? "Palette command id" : type === "url" ? "https://example.com" : "Message text"}
                    value={value}
                    onChange={setValue}
                />
                <Button variant="secondary" onClick={addShortcut}>Add shortcut</Button>
            </div>
        </div>
    );
}

function ShortcutsPanel() {
    const [revision, setRevision] = useState(0);
    void revision;

    useEffect(() => subscribePalette(() => setRevision(value => value + 1)), []);

    const builtins = getVisibleCommands().filter(command => !command.id.startsWith(`${OWNER}.`));

    return (
        <Card className="dc-shortcuts">
            <Heading tag="h3">Keyboard shortcuts</Heading>
            <Paragraph>
                Assign global key combinations to any command palette action. Add multiple shortcuts per action. Use a combo with two or
                more keys, e.g. Ctrl+Shift+E. Backspace removes the last shortcut, Escape cancels recording. Shortcuts are saved and
                kept across restarts. Conflicts with other commands or the palette-open hotkey are blocked.
            </Paragraph>

            <CustomShortcutsEditor />

            <Heading tag="h4">Built-in commands</Heading>
            {builtins.map(command => (
                <HotkeyRow key={command.id} id={command.id} title={command.title} section={command.section} />
            ))}
            {builtins.length === 0 && <Paragraph>No palette commands are registered. Enable the Command Palette plugin.</Paragraph>}

            <Heading tag="h4">Custom commands</Heading>
            {getVisibleCommands()
                .filter(command => command.id.startsWith(`${OWNER}.`))
                .map(command => <HotkeyRow key={command.id} id={command.id} title={command.title} section={command.section} />)}
        </Card>
    );
}

const settings = definePluginSettings({
    shortcuts: {
        type: OptionType.CUSTOM,
        default: [] as CustomShortcut[]
    },
    panel: {
        type: OptionType.COMPONENT,
        component: ShortcutsPanel
    }
});

export default definePlugin({
    name: "DaucordShortcuts",
    description: "Manage global keyboard shortcuts for command palette actions and custom commands",
    tags: ["Utility", "Shortcuts"],
    authors: [Devs.Daucord],
    dependencies: ["CommandPalette"],
    enabledByDefault: true,
    settings,

    start() {
        registerCustomCommands();
        notifyPaletteChange();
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
        unregisterOwner(OWNER);
        const entries = SettingsPlugin.customEntries as any[];
        const index = entries.findIndex(entry => entry.key === "daucord_shortcuts");
        if (index !== -1) entries.splice(index, 1);
    }
});
