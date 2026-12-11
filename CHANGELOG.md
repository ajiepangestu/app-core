# Changelog

All notable changes to `app-core` are recorded here. The project follows
[Semantic Versioning](https://semver.org/) and the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) structure.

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
