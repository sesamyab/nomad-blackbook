// @vitest-environment node
import { expect, it } from "vitest";
import { returnPathFromReferer, safeReturnPath } from "./return-path";

it.each([
    ["/spot/101", "/spot/101"],
    ["/spot/101?a=b", "/spot/101?a=b"],
    ["/settings", "/"],
    ["https://evil.example/x", "/"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["/.//evil.example", "/"],
    ["javascript:alert(1)", "/"],
    [null, "/"],
])("turns %s into %s", (value, expected) => {
    expect(safeReturnPath(value)).toBe(expected);
});

it("only follows a referer on this site", () => {
    const from = (referer: string | null) =>
        returnPathFromReferer(referer, "www.acme.example");
    expect(from("https://www.acme.example/spot/101")).toBe("/spot/101");
    expect(from("https://evil.example/spot/101")).toBe("/");
    expect(from(null)).toBe("/");
});
