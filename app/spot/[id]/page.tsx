import { SPOTS } from "@/data/spots";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createDcaPublisher } from "@sesamy/capsule-server";
import SpotDetailClient from "./SpotDetailClient";

const DOMAIN = "nomad-blackbook.vercel.sesamy.dev";

const publisher = createDcaPublisher({
    domain: DOMAIN,
    signingKeyPem: process.env.PUBLISHER_SIGNING_KEY!,
    periodSecret: process.env.PERIOD_SECRET!,
});

export function generateStaticParams() {
    return SPOTS.map((spot) => ({ id: spot.id }));
}

export default async function SpotDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const spot = SPOTS.find((s) => s.id === id);

    if (!spot) {
        notFound();
    }

    let firstParagraph: string | undefined;
    let encryptedHtml: string | undefined;

    if (spot.longDescription) {
        const paragraphs = spot.longDescription.split("\n\n");
        firstParagraph = paragraphs[0];

        if (paragraphs.length > 1) {
            const lockedContent = paragraphs.slice(1).join("\n\n");

            const headersList = await headers();
            const host = headersList.get("host") ?? DOMAIN;
            const protocol = host.startsWith("localhost") ? "http" : "https";

            const result = await publisher.render({
                resourceId: `spot-${spot.id}`,
                contentItems: [
                    {
                        contentName: "bodytext",
                        keyName: "https://sesamy.dev/digital",
                        content: lockedContent + "\n\nThis is the unlocked article",
                    },
                ],
                issuers: [
                    {
                        issuerName: "sesamy",
                        publicKeyPem: process.env.ISSUER_ECDH_PUBLIC_KEY!,
                        keyId: "2025-10",
                        unlockUrl: `${protocol}://${host}/api/capsule/vendors/acme/unlock`,
                        keyNames: ["https://sesamy.dev/digital"],
                    },
                ],
            });

            encryptedHtml = [
                result.html.dcaDataScript,
                result.html.sealedContentTemplate,
            ].join("\n");
        }
    }

    // Pass a serializable version of the spot (no image imports)
    const spotData = {
        ...spot,
        // strip longDescription — the server already split it
        longDescription: undefined,
    };

    return (
        <SpotDetailClient
            spot={spotData}
            firstParagraph={firstParagraph}
            encryptedHtml={encryptedHtml}
        />
    );
}
