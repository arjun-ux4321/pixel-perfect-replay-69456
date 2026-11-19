import { Link } from "@tanstack/react-router";
import { Clapperboard } from "lucide-react";

import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-glow",
        className,
      )}
      aria-hidden
    >
      <Clapperboard className="size-5" strokeWidth={2.2} />
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display text-2xl font-extrabold uppercase tracking-wide", className)}>
      Topic<span className="text-primary">2</span>Film
    </span>
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Topic2Film home">
      <LogoMark />
      <Wordmark />
    </Link>
  );
}
