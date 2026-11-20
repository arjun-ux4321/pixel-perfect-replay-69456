import { describe, expect, it } from "vitest";

import { filmRequestSchema, storyScale } from "@/lib/film";
import { migrateScreenplay } from "@/lib/screenplay-store";

const valid = { topic: "A student finds a letter from her future self", genre: "Drama", duration: 5, language: "English", mood: "Uplifting" };

describe("film request validation", () => {
  it("accepts a complete request", () => {
    expect(filmRequestSchema.safeParse(valid).success).toBe(true);
  });

  it("only allows durations of 1, 3, 5 or 10 minutes", () => {
    for (const d of [1, 3, 5, 10]) expect(filmRequestSchema.safeParse({ ...valid, duration: d }).success).toBe(true);
    for (const d of [0, 2, 7, 15]) expect(filmRequestSchema.safeParse({ ...valid, duration: d }).success).toBe(false);
  });

  it("only allows the six listed genres", () => {
    for (const g of ["Drama", "Comedy", "Thriller", "Horror", "Romance", "Sci-Fi"])
      expect(filmRequestSchema.safeParse({ ...valid, genre: g }).success).toBe(true);
    expect(filmRequestSchema.safeParse({ ...valid, genre: "Western" }).success).toBe(false);
  });

  it("rejects a topic that is too short or too long", () => {
    expect(filmRequestSchema.safeParse({ ...valid, topic: "   hi  " }).success).toBe(false);
    expect(filmRequestSchema.safeParse({ ...valid, topic: "x".repeat(301) }).success).toBe(false);
  });

  it("rejects an unsupported language", () => {
    expect(filmRequestSchema.safeParse({ ...valid, language: "Klingon" }).success).toBe(false);
  });

  it("requires one of the listed moods", () => {
    expect(filmRequestSchema.safeParse({ ...valid, mood: "Suspenseful" }).success).toBe(true);
    expect(filmRequestSchema.safeParse({ ...valid, mood: "Angry" }).success).toBe(false);
    const { mood: _mood, ...noMood } = valid;
    expect(filmRequestSchema.safeParse(noMood).success).toBe(false);
  });

  it("scales the number of scenes with the film length", () => {
    expect(storyScale(1).scenes).toEqual([2, 3]);
    expect(storyScale(10).scenes).toEqual([8, 12]);
  });
});

describe("saved screenplay upgrade", () => {
  it("converts an older saved screenplay into scenes with location, time and dialogue beats", () => {
    const old = {
      title: "T",
      tagline: "L",
      storyline: "S",
      characters: [{ name: "Nora", role: "Lead", description: "Shy" }],
      scenes: [{ heading: "INT. CLASSROOM - AFTERNOON", description: "A clock ticks.", dialogues: [{ character: "Nora", parenthetical: null, line: "Hi" }] }],
      ending: "E",
    };
    const sp = migrateScreenplay(old);
    expect(sp?.logline).toBe("L");
    expect(sp?.scenes[0]?.location).toBe("INT. CLASSROOM");
    expect(sp?.scenes[0]?.time).toBe("AFTERNOON");
    expect(sp?.scenes[0]?.beats[0]).toEqual({ kind: "dialogue", character: "Nora", parenthetical: null, text: "Hi" });
  });
});
