import "server-only";
import texts from "./spot-texts.json";

/** An article's text, split into its free first paragraph and the locked rest. */
export function getSpotText(
    id: string,
): { free: string; locked: string } | undefined {
    const text = (texts as Record<string, string>)[id];
    if (!text) return undefined;
    const [free, ...locked] = text.split("\n\n");
    return { free, locked: locked.join("\n\n") };
}
