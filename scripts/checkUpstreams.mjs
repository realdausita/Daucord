/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Compares the latest upstream commits of the forks Daucord tracks against the
// SHAs recorded in the "Upstream sync check" issue, and updates that issue with
// any fix-like commits we have not picked up yet. Run with --dry-run to print
// the would-be issue body instead of writing it.

const REPOS = ["Vendicated/Vencord", "Equicord/Equicord", "Endcord/Endcord"];
const ISSUE_TITLE = "Upstream sync check";
const DRY_RUN = process.argv.includes("--dry-run");
const THIS_REPO = process.env.GITHUB_REPOSITORY || "realdausita/Daucord";
const TOKEN = process.env.GITHUB_TOKEN || "";

const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "daucord-upstream-check",
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {})
};

async function api(path, options = {}) {
    const res = await fetch(`https://api.github.com${path}`, { headers, ...options });
    if (!res.ok) throw new Error(`${res.status} ${path}: ${await res.text()}`);
    return res.status === 204 ? null : res.json();
}

async function findTrackingIssue() {
    for (let page = 1; page <= 3; page++) {
        const issues = await api(`/repos/${THIS_REPO}/issues?state=open&per_page=100&page=${page}`);
        const found = issues.find(issue => issue.title === ISSUE_TITLE && !issue.pull_request);
        if (found) return found;
        if (issues.length < 100) break;
    }
    return null;
}

function parseMarkers(body) {
    const markers = new Map();
    for (const match of (body ?? "").matchAll(/<!-- upstream:([^=]+)=([0-9a-f]{40}) -->/g)) {
        markers.set(match[1], match[2]);
    }
    return markers;
}

const sections = [];
const newMarkers = new Map();
let anythingNew = false;

for (const repo of REPOS) {
    const info = await api(`/repos/${repo}`);
    const branch = info.default_branch;
    const head = info.pushed_at;
    const latest = await api(`/repos/${repo}/commits/${branch}`);
    const latestSha = latest.sha;
    newMarkers.set(repo, latestSha);
    sections.push({ repo, branch, latestSha, latestDate: head, commits: [] });
}

const existing = DRY_RUN ? null : await findTrackingIssue();
const previous = parseMarkers(existing?.body);

for (const section of sections) {
    const prevSha = previous.get(section.repo);
    if (!prevSha || prevSha === section.latestSha) {
        if (prevSha === section.latestSha) section.status = "up to date";
        else section.status = "baseline recorded";
        continue;
    }

    const compare = await api(`/repos/${section.repo}/compare/${prevSha}...${section.latestSha}`);
    section.commits = compare.commits ?? [];
    section.aheadBy = compare.ahead_by;
    section.filesChanged = compare.files?.length;
    section.status = section.commits.length ? "new commits" : "up to date";
    if (section.commits.length) anythingNew = true;
}

if (!anythingNew && existing) {
    console.log("No new upstream commits since the last check.");
    process.exit(0);
}

const lines = [
    "# Upstream sync check",
    "",
    "Automated summary of new commits in the forks Daucord tracks. Fix-like commits are listed first; check them before the next release.",
    ""
];

for (const section of sections) {
    lines.push(`## ${section.repo} (${section.branch})`);
    lines.push("");
    if (section.status !== "new commits") {
        lines.push(`Status: ${section.status} at \`${section.latestSha.slice(0, 7)}\`.`);
        lines.push("");
        continue;
    }

    const fixes = section.commits.filter(c => /\b(fix|fixed|crash|broken)\b/i.test(c.commit.message.split("\n")[0]));
    lines.push(`Status: **${section.aheadBy} commit(s) ahead** (${section.commits.length} shown by the API), ${section.filesChanged ?? "?"} file(s) changed. Latest: \`${section.latestSha.slice(0, 7)}\` (${section.latestDate}).`);
    lines.push("");
    if (fixes.length) {
        lines.push("Fix-like commits:");
        lines.push("");
        for (const c of fixes.slice(0, 40)) {
            const subject = c.commit.message.split("\n")[0];
            lines.push(`- ${c.sha.slice(0, 7)} ${c.commit.author.date.slice(0, 10)} ${subject}`);
        }
        if (fixes.length > 40) lines.push(`- …and ${fixes.length - 40} more`);
        lines.push("");
    }
}

lines.push("---");
lines.push("Recorded upstream heads (do not edit by hand):");
for (const [repo, sha] of newMarkers) {
    lines.push(`<!-- upstream:${repo}=${sha} -->`);
}
lines.push(`Checked ${new Date().toISOString()}.`);
const body = lines.join("\n");

if (DRY_RUN) {
    console.log(body);
    process.exit(0);
}

if (existing) {
    await api(`/repos/${THIS_REPO}/issues/${existing.number}`, {
        method: "PATCH",
        body: JSON.stringify({ body })
    });
    console.log(`Updated issue #${existing.number}`);
} else {
    const created = await api(`/repos/${THIS_REPO}/issues`, {
        method: "POST",
        body: JSON.stringify({ title: ISSUE_TITLE, body })
    });
    console.log(`Created issue #${created.number}`);
}
