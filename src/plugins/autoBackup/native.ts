/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { app, IpcMainInvokeEvent } from "electron";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "fs";
import { join } from "path";

function backupDir() {
    return join(app.getPath("appData"), "Daucord", "backups");
}

export function writeBackup(_event: IpcMainInvokeEvent, json: string, keep: number) {
    const dir = backupDir();
    mkdirSync(dir, { recursive: true });

    const path = join(dir, `backup-${Date.now()}.json`);
    writeFileSync(path, json, "utf8");

    const files = readdirSync(dir).filter(name => /^backup-\d+\.json$/.test(name)).sort();
    while (files.length > keep) {
        const old = files.shift();
        if (old && existsSync(join(dir, old))) rmSync(join(dir, old), { force: true });
    }

    return path;
}

export function listBackups(_event: IpcMainInvokeEvent) {
    const dir = backupDir();
    if (!existsSync(dir)) return [];
    return readdirSync(dir).filter(name => /^backup-\d+\.json$/.test(name)).sort().reverse();
}
