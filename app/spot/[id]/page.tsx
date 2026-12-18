import { SPOTS } from "@/data/spots";
import { notFound } from "next/navigation";
import { renderLockedSpot } from "@/lib/dca-publisher";
import SpotDetailClient from "./SpotDetailClient";

// Encrypt on every request, so pages never outlive a rotated issuer key
export const dynamic = "force-dynamic";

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

            encryptedHtml = await renderLockedSpot(
                spot.id,
                lockedContent + "\n\nThis is the unlocked article",
            );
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
