import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, Check, Clapperboard, Copy, Download, Loader2, Pencil, Plus, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { GeneratingOverlay } from "@/components/film/generating-overlay";
import { ScreenplayDocument } from "@/components/film/screenplay-document";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useScreenplayGenerator } from "@/hooks/use-screenplay-generator";
import { screenplayToText, type Screenplay } from "@/lib/film";
import { loadFilm, saveFilm, type StoredFilm } from "@/lib/screenplay-store";

export const Route = createFileRoute("/screenplay")({
  head: () => ({
    meta: [
      { title: "Your Screenplay – AI Short-Film" },
      {
        name: "description",
        content: "Read, edit, regenerate and download your AI-written short-film screenplay as a PDF.",
      },
      { property: "og:title", content: "Your Screenplay – AI Short-Film" },
      { property: "og:description", content: "Edit, regenerate and download your short-film screenplay." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ScreenplayPage,
});

function ScreenplayPage() {
  const [film, setFilm] = useState<StoredFilm | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const { generate, cancel, isGenerating, progress, error } = useScreenplayGenerator();

  useEffect(() => {
    setFilm(loadFilm());
    setLoaded(true);
  }, []);

  const updateScreenplay = (screenplay: Screenplay) => {
    if (!film) return;
    const next = { ...film, screenplay };
    setFilm(next);
    saveFilm(next);
  };

  async function regenerate() {
    if (!film) return;
    const screenplay = await generate(film.input);
    if (screenplay) {
      const next = { input: film.input, screenplay, updatedAt: Date.now() };
      setFilm(next);
      saveFilm(next);
      setEditing(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success("Fresh screenplay ready", { description: screenplay.title });
    }
  }

  async function copy() {
    if (!film) return;
    try {
      await navigator.clipboard.writeText(screenplayToText(film.screenplay, film.input));
      toast.success("Screenplay copied to clipboard");
    } catch {
      toast.error("Couldn't copy", { description: "Your browser blocked clipboard access." });
    }
  }

  async function download() {
    if (!film) return;
    setDownloading(true);
    try {
      const { downloadScreenplayPdf } = await import("@/lib/pdf");
      await downloadScreenplayPdf(film.screenplay, film.input);
      toast.success("PDF downloaded");
    } catch (err) {
      console.error(err);
      toast.error("Couldn't create the PDF", { description: "Please try again." });
    } finally {
      setDownloading(false);
    }
  }

  if (!loaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  if (!film) {
    return (
      <div className="relative">
        <div className="absolute inset-0 bg-beam" aria-hidden />
        <div className="relative mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 text-center">
          <Clapperboard className="size-14 text-primary" strokeWidth={1.3} />
          <h1 className="mt-6 font-display text-5xl font-black uppercase leading-none">No screenplay yet</h1>
          <p className="mt-4 text-muted-foreground">
            Pitch a topic and we'll write your first short film. It will be saved here on this device.
          </p>
          <Button asChild variant="hero" size="xl" className="mt-8">
            <Link to="/create">
              <Plus /> Create Your Film
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const { input, screenplay } = film;

  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 h-[30rem] bg-beam" aria-hidden />

      {/* Action bar */}
      <div className="sticky top-16 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <p className="hidden min-w-0 truncate font-display text-lg font-bold uppercase tracking-wide md:block">
            {screenplay.title}
          </p>
          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
            <Button
              variant={editing ? "default" : "reel"}
              size="sm"
              onClick={() => setEditing((e) => !e)}
              aria-pressed={editing}
            >
              {editing ? <Check /> : <Pencil />} {editing ? "Done editing" : "Edit"}
            </Button>
            <Button variant="reel" size="sm" onClick={copy} title="Copy screenplay">
              <Copy /> <span className="sr-only sm:not-sr-only">Copy</span>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="reel" size="sm" disabled={isGenerating} title="Regenerate screenplay">
                  <RefreshCw /> <span className="sr-only sm:not-sr-only">Regenerate</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Write a new version?</AlertDialogTitle>
                  <AlertDialogDescription>
                    A fresh screenplay will be written for the same topic, genre, mood, duration and language. It
                    replaces the current one, including your edits.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep current</AlertDialogCancel>
                  <AlertDialogAction onClick={regenerate}>Regenerate</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button variant="hero" size="sm" onClick={download} disabled={downloading} className="ml-auto md:ml-0">
              {downloading ? <Loader2 className="animate-spin" /> : <Download />}
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">Download PDF</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[16rem_1fr]">
        <aside className="order-last space-y-4 lg:order-none lg:sticky lg:top-36 lg:self-start">
          <div className="rounded-lg border border-border bg-card/80 p-5 backdrop-blur">
            <p className="font-display text-xs font-bold uppercase tracking-[0.3em] text-primary">Film details</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Topic</dt>
                <dd className="mt-0.5">{input.topic}</dd>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">Genre</dt>
                  <dd className="mt-0.5 font-medium">{input.genre}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">Length</dt>
                  <dd className="mt-0.5 font-medium">{input.duration} min</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">Language</dt>
                  <dd className="mt-0.5 font-medium">{input.language}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">Mood</dt>
                  <dd className="mt-0.5 font-medium">{input.mood}</dd>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">Scenes</dt>
                  <dd className="font-display text-3xl font-black text-primary">{screenplay.scenes.length}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">Characters</dt>
                  <dd className="font-display text-3xl font-black text-primary">{screenplay.characters.length}</dd>
                </div>
              </div>
            </dl>
          </div>
          <p className="px-1 text-xs text-muted-foreground">
            {editing
              ? "Click any text on the page to change it. Changes save automatically on this device."
              : "Your screenplay is saved on this device. Use Edit to change any line."}
          </p>
          <Button asChild variant="ghost" size="sm" className="w-full justify-start">
            <Link to="/create">
              <Plus /> Start a new film
            </Link>
          </Button>
        </aside>

        <div className="min-w-0 space-y-6">
          {error && (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" />
              <AlertTitle>Regeneration didn't finish</AlertTitle>
              <AlertDescription>{error} Your current screenplay was kept.</AlertDescription>
            </Alert>
          )}
          <ScreenplayDocument screenplay={screenplay} input={input} editing={editing} onChange={updateScreenplay} />
        </div>
      </div>

      {isGenerating && <GeneratingOverlay progress={progress} duration={input.duration} onCancel={cancel} />}
    </div>
  );
}
