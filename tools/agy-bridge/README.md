# agy-bridge

Lightweight, zero-dependency Go HTTP bridge that lets Docker Swarm backends call
the host `agy` CLI safely for the `is_superuser` sandbox chat feature.

## Safety Properties
- Binds to `127.0.0.1:8099` by default (never expose publicly; bind to internal `docker_gwbridge` IP + firewall in production).
- Constant-time Bearer token check (`AGY_BRIDGE_TOKEN`, minimum 16 chars).
- Tenant allowlist (`AGY_BRIDGE_ALLOWED_TENANTS`).
- Single-worker FIFO queue (`concurrency = 1`, bounded `AGY_BRIDGE_MAX_QUEUE`) returning `429` when full.
- Never passes `--dangerously-skip-permissions`; always passes `--disable-slash-commands`.
- Sends user prompt via **stdin** (never as a CLI argument) to prevent flag injection.
- Runs `agy` with a minimal environment and kills the entire process group (`Setpgid`) on timeout.
- Caps stdout/stderr buffers to avoid OOM.

## Testing & Building (run on CachyOS, not Venus)
```bash
cd tools/agy-bridge
go test -v ./...
go build -o agy-bridge .
```

## Production Notes
- Review `deploy/agy-bridge.service` (`MemoryMax=512M`).
- Review `deploy/postgres-mcp-readonly.sql.tmpl` before manually creating any read-only PostgreSQL role.
- Optional per-tenant scoped `agy` settings: set `AGY_BRIDGE_SETTINGS_DIR` containing `<tenant>.settings.json`.
