# Changelog

All notable changes to `app-core` are recorded here. The project follows
[Semantic Versioning](https://semver.org/) and the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) structure.

## [0.15.0] - 2026-12-11

### Added

- `createProblemTranslator()` (`web/src/http/problemTranslator.ts`) — a
  domain-neutral translator for RFC 9457 Problem Details. Applications supply
  message catalogs keyed by `code`, and optional violation messages keyed by
  `${code}.${field}` or `${code}.${violationCode}`.
- `useAsyncAction()` (`web/src/hooks/useAsyncAction.ts`) — pending-state wrapper
  for async actions with concurrency protection and optional `onError`.
- `useFileDownload()` (`web/src/hooks/useFileDownload.ts`) — serialized file
  downloads with an active-key state for per-row spinners.
- `saveDownloadResponse()` (`web/src/utils/download.ts`) — saves an
  Orval-style binary response after validating its HTTP status.
- `createFieldDiffFormatter()` (`web/src/utils/fieldDiff.ts`) — reusable field
  labels, value formatting, and equality rules for approval/history diffs.
  Also exports `parseFieldDiffEntry()` and `parseObjectChanges()`.
- `createUseDataTable()` (`web/src/hooks/useDataTable.ts`) — DataTable
  controller built on `createUsePaginatedApi()`. It owns search state, the
  table callback, latest params, and the props expected by `DataTable`.
  `createUseCrudTable()` now builds on it.
- `mergeTableParams()` (`web/src/hooks/useDataTable.ts`) — merges pagination,
  ordering, and search with domain filters.
- `useInitialOption()` (`web/src/hooks/useInitialOption.ts`) — applies an
  asynchronously resolved initial select option exactly once.
- `http/problemDetails.ts` — client-safe Problem Details parsing separated from
  the Next.js response helpers. `http/problem.ts` keeps the server helpers and
  re-exports the parsers for backwards compatibility.
- `useAccumulatedRows()` (`web/src/hooks/useAccumulatedRows.ts`) — safe
  infinite-scroll row accumulator that synchronizes cached SWR page 1 rows on
  mount, deduplicates appended pages, ignores empty unconfirmed initial rows,
  and exposes `resetAccumulation()`.
- Unit tests for the translator, async action, field diff, data table, initial
  option, file download (`web/tests/file-download.test.mjs`), and accumulated
  rows (`web/tests/accumulated-rows.test.mjs`) helpers — **38/38 passed**.
- Additional Go unit tests raising coverage for `password` (**95.5%**),
  `excel` (**85.8%**), `problem` (**82.1%**), and `serverbase` (**65.6%**).

### Changed

- `web/dist/` was rebuilt and committed for the new shared helpers.

### Notes

- Released and tagged as **`v0.15.0`**. Consumers should pin
  `@ajiepangestu/web-core` to `github:ajiepangestu/app-core#path:web&v0.15.0`.
- UIs, message catalogs, domain labels, table columns, and modal flows remain
  application-specific.

## [0.14.0] - 2026-12-11

### Added

- `createUseCrudTable()` (`web/src/hooks/useCrudTable.ts`, importable from
  `@ajiepangestu/web-core/hooks/useCrudTable`) — a domain-neutral CRUD table
  controller built on `createUsePaginatedApi()`. It owns pagination, count
  loading, create/edit/delete modal state, and the delete confirmation flow
  around generated list/count hooks. Column definitions, labels, modal
  rendering, and error reporting stay in the application adapter.
- `useRenderTimeSync()` (`web/src/hooks/useRenderTimeSync.ts`) — render-time
  synchronization for state derived from props. It synchronizes on the initial
  mount by default, supports change-only synchronization with
  `isInitialSyncEnabled: false`, and records dependency changes while
  `isEnabled` is false so the next enabled render synchronizes.
- `extractProblemViolations()` (`web/src/http/problem.ts`) — an RFC 9457
  `invalid_params` parser. It returns only entries with string `field`,
  `detail`, and `pointer` values; `code` is optional. It never infers field
  names from messages and never reads the legacy `errors` object.
- Unit tests for the CRUD factory, the problem parsers, and the render-time
  synchronization hook.

### Changed

- `ProblemFieldViolation` now matches the API contract:
  `{ code?: string; detail: string; field: string; pointer: string }`. The
  previous `code`-only shape with an optional `message` was replaced by
  required `detail` and `pointer` fields, and `code` became optional.
- `web/dist/` was rebuilt and committed for the new hooks, the updated problem
  parser, and the new root exports.

### Fixed

- The legacy `errors` object parser (`extractProblemFieldErrors()`) is isolated
  from RFC 9457 handling; the two parsers do not fall back to each other.

### Notes

- Consumers can pin `@ajiepangestu/web-core` to tag `v0.14.0`.
- Applications remain responsible for user-facing translations, domain
  columns, modal UI, and business-specific initial state.
