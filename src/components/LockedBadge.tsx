import { Lock } from "lucide-react";

const LockedBadge = () => (
  <span className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 font-sans text-[10px] uppercase tracking-[0.25em] text-primary-foreground bg-primary px-3 py-1.5">
    <Lock className="w-3 h-3" aria-hidden="true" />
    Locked
  </span>
);

export default LockedBadge;
