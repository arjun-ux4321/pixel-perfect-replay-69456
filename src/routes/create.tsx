import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertCircle, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";

import { GeneratingOverlay } from "@/components/film/generating-overlay";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useScreenplayGenerator } from "@/hooks/use-screenplay-generator";
import {
  DURATIONS,
  GENRES,
  LANGUAGES,
  MOODS,
  TOPIC_MAX,
  filmRequestSchema,
  type Duration,
  type FilmRequest,
} from "@/lib/film";
import { saveFilm } from "@/lib/screenplay-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "Create Your Film – AI Short-Film" },
      {
        name: "description",
        content: "Enter a topic, choose a genre, mood, duration and language, and let AI write your short-film screenplay.",
      },
      { property: "og:title", content: "Create Your Film – AI Short-Film" },
      { property: "og:description", content: "Pick a topic, genre, length and language — AI writes the screenplay." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CreatePage,
});

const EXAMPLES = [
  "A shy student finds a letter from her future self",
  "The last tea shop in a city of robots",
  "Two strangers stuck in a lift during a power cut",
  "A grandmother secretly becomes a famous gamer",
];

const DURATION_HINTS: Record<Duration, string> = {
  1: "Reel / micro short",
  3: "Quick short",
  5: "Classic short",
  10: "Festival short",
};

type FormState = { topic: string; genre: string; duration: Duration; language: string; mood: string };
type Errors = Partial<Record<keyof FormState, string>>;

function CreatePage() {
  const navigate = useNavigate();
  const { generate, cancel, isGenerating, progress, error } = useScreenplayGenerator();
  const [form, setForm] = useState<FormState>({ topic: "", genre: "", duration: 3, language: "English", mood: "" });
  const [errors, setErrors] = useState<Errors>({});

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = filmRequestSchema.safeParse(form);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormState;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    const input = parsed.data as FilmRequest;
    const screenplay = await generate(input);
    if (screenplay) {
      saveFilm({ input, screenplay });
      navigate({ to: "/screenplay" });
    }
  }

  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 h-[28rem] bg-beam" aria-hidden />
      <div className="relative mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="font-display text-sm font-bold uppercase tracking-[0.3em] text-primary">Scene 01 · The pitch</p>
        <h1 className="mt-3 font-display text-6xl font-black uppercase leading-[0.9] sm:text-7xl">
          Create your film
        </h1>
        <p className="mt-4 max-w-lg text-muted-foreground">
          Tell us what your film is about. We'll write a complete screenplay you can edit and download.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-10 space-y-8 rounded-lg border border-border bg-card/80 p-6 shadow-page backdrop-blur sm:p-8">
          <div className="space-y-2">
            <Label htmlFor="topic" className="text-sm font-semibold uppercase tracking-wider">
              Topic
            </Label>
            <Textarea
              id="topic"
              value={form.topic}
              maxLength={TOPIC_MAX}
              onChange={(e) => update("topic", e.target.value)}
              placeholder="e.g. A delivery boy discovers every parcel he carries holds someone's lost memory"
              aria-invalid={!!errors.topic}
              aria-describedby="topic-help"
              className="min-h-28 bg-background/60 text-base"
            />
            <div id="topic-help" className="flex items-start justify-between gap-4 text-xs">
              <span className={cn(errors.topic ? "text-destructive" : "text-muted-foreground")}>
                {errors.topic ?? "A sentence or two works best."}
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {form.topic.length}/{TOPIC_MAX}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => update("topic", ex)}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="genre" className="text-sm font-semibold uppercase tracking-wider">
                Genre
              </Label>
              <Select value={form.genre} onValueChange={(v) => update("genre", v)}>
                <SelectTrigger id="genre" aria-invalid={!!errors.genre} className="h-11 bg-background/60">
                  <SelectValue placeholder="Choose a genre" />
                </SelectTrigger>
                <SelectContent>
                  {GENRES.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.genre && <p className="text-xs text-destructive">{errors.genre}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="mood" className="text-sm font-semibold uppercase tracking-wider">
                Mood
              </Label>
              <Select value={form.mood} onValueChange={(v) => update("mood", v)}>
                <SelectTrigger id="mood" aria-invalid={!!errors.mood} className="h-11 bg-background/60">
                  <SelectValue placeholder="Choose a mood" />
                </SelectTrigger>
                <SelectContent>
                  {MOODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.mood && <p className="text-xs text-destructive">{errors.mood}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="language" className="text-sm font-semibold uppercase tracking-wider">
                Language
              </Label>
              <Select value={form.language} onValueChange={(v) => update("language", v)}>
                <SelectTrigger id="language" aria-invalid={!!errors.language} className="h-11 bg-background/60">
                  <SelectValue placeholder="Choose a language" />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.language && <p className="text-xs text-destructive">{errors.language}</p>}
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold uppercase tracking-wider">Duration</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {DURATIONS.map((d) => {
                const active = form.duration === d;
                return (
                  <label
                    key={d}
                    className={cn(
                      "cursor-pointer rounded-md border p-4 text-center transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                      active
                        ? "border-primary bg-primary/10 shadow-glow"
                        : "border-border bg-background/40 hover:border-primary/50",
                    )}
                  >
                    <input
                      type="radio"
                      name="duration"
                      value={d}
                      checked={active}
                      onChange={() => update("duration", d)}
                      className="sr-only"
                    />
                    <span className={cn("block font-display text-4xl font-black", active && "text-primary")}>{d}</span>
                    <span className="block text-xs font-semibold uppercase tracking-wider">
                      minute{d === 1 ? "" : "s"}
                    </span>
                    <span className="mt-1 block text-[11px] text-muted-foreground">{DURATION_HINTS[d]}</span>
                  </label>
                );
              })}
            </div>
            {errors.duration && <p className="text-xs text-destructive">{errors.duration}</p>}
          </fieldset>

          {error && (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" />
              <AlertTitle>We couldn't write your screenplay</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" variant="hero" size="xl" className="w-full" disabled={isGenerating}>
            <Sparkles /> {error ? "Try again" : "Generate Screenplay"}
          </Button>
        </form>
      </div>

      {isGenerating && <GeneratingOverlay progress={progress} duration={form.duration} onCancel={cancel} />}
    </div>
  );
}
