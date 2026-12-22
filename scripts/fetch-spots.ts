/**
 * Fetch nomad-friendly spots from OpenStreetMap + Wikipedia + Wikimedia.
 *
 * Usage:
 *   npx tsx scripts/fetch-spots.ts              # preview (no file writes)
 *   npx tsx scripts/fetch-spots.ts --write      # write src/data/spots.ts and spot-texts.json + download images
 *
 * No API keys required – uses these public APIs:
 *   • Overpass (OpenStreetMap)  – discover places
 *   • Wikipedia REST API        – long-form descriptions (4-5 paragraphs)
 *   • Wikimedia REST API        – original/thumbnail images
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const IMAGES_DIR = path.join(PROJECT_ROOT, "public", "spots");

// ── Configuration ──────────────────────────────────────────────────────────

const CITIES: CityDef[] = [
    { city: "Tokyo", country: "Japan", lat: 35.6762, lon: 139.6503 },
    { city: "Lisbon", country: "Portugal", lat: 38.7223, lon: -9.1393 },
    { city: "Mexico City", country: "Mexico", lat: 19.4326, lon: -99.1332 },
    { city: "Berlin", country: "Germany", lat: 52.52, lon: 13.405 },
    { city: "Bangkok", country: "Thailand", lat: 13.7563, lon: 100.5018 },
    { city: "Buenos Aires", country: "Argentina", lat: -34.6037, lon: -58.3816 },
    { city: "Bali", country: "Indonesia", lat: -8.4095, lon: 115.1889 },
    { city: "Chiang Mai", country: "Thailand", lat: 18.7883, lon: 98.9853 },
    { city: "Medellín", country: "Colombia", lat: 6.2476, lon: -75.5658 },
    { city: "Barcelona", country: "Spain", lat: 41.3874, lon: 2.1686 },
    { city: "Prague", country: "Czech Republic", lat: 50.0755, lon: 14.4378 },
    { city: "Cape Town", country: "South Africa", lat: -33.9249, lon: 18.4241 },
    { city: "Seoul", country: "South Korea", lat: 37.5665, lon: 126.978 },
    { city: "Tbilisi", country: "Georgia", lat: 41.7151, lon: 44.8271 },
];

interface CityDef {
    city: string;
    country: string;
    lat: number;
    lon: number;
}

interface CategoryQuery {
    category: string;
    osmQuery: string;
    vibes: string[][];
    fallbackDescription: string;
    imageImport: string;
}

const CATEGORY_QUERIES: CategoryQuery[] = [
    {
        category: "Café",
        osmQuery: `node["amenity"="cafe"]["internet_access"="wlan"]`,
        vibes: [
            ["quiet", "laptop-friendly", "cozy"],
            ["artistic", "laptop-friendly", "minimal"],
            ["vintage", "laptop-friendly", "chill"],
            ["hipster", "laptop-friendly", "specialty-coffee"],
        ],
        fallbackDescription:
            "A laptop-friendly café with free Wi-Fi — perfect for deep work sessions between flat whites.",
        imageImport: "spotCafe",
    },
    {
        category: "Café",
        osmQuery: `node["amenity"="cafe"]["cuisine"~"coffee"]`,
        vibes: [
            ["specialty-coffee", "bright", "laptop-friendly"],
            ["cozy", "quiet", "aromatic"],
        ],
        fallbackDescription:
            "Third-wave coffee in a space that practically invites you to open your laptop.",
        imageImport: "spotCafe",
    },
    {
        category: "Architecture",
        osmQuery: `node["tourism"="attraction"]["historic"]`,
        vibes: [
            ["brutalist", "monumental", "photogenic"],
            ["classical", "grand", "awe-inspiring"],
            ["modernist", "iconic", "serene"],
        ],
        fallbackDescription:
            "A landmark worth the detour — stunning structure that shows the city's architectural ambition.",
        imageImport: "spotArchitecture",
    },
    {
        category: "Gallery",
        osmQuery: `node["tourism"="gallery"]`,
        vibes: [
            ["creative", "contemplative", "curated"],
            ["avant-garde", "intimate", "inspiring"],
            ["eclectic", "free-entry", "rotating-exhibits"],
        ],
        fallbackDescription:
            "A gallery that rotates local and international artists — great for a creative recharge.",
        imageImport: "spotArchitecture",
    },
    {
        category: "Market",
        osmQuery: `node["amenity"="marketplace"]`,
        vibes: [
            ["chaotic", "authentic", "colourful"],
            ["local", "street-food", "bustling"],
            ["nocturnal", "vibrant", "sensory-overload"],
        ],
        fallbackDescription:
            "Sensory overload in the best way. Stalls piled high with produce, spices, and street food.",
        imageImport: "spotMarket",
    },
    {
        category: "Jazz Club",
        osmQuery: `node["amenity"="nightclub"]["music"~"jazz|live"]`,
        vibes: [
            ["underground", "intimate", "smoky"],
            ["soulful", "late-night", "legendary"],
            ["improvised", "velvet", "moody"],
        ],
        fallbackDescription:
            "Below street level, past a nondescript door. No playlist, just live musicians trading licks.",
        imageImport: "spotJazz",
    },
    {
        category: "Rooftop",
        osmQuery: `node["amenity"="bar"]["outdoor_seating"="yes"]`,
        vibes: [
            ["panoramic", "sunset", "social"],
            ["breezy", "cocktails", "Instagrammable"],
            ["laid-back", "skyline", "golden-hour"],
        ],
        fallbackDescription:
            "Sunset cocktails with a panoramic view. The golden-hour light here is unreal.",
        imageImport: "spotCafe",
    },
];

// ── Overpass helpers ───────────────────────────────────────────────────────

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";

interface OverpassElement {
    type: string;
    id: number;
    lat: number;
    lon: number;
    tags: Record<string, string>;
}

async function queryOverpass(
    cityDef: CityDef,
    osmQuery: string,
    limit = 5,
    retries = 3,
): Promise<OverpassElement[]> {
    const r = 0.15;
    const bbox = `${cityDef.lat - r},${cityDef.lon - r},${cityDef.lat + r},${cityDef.lon + r}`;

    const query = `
    [out:json][timeout:25];
    (
      ${osmQuery}(${bbox});
    );
    out body ${limit};
  `;

    for (let attempt = 0; attempt < retries; attempt++) {
        if (attempt > 0) {
            const backoff = 4000 * attempt;
            console.log(`   ↻ Retry ${attempt}/${retries} after ${backoff / 1000}s…`);
            await sleep(backoff);
        }

        try {
            const res = await fetch(OVERPASS_URL, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: `data=${encodeURIComponent(query)}`,
            });

            if (res.ok) {
                const json = (await res.json()) as { elements: OverpassElement[] };
                return json.elements.filter((e) => e.tags?.name);
            }

            if (res.status === 429 || res.status === 504) {
                if (attempt === retries - 1) {
                    console.warn(
                        `  ⚠ Overpass ${res.status} for ${cityDef.city} – giving up`,
                    );
                    return [];
                }
                continue;
            }

            console.warn(
                `  ⚠ Overpass ${res.status} for ${cityDef.city} – skipping`,
            );
            return [];
        } catch (err) {
            if (attempt === retries - 1) throw err;
        }
    }
    return [];
}

// ── Wikipedia helpers ─────────────────────────────────────────────────────

interface WikiContent {
    /** Multi-paragraph description (plain text, paragraphs separated by \n\n) */
    description: string;
    /** URL of the main image from Wikipedia, if available */
    imageUrl: string | null;
    /** Wikipedia page title (for attribution / debugging) */
    wikiTitle: string | null;
}

