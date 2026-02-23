import type { Metadata } from "next";
import Script from "next/script";
import "@/index.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
    title: "The Nomad's Blackbook — Hidden Points of Interest",
    description:
        "A curated directory of hidden cafés, brutalist landmarks, underground jazz clubs, and laptop-friendly spots for the modern nomad.",
    openGraph: {
        type: "website",
        title: "The Nomad's Blackbook — Hidden Points of Interest",
        description:
            "A curated directory of hidden cafés, brutalist landmarks, underground jazz clubs, and laptop-friendly spots for the modern nomad.",
    },
    twitter: {
        card: "summary_large_image",
        title: "The Nomad's Blackbook — Hidden Points of Interest",
        description:
            "A curated directory of hidden cafés, brutalist landmarks, underground jazz clubs, and laptop-friendly spots for the modern nomad.",
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className="dark">
            <body>
                <Script
                    src="https://scripts.sesamy.dev/s/nomad/bundle/latest.js"
                    strategy="afterInteractive"
                />
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
