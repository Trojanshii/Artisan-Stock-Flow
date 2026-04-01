# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server (port 8080, path /api)
│   └── luce-studio/        # Expo mobile app (port 22428, path /)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts
├── pnpm-workspace.yaml     # pnpm workspace
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server running on port 8080. Routes at `/api`.

- `GET/POST /api/products` — product inventory CRUD
- `PUT/DELETE /api/products/:id` — update/delete product
- `POST /api/products/:id/adjust` — adjust stock quantity (`{ delta: number }`)
- `GET/POST /api/sales` — sales CRUD
- `DELETE /api/sales/:id` — delete sale
- `GET/POST /api/history` — history log

### `artifacts/luce-studio` (`@workspace/luce-studio`)

Expo mobile app for pottery studio management.

**Role System:**
- Login screen appears on every app open (no persistence by design)
- **SHOP** role: store workers — sees Inventory + Sales tabs. FAB goes directly to Record Sale. Cannot edit/delete/adjust products.
- **LUCE** role: store owner — password-protected (`chico.luce@2026`). Sees all 4 tabs (Dashboard, Inventory, Sales, History). Full control.

**Screens:**
- `app/login.tsx` — role selection screen (SHOP / LUCE 🔒)
- `app/(tabs)/index.tsx` — Dashboard (LUCE only)
- `app/(tabs)/stock.tsx` — Inventory (all roles)
- `app/(tabs)/sales.tsx` — Sales (all roles, SHOP can add/delete)
- `app/(tabs)/history.tsx` — History log (LUCE only)
- `app/add-product.tsx` — Add product modal (LUCE only via FAB)
- `app/record-sale.tsx` — Record sale modal (all roles)
- `app/product/[id].tsx` — Product detail (SHOP: view-only)

**Data persistence:** PostgreSQL via API server (`utils/api.ts`)

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

**Tables:**
- `products` — inventory items
- `sales` — sale transactions
- `history` — audit log entries

- `drizzle.config.ts` — requires `DATABASE_URL`
- Dev schema push: `pnpm --filter @workspace/db run push`

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI 3.1 spec and Orval codegen config.

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client.

### `scripts` (`@workspace/scripts`)

Utility scripts package.
