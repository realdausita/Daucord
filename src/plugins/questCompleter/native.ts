/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { fetchActivityProtocol } from "@plugins/questCompleter/activityProtocol";

export function getActivityProtocolNative(_: Electron.IpcMainInvokeEvent, applicationId: string) {
    return fetchActivityProtocol(applicationId, async url => {
        const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10 * 1000) });
        if (!response.ok) throw new Error(`Failed to load the activity client (${response.status})`);
        return response.text();
    });
}

// Requests run in the main process to avoid the activity proxy's renderer CORS restrictions.
export async function activityProxyPostNative(
    _: Electron.IpcMainInvokeEvent,
    url: string,
    headers: Record<string, string>,
    body: unknown
): Promise<{ status: number; ok: boolean; body: any; }> {
    // This runs in the privileged main process with renderer-supplied values,
    // so validate the URL is https on an {appId}.discordsays.com host before
    // fetching it
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || !/^\d+\.discordsays\.com$/.test(parsed.hostname)) {
        return { status: 0, ok: false, body: { error: "refused: not a discordsays activity host" } };
    }

    // redirect:"error" so a 3xx can't bounce the X-Auth-Token / proxy-ticket
    // Referer to another host from the CSP-free main process; the acf
    // endpoints answer 200/4xx directly
    const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(10 * 1000)
    });

    return {
        status: response.status,
        ok: response.ok,
        body: await response.json().catch(() => null)
    };
}
