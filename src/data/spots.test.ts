import { expect, it } from "vitest";
import texts from "./spot-texts.json";
import { SPOTS } from "./spots";

it("marks exactly the spots that have a locked part", () => {
    const withLockedPart = Object.entries(texts)
        .filter(([, text]) => text.includes("\n\n"))
        .map(([id]) => id);
    expect(SPOTS.filter((s) => s.locked).map((s) => s.id).sort()).toEqual(
        withLockedPart.sort(),
    );
});

it("describes a locked spot only with its free first paragraph", () => {
    const squash = (text: string) => text.replace(/\s+/g, " ").trim();
    for (const spot of SPOTS.filter((s) => s.locked)) {
        const free = (texts as Record<string, string>)[spot.id].split("\n\n")[0];
        expect(squash(free)).toContain(squash(spot.description));
    }
});
