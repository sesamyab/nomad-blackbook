import { SPOTS } from "@/data/spots";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createDcaPublisher } from "@sesamy/capsule-server";
import { getPublisherKey } from "@/lib/publisher-key";
import SpotDetailClient from "./SpotDetailClient";

const DOMAIN = "nomad-blackbook.vercel.sesamy.dev";

let publisherPromise: ReturnType<typeof createPublisher> | null = null;

async function createPublisher() {
    const { kid } = await getPublisherKey();
    return createDcaPublisher({
        domain: DOMAIN,
        signingKeyPem: process.env.PUBLISHER_SIGNING_KEY!,
        signingKeyId: kid,
        rotationSecret: process.env.PERIOD_SECRET!,
    });
}

function getPublisher() {
    if (!publisherPromise) publisherPromise = createPublisher();
    return publisherPromise;
}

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

            const publisher = await getPublisher();
            const result = await publisher.render({
                resourceId: `spot-${spot.id}`,
                contentItems: [
                    {
                        contentName: "bodytext",
                        scope: "https://sesamy.dev/digital",
                        content: lockedContent + "\n\nThis is the unlocked article",
                    },
                ],
                issuers: [
                    {
                        issuerName: "sesamy",
                        jwksUri:
                            "https://api2.sesamy.dev/capsule/vendors/acme/.well-known/jwks.json",
                        unlockUrl: `${protocol}://${host}/api/capsule/vendors/acme/unlock`,
                        scopes: ["https://sesamy.dev/digital"],
                    },
                ],
            });

            encryptedHtml = result.html.manifestScript;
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
