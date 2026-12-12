/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType, PluginNative } from "@utils/types";

const Native = VencordNative.pluginHelpers.ResourceMonitor as PluginNative<typeof import("./native")>;

interface Metrics {
    cpuPercent: number;
    memoryMB: number;
    gpuMemoryMB: number;
    gpuCpuPercent: number;
    processCount: number;
}

const settings = definePluginSettings({
    refreshInterval: {
        type: OptionType.SELECT,
        description: "How often the bar refreshes",
        options: [
            { label: "1 second", value: 1000 },
            { label: "2 seconds", value: 2000, default: true },
            { label: "5 seconds", value: 5000 },
            { label: "10 seconds", value: 10000 }
        ],
        onChange: restartPolling
    },
    theme: {
        type: OptionType.SELECT,
        description: "Bar theme",
        options: [
            { label: "Daucord dark", value: "daucord", default: true },
            { label: "Accent", value: "accent" },
            { label: "Ghost", value: "ghost" },
            { label: "Light", value: "light" }
        ],
        onChange: applyStyle
    },
    position: {
        type: OptionType.SELECT,
        description: "Where the bar floats (it never blocks clicks)",
        options: [
            { label: "Bottom center", value: "bottom-center", default: true },
            { label: "Bottom left", value: "bottom-left" },
            { label: "Bottom right", value: "bottom-right" },
            { label: "Top center", value: "top-center" }
        ],
        onChange: resetCustomPosition
    },
    customPosition: {
        type: OptionType.STRING,
        description: "Custom position saved automatically when you drag the bar (double-click the bar to reset)",
        default: ""
    },
    showGpu: {
        type: OptionType.BOOLEAN,
        description: "Show the GPU process segment",
        default: true,
        onChange: applyStyle
    },
    showFps: {
        type: OptionType.BOOLEAN,
        description: "Show the renderer FPS segment",
        default: true,
        onChange: applyStyle
    },
    showHistory: {
        type: OptionType.BOOLEAN,
        description: "Show a sparkline of recent RAM usage in the bar",
        default: true,
        onChange: applyStyle
    }
});

let bar: HTMLDivElement | null = null;
let ramValue: HTMLSpanElement | null = null;
let cpuValue: HTMLSpanElement | null = null;
let gpuSegment: HTMLSpanElement | null = null;
let gpuValue: HTMLSpanElement | null = null;
let fpsSegment: HTMLSpanElement | null = null;
let fpsValue: HTMLSpanElement | null = null;
let timer = 0;
let raf = 0;
let frames = 0;
let fps = 0;
let lastFpsAt = 0;
let lastMetrics: Metrics | null = null;
let sparkCanvas: HTMLCanvasElement | null = null;
const history: number[] = [];

const THEMES: Record<string, { background: string; color: string; border: string; label: string; }> = {
    daucord: { background: "rgba(32, 32, 33, 0.92)", color: "#ffffff", border: "1px solid rgba(255, 255, 255, 0.14)", label: "#a5b4fc" },
    accent: { background: "rgb(124, 108, 240)", color: "#ffffff", border: "1px solid rgba(255, 255, 255, 0.25)", label: "rgba(255, 255, 255, 0.75)" },
    ghost: { background: "rgba(0, 0, 0, 0.35)", color: "#e3e5e8", border: "1px solid rgba(255, 255, 255, 0.08)", label: "rgba(227, 229, 232, 0.7)" },
    light: { background: "rgba(255, 255, 255, 0.92)", color: "#111214", border: "1px solid rgba(0, 0, 0, 0.14)", label: "#6d6f78" }
};

const POSITIONS: Record<string, Partial<CSSStyleDeclaration>> = {
    "bottom-center": { left: "50%", right: "", top: "", bottom: "86px", transform: "translateX(-50%)" },
    "bottom-left": { left: "16px", right: "", top: "", bottom: "86px", transform: "" },
    "bottom-right": { left: "", right: "16px", top: "", bottom: "86px", transform: "" },
    "top-center": { left: "50%", right: "", top: "56px", bottom: "", transform: "translateX(-50%)" }
};

