/**
 * Encrypt spot longDescriptions after the first paragraph using @sesamy/capsule-server.
 *
 * Usage:
 *   npx tsx scripts/encrypt-spots.ts          # dry-run (prints stats)
 *   npx tsx scripts/encrypt-spots.ts --write   # writes encrypted data to src/data/spots-encrypted.json
 */

import {
    createCmsServer,
    createTotpKeyProvider,
} from "@sesamy/capsule-server";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MASTER_SECRET =
    process.env.CAPSULE_MASTER_SECRET || "dev-master-secret-change-in-production";

const TIER = "premium";

async function main() {
    const writeMode = process.argv.includes("--write");

    const totp = createTotpKeyProvider({ masterSecret: MASTER_SECRET });
    const cms = createCmsServer({
        getKeys: (keyIds) => totp.getKeys(keyIds),
    });

    // Read the built spots data — we parse the TS source to extract longDescriptions
    const spotsPath = path.resolve(__dirname, "../src/data/spots.ts");
    const spotsSource = fs.readFileSync(spotsPath, "utf-8");

    // Extract all spot objects with longDescription by finding id + longDescription pairs
    const spotRegex =
        /id:\s*"([^"]+)"[\s\S]*?longDescription:\s*"((?:[^"\\]|\\.)*)"/g;

    const encrypted: Record<
        string,
        { firstParagraph: string; encryptedHtml: string }
    > = {};

    let match: RegExpExecArray | null;
    let count = 0;

    while ((match = spotRegex.exec(spotsSource)) !== null) {
        const spotId = match[1];
        // Unescape the string (handle \\n -> \n)
        const longDesc = match[2].replace(/\\n/g, "\n").replace(/\\"/g, '"');

        const paragraphs = longDesc.split("\n\n");
        if (paragraphs.length <= 1) {
            console.log(`  ⏭  Spot ${spotId}: only 1 paragraph, skipping`);
            continue;
        }

        const firstParagraph = paragraphs[0];
        const lockedContent = paragraphs.slice(1).join("\n\n");

        // Encrypt the content after the first paragraph
        const encryptedHtml = await cms.encrypt(
            `spot-${spotId}`,
            lockedContent,
            {
                keyIds: [TIER],
                format: "html",
                htmlTag: "div",
                htmlClass: "capsule-locked",
                placeholder: `<p class="text-muted-foreground italic">This content is locked. Subscribe to unlock the full guide.</p>`,
            }
        );

        encrypted[spotId] = { firstParagraph, encryptedHtml: encryptedHtml as string };
        count++;
        console.log(`  🔒 Spot ${spotId}: encrypted ${paragraphs.length - 1} paragraph(s)`);
    }

    console.log(`\n✅ Encrypted ${count} spots`);

    if (writeMode) {
        const outPath = path.resolve(
            __dirname,
            "../src/data/spots-encrypted.json"
        );
        fs.writeFileSync(outPath, JSON.stringify(encrypted, null, 2));
        console.log(`📝 Written to ${outPath}`);
    } else {
        console.log(`ℹ️  Dry run. Pass --write to save encrypted data.`);
    }
}

main().catch((err) => {
    console.error("Encryption failed:", err);
    process.exit(1);
});
