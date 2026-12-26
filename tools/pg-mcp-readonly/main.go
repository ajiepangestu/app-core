package main

import (
	"bufio"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type rpcRequest struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id,omitempty"`
	Method  string          `json:"method"`
	Params  json.RawMessage `json:"params,omitempty"`
}

type rpcResponse struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id,omitempty"`
	Result  any             `json:"result,omitempty"`
	Error   *rpcError       `json:"error,omitempty"`
}

type rpcError struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

type toolCallParams struct {
	Name      string          `json:"name"`
	Arguments json.RawMessage `json:"arguments"`
}

type queryArgs struct {
	SQL string `json:"sql"`
}

const maxRows = 500

func main() {
	dsn := strings.TrimSpace(os.Getenv("PG_DSN"))
	if dsn == "" && len(os.Args) >= 2 {
		dsn = strings.TrimSpace(os.Args[1])
	}
	if dsn == "" {
		fmt.Fprintln(os.Stderr, "usage: PG_DSN=<postgres_dsn> pg-mcp-readonly (or pass DSN as first argument)")
		os.Exit(2)
	}

	ctx := context.Background()
	cfg, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		fmt.Fprintf(os.Stderr, "invalid DSN: %v\n", err)
		os.Exit(1)
	}
	cfg.MaxConns = 2
	cfg.MinConns = 0

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		fmt.Fprintf(os.Stderr, "connect pool error: %v\n", err)
		os.Exit(1)
	}
	defer pool.Close()

	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	writer := bufio.NewWriter(os.Stdout)

	for {
		line, err := reader.ReadBytes('\n')
		if len(line) > 0 {
			trimmed := strings.TrimSpace(string(line))
			if trimmed != "" {
				var req rpcRequest
				if jerr := json.Unmarshal([]byte(trimmed), &req); jerr == nil {
					if resp := handleRequest(ctx, pool, req); resp != nil {
						raw, _ := json.Marshal(resp)
						_, _ = writer.Write(raw)
						_ = writer.WriteByte('\n')
						_ = writer.Flush()
					}
				}
			}
		}
		if err != nil {
			if errors.Is(err, io.EOF) {
				return
			}
			return
		}
	}
}

func handleRequest(ctx context.Context, pool *pgxpool.Pool, req rpcRequest) *rpcResponse {
	// Notifications have no id and expect no response.
	if len(req.ID) == 0 || string(req.ID) == "null" {
		return nil
	}

	switch req.Method {
	case "initialize":
		return &rpcResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Result: map[string]any{
				"protocolVersion": "2024-11-05",
				"capabilities":    map[string]any{"tools": map[string]any{}},
				"serverInfo":      map[string]any{"name": "pg-mcp-readonly", "version": "1.0.0"},
			},
		}
	case "ping":
		return &rpcResponse{JSONRPC: "2.0", ID: req.ID, Result: map[string]any{}}
	case "tools/list":
		return &rpcResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Result: map[string]any{
				"tools": []map[string]any{
					{
						"name":        "query",
						"description": "Run a read-only SQL SELECT query against PostgreSQL",
						"inputSchema": map[string]any{
							"type": "object",
							"properties": map[string]any{
								"sql": map[string]any{"type": "string", "description": "Read-only SQL SELECT query"},
							},
							"required": []string{"sql"},
						},
					},
				},
			},
		}
	case "tools/call":
		var params toolCallParams
		if err := json.Unmarshal(req.Params, &params); err != nil {
			return &rpcResponse{JSONRPC: "2.0", ID: req.ID, Error: &rpcError{Code: -32602, Message: "invalid params"}}
		}
		if params.Name != "query" {
			return &rpcResponse{JSONRPC: "2.0", ID: req.ID, Error: &rpcError{Code: -32601, Message: "unknown tool"}}
		}
		var args queryArgs
		if err := json.Unmarshal(params.Arguments, &args); err != nil || strings.TrimSpace(args.SQL) == "" {
			return toolError(req.ID, "sql argument is required")
		}
		out, err := runReadOnlyQuery(ctx, pool, args.SQL)
		if err != nil {
			return toolError(req.ID, err.Error())
		}
		return &rpcResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Result: map[string]any{
				"content": []map[string]any{
					{"type": "text", "text": out},
				},
			},
		}
	default:
		return &rpcResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &rpcError{Code: -32601, Message: "method not found"},
		}
	}
}

func toolError(id json.RawMessage, msg string) *rpcResponse {
	return &rpcResponse{
		JSONRPC: "2.0",
		ID:      id,
		Result: map[string]any{
			"isError": true,
			"content": []map[string]any{
				{"type": "text", "text": msg},
			},
		},
	}
}

func runReadOnlyQuery(parentCtx context.Context, pool *pgxpool.Pool, sql string) (string, error) {
	ctx, cancel := context.WithTimeout(parentCtx, 10*time.Second)
	defer cancel()

	tx, err := pool.BeginTx(ctx, pgx.TxOptions{AccessMode: pgx.ReadOnly})
	if err != nil {
		return "", fmt.Errorf("begin read-only tx: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, "SET LOCAL statement_timeout = '8s'"); err != nil {
		return "", fmt.Errorf("set timeout: %w", err)
	}

	rows, err := tx.Query(ctx, sql)
	if err != nil {
		return "", err
	}
	defer rows.Close()

	fields := rows.FieldDescriptions()
	colNames := make([]string, len(fields))
	for i, f := range fields {
		colNames[i] = f.Name
	}

	results := make([]map[string]any, 0)
	truncated := false
	for rows.Next() {
		if len(results) >= maxRows {
			truncated = true
			break
		}
		vals, err := rows.Values()
		if err != nil {
			return "", err
		}
		rowMap := make(map[string]any, len(colNames))
		for i, name := range colNames {
			rowMap[name] = vals[i]
		}
		results = append(results, rowMap)
	}
	if err := rows.Err(); err != nil {
		return "", err
	}

	payload := map[string]any{"rows": results, "row_count": len(results)}
	if truncated {
		payload["truncated"] = true
	}
	raw, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}
	return string(raw), nil
}
