"use client";

import { motion } from "framer-motion";

const Footer = () => {
  return (
    <footer id="about" className="border-t border-border py-20 px-6 md:px-16 lg:px-24">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h3 className="font-serif text-2xl font-bold mb-4">
            The Nomad's <span className="italic text-primary">Blackbook</span>
          </h3>
          <p className="font-sans text-sm text-muted-foreground leading-relaxed max-w-sm">
            A curated directory of hidden points of interest for the modern nomad.
            No tourist traps. No sponsored content. Just the real spots.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-primary mb-4">
            Cities
          </p>
          <div className="space-y-2 font-sans text-sm text-muted-foreground">
            {["Tokyo", "Lisbon", "Mexico City", "Berlin", "Bangkok", "Buenos Aires"].map((city) => (
              <p key={city} className="hover:text-foreground transition-colors cursor-pointer">{city}</p>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-primary mb-4">
            Categories
          </p>
          <div className="space-y-2 font-sans text-sm text-muted-foreground">
            {["Cafés", "Architecture", "Jazz Clubs", "Markets", "Galleries", "Rooftops"].map((cat) => (
              <p key={cat} className="hover:text-foreground transition-colors cursor-pointer">{cat}</p>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="mt-16 pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="font-sans text-xs text-muted-foreground">
          © 2025 The Nomad's Blackbook. All rights reserved.
        </p>
        <a href="/settings" className="font-sans text-xs text-muted-foreground hover:text-foreground transition-colors">
          Settings
        </a>
        <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          For those who wander with intent
        </p>
      </div>
    </footer>
  );
};

export default Footer;
