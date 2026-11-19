import { z } from "zod/v4";

export const GENRES = ["Drama", "Comedy", "Thriller", "Horror", "Romance", "Sci-Fi"] as const;
export const DURATIONS = [1, 3, 5, 10] as const;
export const LANGUAGES = [
  "English",
  "Hindi",
  "Malayalam",
  "Tamil",
  "Telugu",
  "Kannada",
  "Bengali",
  "Marathi",
  "Spanish",
  "French",
  "German",
  "Japanese",
] as const;

export type Genre = (typeof GENRES)[number];
export type Duration = (typeof DURATIONS)[number];
export type Language = (typeof LANGUAGES)[number];

export const TOPIC_MIN = 5;
export const TOPIC_MAX = 300;

export const filmRequestSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(TOPIC_MIN, { message: `Describe your topic in at least ${TOPIC_MIN} characters.` })
    .max(TOPIC_MAX, { message: `Keep your topic under ${TOPIC_MAX} characters.` }),
  genre: z.enum(GENRES, { message: "Choose a genre." }),
  duration: z
    .number()
    .refine((d): d is Duration => (DURATIONS as readonly number[]).includes(d), {
      message: "Choose a duration of 1, 3, 5 or 10 minutes.",
    }),
  language: z.enum(LANGUAGES, { message: "Choose a language." }),
});

export type FilmRequest = {
  topic: string;
  genre: Genre;
  duration: Duration;
  language: Language;
};

/** Strict-compatible schema: every field required, nullable instead of optional. */
export const screenplaySchema = z.object({
  title: z.string(),
  tagline: z.string(),
  storyline: z.string(),
  characters: z.array(
    z.object({
      name: z.string(),
      role: z.string(),
      description: z.string(),
    }),
  ),
  scenes: z.array(
    z.object({
      heading: z.string(),
      description: z.string(),
      dialogues: z.array(
        z.object({
          character: z.string(),
          parenthetical: z.string().nullable(),
          line: z.string(),
        }),
      ),
    }),
  ),
  ending: z.string(),
});

export type Screenplay = z.infer<typeof screenplaySchema>;
export type Character = Screenplay["characters"][number];
export type Scene = Screenplay["scenes"][number];
export type Dialogue = Scene["dialogues"][number];

/** Story size targets per film length (scenes and named characters). */
export function storyScale(duration: Duration) {
  switch (duration) {
    case 1:
      return { scenes: [2, 3], characters: [1, 2], linesPerScene: [2, 4] } as const;
    case 3:
      return { scenes: [3, 5], characters: [2, 3], linesPerScene: [3, 6] } as const;
    case 5:
      return { scenes: [5, 7], characters: [2, 4], linesPerScene: [4, 7] } as const;
    case 10:
      return { scenes: [8, 12], characters: [3, 5], linesPerScene: [4, 8] } as const;
  }
}

export const SCREENPLAY_INSTRUCTIONS = `You are an award-winning short-film screenwriter and film-school mentor.
You write tight, cinematic, shootable short films for students, beginner filmmakers and content creators.
Rules:
- Stories need a clear beginning, rising tension, a turning point and a satisfying ending.
- Scenes must be practical to shoot on a small budget: few locations, small cast.
- Scene headings follow screenplay format (e.g. "INT. COLLEGE LIBRARY - NIGHT").
- Scene descriptions are vivid, visual action lines in present tense (what the camera sees and hears).
- Dialogue is natural and short; use parenthetical only for brief acting cues, otherwise null.
- Every dialogue character must be one of the listed characters.
- Keep content suitable for a general audience (no graphic violence or explicit content), even for horror and thriller.`;

export function buildScreenplayPrompt(input: FilmRequest) {
  const s = storyScale(input.duration);
  return `Write an original ${input.duration}-minute ${input.genre} short film screenplay.

Topic: ${input.topic}

Requirements:
- Write ALL text (title, tagline, storyline, character descriptions, scene descriptions, dialogue, ending) in ${input.language}. Keep scene headings in standard screenplay format${input.language === "English" ? "" : ` (they may be in ${input.language} or English)`}.
- ${s.scenes[0]}-${s.scenes[1]} scenes, ${s.characters[0]}-${s.characters[1]} named characters, about ${s.linesPerScene[0]}-${s.linesPerScene[1]} dialogue lines per scene (a silent scene may have none).
- title: a memorable film title. tagline: one punchy line for the poster.
- storyline: a short synopsis of 3-5 sentences.
- characters: name, role (e.g. "Protagonist, 21, engineering student") and a 1-2 sentence description of personality and look.
- ending: 2-4 sentences describing the final moment and the feeling the audience leaves with.
- Pacing must fit roughly ${input.duration} minute${input.duration === 1 ? "" : "s"} of screen time.`;
}
