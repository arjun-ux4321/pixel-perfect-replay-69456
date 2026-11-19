<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture

- Screenplay generation runs in the `/api/generate` server route (`src/lib/generate.server.ts`) and streams NDJSON events; it is a server route, not a server function, because long generations must stream to stay alive.
- `src/lib/film.ts` is the single source for film options, the Zod request schema (shared by browser and server) and the strict screenplay output schema — keep schema fields required, using nullable instead of optional.
- The current screenplay lives in browser localStorage (`src/lib/screenplay-store.ts`); there is no backend database, so add Lovable Cloud before introducing accounts or saved libraries.
- PDF export (`src/lib/pdf.ts`) uses jsPDF text for Latin-only content and canvas-rendered pages otherwise, because jsPDF's standard fonts cannot shape Indic or CJK scripts.
