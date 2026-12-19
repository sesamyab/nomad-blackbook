"use client";

import { motion } from "framer-motion";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "sesamy-login": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
      "sesamy-login-menu-item": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement> & { type: "EMAIL" | "ACCOUNT" | "LOGOUT" | "LINK"; href?: string; text?: string }, HTMLElement>;
      "sesamy-paywall": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement> & { "settings-url"?: string }, HTMLElement>;
    }
  }
}

const Navbar = () => {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.1 }}
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-16 lg:px-24 py-5 bg-background/60 backdrop-blur-md border-b border-border/50"
    >
      <a href="/" className="font-serif text-lg font-bold tracking-tight">
        <span className="text-primary italic">N</span>B
      </a>

      <div className="hidden md:flex items-center gap-8">
        <a href="#directory" className="font-sans text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors">
          Directory
        </a>
        <a href="#map" className="font-sans text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors">
          Map
        </a>
        <a href="#about" className="font-sans text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors">
          About
        </a>
      </div>

      <div className="flex items-center gap-4">
        <span className="font-sans text-[10px] uppercase tracking-[0.3em] text-primary hidden md:inline">
          Est. 2025
        </span>
        <sesamy-login style={{
          "--sesamy-font-family": "Georgia",
          "--sesamy-login-button-background-color": "hsl(40, 60%, 55%)",
          "--sesamy-login-button-text-color": "hsl(220, 15%, 6%)",
          "--sesamy-login-button-border-color": "hsl(40, 60%, 45%)",
          "--sesamy-login-button-border-width": "1px",
          "--sesamy-login-button-border-radius": "0.125rem",
          "--sesamy-login-button-font-weight": "700",
          "--sesamy-login-popup-zindex": "100",
        } as React.CSSProperties}>
          <div slot="popup-menu">
            <sesamy-login-menu-item type="EMAIL" />
            <sesamy-login-menu-item type="ACCOUNT" />
            <sesamy-login-menu-item type="LINK" href="/settings" text="Settings" />
            <sesamy-login-menu-item type="LOGOUT" />
          </div>
        </sesamy-login>
      </div>
    </motion.nav>
  );
};

export default Navbar;
