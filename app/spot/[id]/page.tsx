import { SPOTS } from "@/data/spots";
import { notFound } from "next/navigation";
import { createCmsServer, createTotpKeyProvider } from "@sesamy/capsule-server";
import SpotDetailClient from "./SpotDetailClient";

const MASTER_SECRET =
    process.env.CAPSULE_MASTER_SECRET || "dev-master-secret-change-in-production";
const TIER = "premium";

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

            const totp = createTotpKeyProvider({ masterSecret: MASTER_SECRET });
            const cms = createCmsServer({
                getKeys: (keyIds) => totp.getKeys(keyIds),
            });

            encryptedHtml = (await cms.encrypt(
                `spot-${spot.id}`,
                lockedContent,
                {
                    keyIds: [TIER],
                    format: "html",
                    htmlTag: "div",
                    htmlClass: "capsule-locked",
                    placeholder:
                        '<p class="text-muted-foreground italic">Subscribe to unlock the full guide.</p>',
                }
            )) as string;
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
