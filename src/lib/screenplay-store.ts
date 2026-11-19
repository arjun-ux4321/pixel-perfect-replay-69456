import { screenplaySchema, filmRequestSchema, type FilmRequest, type Screenplay } from "./film";

const KEY = "topic2film:current";

export type StoredFilm = {
  input: FilmRequest;
  screenplay: Screenplay;
  updatedAt: number;
};

export function loadFilm(): StoredFilm | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<StoredFilm>;
    const input = filmRequestSchema.safeParse(data.input);
    const screenplay = screenplaySchema.safeParse(data.screenplay);
    if (!input.success || !screenplay.success) return null;
    return {
      input: input.data as FilmRequest,
      screenplay: screenplay.data,
      updatedAt: data.updatedAt ?? Date.now(),
    };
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
