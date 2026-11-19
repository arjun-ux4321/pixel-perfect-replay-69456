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
export const MOODS = [
  "Uplifting",
  "Emotional",
  "Funny",
  "Suspenseful",
  "Dark",
  "Mysterious",
  "Romantic",
  "Inspirational",
  "Nostalgic",
] as const;

export type Genre = (typeof GENRES)[number];
export type Duration = (typeof DURATIONS)[number];
export type Language = (typeof LANGUAGES)[number];
export type Mood = (typeof MOODS)[number];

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
  mood: z.enum(MOODS, { message: "Choose a mood." }),
});

export type FilmRequest = {
  topic: string;
  genre: Genre;
  duration: Duration;
  language: Language;
  mood: Mood;
};

export const BEAT_KINDS = ["action", "dialogue", "camera"] as const;
export type BeatKind = (typeof BEAT_KINDS)[number];

/** Strict-compatible schema: every field required, nullable instead of optional. */
export const screenplaySchema = z.object({
  title: z.string(),
  logline: z.string(),
  synopsis: z.string(),
  characters: z.array(
    z.object({
      name: z.string(),
      role: z.string(),
      description: z.string(),
    }),
  ),
  scenes: z.array(
    z.object({
      location: z.string(),
      time: z.string(),
      visual: z.string(),
      beats: z.array(
        z.object({
          kind: z.enum(BEAT_KINDS),
          character: z.string().nullable(),
          parenthetical: z.string().nullable(),
          text: z.string(),
        }),
      ),
      transition: z.string(),
    }),
  ),
  ending: z.string(),
});

export type Screenplay = z.infer<typeof screenplaySchema>;
export type Character = Screenplay["characters"][number];
export type Scene = Screenplay["scenes"][number];
export type Beat = Scene["beats"][number];

export function sceneHeading(scene: Pick<Scene, "location" | "time">) {
  const loc = scene.location.trim();
  const time = scene.time.trim();
  return time ? `${loc} - ${time}` : loc;
}

/** Story size targets per film length. */
export function storyScale(duration: Duration) {
  switch (duration) {
    case 1:
      return { scenes: [2, 3], characters: [1, 2], beatsPerScene: [4, 7] } as const;
    case 3:
      return { scenes: [3, 5], characters: [2, 3], beatsPerScene: [6, 10] } as const;
    case 5:
      return { scenes: [5, 7], characters: [2, 4], beatsPerScene: [7, 12] } as const;
    case 10:
      return { scenes: [8, 12], characters: [3, 5], beatsPerScene: [8, 14] } as const;
  }
}

export const SCREENPLAY_INSTRUCTIONS = `You are an award-winning short-film screenwriter, director and film-school mentor.
You write detailed, cinematic, shootable short-film screenplays for students, beginner filmmakers and content creators.
Rules:
- Stories need a clear beginning, rising tension, a turning point and a satisfying ending.
- Scenes must be practical to shoot on a small budget: few locations, small cast.
- Each scene has a location in screenplay form (e.g. "INT. COLLEGE LIBRARY" or "EXT. RAILWAY PLATFORM") and a time (e.g. "NIGHT", "EARLY MORNING").
- "visual" is the opening visual description of the scene: setting, light, colour, sound and atmosphere.
- "beats" is the scene in screenplay order, interleaving:
  - kind "action": what a character does, in present tense (character = who acts, or null for general action);
  - kind "dialogue": a spoken line (character = the speaker, parenthetical = a brief acting cue or null);
  - kind "camera": a camera direction such as CLOSE-UP, WIDE SHOT, TRACKING SHOT, POV, SLOW PUSH-IN (character and parenthetical null).
- Every scene includes at least one camera direction. Every dialogue speaker must be one of the listed characters.
- "transition" is the scene transition, e.g. "CUT TO:", "DISSOLVE TO:", "MATCH CUT TO:", "SMASH CUT TO:"; use "FADE OUT." on the last scene.
- Keep content suitable for a general audience (no graphic violence or explicit content), even for horror and thriller.`;

export function buildScreenplayPrompt(input: FilmRequest) {
  const s = storyScale(input.duration);
  return `Write an original, detailed ${input.duration}-minute ${input.genre} short film screenplay with a ${input.mood.toLowerCase()} mood.

Topic: ${input.topic}

Requirements:
- Write ALL text (title, logline, synopsis, characters, visual descriptions, actions, dialogue, ending) in ${input.language}.${
    input.language === "English"
      ? ""
      : ` Scene locations, times, camera directions and transitions may use standard English screenplay terms.`
  }
- ${s.scenes[0]}-${s.scenes[1]} scenes, ${s.characters[0]}-${s.characters[1]} named characters, about ${s.beatsPerScene[0]}-${s.beatsPerScene[1]} beats per scene.
- title: a memorable film title.
- logline: one sentence that sums up the protagonist, the conflict and the stakes.
- synopsis: the full story in 4-6 sentences, including the ending.
- characters: name, role (e.g. "Protagonist, 21, engineering student") and a 1-2 sentence description of personality and look.
- ending: 2-4 sentences describing the final image and the feeling the audience leaves with.
- The tone, pacing and visuals must express the ${input.mood.toLowerCase()} mood and fit roughly ${input.duration} minute${input.duration === 1 ? "" : "s"} of screen time.`;
}

/** Plain-text screenplay for copying to the clipboard. */
export function screenplayToText(sp: Screenplay, input: FilmRequest) {
  const out: string[] = [];
  out.push(sp.title.toUpperCase(), "");
  out.push(`${input.genre} · ${input.mood} · ${input.duration} min · ${input.language}`, "");
  out.push("LOGLINE", sp.logline, "");
  out.push("SYNOPSIS", sp.synopsis, "");
  out.push("CHARACTERS");
  for (const c of sp.characters) out.push(`${c.name.toUpperCase()}${c.role ? ` — ${c.role}` : ""}`, `  ${c.description}`);
  out.push("", "FADE IN:", "");
  sp.scenes.forEach((scene, i) => {
    out.push(`${i + 1}. ${sceneHeading(scene).toUpperCase()}`, "");
    if (scene.visual.trim()) out.push(scene.visual, "");
    for (const b of scene.beats) {
      if (b.kind === "dialogue") {
        out.push(`          ${(b.character ?? "").toUpperCase()}`);
        if (b.parenthetical?.trim()) out.push(`        (${b.parenthetical.trim().replace(/^\(|\)$/g, "")})`);
        out.push(`     ${b.text}`, "");
      } else if (b.kind === "camera") {
        out.push(`[${b.text.toUpperCase()}]`, "");
      } else {
        out.push(b.text, "");
      }
    }
    if (scene.transition.trim()) out.push(`${" ".repeat(40)}${scene.transition.toUpperCase()}`, "");
  });
  out.push("ENDING", sp.ending, "", "THE END");
  return out.join("\n");
}
