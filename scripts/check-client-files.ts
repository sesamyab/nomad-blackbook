/**
 * Fails the build if the locked part of an article is in a file that anyone can
 * download: the browser's JavaScript or a page rendered at build time.
 */
import * as fs from "fs";
import * as path from "path";
import texts from "@/data/spot-texts.json";

const root = path.resolve(import.meta.dirname, "../.next");
const publicFiles = [
    ...list("static", /\.(js|css|json|map|txt)$/),
    ...list("server/app", /\.(html|rsc|body)$/),
];
if (!publicFiles.some((file) => file.endsWith(".js"))) {
    throw new Error(`No client JavaScript found in ${root}. Run next build first.`);
}

const samples = Object.entries(texts).flatMap(([id, text]) =>
    text
        .split("\n\n")
        .slice(1)
        // Compare letters only, as quotes and line breaks are escaped in different ways
        .map((paragraph) => ({ id, sample: letters(paragraph).slice(0, 30) }))
        .filter(({ sample }) => sample.length >= 20),
);

const leaks = publicFiles.flatMap((file) => {
    const content = letters(fs.readFileSync(file, "utf-8"));
    const ids = new Set(
        samples.filter((s) => content.includes(s.sample)).map((s) => s.id),
    );
    return ids.size ? [`${path.relative(root, file)}: ${[...ids].join(", ")}`] : [];
});

if (leaks.length) {
    console.error(
        `Locked article text is in public files:\n${leaks.join("\n")}\n` +
            "Import texts only through src/data/spot-texts.ts, in server code.",
    );
    process.exit(1);
}
console.log(
    `✓ No locked text in ${publicFiles.length} public files (${samples.length} paragraphs checked)`,
);

function list(dir: string, pattern: RegExp): string[] {
    return fs
        .readdirSync(path.join(root, dir), { recursive: true, encoding: "utf-8" })
        .filter((file) => pattern.test(file))
        .map((file) => path.join(root, dir, file));
}

function letters(text: string): string {
    return text
        .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
            String.fromCharCode(parseInt(hex, 16)),
        )
        .replace(/\\[nrt]/g, "")
        .replace(/[^\p{L}\p{N}]/gu, "");
}
