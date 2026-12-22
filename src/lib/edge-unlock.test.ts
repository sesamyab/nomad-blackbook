// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    createDcaPublisher,
    exportP256KeyPairPem,
    generateEcdhP256KeyPair,
    generateEcdsaP256KeyPair,
    toBase64Url,
    type DcaRenderOutput,
} from "@sesamy/capsule-server";
import { ORIGIN } from "./dca-publisher";
import { unlockAtEdge } from "./edge-unlock";

const COOKIES: Record<string, string> = {
    at: "iv.token",
    sesamy_cid: "nomad",
    "__Host-rt": "iv.refresh",
};
const getCookie = (name: string) => COOKIES[name];

let rendered: DcaRenderOutput;
let rawKeys: Uint8Array[];
const fetchMock = vi.fn<typeof fetch>();

async function renderFor(origin: string) {
    const signing = await generateEcdsaP256KeyPair();
    const issuer = await generateEcdhP256KeyPair();
    const publisher = await createDcaPublisher({
        origin,
        signingKeyPem: (
            await exportP256KeyPairPem(signing.privateKey, signing.publicKey)
        ).privateKeyPem,
        signingKid: "sig-1",
        issuers: [
            {
                issuerName: "sesamy",
                keyId: "enc-1",
                publicKeyPem: (
                    await exportP256KeyPairPem(
                        issuer.privateKey,
                        issuer.publicKey,
                    )
                ).publicKeyPem,
            },
        ],
    });

    // The publisher never returns its content key, so record it as it's used
    rawKeys = [];
    const importKey = crypto.subtle.importKey.bind(crypto.subtle);
    const spy = vi
        .spyOn(crypto.subtle, "importKey")
        .mockImplementation(((...args: Parameters<typeof importKey>) => {
            const [format, data] = args as unknown as [string, Uint8Array];
            if (format === "raw") rawKeys.push(new Uint8Array(data));
            return importKey(...args);
        }) as typeof crypto.subtle.importKey);
    rendered = await publisher.render({
        resourceId: "spot-1",
        data: {},
        items: [{ name: "bodytext", value: "Räksmörgås 京急" }],
    });
    spy.mockRestore();
}

beforeEach(async () => {
    await renderFor(ORIGIN);
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

function answerWithKeys(keys: Uint8Array[]) {
    fetchMock.mockResolvedValue(
        Response.json({
            keys: {
                contentKeys: keys.map((key) => ({
                    contentName: "bodytext",
                    key: toBase64Url(key),
                })),
            },
        }),
    );
}

it("decrypts what the publisher encrypted", async () => {
    const results = [];
    for (const key of rawKeys.filter((k) => k.length === 16)) {
        answerWithKeys([key]);
        results.push(await unlockAtEdge(rendered, getCookie));
    }
    expect(results).toContainEqual({
        status: "unlocked",
        content: { bodytext: "Räksmörgås 京急" },
    });
});

it("sends the page's sealed key and only the access token cookies", async () => {
    answerWithKeys([]);
    await unlockAtEdge(rendered, getCookie);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api2.sesamy.dev/content/unlock");
    expect(init!.headers).toMatchObject({
        Cookie: "at=iv.token; sesamy_cid=nomad",
    });
    expect(JSON.parse(init!.body as string)).toEqual({
        delivery: "dca",
        vendorId: "acme",
        request: {
            version: "1",
            issuerName: "sesamy",
            resourceJWT: rendered.dcaData.resourceJWT,
            keyId: "enc-1",
            sealed: {
                contentKeys: rendered.dcaData.issuerData[0].sealed.contentKeys,
            },
        },
    });
});

it("doesn't call the issuer for a reader without a session", async () => {
    expect(await unlockAtEdge(rendered, () => undefined)).toEqual({
        status: "locked",
        reason: "signed-out",
    });
    expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
    ["denied", () => Response.json({ error: "denied" }, { status: 401 })],
    ["error", () => Response.json({ message: "boom" }, { status: 500 })],
    ["error", () => Promise.reject(new TypeError("fetch failed"))],
])("stays locked (%s) when the issuer gives no keys", async (reason, answer) => {
    fetchMock.mockImplementation(async () => answer());
    expect(await unlockAtEdge(rendered, getCookie)).toEqual({
        status: "locked",
        reason,
    });
});

it("stays locked when the key is wrong", async () => {
    answerWithKeys([new Uint8Array(16)]);
    expect(await unlockAtEdge(rendered, getCookie)).toEqual({
        status: "locked",
        reason: "error",
    });
});

it("stays locked (denied) when the issuer answers without the key", async () => {
    answerWithKeys([]);
    expect(await unlockAtEdge(rendered, getCookie)).toEqual({
        status: "locked",
        reason: "denied",
    });
});

it("refuses content signed for another site", async () => {
    await renderFor("https://www.acme.example");
    const results = [];
    for (const key of rawKeys.filter((k) => k.length === 16)) {
        answerWithKeys([key]);
        results.push(await unlockAtEdge(rendered, getCookie));
    }
    expect(results.length).toBeGreaterThan(0);
    for (const result of results) {
        expect(result).toEqual({ status: "locked", reason: "error" });
    }
});