/**
 * Try to get a Wikipedia article for an OSM element.
 * Priority: OSM `wikipedia` tag → `wikidata` tag → search by name+city.
 */
async function fetchWikiContent(
    el: OverpassElement,
    cityName: string,
): Promise<WikiContent | null> {
    // 1. OSM `wikipedia` tag (e.g. "en:Café Tortoni")
    const wikiTag = el.tags?.wikipedia;
    if (wikiTag) {
        const [lang, ...rest] = wikiTag.split(":");
        const title = rest.join(":");
        if (lang && title) {
            const content = await fetchWikiExtract(title, lang);
            if (content) return content;
        }
    }

    // 2. Wikidata QID → English Wikipedia title
    const wikidata = el.tags?.wikidata;
    if (wikidata) {
        const title = await resolveWikidataToWiki(wikidata);
        if (title) {
            const content = await fetchWikiExtract(title, "en");
            if (content) return content;
        }
    }

    // 3. Search Wikipedia by "Name City"
    const searchTitle = await searchWikipedia(`${el.tags.name} ${cityName}`);
    if (searchTitle) {
        const content = await fetchWikiExtract(searchTitle, "en");
        if (content) return content;
    }

    return null;
}

/**
 * Fetch the full plain-text extract + main image from a Wikipedia page.
 * Returns null if the page doesn't exist or is too short.
 */
