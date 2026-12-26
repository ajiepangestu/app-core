package env

import (
	"strconv"
	"strings"
	"time"
)

// AssistantConfig holds standard environment configuration for the AI assistant integration.
type AssistantConfig struct {
	AssistantEnabled       bool
	AgyBridgeURL           string
	AgyBridgeToken         string
	AgyBridgeTimeout       time.Duration
	AssistantDailyQuota    int
	AssistantRatePerMin    int
	AssistantInputDisabled bool
}

// LoadAssistantConfig parses assistant-related environment variables with sensible defaults.
func LoadAssistantConfig(defaultInputDisabled bool) (AssistantConfig, error) {
	assistantEnabled := strings.EqualFold(strings.TrimSpace(Get("ASSISTANT_ENABLED", "false")), "true")
	bridgeTimeout := 70 * time.Second
	if raw := strings.TrimSpace(Get("AGY_BRIDGE_TIMEOUT", "")); raw != "" {
		parsed, err := time.ParseDuration(raw)
		if err != nil {
			return AssistantConfig{}, err
		}
		bridgeTimeout = parsed
	}
	dailyQuota, err := PositiveInt("ASSISTANT_DAILY_QUOTA", "20")
	if err != nil {
		return AssistantConfig{}, err
	}
	ratePerMin, err := PositiveInt("ASSISTANT_RATE_PER_MIN", "3")
	if err != nil {
		return AssistantConfig{}, err
	}
	defaultDisabledStr := strconv.FormatBool(defaultInputDisabled)
	inputDisabled := strings.EqualFold(strings.TrimSpace(Get("ASSISTANT_INPUT_DISABLED", defaultDisabledStr)), "true")

	return AssistantConfig{
		AssistantEnabled:       assistantEnabled,
		AgyBridgeURL:           strings.TrimRight(strings.TrimSpace(Get("AGY_BRIDGE_URL", "")), "/"),
		AgyBridgeToken:         strings.TrimSpace(Get("AGY_BRIDGE_TOKEN", "")),
		AgyBridgeTimeout:       bridgeTimeout,
		AssistantDailyQuota:    dailyQuota,
		AssistantRatePerMin:    ratePerMin,
		AssistantInputDisabled: inputDisabled,
	}, nil
}
