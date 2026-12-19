import { SPOTS } from "@/data/spots";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { CAPSULE_MODE_COOKIE, parseCapsuleMode } from "@/lib/capsule-mode";
import { renderLockedSpot } from "@/lib/dca-publisher";
import { isV0Configured, renderLockedSpotV0 } from "@/lib/dca-publisher-v0";
import { unlockAtEdge } from "@/lib/edge-unlock";
import SpotDetailClient from "./SpotDetailClient";

// Encrypt on every request, so pages never outlive a rotated issuer key
export const dynamic = "force-dynamic";

export function generateStaticParams() {
    return SPOTS.map((spot) => ({ id: spot.id }));
}

/** The locked text, readable if the server could unlock it, else encrypted. */
async function renderLockedContent(
    spotId: string,
    content: string,
): Promise<{ encryptedHtml?: string; unlockedHtml?: string }> {
    const cookieStore = await cookies();
    const mode = parseCapsuleMode(cookieStore.get(CAPSULE_MODE_COOKIE)?.value);

    if (mode === "v0" && isV0Configured()) {
        return { encryptedHtml: await renderLockedSpotV0(spotId, content) };
    }

    const rendered = await renderLockedSpot(spotId, content);
    if (mode === "v1-edge") {
        const result = await unlockAtEdge(
            rendered,
            (name) => cookieStore.get(name)?.value,
        );
        if (result.status === "unlocked") {
            return { unlockedHtml: result.content.bodytext };
        }
    }
    return { encryptedHtml: rendered.markup };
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
    let locked: Awaited<ReturnType<typeof renderLockedContent>> = {};

    if (spot.longDescription) {
        const paragraphs = spot.longDescription.split("\n\n");
        firstParagraph = paragraphs[0];

        if (paragraphs.length > 1) {
            const lockedContent = paragraphs.slice(1).join("\n\n");

            locked = await renderLockedContent(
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
            {...locked}
        />
    );
}
