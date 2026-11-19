import { describe, expect, it } from "vitest";

import { filmRequestSchema, storyScale } from "@/lib/film";

const valid = { topic: "A student finds a letter from her future self", genre: "Drama", duration: 5, language: "English" };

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

  it("scales the number of scenes with the film length", () => {
    expect(storyScale(1).scenes).toEqual([2, 3]);
    expect(storyScale(10).scenes).toEqual([8, 12]);
  });
});
