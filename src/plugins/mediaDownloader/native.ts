/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface FileToSave {
    url: string;
    name: string;
}

export async function saveFiles(dir: string, _files: FileToSave[]) {
    return { dir };
}

export async function folderFor(_name: string) {
    return "";
}

export function openFolder(_dir: string) {}
