import { sceneHeading, type FilmRequest, type Screenplay } from "./film";

/** Screenplay PDF export. Latin text uses real PDF text; other scripts render via canvas so every language shapes correctly. */

type FontStyle = { size: number; bold?: boolean; italic?: boolean };

interface Surface {
  readonly width: number;
  readonly height: number;
  setFont(style: FontStyle): void;
  measure(text: string): number;
  text(text: string, x: number, y: number): void;
  newPage(): void;
}

type Align = "left" | "center" | "right";
type Block = {
  text: string;
  font: FontStyle;
  x: number; // offset from left margin
  width: number;
  align?: Align;
  before?: number;
  after?: number;
  keepWithNext?: number; // lines of the following block that must fit too
  upper?: boolean;
};

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_L = 96;
const MARGIN_R = 72;
const MARGIN_T = 72;
const MARGIN_B = 72;
const TEXT_W = PAGE_W - MARGIN_L - MARGIN_R;
const BASE = 12;

function buildBlocks(sp: Screenplay, input: FilmRequest): Block[] {
  const full = { x: 0, width: TEXT_W };
  const blocks: Block[] = [
    { text: sp.title, font: { size: 26, bold: true }, ...full, align: "center", upper: true, before: 120, after: 14 },
  ];
  if (sp.logline.trim())
    blocks.push({ text: sp.logline, font: { size: BASE, italic: true }, ...full, align: "center", after: 18 });
  blocks.push({
    text: `${input.genre}  ·  ${input.mood}  ·  ${input.duration} minute${input.duration === 1 ? "" : "s"}  ·  ${input.language}`,
    font: { size: 10 },
    ...full,
    align: "center",
    after: 8,
  });
  blocks.push({ text: "Written with AI Short-Film", font: { size: 10, italic: true }, ...full, align: "center", after: 40 });

  blocks.push({ text: "SYNOPSIS", font: { size: BASE, bold: true }, ...full, before: 12, after: 8, keepWithNext: 2 });
  blocks.push({ text: sp.synopsis, font: { size: BASE }, ...full, after: 12 });

  if (sp.characters.length) {
    blocks.push({ text: "CHARACTERS", font: { size: BASE, bold: true }, ...full, before: 12, after: 8, keepWithNext: 2 });
    for (const c of sp.characters) {
      blocks.push({
        text: `${c.name.toUpperCase()}${c.role.trim() ? ` — ${c.role}` : ""}`,
        font: { size: BASE, bold: true },
        ...full,
        after: 2,
        keepWithNext: 1,
      });
      blocks.push({ text: c.description, font: { size: BASE }, x: 18, width: TEXT_W - 18, after: 10 });
    }
  }

  blocks.push({ text: "FADE IN:", font: { size: BASE, bold: true }, ...full, before: 24, after: 10 });

  sp.scenes.forEach((scene, i) => {
    blocks.push({
      text: `${i + 1}. ${sceneHeading(scene)}`,
      font: { size: BASE, bold: true },
      ...full,
      upper: true,
      before: 14,
      after: 8,
      keepWithNext: 2,
    });
    if (scene.visual.trim()) blocks.push({ text: scene.visual, font: { size: BASE }, ...full, after: 10 });
    for (const b of scene.beats) {
      if (b.kind === "dialogue") {
        blocks.push({ text: b.character ?? "", font: { size: BASE }, x: 150, width: TEXT_W - 150, upper: true, before: 4, keepWithNext: 1 });
        if (b.parenthetical?.trim()) {
          const p = b.parenthetical.trim().replace(/^\(|\)$/g, "");
          blocks.push({ text: `(${p})`, font: { size: BASE, italic: true }, x: 110, width: 170, keepWithNext: 1 });
        }
        blocks.push({ text: b.text, font: { size: BASE }, x: 72, width: 250, after: 8 });
      } else if (b.kind === "camera") {
        blocks.push({ text: b.text, font: { size: BASE, bold: true }, ...full, upper: true, before: 2, after: 8 });
      } else {
        blocks.push({ text: b.text, font: { size: BASE }, ...full, after: 8 });
      }
    }
    if (scene.transition.trim())
      blocks.push({ text: scene.transition, font: { size: BASE, bold: true }, ...full, align: "right", upper: true, before: 4, after: 6 });
  });

  blocks.push({ text: "ENDING", font: { size: BASE, bold: true }, ...full, before: 20, after: 8, keepWithNext: 2 });
  blocks.push({ text: sp.ending, font: { size: BASE }, ...full, after: 24 });
  blocks.push({ text: "THE END", font: { size: BASE, bold: true }, ...full, align: "center" });
  return blocks;
}

function wrap(surface: Surface, text: string, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    const words = para.split(/(\s+)/).filter((w) => w.length);
    let line = "";
    for (const word of words) {
      const candidate = line + word;
      if (surface.measure(candidate.trimEnd()) <= width) {
        line = candidate;
        continue;
      }
      if (line.trim()) out.push(line.trimEnd());
      line = /^\s+$/.test(word) ? "" : word;
      // Break words longer than the column (also handles scripts without spaces).
      while (surface.measure(line) > width && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && surface.measure(line.slice(0, cut)) > width) cut--;
        out.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    if (line.trim()) out.push(line.trimEnd());
  }
  // Drop leading/trailing blank lines.
  while (out.length && !out[0]) out.shift();
  while (out.length && !out[out.length - 1]) out.pop();
  return out;
}

