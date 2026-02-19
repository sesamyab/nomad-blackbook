"use client";

import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Directory from "@/components/Directory";
import Footer from "@/components/Footer";

const MapSection = dynamic(() => import("@/components/MapSection"), {
    ssr: false,
});

export default function HomePage() {
    return (
        <div className="min-h-screen bg-background">
            <Navbar />
            <Hero />
            <Directory />
            <div id="map">
                <MapSection />
            </div>
            <Footer />
        </div>
    );
}
