/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export function AutoCompleteIcon(props: any) {
    return (
        <svg
            width={props?.width ?? 24}
            height={props?.height ?? 24}
            viewBox="0 0 24 24"
            fill="currentColor"
            fillRule="evenodd"
        >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
        </svg>
    );
}

export function StopCompletingIcon(props: any) {
    return (
        <svg
            width={props?.width ?? 24}
            height={props?.height ?? 24}
            viewBox="0 0 24 24"
            fill="currentColor"
            fillRule="evenodd"
        >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-4 6h8v8H8V8z" />
        </svg>
    );
}
