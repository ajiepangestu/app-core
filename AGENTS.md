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

## Verification Before Commit

```bash
cd go && go test -race ./...
cd ../tools/agy-bridge && go test -race ./...
cd ../pg-mcp-readonly && go test -race ./...
cd ../../web && npm test
```
