import { filmRequestSchema, screenplaySchema, type FilmRequest, type Screenplay } from "./film";

const KEY = "topic2film:current";

export type StoredFilm = {
  input: FilmRequest;
  screenplay: Screenplay;
  updatedAt: number;
};

type LegacyScreenplay = {
  title?: string;
  tagline?: string;
  storyline?: string;
  characters?: Screenplay["characters"];
  scenes?: {
    heading?: string;
    description?: string;
    dialogues?: { character?: string; parenthetical?: string | null; line?: string }[];
  }[];
  ending?: string;
};

/** Converts screenplays saved before the detailed format (heading/dialogues) to the current shape. */
export function migrateScreenplay(raw: unknown): Screenplay | null {
  const current = screenplaySchema.safeParse(raw);
  if (current.success) return current.data;
  const old = raw as LegacyScreenplay | null;
  if (!old || !Array.isArray(old.scenes)) return null;
  const scenes = old.scenes.map((s, i, all) => {
    const [location, ...rest] = (s.heading ?? "").split(" - ");
    return {
      location: location ?? "",
      time: rest.join(" - "),
      visual: s.description ?? "",
      beats: (s.dialogues ?? []).map((d) => ({
        kind: "dialogue" as const,
        character: d.character ?? "",
        parenthetical: d.parenthetical ?? null,
        text: d.line ?? "",
      })),
      transition: i === all.length - 1 ? "FADE OUT." : "CUT TO:",
    };
  });
  const migrated = screenplaySchema.safeParse({
    title: old.title ?? "",
    logline: old.tagline ?? "",
    synopsis: old.storyline ?? "",
    characters: old.characters ?? [],
    scenes,
    ending: old.ending ?? "",
  });
  return migrated.success ? migrated.data : null;
}

export function loadFilm(): StoredFilm | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { input?: Record<string, unknown>; screenplay?: unknown; updatedAt?: number };
    const input = filmRequestSchema.safeParse({ mood: "Emotional", ...data.input });
    const screenplay = migrateScreenplay(data.screenplay);
    if (!input.success || !screenplay) return null;
    return { input: input.data as FilmRequest, screenplay, updatedAt: data.updatedAt ?? Date.now() };
  } catch {
    return null;
  }
}

export function saveFilm(film: Omit<StoredFilm, "updatedAt">) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...film, updatedAt: Date.now() }));
  } catch {
    // Storage full or disabled — the film stays in memory for this visit.
  }
}
