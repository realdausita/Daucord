/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 nin0
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { HeadphonesIcon } from "@components/Icons";
import { Text } from "@components/Text";
import { useEffect, useState } from "@webpack/common";

import pl, { Native, settings, SongLinkResult } from ".";
import { Providers } from "./Providers";

interface SongLinkerProps {
    url: string;
    onResolved?: (url: string, result: SongLinkResult) => void;
}

export default function SongLinker({ url, onResolved }: SongLinkerProps) {
    const [songData, setSongData] = useState<SongLinkResult>();

    useEffect(() => {
        async function doStuff() {
            let sd: SongLinkResult;
            if (pl.cache[url]) {
                sd = pl.cache[url];
            } else {
                sd = await Native.getTrackData(url);
                pl.addToCache(url, sd);
            }
            setSongData(sd);
            onResolved?.(url, sd);
        }
        doStuff();
    }, [url]);

    return <Text>
        {
            songData ? <Card style={{
                padding: "10px 15px"
            }}>
                <div>
                    <Text style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 600, fontSize: "1.05rem" }}>
                        <HeadphonesIcon /> {songData.info?.title} - {songData.info?.artist}
                    </Text>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "10px", marginTop: "10px" }}>
                        {
                            Object.keys(songData.links).map(service => {
                                const serviceSettings = settings.store.servicesSettings[service];
                                if (serviceSettings && !serviceSettings.enabled) return null;

                                const provider = (Providers as Record<string, { name: string; logo: string; native?: boolean; } | undefined>)[service];
                                const link = songData.links[service];
                                const target = serviceSettings?.openInNative && provider?.native && link.nativeUri
                                    ? link.nativeUri
                                    : link.url;

                                return <Button key={`${service}-${url}`} style={{
                                    width: "20px !important"
                                }} variant="secondary" onClick={() => VencordNative.native.openExternal(target)}>
                                    {provider?.logo
                                        ? <img
                                            src={provider.logo}
                                            alt={`${provider.name} logo`}
                                            style={{ width: 16, height: 16, objectFit: "contain", display: "block" }}
                                        />
                                        : service}
                                </Button>;
                            })
                        }
                    </div>
                </div>
            </Card> : <Text>Loading song link...</Text>
        }
    </Text >;
}
