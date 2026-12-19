import { createDcaPublisher } from "@sesamy/capsule-server-v0";
import { ISSUER_JWKS_URL, ORIGIN, PASS } from "@/lib/dca-publisher";
import { getPublisherKey } from "@/lib/publisher-key";

type Publisher = ReturnType<typeof createDcaPublisher>;

let cached: Promise<Publisher> | null = null;

/** DCA 0.10 wraps its keys with this secret; DCA v1 doesn't need it. */
export function isV0Configured(): boolean {
    return Boolean(process.env.PERIOD_SECRET);
}

/** Encrypt the paywalled part of a spot as a DCA 0.10 manifest script. */
export async function renderLockedSpotV0(
    spotId: string,
    content: string,
): Promise<string> {
    cached ??= createPublisher();
    const publisher = await cached;
    const { html } = await publisher.render({
        resourceId: `spot-${spotId}`,
        contentItems: [{ contentName: "bodytext", scope: PASS, content }],
        issuers: [
            {
                issuerName: "sesamy",
                jwksUri: ISSUER_JWKS_URL,
                // The browser plugin sends this through the site's /api proxy
                unlockUrl:
                    "https://api2.sesamy.dev/capsule/vendors/acme/unlock",
                scopes: [PASS],
            },
        ],
    });
    return html.manifestScript;
}

async function createPublisher(): Promise<Publisher> {
    const { kid } = await getPublisherKey();
    return createDcaPublisher({
        domain: new URL(ORIGIN).host,
        signingKeyPem: process.env.PUBLISHER_SIGNING_KEY!,
        signingKeyId: kid,
        rotationSecret: process.env.PERIOD_SECRET!,
    });
}
