// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    clearJwksCache,
    exportP256KeyPairPem,
    generateEcdhP256KeyPair,
    generateEcdsaP256KeyPair,
    fromBase64Url,
    type Jwk,
} from "@sesamy/capsule-server";

let signing: Awaited<ReturnType<typeof generateEcdsaP256KeyPair>>;
let issuerKeys: Jwk[];

async function issuerKey(kid: string): Promise<Jwk> {
    const { publicKey } = await generateEcdhP256KeyPair();
    const jwk = await crypto.subtle.exportKey("jwk", publicKey);
    return { ...jwk, kty: "EC", use: "enc", kid };
}

function readDcaData(markup: string) {
    const json = markup.match(
        /<script type="application\/json" class="dca-data">([\s\S]*?)<\/script>/,
    )![1];
    return JSON.parse(json);
}

beforeEach(async () => {
    vi.resetModules();
    clearJwksCache();
    signing = await generateEcdsaP256KeyPair();
    const pem = await exportP256KeyPairPem(
        signing.privateKey,
        signing.publicKey,
    );
    vi.stubEnv("PUBLISHER_SIGNING_KEY", pem.privateKeyPem);
    issuerKeys = [
        { kty: "EC", use: "sig", kid: "sig-1" },
        await issuerKey("enc-1"),
    ];
    vi.stubGlobal("fetch", async () =>
        Response.json(
            { keys: issuerKeys },
            { headers: { "cache-control": "max-age=0" } },
        ),
    );
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

it("renders signed DCA v1 markup without the plaintext", async () => {
    const { renderLockedSpot } = await import("./dca-publisher");
    const { getPublisherKey } = await import("./publisher-key");
    const { markup } = await renderLockedSpot("1", "SECRET TEXT");
    const data = readDcaData(markup);

    expect(markup).toContain('class="dca-sealed-content"');
    expect(markup).not.toContain("SECRET TEXT");
    expect(data.version).toBe("1");
    expect(data.resource).toMatchObject({
        origin: "https://nomad-blackbook.vercel.sesamy.dev",
        resourceId: "spot-1",
        data: { entitlementScopes: ["https://sesamy.dev/digital"] },
    });
    expect(data.issuerData).toMatchObject([
        { issuerName: "sesamy", keyId: "enc-1" },
    ]);

    // The kid must match the one in our published JWKS
    const [header, payload, signature] = data.resourceJWT.split(".");
    const { kid } = JSON.parse(
        new TextDecoder().decode(fromBase64Url(header)),
    );
    expect(kid).toBe((await getPublisherKey()).kid);
    expect(
        await crypto.subtle.verify(
            { name: "ECDSA", hash: "SHA-256" },
            signing.publicKey,
            new Uint8Array(fromBase64Url(signature)),
            new TextEncoder().encode(`${header}.${payload}`),
        ),
    ).toBe(true);
});

it("keeps its issuer key until the issuer drops it", async () => {
    const { renderLockedSpot } = await import("./dca-publisher");
    const keyId = async () =>
        (await renderLockedSpot("1", "x")).dcaData.issuerData[0].keyId;

    expect(await keyId()).toBe("enc-1");
    issuerKeys = [await issuerKey("enc-2"), ...issuerKeys];
    expect(await keyId()).toBe("enc-1");
    issuerKeys = issuerKeys.filter((k) => k.kid !== "enc-1");
    expect(await keyId()).toBe("enc-2");
});
