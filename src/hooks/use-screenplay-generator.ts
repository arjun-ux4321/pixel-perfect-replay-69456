import { useCallback, useRef, useState } from "react";

import { screenplaySchema, type FilmRequest, type Screenplay } from "@/lib/film";

export type GenerationPhase = "connecting" | "thinking" | "writing";

export type GenerationProgress = {
  phase: GenerationPhase;
  chars: number;
  title: string | null;
  scenes: number;
};

const initialProgress: GenerationProgress = { phase: "connecting", chars: 0, title: null, scenes: 0 };

function readProgress(text: string): Pick<GenerationProgress, "title" | "scenes"> {
  const title = text.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1] ?? null;
  const scenes = (text.match(/"location"\s*:/g) ?? []).length;
  return { title: title ? title.replace(/\\"/g, '"') : null, scenes };
}

export function useScreenplayGenerator() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<GenerationProgress>(initialProgress);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const generate = useCallback(async (input: FilmRequest): Promise<Screenplay | null> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);
    setError(null);
    setProgress(initialProgress);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        let message = "We couldn't reach the screenplay writer. Please try again.";
        try {
          const data = (await res.json()) as { error?: string };
          if (data.error) message = data.error;
        } catch {
          /* keep default */
        }
        setError(message);
        return null;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let text = "";
      let result: Screenplay | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as
            | { type: "thinking" }
            | { type: "delta"; text: string }
            | { type: "done"; screenplay: unknown }
            | { type: "error"; message: string };
          if (event.type === "thinking") {
            setProgress((p) => (p.phase === "connecting" ? { ...p, phase: "thinking" } : p));
          } else if (event.type === "delta") {
            text += event.text;
            const { title, scenes } = readProgress(text);
            setProgress({ phase: "writing", chars: text.length, title, scenes });
          } else if (event.type === "done") {
            const parsed = screenplaySchema.safeParse(event.screenplay);
            if (parsed.success) result = parsed.data;
          } else if (event.type === "error") {
            setError(event.message);
            return null;
          }
        }
      }

      if (!result) {
        setError("The screenplay came back incomplete. Please try generating again.");
        return null;
      }
      return result;
    } catch (err) {
      if (controller.signal.aborted) return null;
      console.error(err);
      setError("The connection dropped while writing your screenplay. Please try again.");
      return null;
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsGenerating(false);
      }
    }
  }, []);

  return { generate, cancel, isGenerating, progress, error, clearError: () => setError(null) };
}
