/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Compatibility layer for plugins ported from Vencord forks. It keeps their
// imports working without pulling in another UI or i18n system.

import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { openPrivateChannel } from "@utils/discord";
import { Button, React, RestAPI, Tooltip } from "@webpack/common";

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

export async function rest(method: string, url: string, _body?: unknown, query?: Record<string, unknown>) {
    const fn = (RestAPI as any)[method.toLowerCase()];
    if (!fn) throw new Error(`Unsupported REST method: ${method}`);
    const res = await fn({ url, ...(query ? { query } : {}) });
    return (res as any)?.body ?? res;
}

export function lastSeenText(_userId?: string) {
    return "";
}

export function addToStatusGroup(..._args: any[]) {
    // Status groups are not part of Daucord's UI.
}

export function parseWhen(_text: string) {
    return null;
}

export async function ensureDmChannel(userId: string) {
    void openPrivateChannel(userId);
    return userId;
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

export function FriendPicker(_props: any) {
    return null;
}
