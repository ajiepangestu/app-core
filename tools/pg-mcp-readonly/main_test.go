package main

import (
	"context"
	"encoding/json"
	"testing"
)

func TestHandleRequestProtocolAndValidation(t *testing.T) {
	ctx := context.Background()

	// Notification (no ID) returns nil
	if resp := handleRequest(ctx, nil, rpcRequest{JSONRPC: "2.0", Method: "notifications/initialized"}); resp != nil {
		t.Fatalf("expected nil for notification, got %+v", resp)
	}

	// Initialize
	initResp := handleRequest(ctx, nil, rpcRequest{JSONRPC: "2.0", ID: json.RawMessage(`1`), Method: "initialize"})
	if initResp == nil || initResp.Error != nil {
		t.Fatalf("initialize failed: %+v", initResp)
	}

	// Ping
	pingResp := handleRequest(ctx, nil, rpcRequest{JSONRPC: "2.0", ID: json.RawMessage(`2`), Method: "ping"})
	if pingResp == nil || pingResp.Error != nil {
		t.Fatalf("ping failed: %+v", pingResp)
	}

	// Tools list
	listResp := handleRequest(ctx, nil, rpcRequest{JSONRPC: "2.0", ID: json.RawMessage(`3`), Method: "tools/list"})
	if listResp == nil || listResp.Error != nil {
		t.Fatalf("tools/list failed: %+v", listResp)
	}

	// Unknown method
	unknownResp := handleRequest(ctx, nil, rpcRequest{JSONRPC: "2.0", ID: json.RawMessage(`4`), Method: "unknown/method"})
	if unknownResp == nil || unknownResp.Error == nil || unknownResp.Error.Code != -32601 {
		t.Fatalf("expected -32601 for unknown method, got %+v", unknownResp)
	}

	// Unknown tool
	unknownTool := handleRequest(ctx, nil, rpcRequest{
		JSONRPC: "2.0",
		ID:      json.RawMessage(`5`),
		Method:  "tools/call",
		Params:  json.RawMessage(`{"name":"mutate","arguments":{}}`),
	})
	if unknownTool == nil || unknownTool.Error == nil || unknownTool.Error.Code != -32601 {
		t.Fatalf("expected -32601 for unknown tool, got %+v", unknownTool)
	}

	// Empty SQL argument returns toolError
	emptySQL := handleRequest(ctx, nil, rpcRequest{
		JSONRPC: "2.0",
		ID:      json.RawMessage(`6`),
		Method:  "tools/call",
		Params:  json.RawMessage(`{"name":"query","arguments":{"sql":"   "}}`),
	})
	if emptySQL == nil || emptySQL.Error != nil {
		t.Fatalf("expected toolError result for empty sql, got %+v", emptySQL)
	}
	resMap, ok := emptySQL.Result.(map[string]any)
	if !ok || resMap["isError"] != true {
		t.Fatalf("expected isError=true, got %+v", emptySQL.Result)
	}
}
