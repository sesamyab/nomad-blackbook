// Only used to resolve paths; a value that leaves this origin is refused
const BASE = "http://return-path.invalid";

/** A path on this site to go back to after saving settings, else "/". */
export function safeReturnPath(value: unknown): string {
    if (typeof value !== "string" || !URL.canParse(value, BASE)) return "/";
    const url = new URL(value, BASE);
    if (url.origin !== BASE || url.pathname === "/settings") return "/";
    // "/.//x" resolves to "//x", which a browser reads as another site
    if (url.pathname.startsWith("//")) return "/";
    return url.pathname + url.search;
}

/** The path the reader came from, when that page is on this site. */
export function returnPathFromReferer(
    referer: string | null,
    host: string | null,
): string {
    if (!referer || !URL.canParse(referer)) return "/";
    const url = new URL(referer);
    return url.host === host ? safeReturnPath(url.pathname + url.search) : "/";
}
