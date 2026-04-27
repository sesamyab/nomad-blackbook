import { parsePem, toBase64Url } from "@sesamy/capsule-server";

interface PublisherKey {
    kid: string;
    publicJwk: {
        kty: string;
        crv: string;
        x: string;
        y: string;
        use: "sig";
        alg: "ES256";
        kid: string;
    };
}

let cached: Promise<PublisherKey> | null = null;

export function getPublisherKey(): Promise<PublisherKey> {
    if (!cached) cached = derive();
    return cached;
}

async function derive(): Promise<PublisherKey> {
    const pem = process.env.PUBLISHER_SIGNING_KEY;
    if (!pem) throw new Error("PUBLISHER_SIGNING_KEY is not set");

    const privateKey = await crypto.subtle.importKey(
        "pkcs8",
        new Uint8Array(parsePem(pem)),
        { name: "ECDSA", namedCurve: "P-256" },
        true,
        ["sign"],
    );

    const jwk = await crypto.subtle.exportKey("jwk", privateKey);
    if (!jwk.kty || !jwk.crv || !jwk.x || !jwk.y) {
        throw new Error(
            "PUBLISHER_SIGNING_KEY did not yield public coordinates",
        );
    }

    // RFC 7638 thumbprint over the required EC members in lexicographic order
    const canonical = JSON.stringify({
        crv: jwk.crv,
        kty: jwk.kty,
        x: jwk.x,
        y: jwk.y,
    });
    const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(canonical),
    );
    const kid = toBase64Url(new Uint8Array(hash));

    return {
        kid,
        publicJwk: {
            kty: jwk.kty,
            crv: jwk.crv,
            x: jwk.x,
            y: jwk.y,
            use: "sig",
            alg: "ES256",
            kid,
        },
    };
}
