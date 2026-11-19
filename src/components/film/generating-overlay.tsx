import { Disc3, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { GenerationProgress } from "@/hooks/use-screenplay-generator";

const TIPS = [
  "Great short films usually focus on one character and one big choice.",
  "Few locations and a small cast make your film easier to shoot.",
  "Show, don't tell — let actions carry the emotion.",
  "Every scene should change something for your character.",
  "You can edit every line once the screenplay is ready.",
];

export function GeneratingOverlay({
  progress,
  duration,
  onCancel,
}: {
  progress: GenerationProgress;
  duration: number;
  onCancel: () => void;
}) {
  const [tip, setTip] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTip((t) => (t + 1) % TIPS.length), 5000);
    return () => clearInterval(id);
  }, []);

  const status =
    progress.phase === "connecting"
      ? "Setting up the camera…"
      : progress.phase === "thinking"
        ? "Developing your story…"
        : progress.scenes > 0
          ? `Writing scene ${progress.scenes}…`
          : "Writing characters & storyline…";

  return (
    <div
      role="status"
      aria-live="polite"
      className="grain fixed inset-0 z-50 flex items-center justify-center bg-background/95 px-6 backdrop-blur-sm animate-in fade-in"
    >
      <div className="absolute inset-0 bg-beam" aria-hidden />
      <div className="relative w-full max-w-md text-center">
        <Disc3 className="mx-auto size-20 animate-reel text-primary" strokeWidth={1.3} aria-hidden />
        <p className="mt-8 font-display text-sm font-bold uppercase tracking-[0.3em] text-primary">
          Now writing
        </p>
        <h2 className="mt-2 min-h-[2.5rem] font-display text-4xl font-extrabold uppercase leading-tight text-balance">
          {progress.title ? `“${progress.title}”` : "Your short film"}
        </h2>
        <p className="mt-4 text-lg text-foreground">{status}</p>

        <div className="mt-6 h-[18px] w-full overflow-hidden rounded-sm">
          <div className="h-full w-full film-strip animate-strip" />
        </div>

        <p className="mt-6 min-h-[3rem] text-sm text-muted-foreground transition-opacity">
          <span className="font-semibold text-foreground">Tip: </span>
          {TIPS[tip]}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {duration >= 5
            ? "Longer films can take a minute or two to write."
            : "This usually takes under a minute."}
        </p>
        <Button variant="ghost" className="mt-6" onClick={onCancel}>
          <X /> Cancel
        </Button>
      </div>
    </div>
  );
}
