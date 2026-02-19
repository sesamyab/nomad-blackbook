"use client";

import { motion } from "framer-motion";

const heroImage = "/hero-tokyo.jpg";

const Hero = () => {
  return (
    <section className="relative h-screen w-full overflow-hidden grain">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Moody alleyway at night"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/40 to-background" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col justify-end pb-24 px-6 md:px-16 lg:px-24">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="font-sans text-sm uppercase tracking-[0.3em] text-primary mb-6"
        >
          A curated directory for the discerning nomad
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4 }}
          className="font-serif text-5xl md:text-7xl lg:text-8xl font-bold leading-[0.9] tracking-tight max-w-4xl"
        >
          The Nomad's
          <br />
          <span className="italic text-primary">Blackbook</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="mt-8 max-w-lg font-sans text-base text-muted-foreground leading-relaxed"
        >
          Hidden cafés, brutalist landmarks, underground jazz. 
          The places you won't find on tourist maps.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.2 }}
          className="mt-12 flex items-center gap-8"
        >
          <a
            href="#directory"
            className="font-sans text-sm uppercase tracking-[0.2em] text-primary border-b border-primary pb-1 hover:text-gold-glow transition-colors"
          >
            Explore the Directory
          </a>
          <span className="text-muted-foreground font-sans text-xs tracking-widest uppercase">
            6 Cities · 24 Spots
          </span>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          className="w-px h-12 bg-gradient-to-b from-primary/60 to-transparent"
        />
      </motion.div>
    </section>
  );
};

export default Hero;