async function fetchWikiExtract(
    title: string,
    lang: string,
): Promise<WikiContent | null> {
    const apiUrl =
        `https://${lang}.wikipedia.org/w/api.php?` +
        new URLSearchParams({
            action: "query",
            titles: title,
            prop: "extracts|pageimages",
            explaintext: "1",
            exsectionformat: "plain",
            piprop: "original",
            pilicense: "any",
            format: "json",
            redirects: "1",
        }).toString();

    try {
        const res = await fetch(apiUrl, {
            headers: { "User-Agent": "NomadBlackbook/1.0 (fetch-spots script)" },
        });
        if (!res.ok) return null;

        const data = await res.json();
        const pages = data?.query?.pages;
        if (!pages) return null;

        const page = Object.values(pages)[0] as any;
        if (!page || page.missing !== undefined) return null;

        const extract: string = page.extract ?? "";
        if (!extract || extract.length < 200) return null;

        // Split into meaningful paragraphs (skip very short lines / section headers)
        const paragraphs = extract
            .split(/\n+/)
            .map((p: string) => p.trim())
            .filter((p: string) => p.length > 60);

        if (paragraphs.length < 2) return null;

        const description = paragraphs.slice(0, 5).join("\n\n");
        const imageUrl: string | null = page.original?.source ?? null;

        return { description, imageUrl, wikiTitle: page.title };
    } catch {
        return null;
    }
}

/** Resolve a Wikidata QID to an English Wikipedia title. */
async function resolveWikidataToWiki(qid: string): Promise<string | null> {
    try {
        const res = await fetch(
            `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=sitelinks&sitefilter=enwiki&format=json`,
            { headers: { "User-Agent": "NomadBlackbook/1.0" } },
        );
        if (!res.ok) return null;
        const data = await res.json();
        return data?.entities?.[qid]?.sitelinks?.enwiki?.title ?? null;
    } catch {
        return null;
    }
}

/** Search Wikipedia for a page title matching a query string. */
async function searchWikipedia(query: string): Promise<string | null> {
    try {
        const url =
            `https://en.wikipedia.org/w/api.php?` +
            new URLSearchParams({
                action: "opensearch",
                search: query,
                limit: "1",
                namespace: "0",
                format: "json",
            }).toString();

        const res = await fetch(url, {
            headers: { "User-Agent": "NomadBlackbook/1.0" },
        });
        if (!res.ok) return null;

        const data = await res.json();
        const titles = data?.[1] as string[] | undefined;
        return titles?.[0] ?? null;
    } catch {
        return null;
    }
}

// ── Image downloader ──────────────────────────────────────────────────────

/**
 * Download an image to public/spots/<slug>.<ext>.
 * Returns the public path (e.g. "/spots/cafe-tortoni-buenos-aires.jpg").
 */
async function downloadImage(
    imageUrl: string,
    slug: string,
): Promise<string | null> {
    try {
        const res = await fetch(imageUrl, {
            headers: { "User-Agent": "NomadBlackbook/1.0" },
            redirect: "follow",
        });
        if (!res.ok) return null;

        const contentType = res.headers.get("content-type") ?? "";
        let ext = "jpg";
        if (contentType.includes("png")) ext = "png";
        else if (contentType.includes("webp")) ext = "webp";
        else if (contentType.includes("svg")) ext = "svg";

        const filename = `${slug}.${ext}`;
        const filepath = path.join(IMAGES_DIR, filename);

        if (!fs.existsSync(IMAGES_DIR)) {
            fs.mkdirSync(IMAGES_DIR, { recursive: true });
        }

        const buffer = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(filepath, buffer);

        return `/spots/${filename}`;
    } catch (err) {
        console.warn(`     ⚠ Image download failed: ${err}`);
        return null;
    }
}

