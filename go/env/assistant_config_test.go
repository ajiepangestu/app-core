package env

import "testing"

func TestLoadAssistantConfigDefaultsAndOverrides(t *testing.T) {
	cfg, err := LoadAssistantConfig(true)
	if err != nil {
		t.Fatalf("LoadAssistantConfig() error = %v", err)
	}
	if cfg.AssistantEnabled {
		t.Fatal("expected AssistantEnabled false by default")
	}
	if !cfg.AssistantInputDisabled {
		t.Fatal("expected AssistantInputDisabled true when defaultInputDisabled=true")
	}
	if cfg.AssistantDailyQuota != 20 || cfg.AssistantRatePerMin != 3 {
		t.Fatalf("unexpected quotas: %d / %d", cfg.AssistantDailyQuota, cfg.AssistantRatePerMin)
	}

	t.Setenv("ASSISTANT_ENABLED", "true")
	t.Setenv("AGY_BRIDGE_URL", "https://bridge.example.com/")
	t.Setenv("AGY_BRIDGE_TIMEOUT", "45s")
	t.Setenv("ASSISTANT_INPUT_DISABLED", "false")

	cfg2, err := LoadAssistantConfig(true)
	if err != nil {
		t.Fatalf("LoadAssistantConfig() override error = %v", err)
	}
	if !cfg2.AssistantEnabled || cfg2.AssistantInputDisabled {
		t.Fatalf("unexpected boolean overrides: %+v", cfg2)
	}
	if cfg2.AgyBridgeURL != "https://bridge.example.com" {
		t.Fatalf("AgyBridgeURL = %q, want trimmed URL", cfg2.AgyBridgeURL)
	}
}
