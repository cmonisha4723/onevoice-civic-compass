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

## Project rules

- App state (language, in-progress complaint, demo submissions) lives in `src/lib/store.tsx` and persists to localStorage, read in `useEffect` — frontend-only pilot with no backend yet.
- All UI copy goes through `src/lib/i18n.ts` (one typed dictionary per language, `Record<TKey,string>`) — the type forces every language to have every key.
- Browser speech (recognition + synthesis) is wrapped in `src/lib/speech.ts` and called only from handlers/effects; the language's locale comes from `localeFor()` — keeps SSR safe and one source for locales.
- Complaint rules (categories, department suggestion, validation, explicit-confirmation gate) live as pure functions in `src/lib/complaint.ts` with tests in `src/test/complaint.test.ts` — keeps business rules testable and out of components.
- AI complaint understanding runs only server-side: `understand.functions.ts` (validated server fn) → `understand.server.ts` (AI gateway call) → pure post-processing in `src/lib/understanding.ts`, tested in `src/test/understanding.test.ts` — AI output is never trusted for required fields, supported cities or department mapping.
- Docker builds use Nitro's `node-server` preset and ship only `.output` to Node 22; leave Lovable's default build target unchanged so container deployment does not alter the preview or publishing.
- Compose must start without an env file or AI credentials; optional gateway secrets are injected only at runtime so the manual demo remains independently runnable.