function slugify(name: string, city: string): string {
    return `${name}-${city}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 80);
}

// ── Spot builder ──────────────────────────────────────────────────────────

interface Spot {
    id: string;
    name: string;
    city: string;
    country: string;
    category: string;
    vibes: string[];
    description: string;
    longDescription: string;
    image: string;
    imagePath: string | null;
    coordinates: [number, number];
    wifiSpeed?: string;
    rating: number;
}

function pick<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function randomWifiSpeed(): string {
    const speeds = [120, 200, 350, 480, 520, 640, 780];
    return `${pick(speeds)} Mbps`;
}

function randomRating(): number {
    return +(3.8 + Math.random() * 1.2).toFixed(1);
}

function extractTeaser(longDesc: string): string {
    const sentences = longDesc.split(/(?<=[.!?])\s+/);
    return sentences.slice(0, 2).join(" ").slice(0, 300);
}

async function buildSpot(
    el: OverpassElement,
    cityDef: CityDef,
    cat: CategoryQuery,
    id: number,
    shouldWrite: boolean,
): Promise<Spot> {
    const wiki = await fetchWikiContent(el, cityDef.city);
    await sleep(500);

    const longDescription = wiki?.description ?? cat.fallbackDescription;
    const description = wiki?.description
        ? // Only the first paragraph is free
          extractTeaser(wiki.description.split("\n\n")[0])
        : cat.fallbackDescription;

    let imagePath: string | null = null;
    if (wiki?.imageUrl && shouldWrite) {
        const slug = slugify(el.tags.name, cityDef.city);
        console.log(`     📷 Downloading image for ${el.tags.name}…`);
        imagePath = await downloadImage(wiki.imageUrl, slug);
        await sleep(300);
    } else if (wiki?.imageUrl) {
        // In preview mode, just note the URL
        imagePath = wiki.imageUrl;
    }

    const spot: Spot = {
        id: String(id),
        name: el.tags.name,
        city: cityDef.city,
        country: cityDef.country,
        category: cat.category,
        vibes: pick(cat.vibes),
        description,
        longDescription,
        image: cat.imageImport,
        imagePath,
        coordinates: [el.lat, el.lon],
        rating: randomRating(),
    };

    if (cat.category === "Café") {
        spot.wifiSpeed = randomWifiSpeed();
    }

    return spot;
}

// ── Main ──────────────────────────────────────────────────────────────────

async function main() {
    const shouldWrite = process.argv.includes("--write");
    const spots: Spot[] = [];
    let nextId = 100;

    console.log("🌍 Fetching nomad spots from OpenStreetMap + Wikipedia…\n");

    for (const city of CITIES) {
        console.log(`📍 ${city.city}, ${city.country}`);
        for (const cat of CATEGORY_QUERIES) {
            await sleep(3000);

            try {
                const elements = await queryOverpass(city, cat.osmQuery, 3);
                for (const el of elements) {
                    const spot = await buildSpot(el, city, cat, nextId++, shouldWrite);
                    spots.push(spot);
                    const wikiIcon = spot.longDescription.length > 300 ? "📖" : "📝";
                    const imgIcon = spot.imagePath ? "🖼" : "🔲";
                    console.log(
                        `   ✓ [${cat.category}] ${el.tags.name} ${wikiIcon} ${imgIcon}`,
                    );
                }
            } catch (err) {
                console.warn(
                    `   ⚠ Error querying ${cat.category} in ${city.city}:`,
                    err,
                );
            }
        }
    }

    // Deduplicate & filter chains
    const seen = new Set<string>();
    const CHAIN_NAMES = [
        "Starbucks",
        "McDonald's",
        "Burger King",
        "KFC",
        "Subway",
        "スターバックス",
        "Espresso House",
    ];
    const filtered = spots.filter((s) => {
        const key = `${s.name}::${s.city}`;
        if (seen.has(key)) return false;
        if (CHAIN_NAMES.some((c) => s.name.includes(c))) return false;
        seen.add(key);
        return true;
    });
    spots.length = 0;
    spots.push(...filtered);
    spots.forEach((s, i) => (s.id = String(100 + i)));

    const withWiki = spots.filter((s) => s.longDescription.length > 300).length;
    const withImg = spots.filter((s) => s.imagePath).length;
    console.log(
        `\n✅ ${spots.length} unique spots | ${withWiki} with Wikipedia content | ${withImg} with images\n`,
    );

    // Collect all unique cities & categories
    const allCities = [
        ...new Set([
            "Tokyo",
            "Lisbon",
            "Mexico City",
            "Berlin",
            "Bangkok",
            "Buenos Aires",
            ...spots.map((s) => s.city),
        ]),
    ];
    const allCategories = [
        ...new Set([
            "Café",
            "Architecture",
            "Jazz Club",
            "Market",
            "Gallery",
            "Rooftop",
            ...spots.map((s) => s.category),
        ]),
    ];

    // ── Generate TypeScript source ────────────────────────────────────────
    const L: string[] = [];

    L.push(`export interface Spot {`);
    L.push(`  id: string;`);
    L.push(`  name: string;`);
    L.push(`  city: string;`);
    L.push(`  country: string;`);
    L.push(`  category: string;`);
    L.push(`  vibes: string[];`);
    L.push(`  description: string;`);
    L.push(`  /** The article has a paywalled part. Its text is in spot-texts.json. */`);
    L.push(`  locked?: boolean;`);
    L.push(`  image: string;`);
    L.push(`  coordinates: [number, number];`);
    L.push(`  wifiSpeed?: string;`);
    L.push(`  rating: number;`);
    L.push(`}`);
    L.push(``);
    L.push(`export const CITIES = [`);
    L.push(`  "All",`);
    for (const c of allCities) L.push(`  ${JSON.stringify(c)},`);
    L.push(`] as const;`);
    L.push(``);
    L.push(`export const CATEGORIES = [`);
    L.push(`  "All",`);
    for (const c of allCategories) L.push(`  ${JSON.stringify(c)},`);
    L.push(`] as const;`);
    L.push(``);
    L.push(`import spotCafe from "@/assets/spot-cafe.jpg";`);
    L.push(`import spotArchitecture from "@/assets/spot-architecture.jpg";`);
    L.push(`import spotJazz from "@/assets/spot-jazz.jpg";`);
    L.push(`import spotMarket from "@/assets/spot-market.jpg";`);
    L.push(``);
    L.push(`const imageMap: Record<string, string> = {`);
    L.push(`  spotCafe,`);
    L.push(`  spotArchitecture,`);
    L.push(`  spotJazz,`);
    L.push(`  spotMarket,`);
    L.push(`};`);
    L.push(``);

    // Hand-curated spots
    L.push(`export const SPOTS: Spot[] = [`);
    L.push(
        `  // ── Hand-curated spots ──────────────────────────────────────────────`,
    );
    for (const orig of HAND_CURATED_SPOTS) {
        L.push(`  {`);
        for (const [k, v] of Object.entries(orig)) {
            if (v === undefined) continue;
            if (k === "image") {
                L.push(`    image: ${v},`);
            } else if (k === "coordinates") {
                L.push(
                    `    coordinates: [${(v as number[])[0]}, ${(v as number[])[1]}],`,
                );
            } else if (k === "vibes") {
                L.push(`    vibes: ${JSON.stringify(v)},`);
            } else {
                L.push(`    ${k}: ${JSON.stringify(v)},`);
            }
        }
        L.push(`  },`);
    }

    // Fetched spots
    const texts: Record<string, string> = {};
    L.push(
        `  // ── Fetched from OpenStreetMap + Wikipedia ──────────────────────────`,
    );
    for (const spot of spots) {
        L.push(`  {`);
        L.push(`    id: ${JSON.stringify(spot.id)},`);
        L.push(`    name: ${JSON.stringify(spot.name)},`);
        L.push(`    city: ${JSON.stringify(spot.city)},`);
        L.push(`    country: ${JSON.stringify(spot.country)},`);
        L.push(`    category: ${JSON.stringify(spot.category)},`);
        L.push(`    vibes: ${JSON.stringify(spot.vibes)},`);
        L.push(`    description: ${JSON.stringify(spot.description)},`);
        // The text must not go in spots.ts, which the browser downloads
        if (spot.longDescription.length > 300 && spot.longDescription.includes("\n\n")) {
            texts[spot.id] = spot.longDescription;
            L.push(`    locked: true,`);
        }
        if (spot.imagePath && spot.imagePath.startsWith("/spots/")) {
            L.push(`    image: ${JSON.stringify(spot.imagePath)},`);
        } else {
            L.push(`    image: imageMap[${JSON.stringify(spot.image)}],`);
        }
        L.push(
            `    coordinates: [${spot.coordinates[0]}, ${spot.coordinates[1]}],`,
        );
        if (spot.wifiSpeed) {
            L.push(`    wifiSpeed: ${JSON.stringify(spot.wifiSpeed)},`);
        }
        L.push(`    rating: ${spot.rating},`);
        L.push(`  },`);
    }

    L.push(`];`);
    L.push(``);

    const output = L.join("\n");

    if (shouldWrite) {
        const dest = path.resolve(PROJECT_ROOT, "src/data/spots.ts");
        fs.writeFileSync(dest, output, "utf-8");
        console.log(`📝 Wrote ${dest}`);
        const textsDest = path.resolve(PROJECT_ROOT, "src/data/spot-texts.json");
        fs.writeFileSync(textsDest, JSON.stringify(texts, null, 2) + "\n", "utf-8");
        console.log(`📝 Wrote ${textsDest}`);
        console.log(`📂 Images saved to ${IMAGES_DIR}/`);
    } else {
        // Preview mode: show a sample
        const sample = spots.find((s) => s.longDescription.length > 300);
        if (sample) {
            console.log("─".repeat(60));
            console.log(`Sample: ${sample.name} (${sample.city})`);
            console.log(`Image:  ${sample.imagePath ?? "(none)"}`);
            console.log(
                `Content: ${sample.longDescription.length} chars, ${sample.longDescription.split("\n\n").length} paragraphs`,
            );
            console.log();
            console.log(sample.longDescription.slice(0, 1000) + "…");
            console.log("─".repeat(60));
        }
        console.log(
            `\nRun with --write to overwrite src/data/spots.ts and download images.`,
        );
    }
}

