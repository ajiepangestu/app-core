#!/bin/bash
set -e

echo "Configuring Git core.hooksPath to .githooks/..."
git config core.hooksPath .githooks
echo "✓ Git pre-commit hooks configured successfully."
