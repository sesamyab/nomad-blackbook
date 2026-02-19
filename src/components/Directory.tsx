"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { SPOTS, CITIES, CATEGORIES } from "@/data/spots";
import SpotCard from "./SpotCard";

const Directory = () => {
  const [selectedCity, setSelectedCity] = useState<string>("All");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const filteredSpots = SPOTS.filter((spot) => {
    const cityMatch = selectedCity === "All" || spot.city === selectedCity;
    const catMatch = selectedCategory === "All" || spot.category === selectedCategory;
    return cityMatch && catMatch;
  });

  return (
    <section id="directory" className="py-24 px-6 md:px-16 lg:px-24">
      {/* Section header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mb-16"
      >
        <p className="font-sans text-xs uppercase tracking-[0.3em] text-primary mb-3">
          The Directory
        </p>
        <h2 className="font-serif text-4xl md:text-5xl font-bold">
          Hidden Points of Interest
        </h2>
      </motion.div>

      {/* Filters */}
      <div className="mb-12 space-y-6">
        <div className="flex flex-wrap gap-2">
          <span className="font-sans text-[10px] uppercase tracking-[0.3em] text-muted-foreground self-center mr-3">
            City
          </span>
          {CITIES.map((city) => (
            <button
              key={city}
              onClick={() => setSelectedCity(city)}
              className={`font-sans text-xs tracking-wide px-4 py-2 border transition-all duration-300 ${
                selectedCity === city
                  ? "border-primary text-primary bg-primary/5"
                  : "border-border text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground"
              }`}
            >
              {city}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="font-sans text-[10px] uppercase tracking-[0.3em] text-muted-foreground self-center mr-3">
            Type
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`font-sans text-xs tracking-wide px-4 py-2 border transition-all duration-300 ${
                selectedCategory === cat
                  ? "border-primary text-primary bg-primary/5"
                  : "border-border text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSpots.map((spot, i) => (
          <SpotCard key={spot.id} spot={spot} index={i} />
        ))}
      </div>

      {filteredSpots.length === 0 && (
        <div className="text-center py-20">
          <p className="font-sans text-muted-foreground">No spots found for this filter combination.</p>
        </div>
      )}
    </section>
  );
};

export default Directory;
