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
import { getDiagnosticsSnapshot } from "@plugins/clientDiagnostics";
import { Devs } from "@utils/constants";
import { getPluginStartRecords, loadPluginHealth } from "@utils/pluginHealth";
import definePlugin from "@utils/types";
import { useState } from "@webpack/common";
import { patchFailures } from "@webpack/patcher";

const SLOW_MS = 20;

function HealthPanel() {
    const [revision, setRevision] = useState(0);
    const [refreshing, setRefreshing] = useState(false);
    const [updatedAt, setUpdatedAt] = useState("");
    const [copied, setCopied] = useState(false);
    void revision;
    const records = getPluginStartRecords();
    const failed = records.filter(record => !record.ok);
    const slow = records.filter(record => record.ok && record.ms > SLOW_MS);
    const failures = patchFailures;
    const topMemory = getDiagnosticsSnapshot(5).filter(entry => entry.heapNetBytes > 0);

    function refresh() {
        setRefreshing(true);
        window.setTimeout(() => {
            setRevision(value => value + 1);
            setUpdatedAt(new Date().toLocaleTimeString());
            setRefreshing(false);
        }, 350);
    }

    async function copyReport() {
        const report = JSON.stringify({
            generatedAt: new Date().toISOString(),
            failed: failed.length,
            slow: slow.length,
            failedPatches: failures.map(failure => ({ plugin: failure.plugin, reason: failure.reason, moduleId: failure.moduleId, match: failure.match })),
            topHeapGrowth: topMemory.map(entry => ({ name: entry.name, heapMB: +(entry.heapNetBytes / 1048576).toFixed(2), cpuMs: Math.round(entry.cpuMs), calls: entry.calls, errors: entry.errors })),
            records: records.map(record => ({ name: record.name, ms: Math.round(record.ms), ok: record.ok }))
        }, null, 2);

        try {
            await navigator.clipboard.writeText(report);
        } catch {
            const area = document.createElement("textarea");
            area.value = report;
            document.body.appendChild(area);
            area.select();
            document.execCommand("copy");
            area.remove();
        }

        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    }

    return (
        <Card className="dc-health">
            <Heading tag="h3">Plugin health</Heading>
            <Paragraph>Startup timings are recorded while plugins load. Reload Discord to collect them again.</Paragraph>
            <div className="dc-health-row">
                <Button variant="secondary" disabled={refreshing} onClick={refresh}>
                    {refreshing ? "Refreshing..." : "Refresh"}
                </Button>
                <Button variant="secondary" disabled={records.length === 0} onClick={() => void copyReport()}>
                    {copied ? "Copied" : "Copy report"}
                </Button>
                <span>{records.length} started · {failed.length} failed · {slow.length} slow · {failures.length} failed patches</span>
            </div>
            {updatedAt && <Paragraph className="dc-health-updated">Updated at {updatedAt}</Paragraph>}
            {failed.length > 0 && (
                <div>
                    <Heading tag="h4">Failed to start</Heading>
                    {failed.map(record => <Paragraph key={record.name}>{record.name} · {record.ms.toFixed(0)}ms</Paragraph>)}
                </div>
            )}
            {slow.length > 0 && (
                <div>
                    <Heading tag="h4">Slower than {SLOW_MS}ms</Heading>
                    {slow.map(record => <Paragraph key={record.name}>{record.name} · {record.ms.toFixed(0)}ms</Paragraph>)}
                </div>
            )}
            {failures.length > 0 && (
                <div>
                    <Heading tag="h4">Failed patches ({failures.length})</Heading>
                    <Paragraph>Patches that did not apply since launch. Usually a Discord update moved the code they target, and that plugin may be partly broken until someone fixes the patch. More appear as you use Discord.</Paragraph>
                    {failures.slice(0, 30).map((failure, i) => (
                        <Paragraph key={`${failure.plugin}|${failure.match}|${i}`} className="dc-health-match" title={failure.match}>
                            {failure.plugin} · {failure.reason} · module {failure.moduleId}
                        </Paragraph>
                    ))}
                    {failures.length > 30 && <Paragraph>and {failures.length - 30} more not shown.</Paragraph>}
                </div>
            )}
            {topMemory.length > 0 ? (
                <div>
                    <Heading tag="h4">Top heap growth (Client Diagnostics)</Heading>
                    {topMemory.map(entry => (
                        <Paragraph key={entry.name}>
                            {entry.name} · +{(entry.heapNetBytes / 1048576).toFixed(1)} MB · {Math.round(entry.cpuMs)}ms CPU · {entry.calls} calls
                        </Paragraph>
                    ))}
                </div>
            ) : (
                <Paragraph>Heap data shows up here while Client Diagnostics is collecting. If it stays empty, enable Client Diagnostics in its settings.</Paragraph>
            )}
            {failed.length === 0 && slow.length === 0 && records.length > 0 && (
                <Paragraph>All recorded plugins started within {SLOW_MS}ms.</Paragraph>
            )}
            {records.length === 0 && <Paragraph>No startup data yet.</Paragraph>}
        </Card>
    );
}

export default definePlugin({
    name: "DaucordPluginHealth",
    description: "Shows failed patches, slow startups and heap-heavy plugins in settings",
    tags: ["Utility"],
    authors: [Devs.Daucord],
    start() {
        void loadPluginHealth();
        SettingsPlugin.customEntries.push({
            key: "daucord_plugin_health",
            title: "Plugin Health",
            panelTitle: "Plugin Health",
            Component: HealthPanel,
            Icon: () => (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M12 2a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm1 13h-2v-2h2v2Zm0-4h-2V7h2v4Z" />
                </svg>
            )
        });
    },

    stop() {
        const entries = SettingsPlugin.customEntries as any[];
        const index = entries.findIndex(entry => entry.key === "daucord_plugin_health");
        if (index !== -1) entries.splice(index, 1);
    }
});
