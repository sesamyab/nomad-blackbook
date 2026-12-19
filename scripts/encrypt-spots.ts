/**
 * Encrypt the texts in src/data/spot-texts.json after the first paragraph using @sesamy/capsule-server.
 *
 * Usage:
 *   npx tsx scripts/encrypt-spots.ts          # dry-run (prints stats)
 *   npx tsx scripts/encrypt-spots.ts --write   # writes encrypted data to src/data/spots-encrypted.json
 */

import { renderLockedSpot } from "@/lib/dca-publisher";
import spotTexts from "@/data/spot-texts.json";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
    const writeMode = process.argv.includes("--write");

    const encrypted: Record<
        string,
        { firstParagraph: string; encryptedHtml: string }
    > = {};

    let count = 0;

    for (const [spotId, longDesc] of Object.entries(spotTexts)) {
        const paragraphs = longDesc.split("\n\n");
        if (paragraphs.length <= 1) {
            console.log(`  ⏭  Spot ${spotId}: only 1 paragraph, skipping`);
            continue;
        }

        const firstParagraph = paragraphs[0];
        const lockedContent = paragraphs.slice(1).join("\n\n");

        // Encrypt the content after the first paragraph
        const { markup: encryptedHtml } = await renderLockedSpot(
            spotId,
            lockedContent,
        );

        encrypted[spotId] = { firstParagraph, encryptedHtml };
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
