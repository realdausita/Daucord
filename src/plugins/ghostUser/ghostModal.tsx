/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Flex } from "@components/Flex";
import { Paragraph } from "@components/Paragraph";
import { classNameFactory } from "@utils/css";
import { getIntlMessage } from "@utils/discord";
import { wordsToTitle } from "@utils/text";
import type { DefinedSettings } from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { Avatar, ChannelActionCreators, ChannelStore, Clickable, Modal, openModalLazy, showToast, Text, UserStore } from "@webpack/common";
import type { ReactNode } from "react";

interface GhostModalProps {
    userId: string;
    settings: DefinedSettings;
    ModalProps: RenderModalProps;
}

const cl = classNameFactory("vc-gu-");

function CircleCheckIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ color: "var(--icon-muted)", flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
            <path d="m8.5 12.2 2.4 2.4 4.6-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
    );
}

function TopicsIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ color: "var(--icon-muted)", flexShrink: 0 }}>
            <path d="M4 4h16v11H10l-5 4.5V4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none" />
            <path d="M8 9h8M8 12h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    );
}

interface DetailSectionProps {
    title: string;
    description: string;
    icon?: ReactNode;
}

function DetailSection({ title, description, icon }: DetailSectionProps) {
    return (
        <div className={cl("detail-section")}>
            <div className={cl("section-row")}>
                {icon}
                <Flex flexDirection="column" gap="2px">
                    <Text variant="body-md/semibold">{title}</Text>
                    <Paragraph color="text-subtle">{description}</Paragraph>
                </Flex>
            </div>
        </div>
    );
}

function GhostModal({ userId, settings, ModalProps }: GhostModalProps) {
    const user = UserStore.getUser(userId);

    function ghostUser() {
        const users = settings.store.users ?? [];
        const index = users.indexOf(userId);

        if (index > -1) {
            users.splice(index, 1);
        } else {
            users.push(userId);
        }

        settings.store.users = users;
        ModalProps.onClose?.();
        showToast({ text: `${user.globalName || user.username} ghosted`, variant: "success" });
    }

    function closeDm() {
        ChannelActionCreators.closePrivateChannel(ChannelStore.getDMFromUserId(user.id));
        ModalProps.onClose?.();
    }

    return (
        <Modal title={
            <div className={cl("header")}>
                <Avatar className={cl("avatar-container")} size="SIZE_80" src={user.getAvatarURL()} />
                <div>
                    <Text color="text-strong" tag="h3" variant="heading-xl/semibold">{wordsToTitle(["Ghost", user.globalName || user.username, "?"])}</Text>
                    <Paragraph size="md" color="text-subtle">Ignore this user in a rude way</Paragraph>
                </div>
            </div>
        }
            actions={[
                { variant: "secondary", text: getIntlMessage("CANCEL"), onClick: ModalProps.onClose },
                { text: "Ghost", variant: "primary", onClick: ghostUser }
            ]}
            {...ModalProps}
        >
            <div>
                <DetailSection
                    title="Have space"
                    description="Live a life without this user in the way"
                    icon={<CircleCheckIcon />}
                />
                <DetailSection
                    title="Have their notifications and activity"
                    description="Everything is the same"
                    icon={<CircleCheckIcon />}
                />
                <DetailSection
                    title="Cannot Chat"
                    description="You won't be able to speak or chat with them"
                    icon={<TopicsIcon />}
                />
                <Flex justifyContent="center">
                    <Clickable onClick={closeDm}>
                        <Text className={cl("suggestion-text")}>Close DM Instead</Text>
                    </Clickable>
                </Flex>
            </div>
        </Modal >
    );
}

export function openGhostModal(userId: string, settings: DefinedSettings) {
    openModalLazy(async () => {
        return props => <GhostModal userId={userId} settings={settings} ModalProps={props} />;
    });
}
