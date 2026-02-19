"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";

const MapInner = dynamic(() => import("./MapInner"), { ssr: false });

const MapSection = () => {
  return (
    <section className="py-24 px-6 md:px-16 lg:px-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mb-12"
      >
        <p className="font-sans text-xs uppercase tracking-[0.3em] text-primary mb-3">
          The Map
        </p>
        <h2 className="font-serif text-4xl md:text-5xl font-bold">
          Coordinates
        </h2>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative border border-border overflow-hidden grain"
        style={{ height: "500px" }}
      >
        <MapInner />
      </motion.div>
    </section>
  );
};

export default MapSection;
