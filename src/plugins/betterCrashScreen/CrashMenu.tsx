/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { Button } from "@components/Button";
import { CodeBlock } from "@components/CodeBlock";
import ErrorBoundary from "@components/ErrorBoundary";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { gitHash, gitRemote } from "@shared/vencordUserAgent";
import { copyToClipboard } from "@utils/clipboard";
import { classNameFactory } from "@utils/css";
import { getIntlMessage } from "@utils/discord";
import { findCssClassesLazy } from "@webpack";
import { Text, useState } from "@webpack/common";

const cl = classNameFactory("vc-bcm-");
const Classes = findCssClassesLazy("wrapper", "note", "image", "text", "title");

export default function CrashMenu({ error }: { error: { stack: string; message?: string; }; }) {
    const [copied, setCopied] = useState<boolean>();

    const copyError = async () => {
        // Toasts don't work when discord has crashed so we just change the button text instead!!!
        setCopied(true);
        await copyToClipboard(error.stack);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <ErrorBoundary noop>
            <Flex justifyContent="center" alignItems="center" className={Classes.wrapper}>
                <div className={cl("crash-content")}>
                    <div className={Classes.image} />
                    <div className={Classes.text}>
                        <Heading tag="h2" className={Classes.title}>
                            {getIntlMessage("UNSUPPORTED_BROWSER_TITLE") || "Well, this is awkward"}
                        </Heading>

                        <Paragraph color="text-muted" className={Classes.note}>
                            <span style={{ display: "block" }}>Looks like Daucord has crashed!</span>
                            <span style={{ display: "block" }} className={Margins.bottom16}>We cannot track the error so you'll have to wait for a fix.</span>

                            <span style={{ display: "block" }} className={Margins.bottom8}>Submitting the crash log or showing a screenshot in our support server would help!</span>

                            {IS_DEV && <Paragraph color="text-feedback-warning">
                                You're on a custom build of Daucord, asking for support is limited.
                            </Paragraph>}
                        </Paragraph>
                    </div>

                    {error?.message && (
                        <div style={{ width: "100%" }}>
                            <Text>Error Message</Text>
                            <CodeBlock content={error.message} lang="" />
                        </div>
                    )}

                    <Flex justifyContent="center" flexDirection="row" gap="16px">
                        <Button
                            onClick={() => location.reload()}
                            variant="secondary"
                        >
                            {getIntlMessage("ERRORS_RELOAD")}
                        </Button>
                        {error && (
                            <Button
                                onClick={copyError}
                            >
                                {copied ? getIntlMessage("COPIED") : "Copy Error Details"}
                            </Button>
                        )}

                    </Flex>

                    <Text variant="body-xs/normal" color="text-muted" className={cl("crash-footer")}>
                        {gitRemote} • {gitHash}
                    </Text>
                </div>
            </Flex >
        </ErrorBoundary >
    );
}
