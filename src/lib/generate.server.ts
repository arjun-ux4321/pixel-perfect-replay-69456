import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, NoObjectGeneratedError, Output, streamText } from "ai";

import { createLovableAiGatewayRunIdFetch, getLovableAiGatewayRunId } from "./ai/run-id";
import {
  SCREENPLAY_INSTRUCTIONS,
  buildScreenplayPrompt,
  filmRequestSchema,
  screenplaySchema,
  type FilmRequest,
} from "./film";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6-astra";

const NOT_CONFIGURED =
  "The AI service isn't configured yet. Add a LOVABLE_API_KEY secret to the server (in Lovable it is managed under Cloud → Secrets; on other hosts set it as a server environment variable), then try again.";

/** NDJSON events sent to the browser. */
export type GenerateEvent =
  | { type: "thinking" }
  | { type: "delta"; text: string }
  | { type: "done"; screenplay: unknown }
  | { type: "error"; message: string };

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function safeUpstreamMessage(error: APICallError): string | undefined {
  try {
    const body = JSON.parse(error.responseBody ?? "") as {
      error?: { message?: unknown } | string;
      message?: unknown;
    };
    const msg =
      typeof body.error === "object" ? body.error?.message : (body.message ?? body.error);
    return typeof msg === "string" && msg.length < 400 ? msg : undefined;
  } catch {
    return undefined;
  }
}

function describeError(error: unknown): { status: number; message: string } {
  if (APICallError.isInstance(error)) {
    const status = error.statusCode ?? 502;
    const upstream = safeUpstreamMessage(error);
    if (status === 402)
      return { status, message: upstream ?? "AI credits have run out. Add credits to keep generating films." };
    if (status === 429)
      return { status, message: "The AI is busy right now. Please wait a moment and try again." };
    if (status === 403)
      return { status, message: upstream ?? "AI access was denied for this request." };
    if (status === 401) return { status: 503, message: NOT_CONFIGURED };
    if (status >= 500)
      return { status: 502, message: "The AI service had a temporary problem. Please try again shortly." };
    return { status, message: upstream ?? "The AI could not process this request." };
  }
  if (NoObjectGeneratedError.isInstance(error)) {
    return {
      status: 502,
      message: "The AI couldn't finish a complete screenplay for this topic. Try again or adjust the topic.",
    };
  }
  console.error("generate: unexpected error", error);
  return { status: 500, message: "Something went wrong while writing your screenplay. Please try again." };
}

export async function handleGenerate(request: Request): Promise<Response> {
  const apiKey = process.env['LOVABLE_API_KEY'];
  if (!apiKey) return jsonError(NOT_CONFIGURED, 503);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request.", 400);
  }
  const parsed = filmRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Please check your film details.", 400);
  }
  const input = parsed.data as FilmRequest;

  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const result = streamText({
    model: provider.responses(MODEL),
    instructions: SCREENPLAY_INSTRUCTIONS,
    messages: [{ role: "user", content: buildScreenplayPrompt(input) }],
    output: Output.object({ schema: screenplaySchema }),
    abortSignal: request.signal,
    maxRetries: 0,
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });

  const iterator = result.fullStream[Symbol.asyncIterator]();

  // Wait for the first meaningful part so gateway failures keep their HTTP status.
  let first: IteratorResult<(typeof result.fullStream extends AsyncIterable<infer P> ? P : never)>;
  try {
    do {
      first = await iterator.next();
    } while (!first.done && (first.value.type === "start" || first.value.type === "start-step"));
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const { status, message } = describeError(error);
    return jsonError(message, status);
  }
  if (!first.done && first.value.type === "error") {
    const { status, message } = describeError(first.value.error);
    return jsonError(message, status);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: GenerateEvent) =>
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      let sentThinking = false;
      const handle = (part: { type: string; text?: string; error?: unknown }) => {
        if (part.type === "reasoning-delta" && !sentThinking) {
          sentThinking = true;
          send({ type: "thinking" });
        } else if (part.type === "text-delta" && part.text) {
          send({ type: "delta", text: part.text });
        } else if (part.type === "error") {
          throw part.error;
        }
      };
      try {
        if (!first.done) handle(first.value as never);
        while (true) {
          const next = await iterator.next();
          if (next.done) break;
          handle(next.value as never);
        }
        const screenplay = await result.output;
        send({ type: "done", screenplay });
      } catch (error) {
        if (!request.signal.aborted) send({ type: "error", message: describeError(error).message });
      } finally {
        controller.close();
      }
    },
    cancel() {
      void iterator.return?.();
    },
  });

  const headers = new Headers({
    "content-type": "application/x-ndjson; charset=utf-8",
    "cache-control": "no-cache, no-transform",
  });
  const runId = runIdFetch.getRunId();
  if (runId) headers.set("X-Lovable-AIG-Run-ID", runId);
  return new Response(stream, { status: 200, headers });
}
