/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { definePluginSettings, useSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { React, TextInput } from "@webpack/common";

const settings = definePluginSettings({
    snippets: {
        type: OptionType.CUSTOM,
        default: {} as Record<string, string>
    },
    manager: {
        type: OptionType.COMPONENT,
        component: SnippetManager
    }
});

async function applySnippet(css: string) {
    if (!IS_WEB) {
        const current = await VencordNative.quickCss.get() as string;
        void VencordNative.quickCss.set(`${current}\n\n${css}`);
    }
}

function SnippetManager() {
    const { snippets } = useSettings(["snippets.*"] as any) as any;
    const [name, setName] = React.useState("");
    const [css, setCss] = React.useState("");
    const list = (snippets as Record<string, string>) ?? {};

    return (
        <Card className="dc-snippets">
            <Heading tag="h3">QuickCSS Snippets</Heading>
            <Paragraph>Save CSS pieces and apply them to QuickCSS without editing the whole file.</Paragraph>
            <div className="dc-snippets-row">
                <TextInput placeholder="Snippet name" value={name} onChange={setName} />
                <Button variant="secondary" onClick={() => {
                    if (!name.trim() || !css.trim()) return;
                    const next = { ...list, [name.trim()]: css };
                    (settings.store as any).snippets = next;
                    setName("");
                    setCss("");
                }}>Save</Button>
            </div>
            <textarea
                className="dc-snippets-editor"
                placeholder="CSS..."
                value={css}
                onChange={event => setCss(event.target.value)}
            />
            {Object.entries(list).map(([key, value]) => (
                <div key={key} className="dc-snippets-row">
                    <Paragraph>{key}</Paragraph>
                    <Button variant="secondary" onClick={() => applySnippet(value)}>Apply</Button>
                    <Button variant="dangerSecondary" onClick={() => {
                        const next = { ...list };
                        delete next[key];
                        (settings.store as any).snippets = next;
                    }}>Delete</Button>
                </div>
            ))}
        </Card>
    );
}

export default definePlugin({
    name: "QuickCssSnippets",
    description: "Save and apply small CSS snippets from Daucord settings",
    tags: ["Appearance", "Utility"],
    authors: [Devs.Daucord],
    settings
});
