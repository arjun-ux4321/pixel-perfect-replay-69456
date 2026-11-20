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
    <span className={cn("whitespace-nowrap font-display text-xl font-extrabold uppercase tracking-wide sm:text-2xl", className)}>
      <span className="text-primary">AI</span> Short-Film
    </span>
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="AI Short-Film home">
      <LogoMark />
      <Wordmark />
    </Link>
  );
}