function makeSegment(label: string) {
    const wrap = document.createElement("span");
    wrap.style.display = "inline-flex";
    wrap.style.alignItems = "baseline";
    wrap.style.gap = "6px";
    wrap.style.whiteSpace = "nowrap";

    const key = document.createElement("span");
    key.textContent = label;
    key.style.fontSize = "10px";
    key.style.fontWeight = "700";
    key.style.letterSpacing = "0.08em";
    key.style.textTransform = "uppercase";
    key.className = "daucord-resource-monitor-label";

    const value = document.createElement("span");
    value.textContent = "—";
    value.style.fontVariantNumeric = "tabular-nums";

    wrap.append(key, value);
    return { wrap, value };
}

function onBarPointerDown(e: PointerEvent) {
    if (!bar || e.button !== 0) return;
    const rect = bar.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;
    bar.style.left = rect.left + "px";
    bar.style.top = rect.top + "px";
    bar.style.right = "auto";
    bar.style.bottom = "auto";
    bar.style.transform = "none";

    const move = (ev: PointerEvent) => {
        if (!bar) return;
        const maxX = Math.max(0, window.innerWidth - rect.width);
        const maxY = Math.max(0, window.innerHeight - rect.height);
        const x = Math.min(Math.max(0, ev.clientX - offsetX), maxX);
        const y = Math.min(Math.max(0, ev.clientY - offsetY), maxY);
        bar.style.left = x + "px";
        bar.style.top = y + "px";
    };
    const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        if (!bar) return;
        const r = bar.getBoundingClientRect();
        settings.store.customPosition = Math.round(r.left) + "," + Math.round(r.top);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
}

function buildBar() {
    bar = document.createElement("div");
    bar.id = "daucord-resource-monitor";
    bar.style.position = "fixed";
    bar.style.zIndex = "9999";
    bar.style.display = "flex";
    bar.style.alignItems = "center";
    bar.style.gap = "16px";
    bar.style.padding = "6px 16px";
    bar.style.borderRadius = "999px";
    bar.style.fontSize = "12px";
    bar.style.fontFamily = "\"Segoe UI\", system-ui, sans-serif";
    bar.style.boxShadow = "0 4px 16px rgba(0, 0, 0, 0.35)";
    bar.style.pointerEvents = "auto";
    bar.style.cursor = "grab";
    bar.style.userSelect = "none";

    const ram = makeSegment("RAM");
    const cpu = makeSegment("CPU");
    const gpu = makeSegment("GPU");
    const fpsSeg = makeSegment("FPS");
    ramValue = ram.value;
    cpuValue = cpu.value;
    gpuSegment = gpu.wrap;
    gpuValue = gpu.value;
    fpsSegment = fpsSeg.wrap;
    fpsValue = fpsSeg.value;

    sparkCanvas = document.createElement("canvas");
    sparkCanvas.width = 56;
    sparkCanvas.height = 14;
    sparkCanvas.style.display = "block";

    bar.append(ram.wrap, cpu.wrap, gpu.wrap, fpsSeg.wrap, sparkCanvas);
    bar.addEventListener("pointerdown", onBarPointerDown);
    bar.addEventListener("dblclick", () => {
        settings.store.customPosition = "";
        applyStyle();
    });
    document.body.appendChild(bar);
    applyStyle();
}

function parseCustomPosition() {
    const parts = settings.store.customPosition.split(",");
    if (parts.length !== 2) return null;
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
}

function resetCustomPosition() {
    settings.store.customPosition = "";
    applyStyle();
}

function applyStyle() {
    if (!bar) return;
    const theme = THEMES[settings.store.theme] ?? THEMES.daucord;
    const pos = POSITIONS[settings.store.position] ?? POSITIONS["bottom-center"];

    bar.style.background = theme.background;
    bar.style.color = theme.color;
    bar.style.border = theme.border;
    bar.style.left = pos.left ?? "";
    bar.style.right = pos.right ?? "";
    bar.style.top = pos.top ?? "";
    bar.style.bottom = pos.bottom ?? "";
    bar.style.transform = pos.transform ?? "";

    const custom = parseCustomPosition();
    if (custom) {
        bar.style.left = custom.x + "px";
        bar.style.top = custom.y + "px";
        bar.style.right = "auto";
        bar.style.bottom = "auto";
        bar.style.transform = "none";
    }

    bar.querySelectorAll(".daucord-resource-monitor-label").forEach(el => {
        (el as HTMLElement).style.color = theme.label;
    });

    if (gpuSegment) gpuSegment.style.display = settings.store.showGpu ? "" : "none";
    if (fpsSegment) fpsSegment.style.display = settings.store.showFps ? "" : "none";
    if (sparkCanvas) sparkCanvas.style.display = settings.store.showHistory ? "" : "none";
}

