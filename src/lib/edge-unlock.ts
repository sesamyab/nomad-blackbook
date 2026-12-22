import { unlockDcaDelivery } from "@sesamy/capsule";
import type { DcaRenderOutput } from "@sesamy/capsule-server";
import { ORIGIN } from "./dca-publisher";

/**
 * Unlocks a DCA v1 page on the server with the reader's session cookie. It only
 * uses fetch and Web Crypto, so it can also run in an edge worker.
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

/** The issuer verified the page, but the reader has no access to it. */
class DeniedError extends Error {}

export async function unlockAtEdge(
    { dcaData, sealedContent }: Pick<DcaRenderOutput, "dcaData" | "sealedContent">,
    getCookie: (name: string) => string | undefined,
): Promise<EdgeUnlockResult> {
    const session = SESSION_COOKIES.map((name) => [name, getCookie(name)]);
    if (session.some(([, value]) => !value)) {
        return { status: "locked", reason: "signed-out" };
    }
    const cookie = session
        .map(([name, value]) => `${name}=${encodeURIComponent(value!)}`)
        .join("; ");

    try {
        const content = await unlockDcaDelivery(
            { dcaData, sealedContent },
            {
                publisherOrigin: ORIGIN,
                unlockUrls: { [ISSUER]: UNLOCK_URL },
                issuerName: ISSUER,
                unlockFn: (url, request) => requestKeys(url, request, cookie),
            },
        );
        return { status: "unlocked", content };
    } catch (error) {
        if (
            error instanceof DeniedError ||
            (error as { code?: string }).code === "dca_not_delivered"
        ) {
            return { status: "locked", reason: "denied" };
        }
        console.error("Edge unlock failed:", error);
        return { status: "locked", reason: "error" };
    }
}

/** Sesamy takes the DCA request inside its own envelope. */
async function requestKeys(
    url: string,
    request: object,
    cookie: string,
): Promise<unknown> {
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ delivery: "dca", vendorId: VENDOR_ID, request }),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
        const body = await response.text();
        if (response.status === 401 && isDenied(body)) throw new DeniedError();
        throw new Error(`Unlock returned ${response.status}: ${body.slice(0, 300)}`);
    }
    return response.json();
}

function isDenied(body: string): boolean {
    try {
        return JSON.parse(body).error === "denied";
    } catch {
        return false;
    }
}
