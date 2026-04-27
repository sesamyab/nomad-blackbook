import { NextResponse } from "next/server";
import { getPublisherKey } from "@/lib/publisher-key";

export async function GET() {
    const { publicJwk } = await getPublisherKey();
    return NextResponse.json(
        { keys: [publicJwk] },
        {
            headers: {
                "cache-control": "public, max-age=3600, s-maxage=3600",
                "content-type": "application/json",
            },
        },
    );
}