function layout(surface: Surface, blocks: Block[]) {
  let page = 1;
  let y = MARGIN_T;
  const bottom = surface.height - MARGIN_B;

  const pageNumber = () => {
    if (page < 2) return;
    surface.setFont({ size: 10 });
    const label = `${page}.`;
    surface.text(label, surface.width - MARGIN_R - surface.measure(label), MARGIN_T - 30);
  };
  const breakPage = () => {
    surface.newPage();
    page++;
    y = MARGIN_T;
    pageNumber();
  };

  const prepared = blocks.map((b) => {
    surface.setFont(b.font);
    const text = b.upper ? b.text.toUpperCase() : b.text;
    return { b, lines: wrap(surface, text, b.width), lh: b.font.size * 1.25 };
  });

  prepared.forEach(({ b, lines, lh }, i) => {
    if (!lines.length) return;
    const before = y === MARGIN_T ? 0 : (b.before ?? 0);
    const next = prepared[i + 1];
    const keep = b.keepWithNext && next ? Math.min(b.keepWithNext, next.lines.length) * next.lh : 0;
    if (y + before + Math.min(lines.length, 2) * lh + keep > bottom) breakPage();
    else y += before;

    surface.setFont(b.font);
    for (const line of lines) {
      if (y + lh > bottom) {
        breakPage();
        surface.setFont(b.font);
      }
      const w = surface.measure(line);
      const left = MARGIN_L + b.x;
      const x = b.align === "center" ? left + (b.width - w) / 2 : b.align === "right" ? left + b.width - w : left;
      surface.text(line, x, y + b.font.size);
      y += lh;
    }
    y += b.after ?? 0;
  });
}

function normalizeForPdfFont(text: string) {
  return text
    .replace(/[\u201C\u201D\u201E\u00AB\u00BB]/g, '"')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/\u2014/g, "--")
    .replace(/[\u2013\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u00A0\u2009\u202F]/g, " ")
    .replace(/\u00B7/g, "·");
}

function slug(title: string) {
  const s = title
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return s || "screenplay";
}

export async function downloadScreenplayPdf(sp: Screenplay, input: FilmRequest) {
  const { jsPDF } = await import("jspdf");
  const blocks = buildBlocks(sp, input);
  const normalized = blocks.map((b) => ({ ...b, text: normalizeForPdfFont(b.text) }));
  const latinOnly = normalized.every((b) => !/[^\u0000-\u00FF]/.test(b.text));
  const filename = `${slug(sp.title)}.pdf`;

  if (latinOnly) {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    doc.setProperties({ title: sp.title, creator: "AI Short-Film" });
    const surface: Surface = {
      width: PAGE_W,
      height: PAGE_H,
      setFont: ({ size, bold, italic }) => {
        doc.setFont("courier", bold && italic ? "bolditalic" : bold ? "bold" : italic ? "italic" : "normal");
        doc.setFontSize(size);
      },
      measure: (t) => doc.getTextWidth(t),
      text: (t, x, y) => {
        doc.text(t, x, y);
      },
      newPage: () => {
        doc.addPage();
      },
    };
    layout(surface, normalized);
    doc.save(filename);
    return;
  }

  // Canvas path: the browser shapes every script (Devanagari, Malayalam, Japanese, …).
  const SCALE = 2;
  if (document.fonts?.load) {
    await Promise.all([
      document.fonts.load(`${BASE * SCALE}px "Courier Prime"`),
      document.fonts.load(`bold ${BASE * SCALE}px "Courier Prime"`),
    ]).catch(() => undefined);
  }
  const pages: HTMLCanvasElement[] = [];
  let ctx!: CanvasRenderingContext2D;
  const addCanvas = () => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(PAGE_W * SCALE);
    canvas.height = Math.round(PAGE_H * SCALE);
    ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fdfbf6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#1c1a17";
    ctx.textBaseline = "alphabetic";
    pages.push(canvas);
  };
  addCanvas();
  const surface: Surface = {
    width: PAGE_W,
    height: PAGE_H,
    setFont: ({ size, bold, italic }) => {
      ctx.font = `${italic ? "italic " : ""}${bold ? "bold " : ""}${size * SCALE}px "Courier Prime", "Noto Sans", "Nirmala UI", sans-serif`;
    },
    measure: (t) => ctx.measureText(t).width / SCALE,
    text: (t, x, y) => ctx.fillText(t, x * SCALE, y * SCALE),
    newPage: () => {
      const font = ctx.font;
      addCanvas();
      ctx.font = font;
    },
  };
  layout(surface, blocks);

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setProperties({ title: sp.title, creator: "AI Short-Film" });
  pages.forEach((canvas, i) => {
    if (i > 0) doc.addPage();
    doc.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, PAGE_W, PAGE_H);
  });
  doc.save(filename);
}