function formatMB(mb: number) {
    if (!Number.isFinite(mb) || mb < 0) return "—";
    if (mb >= 1024) return (mb / 1024).toFixed(2) + " GB";
    return Math.round(mb) + " MB";
}

function render() {
    if (!bar || !ramValue || !cpuValue || !gpuValue || !fpsValue) return;
    const m = lastMetrics;
    ramValue.textContent = m ? formatMB(m.memoryMB) : "—";
    cpuValue.textContent = m ? "%" + Math.round(m.cpuPercent) : "—";
    gpuValue.textContent = m ? formatMB(m.gpuMemoryMB) + " · %" + Math.round(m.gpuCpuPercent) : "—";
    fpsValue.textContent = String(fps);
    drawSparkline();

    const heap = (performance as unknown as { memory?: { usedJSHeapSize: number; }; }).memory?.usedJSHeapSize;
    bar.title = m
        ? "Discord (" + m.processCount + " processes)" +
          (heap != null ? "\nJS heap: " + formatMB(heap / 1048576) : "")
        : "Resource Monitor";
}

function drawSparkline() {
    if (!sparkCanvas) return;
    const ctx = sparkCanvas.getContext("2d");
    if (!ctx) return;
    const w = sparkCanvas.width;
    const h = sparkCanvas.height;
    ctx.clearRect(0, 0, w, h);
    if (history.length < 2) return;
    const min = Math.min(...history);
    const max = Math.max(...history);
    const range = max - min || 1;
    ctx.beginPath();
    history.forEach((v, i) => {
        const x = i / (history.length - 1) * (w - 2) + 1;
        const y = h - 2 - ((v - min) / range) * (h - 4);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = (THEMES[settings.store.theme] ?? THEMES.daucord).label;
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

async function poll() {
    try {
        lastMetrics = await Native.getMetrics() as Metrics;
        history.push(lastMetrics.memoryMB);
        if (history.length > 30) history.shift();
    } catch {
        lastMetrics = null;
    }
    render();
}

function startPolling() {
    stopPollingTimer();
    lastFpsAt = performance.now();
    frames = 0;
    timer = window.setInterval(() => { void poll(); }, settings.store.refreshInterval);
    void poll();
}

function stopPollingTimer() {
    if (timer) {
        window.clearInterval(timer);
        timer = 0;
    }
}

function restartPolling() {
    if (!bar) return;
    startPolling();
}

function countFrame() {
    frames++;
    const now = performance.now();
    const elapsed = now - lastFpsAt;
    if (elapsed >= 500) {
        fps = Math.round(frames * 1000 / elapsed);
        frames = 0;
        lastFpsAt = now;
        if (lastMetrics) render();
    }
    raf = requestAnimationFrame(countFrame);
}

export default definePlugin({
    name: "ResourceMonitor",
    description: "Small bar showing Discord's RAM and CPU usage (from Electron's app metrics), the GPU process usage and renderer FPS. Refresh rate, theme and position are configurable.",
    tags: ["Utility", "Appearance"],
    authors: [Devs.Daucord],
    settings,

    start() {
        if (bar) return;
        buildBar();
        startPolling();
        raf = requestAnimationFrame(countFrame);
    },

    stop() {
        stopPollingTimer();
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        bar?.remove();
        bar = null;
        ramValue = cpuValue = gpuValue = fpsValue = null;
        gpuSegment = fpsSegment = null;
        lastMetrics = null;
        history.length = 0;
        sparkCanvas = null;
        fps = 0;
        frames = 0;
    }
});
