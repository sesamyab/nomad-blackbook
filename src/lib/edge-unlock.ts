import {
    fromBase64Url,
    type DcaRenderOutput,
} from "@sesamy/capsule-server";

/**
 * Unlocks a DCA v1 page on the server with the reader's session cookie. It only
 * uses fetch and Web Crypto, so it can also run in an edge worker.
 *
 * @sesamy/capsule can only read v1 pages from a DOM. Replace the request and
 * decryption below when it can do this without one.
 */

const UNLOCK_URL = "https://api2.sesamy.dev/content/unlock";
const VENDOR_ID = "acme";
const ISSUER = "sesamy";
const TIMEOUT_MS = 3000;

/**
 * The access token and the client it belongs to. The refresh token (__Host-rt)
 * is left out on purpose: using it can replace it, and a page render can't send
 * the new cookie to the browser, which would sign the reader out.
 */
const SESSION_COOKIES = ["at", "sesamy_cid"];

export type EdgeUnlockResult =
    | { status: "unlocked"; content: Record<string, string> }
    | { status: "locked"; reason: "signed-out" | "denied" | "error" };

export async function unlockAtEdge(
    { dcaData, sealedContent }: Pick<DcaRenderOutput, "dcaData" | "sealedContent">,
    getCookie: (name: string) => string | undefined,
): Promise<EdgeUnlockResult> {
    const session = SESSION_COOKIES.map((name) => [name, getCookie(name)]);
    if (session.some(([, value]) => !value)) {
        return { status: "locked", reason: "signed-out" };
    }

    try {
        const issuer = dcaData.issuerData.find((i) => i.issuerName === ISSUER);
        if (!issuer) throw new Error(`The page has no issuer "${ISSUER}"`);

        const response = await fetch(UNLOCK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Cookie: session
                    .map(([name, value]) => `${name}=${encodeURIComponent(value!)}`)
                    .join("; "),
            },
            body: JSON.stringify({
                delivery: "dca",
                vendorId: VENDOR_ID,
                request: {
                    version: dcaData.version,
                    issuerName: ISSUER,
                    resourceJWT: dcaData.resourceJWT,
                    keyId: issuer.keyId,
                    sealed: { contentKeys: issuer.sealed.contentKeys ?? [] },
                },
            }),
            cache: "no-store",
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) {
            const body = await response.text();
            if (response.status === 401 && isDenied(body)) {
                return { status: "locked", reason: "denied" };
            }
            throw new Error(
                `Unlock returned ${response.status}: ${body.slice(0, 300)}`,
            );
        }

        const { keys } = (await response.json()) as {
            keys: { contentKeys: { contentName: string; key: string }[] };
        };
        const content: Record<string, string> = {};
        for (const name of Object.keys(sealedContent)) {
            const key = keys.contentKeys.find((k) => k.contentName === name)?.key;
            if (!key) return { status: "locked", reason: "denied" };
            content[name] = await decrypt(
                key,
                sealedContent[name],
                contentAad(dcaData.resource.renderId, name),
            );
        }
        return { status: "unlocked", content };
    } catch (error) {
        console.error("Edge unlock failed:", error);
        return { status: "locked", reason: "error" };
    }
}

/** The issuer verified the page, but the reader has no access to it. */
function isDenied(body: string): boolean {
    try {
        return JSON.parse(body).error === "denied";
    } catch {
        return false;
    }
}

async function decrypt(
    key: string,
    ciphertext: string,
    additionalData: Uint8Array<ArrayBuffer>,
): Promise<string> {
    const cryptoKey = await crypto.subtle.importKey(
        "raw",
        new Uint8Array(fromBase64Url(key)),
        "AES-GCM",
        false,
        ["decrypt"],
    );
    const plaintext = await crypto.subtle.decrypt(
        // DCA v1 uses an all-zero nonce, as each content key encrypts one item
        { name: "AES-GCM", iv: new Uint8Array(12), additionalData },
        cryptoKey,
        new Uint8Array(fromBase64Url(ciphertext)),
    );
    return new TextDecoder().decode(plaintext);
}

/** Both values as UTF-8, each after its length as a 4-byte big-endian integer. */
function contentAad(renderId: string, name: string): Uint8Array<ArrayBuffer> {
    const values = [renderId, name].map((v) => new TextEncoder().encode(v));
    const aad = new Uint8Array(values.reduce((n, v) => n + 4 + v.length, 0));
    const view = new DataView(aad.buffer);
    let offset = 0;
    for (const value of values) {
        view.setUint32(offset, value.length);
        aad.set(value, offset + 4);
        offset += 4 + value.length;
    }
    return aad;
}
