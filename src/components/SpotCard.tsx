"use client";

import { isLocked, type Spot } from "@/data/spots";
import { motion } from "framer-motion";
import { Wifi, Star } from "lucide-react";
import Link from "next/link";
import LockedBadge from "./LockedBadge";

interface SpotCardProps {
  spot: Spot;
  index: number;
}

const SpotCard = ({ spot, index }: SpotCardProps) => {
  return (
    <Link href={`/spot/${spot.id}`} className="block">
      <motion.article
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.6, delay: index * 0.1 }}
        className="group relative overflow-hidden bg-card border border-border hover:border-primary/30 transition-colors duration-500 grain"
      >
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden">
          <img
            src={spot.image}
            alt={spot.name}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent opacity-60" />

          {/* Category badge */}
          <span className="absolute top-4 left-4 z-10 font-sans text-[10px] uppercase tracking-[0.25em] text-primary bg-background/80 backdrop-blur-sm px-3 py-1.5 border border-primary/20">
            {spot.category}
          </span>
          {isLocked(spot) && <LockedBadge />}
        </div>

        {/* Content */}
        <div className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif text-xl font-semibold leading-tight">
                {spot.name}
              </h3>
              <p className="font-sans text-xs text-muted-foreground mt-1 tracking-wide">
                {spot.city}, {spot.country}
              </p>
            </div>
            <div className="flex items-center gap-1 text-primary shrink-0">
              <Star className="w-3 h-3 fill-current" />
              <span className="font-sans text-xs font-medium">{spot.rating}</span>
            </div>
          </div>

          <p className="font-sans text-sm text-secondary-foreground/70 leading-relaxed line-clamp-2">
            {spot.description}
          </p>

          {/* Vibes */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {spot.vibes.map((vibe) => (
              <span
                key={vibe}
                className="font-sans text-[10px] uppercase tracking-[0.15em] text-muted-foreground bg-muted px-2 py-1"
              >
                {vibe}
              </span>
            ))}
          </div>

          {/* Wi-Fi badge */}
          {spot.wifiSpeed && (
            <div className="flex items-center gap-1.5 pt-1 text-primary/80">
              <Wifi className="w-3 h-3" />
              <span className="font-sans text-[11px] font-medium">{spot.wifiSpeed}</span>
            </div>
          )}
        </div>
      </motion.article>
    </Link>
  );
};

export default SpotCard;
