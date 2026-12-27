# app-core — Agent & Contributor Guidelines

`app-core` is the shared, **domain-agnostic** platform repository consumed by downstream applications (`kingmobilindo`, `sanautocars`, `putrajaya`).

## Non-Negotiable Rules

1. **Strictly Domain-Agnostic**: Never introduce business-specific tables, role names, labels, or domain logic into `app-core`. Parameterize via options, interfaces, or callbacks (e.g. `PromptContextFunc`, `SuperuserChecker`).
2. **One Source of Truth**: Cross-app platform code (BFF routes, auth proxy, Next.js security headers/config, date constants, Go `serverbase`/`rbac`/`migratecli`/`env`/`problem`) lives here—never duplicate it back into consumer apps.
3. **Security & Timeout Defaults**:
   - `serverbase.RegisterDiagnostics` must never expose unauthenticated `/system/diagnostics` in `production`.
   - `serverbase.NewApp` aligns default `BodyLimit` to `middleware.FiberHardBodyLimit` (`12 MiB`) and extends `/api/assistant` request deadlines beyond standard `ApplicationTimeout` (`25s`).
   - `tools/pg-mcp-readonly` must accept `PG_DSN` via environment variable to avoid exposing credentials in process args.
4. **Prebuilt `web/dist/` & Metadata Sync**:
   - Any change under `web/src/` MUST rebuild `web/dist/` (`cd web && npm test`) and commit the updated `dist/` output.
   - Keep `web/package.json` `version`, `CHANGELOG.md`, and `README.md` synchronized with every release tag.
5. **Release Order**: Always test, tag, and push `app-core` (`go/vX.Y.Z` and `vX.Y.Z`) *before* bumping versions or removing local `replace` directives in consumer apps.
6. **Data Deletion & Lifecycle Standard (Consumer Schema Policy)**:
   - **Master Data** (`users`, `customers`, `items`, `suppliers`, `brands`, `branches`, etc.): Use `gorm.DeletedAt` (with partial unique index `WHERE deleted_at IS NULL`) OR `is_active` + `ON DELETE RESTRICT`. Never use raw `*time.Time` for soft-delete.
   - **Core Transactions & Ledgers** (`sales_*`, `purchase_*`, `stock_units`, `stock_entries`, `invoices`, `*_movements`): **Never delete** (neither hard nor soft `deleted_at`) — use `status` (`draft`/`active`/`void`/`cancelled`).
   - **Mapping / Junction / Technical Tables** (`*_aliases`, `*_conversions`, `*_owners`, `auth_refresh_sessions`, `*_outbox`, `sandbox_chat_*`): Always **hard-delete / prune**; never add `deleted_at`.
7. **Production Dump & Local Restore Sanitization SOP (Anti-Leak)**:
   - Immediately after restoring a production DB dump into `*_dev` or `*_test`, **sanitize outbound targets** before booting the API or running tests:
     - `TRUNCATE TABLE push_subscriptions, auth_refresh_sessions;` (removes real user FCM/Apple/Mozilla push endpoints and prod refresh tokens).
     - Clear or disable any pending outbound queues (`*_outbox`, `sheetsync_outbox`, webhook/notification jobs) so local tests never notify or mutate production users/sheets.
   - Never copy production `VAPID_*`, `S3_*`, `GOOGLE_SHEETS_*`, or third-party webhook credentials into `.env.development` / `.env.test`.
   - Before running notification tests locally, always verify `SELECT count(*) FROM push_subscriptions;` is `0`.

## Verification Before Commit

```bash
cd go && go test -race ./...
cd ../tools/agy-bridge && go test -race ./...
cd ../pg-mcp-readonly && go test -race ./...
cd ../../web && npm test
```
