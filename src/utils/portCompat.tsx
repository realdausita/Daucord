/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { openPrivateChannel } from "@utils/discord";
import { Button, ChannelStore, PresenceStore, React, RelationshipStore, RestAPI, Tooltip, UserStore } from "@webpack/common";

import {
    ModalCloseButton,
    ModalContent,
    ModalFooter,
    ModalHeader,
    ModalRoot
} from "./modal";

export { ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalRoot };

export const gitHash = "daucord";

export const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export async function rest(method: string, url: string, body?: unknown, query?: Record<string, unknown>) {
    const fn = (RestAPI as any)[method.toLowerCase()];
    if (!fn) throw new Error(`Unsupported REST method: ${method}`);
    const res = await fn({ url, ...(body === undefined ? {} : { body }), ...(query ? { query } : {}) });
    return (res as any)?.body ?? res;
}

// Session-local last-seen tracking for compat consumers (WhoIs, FriendGroups).
// A user is only tracked after something asks about them, so this never walks
// the whole presence store; the timestamp is the moment we first watched them
// go offline in this session, never a guess from before the client started.
const lastSeenOnline = new Map<string, boolean>();
const lastSeenOfflineAt = new Map<string, number>();
let lastSeenListenerAttached = false;

function isPresenceOnline(status: string | undefined) {
    return status != null && status !== "offline" && status !== "invisible";
}

function trackLastSeen(userId: string) {
    if (!lastSeenOnline.has(userId)) {
        lastSeenOnline.set(userId, isPresenceOnline(PresenceStore.getStatus(userId)));
        if (lastSeenOnline.size > 1000) {
            const oldest = lastSeenOnline.keys().next().value as string | undefined;
            if (oldest) {
                lastSeenOnline.delete(oldest);
                lastSeenOfflineAt.delete(oldest);
            }
        }
    }

    if (!lastSeenListenerAttached) {
        lastSeenListenerAttached = true;
        // Seed friends up front: FriendGroups only asks while someone is offline,
        // so without this the online -> offline moment would already be in the past.
        try {
            for (const id of RelationshipStore.getFriendIDs()) {
                if (!lastSeenOnline.has(id)) lastSeenOnline.set(id, isPresenceOnline(PresenceStore.getStatus(id)));
            }
        } catch { }
        PresenceStore.addChangeListener(() => {
            for (const id of lastSeenOnline.keys()) {
                const online = isPresenceOnline(PresenceStore.getStatus(id));
                if (lastSeenOnline.get(id) === true && !online) lastSeenOfflineAt.set(id, Date.now());
                lastSeenOnline.set(id, online);
            }
        });
    }
}

function formatLastSeen(at: number) {
    const seconds = Math.max(0, Math.floor((Date.now() - at) / 1000));
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(at).toLocaleDateString();
}

export function lastSeenText(userId?: string) {
    if (!userId) return "";
    try {
        trackLastSeen(userId);
        if (isPresenceOnline(PresenceStore.getStatus(userId))) return "online now";
        const at = lastSeenOfflineAt.get(userId);
        return at == null ? "" : formatLastSeen(at);
    } catch {
        return "";
    }
}

export function addToStatusGroup(children: any[], item: any) {
    children.splice(-1, 0, item);
}

export function parseWhen(text: string): number | null {
    const parsed = Date.parse(text);
    return Number.isNaN(parsed) ? null : parsed;
}

export async function ensureDmChannel(userId: string): Promise<string | null> {
    const result = await Promise.resolve(openPrivateChannel(userId));
    if (typeof result === "string") return result;

    for (let attempt = 0; attempt < 20; attempt++) {
        const channelId = ChannelStore.getDMFromUserId(userId);
        if (channelId) return channelId;
        await sleep(150);
    }
    return null;
}

export function CompatIcon(props: any) {
    return <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" {...props} />;
}

export const Icons: any = new Proxy({}, { get: () => CompatIcon });

export const Buttons = { Button };

export function InlineNotice(props: any) {
    return <div className="vc-port-notice">{props.message}</div>;
}

export function RichTooltip(props: any) {
    return <Tooltip text={String(props.body ?? "")}>{props.children as any}</Tooltip>;
}

export function ExpandableCard(props: any) {
    return <Card>{props.children}</Card>;
}

export const ExpandableSection = ExpandableCard;

export function SectionHeader(props: any) {
    return <Heading tag="h3">{props.title}{props.children}</Heading>;
}

export function FriendPicker({ value, onChange, placeholder }: any) {
    const friends = RelationshipStore.getFriendIDs().map(id => UserStore.getUser(id)).filter(Boolean);
    return (
        <select
            className="vc-port-friend-picker"
            value={value?.id ?? ""}
            aria-label={placeholder ?? "Pick a friend"}
            onChange={event => onChange(UserStore.getUser(event.currentTarget.value) ?? null)}
        >
            <option value="">{placeholder ?? "Pick a friend…"}</option>
            {friends.map((user: any) => <option key={user.id} value={user.id}>{user.globalName || user.username}</option>)}
        </select>
    );
}
