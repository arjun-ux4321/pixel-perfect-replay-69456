import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpenText,
  Clapperboard,
  Download,
  Drama,
  FilePenLine,
  Film,
  Flag,
  MessagesSquare,
  Sparkles,
  Users,
} from "lucide-react";

import heroImage from "@/assets/hero-projector.jpg";
import { LogoMark } from "@/components/film/logo";
import { Button } from "@/components/ui/button";
import { GENRES } from "@/lib/film";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Short-Film – Turn Any Idea Into a Short Film Screenplay" },
      {
        name: "description",
        content:
          "AI Short-Film uses AI to write complete short-film screenplays — title, logline, synopsis, characters, scenes, camera directions, dialogue and ending — for students and new filmmakers.",
      },
      { property: "og:title", content: "AI Short-Film – Turn Any Idea Into a Short Film Screenplay" },
      {
        property: "og:description",
        content: "AI-written short-film screenplays for students, beginner filmmakers and creators.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

const STEPS = [
  { icon: FilePenLine, title: "Pitch a topic", text: "One line is enough — an idea, a memory, a 'what if'." },
  { icon: Drama, title: "Pick the style", text: "Choose a genre, a running time and the language to write in." },
  { icon: Clapperboard, title: "Get your screenplay", text: "Edit it line by line, regenerate, and download as a PDF." },
];

const DELIVERABLES = [
  { icon: Film, label: "Title & logline" },
  { icon: BookOpenText, label: "Story synopsis" },
  { icon: Users, label: "Character descriptions" },
  { icon: Clapperboard, label: "Scenes with location & time" },
  { icon: MessagesSquare, label: "Dialogue & camera directions" },
  { icon: Flag, label: "Transitions & ending" },
];

function HomePage() {
  return (
    <>
      <section className="grain relative isolate overflow-hidden">
        <img
          src={heroImage}
          alt=""
          width={1920}
          height={1088}
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[30%_center] opacity-70 animate-flicker"
        />
        <div className="absolute inset-0 -z-10 bg-curtain" aria-hidden />
        <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-end px-4 pb-16 pt-24 sm:px-6 sm:pb-24">
          <div className="max-w-3xl animate-rise">
            <div className="flex items-center gap-3">
              <LogoMark className="size-11" />
              <span className="font-display text-sm font-bold uppercase tracking-[0.35em] text-primary">
                AI short film generation system
              </span>
            </div>
            <h1 className="mt-6 font-display text-7xl font-black uppercase leading-[0.85] tracking-tight sm:text-8xl md:text-[8rem]">
              <span className="text-marquee">AI</span> Short-Film
            </h1>
            <p className="mt-6 max-w-xl text-lg text-foreground/85 sm:text-xl">
              Turn a single topic into a complete short-film screenplay — characters, scenes,
              dialogue and an ending — ready to edit, print and shoot.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button asChild variant="hero" size="xl">
                <Link to="/create">
                  <Sparkles /> Create Your Film
                </Link>
              </Button>
              <Button asChild variant="reel" size="xl">
                <Link to="/screenplay">Open my screenplay</Link>
              </Button>
            </div>
          </div>
        </div>
        <div className="h-[18px] film-strip opacity-80" aria-hidden />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <p className="font-display text-sm font-bold uppercase tracking-[0.3em] text-primary">How it works</p>
        <h2 className="mt-3 max-w-2xl font-display text-5xl font-extrabold uppercase leading-none sm:text-6xl">
          From idea to screenplay in three takes
        </h2>
        <ol className="mt-14 grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="bg-card p-8">
              <div className="flex items-center justify-between">
                <step.icon className="size-7 text-primary" strokeWidth={1.6} />
                <span className="font-display text-5xl font-black text-muted-foreground/30">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-8 font-display text-2xl font-bold uppercase tracking-wide">{step.title}</h3>
              <p className="mt-2 text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative border-y border-border/60 bg-card/40">
        <div className="absolute inset-0 bg-beam opacity-60" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 md:grid-cols-2 md:items-center">
          <div>
            <p className="font-display text-sm font-bold uppercase tracking-[0.3em] text-primary">Every screenplay includes</p>
            <h2 className="mt-3 font-display text-5xl font-extrabold uppercase leading-none">
              Everything you need for the shoot
            </h2>
            <p className="mt-5 max-w-md text-muted-foreground">
              Written in proper screenplay style and sized to your running time — from a 1-minute reel
              to a 10-minute festival short.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {GENRES.map((g) => (
                <span
                  key={g}
                  className="rounded-full border border-border px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {g}
                </span>
              ))}
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {DELIVERABLES.map((d) => (
              <li key={d.label} className="flex items-center gap-3 rounded-md border border-border bg-background/60 p-4">
                <d.icon className="size-5 shrink-0 text-primary" strokeWidth={1.7} />
                <span className="text-sm font-medium">{d.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
        <h2 className="font-display text-5xl font-extrabold uppercase leading-none sm:text-6xl">
          Lights. Camera. <span className="text-primary">Topic.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-md text-muted-foreground">
          Your next short film starts with one sentence.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Button asChild variant="hero" size="xl">
            <Link to="/create">
              <Sparkles /> Create Your Film
            </Link>
          </Button>
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Download className="size-4" /> Free PDF download
          </span>
        </div>
      </section>
    </>
  );
}
