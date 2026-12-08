# app-core SvelteKit Migration Plan

> Branch: `feat/sveltekit-migration`
> Paired repo: `kingmobilindo` (`feat/sveltekit-migration`) — see its `docs/architecture/sveltekit-migration-roadmap.md` (Phase 1 covers this repo), `sveltekit-migration-discovery.md` (Addendum A.4: BFF logic currently lives in the project, ~474 lines; core `auth/*` is only 95 lines), and `sveltekit-best-practices.md`.
>
> Verified facts for this repo: latest tag `v0.12.2` (HEAD of `main`), Go tags `go/v0.12.1`; `web/package.json` still says `0.11.2` (reconcile first); consumers pinned at `v0.12.2`: `kingmobilindo`, `putrajaya`, `sanautocars`. Project-local `lib/*` files are thin wrappers over core factories, so no duplicate logic exists to merge.

## 1. Objective

Refactor `@ajiepangestu/web-core` so `app-core` cleanly supports **SvelteKit (Svelte 5)** as the primary frontend target for `kingmobilindo` and all derived template projects, without breaking existing framework-agnostic utilities or Go packages (`go/`).

---

## 2. Current Package Audit (`web/src/`)

| Category | Files | Framework Coupling | Target in `feat/sveltekit-migration` |
| --- | --- | --- | --- |
| **Framework-Agnostic Core** | `rbac.ts`, `auth/csrf.ts`, `auth/sessionClient.ts`, `auth/sessionCookies.ts`, `http/problem.ts`, `lib/apiResponse.ts`, `lib/fetcher.ts`, `lib/orvalFetcher.ts`, `lib/reportError.ts`, `utils/{currency,date,download,navigation,string}.ts` | None (pure TypeScript) | Keep at root/subpaths with zero React peer dependency |
| **SWR / Cache Helpers** | `swrConfig.ts`, `lib/swrCache.ts` | Coupled to `swr` | Replace/supplement with `@tanstack/svelte-query` config & invalidation helpers |
| **React Contexts** | `context/{Alert,Auth,Loading,PWA,Sidebar,Theme}Context.tsx` | Coupled to React Context | Port to Svelte 5 runes / reactive stores (`stores/*.svelte.ts`) |
| **React Hooks** | `hooks/useTableInitialLoad.ts`, `hooks/useUserInfoSingleton.ts` | Coupled to React hooks | Port to Svelte 5 reactive composables / query helpers |
| **React Components** | `components/{ErrorBoundary,GridShape,LoadingModal,LoadingOverlay,RbacManagementView}.tsx` | Coupled to React JSX | Port to `.svelte` components under `svelte/components/` |
| **React Bridge** | `lib/contextBridge.ts` | React-specific | Drop in SvelteKit export |

---

## 3. Target Package Structure

Two clean options (prefer **Option A** for zero peer-dependency conflicts):

- **Option A — Separate Subpath / Workspace Packages inside `app-core/web` (Recommended)**:
  - `@ajiepangestu/web-core` (`./core`): Pure TypeScript only (no `react` peerDependency).
  - `@ajiepangestu/svelte-core` (e.g., `app-core/svelte/` or subpath `@ajiepangestu/web-core/svelte`): Svelte 5 stores, `@tanstack/svelte-query` helpers, and shared `.svelte` UI/shell components.
  - Legacy `react/` subpath kept only if older projects still pin `v0.12.x` via git tag.

- **Option B — Clean Major Version (`v1.0.0`)**:
  - Tag current React-based `web/` as `v0.12.x` on `main`.
  - Replace `web/` on `feat/sveltekit-migration` with pure TS core + SvelteKit exports, removing `react` from `peerDependencies` and `devDependencies`.

---

## 4. Implementation Checklist

1. **Tag / Preserve Legacy**: Ensure existing React projects stay pinned to `v0.12.2` (already referenced in `kingmobilindo` `main`).
2. **Decouple Core TS**: Verify `tsc` builds all framework-agnostic modules (`auth/*`, `http/*`, `lib/*`, `rbac`, `utils/*`) with zero `react` imports.
3. **Add SvelteKit Layer**:
   - Port `Auth`, `Alert`, `Loading`, `PWA`, `Sidebar`, `Theme` state to Svelte 5 `.svelte.ts` modules.
   - Add `queryConfig.ts` & `queryCache.ts` for `@tanstack/svelte-query` prefix invalidation (replacing `swrCache.ts`).
   - Port `ErrorBoundary`, `GridShape`, `LoadingModal`, `LoadingOverlay`, and `RbacManagementView` to `.svelte`.
4. **Tests & CI**:
   - Keep `node --test tests/*.test.mjs` passing for `rbac`, `problem`, `csrf`, and `utils`.
   - Add `svelte-check` and `tsc --noEmit` to package scripts.
5. **Release**: Tag new version (e.g. `v0.13.0` or `v1.0.0-svelte.1`) for `kingmobilindo` `feat/sveltekit-migration` to consume.
