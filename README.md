# app-core

Shared domain-agnostic Go platform packages (`go/`) and Next.js/TypeScript core utilities (`web/`).

## Structure

### `go/` (`github.com/ajiepangestu/app-core/go`)
- `authjwt`: JWT signing, parsing, and verification helpers
- `database`: PostgreSQL connection and GORM setup helpers
- `env`: Environment variable parsing and validation helpers (`LoadBase`, `LoadAssistantConfig`)
- `excel`: Excel export utilities
- `helper`: Currency, phone, and Indonesian number-to-words (`terbilang`) helpers
- `middleware`: HTTP request, auth, security, and error-handling middlewares (`RequestDeadlineForRoutes`)
- `migratecli`: Shared CLI helpers for `migrate`, `makemigrations`, and `check` (`RunMigrate`, `MakeMigrations`, `CheckDB`)
- `password`: Password hashing and verification
- `problem`: RFC 9457 Problem Details error types and handlers
- `push`: Web Push notification delivery helpers
- `query`: Pagination, sorting, filtering, and list metadata helpers
- `ratelimit`: Request rate-limiting helpers
- `rbac`: Role-based access control policy helpers (`RolesWithPermission`, `RegisterIntrospectionRoutes`)
- `request`: Request binding and input sanitization helpers
- `response`: Standard JSON response envelopes (`Envelope`, `PaginatedEnvelope`, `OK`, `Created`, `Paginated`, `Message`, `NoContent`)
- `serverbase`: Fiber server bootstrap, healthcheck, and graceful shutdown
- `tx`: Context-aware database transaction helpers (`WithinTransaction`, `WithDB`, `FromContext`, `DB`)
- `types`: Shared custom SQL/JSON types (e.g. `DateOnly`)
- `upload`: File upload validation and storage helpers
- `validation`: Struct validation and field-error extraction helpers

### `web/` (`@ajiepangestu/web-core`)
- `src/auth/`: `bff.ts` (`createBffAuth`), `bffRoutes.ts` (`createApiProxyHandlers`, `createMediaProxyHandler`, `createSessionRouteHandlers`), `csrf.ts`, `proxy.ts` (`createAuthProxy`), `sessionClient.ts`, `sessionCookies.ts` (supports `NEXT_PUBLIC_APP_SLUG` via `getDefaultSessionCookieNames`)
- `src/constants/`: `date.ts` (`MONTH_OPTIONS`, `getMonthName`, `getCurrentYear`, `getYearOptions`)
- `src/nextConfig.ts`: `createSecurityHeaders()` and `createAppNextConfig()`
- `src/components/`: `ErrorBoundary.tsx`, `GridShape.tsx`, `LoadingModal.tsx`, `LoadingOverlay.tsx`, `RbacManagementView.tsx`
- `src/context/`: `AlertContext.tsx`, `AuthContext.tsx`, `LoadingContext.tsx`, `PWAContext.tsx`, `SidebarContext.tsx` (uses `NEXT_PUBLIC_APP_SLUG` for default storage/prompt keys)
- `src/hooks/`: `useAccumulatedRows.ts`, `useAsyncAction.ts`, `useCrudTable.ts`, `useDataTable.ts`, `useDelayedLoading.ts`, `useDropdownOptions.ts`, `useFileDownload.ts`, `useInitialOption.ts`, `useOnSearch.ts`, `usePaginatedApi.ts`, `useProtectedMediaUrl.ts`, `useRenderTimeSync.ts`, `useRbacManageAccess.ts`, `useTableInitialLoad.ts`, `useUserInfoSingleton.ts`
- `src/http/`: `problem.ts` (Next.js Problem Details response helpers), `problemDetails.ts` (client-safe RFC 9457 parsers), `problemTranslator.ts` (`createProblemTranslator`)
- `src/lib/`: `apiResponse.ts`, `contextBridge.ts`, `fetcher.ts`, `orvalFetcher.ts`, `reportError.ts`, `swrCache.ts`
- `src/utils/`: `currency.ts`, `date.ts`, `debounce.ts`, `deploymentRecovery.ts`, `device.ts`, `download.ts`, `dropdown.ts`, `fieldDiff.ts`, `formFocus.ts`, `imageCompressor.ts`, `navigation.ts`, `string.ts`
- Root exports (`src/`): `index.ts`, `nextConfig.ts`, `rbac.ts`, `swrConfig.ts`
- `tests/`: Unit tests for core helpers
- `dist/`: Prebuilt ESM TypeScript output & `.d.ts` declarations

### `scripts/` & `tools/`
- `scripts/`: Canonical repository check and scaffold scripts (`check-migrations.sh`, `check-module-structure.sh`, `check-problem-details.sh`, `check-frontend-data-flow.sh`, `init-project.sh`, `new-module.sh`, `setup-git-hooks.sh`)
- `tools/agy-bridge`: HTTP-to-`agy` CLI bridge
- `tools/pg-mcp-readonly`: Read-only PostgreSQL MCP stdio server (`PG_DSN` env var)

## Shared Frontend Factories

- `createUsePaginatedApi()` owns pagination, count loading, and mutation state around generated list/count hooks.
- `createUseDataTable()` adds DataTable search state, parameter mapping, and callback props on top of the paginated factory. `mergeTableParams()` combines table pagination/search with application filters.
- `createUseCrudTable()` adds create/edit/delete state and reuses the data-table factory. Applications keep column definitions, modal UI, labels, and error reporting in their adapters.
- `useAsyncAction()` provides pending-state and concurrency protection for async actions. `useFileDownload()` reuses it for serialized downloads with a per-row active key.
- `createFieldDiffFormatter()` centralizes field labels, value formatting, and equality rules for approval/history diffs. Applications inject domain labels and special cases.
- `useInitialOption()` applies an asynchronously resolved initial select option exactly once.
- `useAccumulatedRows()` tracks accumulated rows, `lastLoadedPage`, and `resetAccumulation()` across paginated SWR responses so navigating back from cache never renders only a single intermediate page.
- `useRenderTimeSync()` provides initial or change-only render-time synchronization without previous-prop sentinel state.

## Problem Details Boundaries

- Use `extractProblemViolations()` for RFC 9457 `invalid_params`; field and code values are returned exactly as supplied by the API.
- `extractProblemFieldErrors()` is reserved for the legacy `errors` object. The two parsers do not fall back to each other.
- `createProblemTranslator()` applies application message catalogs while keeping the lookup precedence consistent.
- Applications own user-facing translations of problem and violation codes.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release-by-release changes.
