import {
    createDcaPublisher,
    fetchJwks,
    toBase64,
    type DcaPublisher,
    type Jwk,
} from "@sesamy/capsule-server";
import { getPublisherKey } from "@/lib/publisher-key";

export const ORIGIN = "https://nomad-blackbook.vercel.sesamy.dev";

const PASS = "https://sesamy.dev/digital";
const ISSUER_JWKS_URL =
    "https://api2.sesamy.dev/capsule/vendors/acme/.well-known/jwks.json";

let current: { keyId: string; publisher: Promise<DcaPublisher> } | null = null;

/** Encrypt the paywalled part of a spot. Returns the DCA v1 script elements. */
export async function renderLockedSpot(
    spotId: string,
    content: string,
): Promise<string> {
    const publisher = await getPublisher();
    const { markup } = await publisher.render({
        resourceId: `spot-${spotId}`,
        data: {
            entitlementScopes: [PASS],
            resourceUrl: `${ORIGIN}/spot/${spotId}`,
        },
        // No accessGroups: Sesamy matches group names against pass SKUs, and
        // our SKU is a URL, which is not a valid DCA group name. Readers get
        // content keys per article instead of reusable period keys.
        items: [{ name: "bodytext", value: content }],
    });
    return markup;
}

/**
 * A v1 publisher is pinned to one issuer key. Keep using that key while the
 * issuer still lists it (fetchJwks caches), and rebuild when it is rotated out.
 */
async function getPublisher(): Promise<DcaPublisher> {
    const { keys } = await fetchJwks(ISSUER_JWKS_URL);
    const usable = keys.filter(
        (k) =>
            k.use === "enc" &&
            k.kty === "EC" &&
            k.crv === "P-256" &&
            k.kid &&
            k.status !== "retired",
    );
    const key = usable.find((k) => k.kid === current?.keyId) ?? usable[0];
    if (!key) throw new Error(`No usable encryption key in ${ISSUER_JWKS_URL}`);

    if (current?.keyId !== key.kid) {
        const entry = { keyId: key.kid!, publisher: createPublisher(key) };
        // Don't cache a failed setup
        entry.publisher.catch(() => {
            if (current === entry) current = null;
        });
        current = entry;
    }
    return current!.publisher;
}

async function createPublisher(issuerKey: Jwk): Promise<DcaPublisher> {
    const { kid } = await getPublisherKey();
    return createDcaPublisher({
        origin: ORIGIN,
        signingKeyPem: process.env.PUBLISHER_SIGNING_KEY!,
        signingKid: kid,
        issuers: [
            {
                issuerName: "sesamy",
                keyId: issuerKey.kid!,
                publicKeyPem: await jwkToPem(issuerKey),
            },
        ],
    });
}

async function jwkToPem({ kty, crv, x, y }: Jwk): Promise<string> {
    const key = await crypto.subtle.importKey(
        "jwk",
        { kty, crv, x, y },
        { name: "ECDH", namedCurve: "P-256" },
        true,
        [],
    );
    const spki = new Uint8Array(await crypto.subtle.exportKey("spki", key));
    return `-----BEGIN PUBLIC KEY-----\n${toBase64(spki)}\n-----END PUBLIC KEY-----`;
}
