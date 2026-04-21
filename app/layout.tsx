import type { Metadata } from "next";
import { renderBootstrapScript } from "@sesamy/sesamy-js/bootstrap";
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

const SESAMY_CLIENT_ID = "nomad";
const SESAMY_CONFIG = {
    clientId: SESAMY_CLIENT_ID,
    vendorId: "acme",
    environment: "dev",
    auth: { useHttpCookies: true },
    api: { endpoint: "/api" },
    capsule: { enabled: true },
};

const bootstrapScript = renderBootstrapScript({
    clientId: SESAMY_CLIENT_ID,
    environment: "dev",
    version: "latest",
});

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className="dark">
            <head>
                <script
                    type="application/json"
                    id="sesamy-js"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(SESAMY_CONFIG),
                    }}
                />
                <script dangerouslySetInnerHTML={{ __html: bootstrapScript }} />
            </head>
            <body>
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
