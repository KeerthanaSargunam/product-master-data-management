# ValveFolio | Product master data management

[Open the ValveFolio demo](https://valvefolio.cleverparakeet1024.chatgpt.site)

An independent portfolio project exploring product classification, supplier onboarding and catalog approval for a fictional plumbing and industrial supply distributor. Includes 16 synthetic records. Uses no Stibo software, client datasets or proprietary configurations.

The public demo saves edits in your browser. Use fictional records only. Other visitors cannot see your catalog changes.

## Try it

Use Node.js 24. Run **npm ci**, **npm test**, **npm run build**, then **npm start**. Open http://127.0.0.1:3000. The default static build stores a separate catalog per browser origin. Use one tab at a time. Clearing site data resets the demo.

1. Import sample.csv. Try importing again to see duplicate prevention.
2. Open Data quality and find PMP-2051. Fill in the missing size and save.
3. Open Products, search for PMP-2051 and submit for review.
4. Approve from Review queue and check Activity log. Revising an approved product creates a draft.
5. Export the filtered catalog as CSV. Export contains product attributes only. It is not a complete backup.

## How it works

React renders the catalog. The shared JavaScript model normalizes SKU case, checks category and type pairs, validates known suppliers and rejects an entire CSV batch on error. Completeness is the percentage of seven nonempty attributes. Only complete drafts may enter review. Reviewers can return a record or approve it.

## Optional local PostgreSQL mode

Set DB_PASSWORD to a random alphanumeric value in your shell and run **docker compose up --build**. Open http://127.0.0.1:3000. Compose runs PostgreSQL 17 with a named volume, and builds React with API_MODE=postgres. This mode has separate data from the static build.

The Node HTTP service exposes GET /api/catalog for the full catalog and POST /api/catalog for commands with Content-Type application/json. Example after reading version 0:

    {"version":0,"action":"Approve","sku":"FIT-1047"}

Actions include Create, Edit, Import, Submit, Return, Approve and Add supplier. Create, Edit and Import take rows matching sample.csv. Edit and transitions require sku. Add supplier takes supplier. The server checks version on write and returns 409 for a stale update or 422 for a validation failure.

## Scope

Designed for small demo catalogs. The optional server stores a single versioned JSONB document and has no user accounts or separation of duties. Keep it on localhost. Before use with business data, add authentication, authorization, protected audit storage, backups and operational monitoring. The static build has no shared server or live STEP integration.
