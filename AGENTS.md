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

- Admin domain logic lives as pure functions in `src/lib/admin/*` (currency, geo, modules, rewards, settings, scope); pages only compose them — keeps money/points rules testable in `src/test/admin-rules.test.ts`.
- All currency conversion goes through the base currency (BDT) via `convert()`; never multiply rates ad hoc — one source of truth for multi-currency.
- Country overrides layer on top of Global (`resolveRewardRules`, `resolveSetting`) and must never mutate Global; a non-editable Global setting locks countries.
- Admin state (scope, overrides, policies, rates) is client-side in `AdminProvider` with localStorage until a backend is chosen — swap the provider's storage, not the pages.
- `standalone/` builds the same pages into one offline HTML file (hash routing, `standalone/root.tsx` replaces the SSR root via alias); run `bun run build:standalone` — it is the demo deliverable until the Laravel backend exists, so keep pages free of server-only code.
- Store access = Master switch ∧ country module ∧ plan group ∧ store toggle, computed only by `featureAccess()` in `src/lib/admin/plans.ts` — stores can never grant themselves what Master or the plan withholds.
- Laravel sprint code lives in `laravel/<sprint>/` as drop-in files for the AleefMart repo (tables prefixed `core_`), tested in a throwaway Laravel app under /tmp; it is not part of the Vite build.
- Store-panel ERP rules live as pure functions in `src/lib/<module>/engine.ts` (tested in `src/test/<module>-engine.test.ts`); store-panel demo state is per-module localStorage in `src/lib/<module>/store.ts`, separate from AdminProvider, because it belongs to one store, not Master Admin.

- Grocery manual-sale reconciliation appends referenced stock movements without rewriting paid invoices; deduplicate by invoice reference to preserve audit history.
- Grocery sync and QR/tender selection are browser demonstrations until Laravel verifies payment intents and queue replay; never label local replay as a server acknowledgement.
- Standalone replaces server-dependent routes with browser-only availability views via build aliases so importing the route tree never bundles server runtime into the offline HTML.
