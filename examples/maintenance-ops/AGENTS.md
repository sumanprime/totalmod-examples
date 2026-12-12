# Rules for changes to maintenance-ops

These apply to people and to the AI coding agent that builds requested features.

- **API first.** Pages read data only through `/api/v1` (`lib/api/client.ts`), and never do
  anything the API can't. The API is described in [`openapi.yaml`](openapi.yaml). A feature
  request may only change pages, components and `lib/view/`; the API, auth, the schema, the seed
  data and anything admin are outside the allowed paths in `totalmod.config.yaml`.
- **No migrations.** Every field the demos need is already in `lib/db/schema.ts`. Don't add
  tables or columns.
- **White-label.** Product name, logo, colours, feature switches and every picklist label come
  from `GET /api/v1/tenant`. Don't hard-code brand names or labels such as "In progress" in
  components. Every table has `tenant_id`, and every query is scoped to the caller's tenant.
- **Feature switches in both places.** The UI hides a feature that is off, and the API refuses it
  with `403 feature_disabled` (`requireFeature` in `lib/api/context.ts`).
- **One error shape.** `{ "error": { "code", "message", "details" } }`. `422 validation_failed`
  maps each field to a message.
- **Personal data stays in.** Technicians' email and phone are in the database for no API route to
  return. Don't add one.
- **Wrap new features** in `await isRequestEnabled(user.id, reqId)` from `@totalmod/flags`.
- **Overdue is red.** Rows past their due date use the `overdue` class (see `app/globals.css`).

Commands, from this folder:

```bash
pnpm dev          # http://localhost:3000, in-memory database seeded from seed/mock.ts
pnpm dev:preview  # the mock-data preview on http://localhost:3001
pnpm typecheck
pnpm test
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
