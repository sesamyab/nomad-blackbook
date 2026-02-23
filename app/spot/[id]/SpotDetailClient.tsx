"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowLeft, Wifi, Star, MapPin, Lock } from "lucide-react";
import { SPOTS, type Spot } from "@/data/spots";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const SpotMap = dynamic(() => import("./SpotMap"), { ssr: false });

interface SpotDetailClientProps {
    spot: Spot;
    firstParagraph?: string;
    encryptedHtml?: string;
}

export default function SpotDetailClient({
    spot,
    firstParagraph,
    encryptedHtml,
}: SpotDetailClientProps) {
    const relatedSpots = SPOTS.filter(
        (s) => s.id !== spot.id && (s.city === spot.city || s.category === spot.category)
    );

    return (
        <article
            publisher-content-id={spot.id}
            pass="https://nomad.sesamy.dev/pass"
            price="3"
            currency="EUR"
            className="main min-h-screen bg-background"
        >
            <Navbar />

            {/* Hero image */}
            <div className="relative h-[50vh] md:h-[60vh] overflow-hidden">
                <img
                    src={spot.image}
                    alt={spot.name}
                    className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
            </div>

            <main className="relative -mt-32 z-10 px-6 md:px-16 lg:px-24 pb-24">
                {/* Back link */}
                <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 font-sans text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-colors mb-8"
                    >
                        <ArrowLeft className="w-3 h-3" />
                        Back to directory
                    </Link>
                </motion.div>

                {/* Title block */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-12"
                >
                    <span className="font-sans text-[10px] uppercase tracking-[0.25em] text-primary mb-3 block">
                        {spot.category}
                    </span>
                    <h1 className="font-serif text-4xl md:text-6xl font-bold mb-3">
                        {spot.name}
                    </h1>
                    <div className="flex items-center gap-4 text-muted-foreground">
                        <span className="flex items-center gap-1.5 font-sans text-sm">
                            <MapPin className="w-3.5 h-3.5" />
                            {spot.city}, {spot.country}
                        </span>
                        <span className="flex items-center gap-1 text-primary">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span className="font-sans text-sm font-medium">{spot.rating}</span>
                        </span>
                        {spot.wifiSpeed && (
                            <span className="flex items-center gap-1.5 text-primary/80">
                                <Wifi className="w-3.5 h-3.5" />
                                <span className="font-sans text-sm font-medium">{spot.wifiSpeed}</span>
                            </span>
                        )}
                    </div>
                </motion.div>

                {/* Description + Vibes */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="max-w-2xl mb-16"
                >
                    {firstParagraph ? (
                        <div className="space-y-4 mb-6">
                            {/* First paragraph — always visible */}
                            <p className="font-sans text-lg text-secondary-foreground/80 leading-relaxed">
                                {firstParagraph}
                            </p>

                            {/* Encrypted remaining paragraphs */}
                            {encryptedHtml ? (
                                <>
                                <div className="relative">
                                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/60 to-background z-10 pointer-events-none rounded" />
                                    <div className="blur-sm select-none" aria-hidden="true">
                                        <p className="font-sans text-lg text-secondary-foreground/80 leading-relaxed">
                                            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod
                                            tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam,
                                            quis nostrud exercitation ullamco laboris.
                                        </p>
                                    </div>
                                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3">
                                        <Lock className="w-6 h-6 text-primary" />
                                        <p className="font-sans text-sm text-muted-foreground text-center max-w-xs">
                                            Subscribe to unlock the full guide
                                        </p>
                                    </div>
                                    {/* Hidden capsule data for client-side unlock */}
                                    <div
                                        className="hidden"
                                        dangerouslySetInnerHTML={{ __html: encryptedHtml }}
                                    />
                                </div>
                                <div dangerouslySetInnerHTML={{ __html: '<sesamy-paywall settings-url="https://api.sesamy.dev/paywall/paywalls/acme/RVsa0G5mbmAPjO7LDCYDI.json"></sesamy-paywall>' }} />
                                </>
                            ) : null}
                        </div>
                    ) : (
                        <p className="font-sans text-lg text-secondary-foreground/80 leading-relaxed mb-6">
                            {spot.description}
                        </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                        {spot.vibes.map((vibe) => (
                            <span
                                key={vibe}
                                className="font-sans text-[10px] uppercase tracking-[0.15em] text-muted-foreground bg-muted px-3 py-1.5 border border-border"
                            >
                                {vibe}
                            </span>
                        ))}
                    </div>
                </motion.div>

                {/* Map */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="mb-20"
                >
                    <p className="font-sans text-xs uppercase tracking-[0.3em] text-primary mb-4">
                        Location
                    </p>
                    <div
                        className="border border-border overflow-hidden grain"
                        style={{ height: "400px" }}
                    >
                        <SpotMap spot={spot} />
                    </div>
                </motion.div>

                {/* Related spots */}
                {relatedSpots.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.3 }}
                    >
                        <p className="font-sans text-xs uppercase tracking-[0.3em] text-primary mb-3">
                            Related
                        </p>
                        <h2 className="font-serif text-3xl md:text-4xl font-bold mb-10">
                            You Might Also Like
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {relatedSpots.map((related) => (
                                <Link
                                    key={related.id}
                                    href={`/spot/${related.id}`}
                                    className="group block"
                                >
                                    <article className="excerpt overflow-hidden bg-card border border-border hover:border-primary/30 transition-colors duration-500 grain">
                                        <div className="relative aspect-[4/3] overflow-hidden">
                                            <img
                                                src={related.image}
                                                alt={related.name}
                                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent opacity-60" />
                                            <span className="absolute top-4 left-4 z-10 font-sans text-[10px] uppercase tracking-[0.25em] text-primary bg-background/80 backdrop-blur-sm px-3 py-1.5 border border-primary/20">
                                                {related.category}
                                            </span>
                                        </div>
                                        <div className="p-5 space-y-2">
                                            <h3 className="font-serif text-xl font-semibold">
                                                {related.name}
                                            </h3>
                                            <p className="font-sans text-xs text-muted-foreground tracking-wide">
                                                {related.city}, {related.country}
                                            </p>
                                        </div>
                                    </article>
                                </Link>
                            ))}
                        </div>
                    </motion.div>
                )}
            </main>

            <Footer />
        </article>
    );
}