// ── Original hand-curated spots (preserved verbatim) ────────────────────

const HAND_CURATED_SPOTS = [
    {
        id: "1",
        name: "Fuglen",
        city: "Tokyo",
        country: "Japan",
        category: "Café",
        vibes: ["quiet", "vintage", "laptop-friendly"],
        description:
            "Norwegian-Japanese coffee bar. Scandinavian furniture by day, cocktails by night. 480Mbps Wi-Fi.",
        image: "spotCafe",
        coordinates: [35.6614, 139.6936] as [number, number],
        wifiSpeed: "480 Mbps",
        rating: 4.8,
    },
    {
        id: "2",
        name: "Barbican Centre",
        city: "Berlin",
        country: "Germany",
        category: "Architecture",
        vibes: ["brutalist", "monumental", "artistic"],
        description:
            "A cathedral of raw concrete. Europe's largest performing arts centre wrapped in uncompromising brutalism.",
        image: "spotArchitecture",
        coordinates: [52.52, 13.405] as [number, number],
        rating: 4.9,
    },
    {
        id: "3",
        name: "Jazz Club Unterfahrt",
        city: "Berlin",
        country: "Germany",
        category: "Jazz Club",
        vibes: ["underground", "intimate", "smoky"],
        description:
            "Below street level, past a velvet curtain. No reservations, no pretense. Just the music.",
        image: "spotJazz",
        coordinates: [52.5074, 13.4323] as [number, number],
        rating: 4.7,
    },
    {
        id: "4",
        name: "Chatuchak After Dark",
        city: "Bangkok",
        country: "Thailand",
        category: "Market",
        vibes: ["chaotic", "authentic", "nocturnal"],
        description:
            "15,000 stalls collapse into sensory overload. The night section is where the real finds hide.",
        image: "spotMarket",
        coordinates: [13.7999, 100.5533] as [number, number],
        rating: 4.6,
    },
    {
        id: "5",
        name: "Café Janis",
        city: "Lisbon",
        country: "Portugal",
        category: "Café",
        vibes: ["artistic", "cozy", "laptop-friendly"],
        description:
            "Azulejo tiles meet MacBooks. The courtyard is a secret garden for deep work sessions.",
        image: "spotCafe",
        coordinates: [38.7139, -9.1394] as [number, number],
        wifiSpeed: "520 Mbps",
        rating: 4.5,
    },
    {
        id: "6",
        name: "Salón Los Ángeles",
        city: "Mexico City",
        country: "Mexico",
        category: "Jazz Club",
        vibes: ["historic", "danceable", "legendary"],
        description:
            "Open since 1937. The oldest dance hall in the city, where cumbia meets contemporary jazz.",
        image: "spotJazz",
        coordinates: [19.4508, -99.1427] as [number, number],
        rating: 4.8,
    },
];

function sleep(ms: number) {
    return new Promise((r) => setTimeout(r, ms));
}

main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
