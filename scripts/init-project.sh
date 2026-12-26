#!/bin/bash
set -e

if [ -z "$1" ]; then
    echo "Usage: $0 PROJECT_NAME [MODULE_PATH] [WEB_PORT] [API_PORT] [WEB_PROD_PORT]"
    echo "Example: $0 myproject github.com/user/myproject/api 3003 8003 3009"
    exit 1
fi

PROJECT_NAME=$1
MODULE_PATH=${2:-"$PROJECT_NAME/api"}
WEB_PORT=$3
API_PORT=$4
WEB_PROD_PORT=$5

if [ -t 0 ] && [ -z "$WEB_PORT" ]; then
    read -rp "Enter Host Web Port (e.g. 3003, current 3002): " WEB_PORT
fi
if [ -t 0 ] && [ -z "$API_PORT" ]; then
    read -rp "Enter Host API Port (e.g. 8003, current 8002): " API_PORT
fi
if [ -t 0 ] && [ -z "$WEB_PROD_PORT" ]; then
    read -rp "Enter Host Web Prod Port (e.g. 3009, current 3008): " WEB_PROD_PORT
fi

# Check if initialized
if ! grep -qi 'kingmobilindo' AGENTS.md 2>/dev/null; then
    echo "Error: Project already initialized (AGENTS.md does not contain 'kingmobilindo')."
    exit 1
fi

echo "Replacing kingmobilindo/api -> $MODULE_PATH in .go files..."
find . -type f -name "*.go" -exec sed -i "s|kingmobilindo/api|$MODULE_PATH|g" {} +

echo "Replacing kingmobilindo -> $PROJECT_NAME in config files..."
find . -type f \( -name "go.mod" -o -name "docker-compose.yml" -o -name "Makefile" -o -path "*/.github/workflows/*.yml" -o -name "AGENTS.md" -o -name "README.md" -o -path "*/deployment/.env*" -o -name "*.json" -o -name "*.yaml" -o -name "*.yml" \) -exec sed -i "s/kingmobilindo/$PROJECT_NAME/g" {} +
find . -type f \( -name "go.mod" -o -name "docker-compose.yml" -o -name "Makefile" -o -path "*/.github/workflows/*.yml" -o -name "AGENTS.md" -o -name "README.md" -o -path "*/deployment/.env*" -o -name "*.json" -o -name "*.yaml" -o -name "*.yml" \) -exec sed -i "s/Kingmobilindo/$PROJECT_NAME/g" {} +

PREFIX=$(echo "${PROJECT_NAME:0:2}" | tr '[:upper:]' '[:lower:]')
echo "Replacing container/volume prefix km- -> $PREFIX- in docker-compose.yml..."
if [ -f "deployment/docker-compose.yml" ]; then
    sed -i "s/km-/$PREFIX-/g" deployment/docker-compose.yml
elif [ -f "docker-compose.yml" ]; then
    sed -i "s/km-/$PREFIX-/g" docker-compose.yml
fi

if [ -n "$WEB_PORT" ] && [ "$WEB_PORT" != "3002" ]; then
    echo "Configuring custom WEB_PORT: $WEB_PORT..."
    find . -type f \( -name "docker-compose.yml" -o -name "Makefile" -o -path "*/deployment/.env*" -o -name "package.json" -o -name "config.go" -o -name "system-design.md" -o -name "onboarding.md" -o -name "playwright.config.ts" \) -exec sed -i "s/3002/$WEB_PORT/g" {} +
fi

if [ -n "$API_PORT" ] && [ "$API_PORT" != "8002" ]; then
    echo "Configuring custom API_PORT: $API_PORT..."
    find . -type f \( -name "docker-compose.yml" -o -name "Makefile" -o -path "*/deployment/.env*" -o -name "main.go" -o -name "system-design.md" -o -name "onboarding.md" \) -exec sed -i "s/8002/$API_PORT/g" {} +
fi

if [ -n "$WEB_PROD_PORT" ] && [ "$WEB_PROD_PORT" != "3008" ]; then
    echo "Configuring custom WEB_PROD_PORT: $WEB_PROD_PORT..."
    find . -type f \( -name "docker-compose.yml" -o -path "*/deployment/.env*" \) -exec sed -i "s/3008/$WEB_PROD_PORT/g" {} +
fi

# Scoping database name
LOWER_PROJECT=$(echo "$PROJECT_NAME" | tr '[:upper:]' '[:lower:]' | tr '-' '_')
echo "Scoping database name to ${LOWER_PROJECT}_dev..."
find . -type f \( -path "*/deployment/.env*" -o -path "*/.github/workflows/*.yml" \) -exec sed -i "s/kingmobilindo_dev/${LOWER_PROJECT}_dev/g" {} +
find . -type f \( -path "*/deployment/.env*" -o -path "*/.github/workflows/*.yml" \) -exec sed -i "s/kingmobilindo_test/${LOWER_PROJECT}_test/g" {} +

# Updating Logo component
UPPER_PROJECT=$(echo "$PROJECT_NAME" | tr '[:lower:]' '[:upper:]')
if [ -f "web/src/components/common/Logo.tsx" ]; then
    echo "Updating Logo component to $UPPER_PROJECT..."
    cat << LOGO_EOF > web/src/components/common/Logo.tsx
const SIZE_CLASSES = {
  xs: 'text-sm sm:text-base',
  sm: 'text-lg sm:text-xl',
  md: 'text-xl sm:text-2xl',
  lg: 'text-2xl sm:text-3xl',
} as const

interface LogoProps {
  size?: keyof typeof SIZE_CLASSES
  className?: string
  variant?: 'dark' | 'light' | 'auto'
}

export default function Logo({ size = 'md', className = '', variant = 'dark' }: LogoProps) {
  const textColor =
    variant === 'dark'
      ? 'text-gray-100'
      : variant === 'light'
        ? 'text-gray-900'
        : 'text-gray-900 dark:text-gray-100'

  return (
    <span
      className={\`font-sans font-extrabold tracking-tight whitespace-nowrap \${SIZE_CLASSES[size]} \${className}\`}
    >
      <span className="text-[#465FFF]">${UPPER_PROJECT}</span>
    </span>
  )
}
LOGO_EOF
fi

# Generating fresh cryptographic secrets
echo "Generating fresh JWT and BFF session secrets..."
NEW_JWT_SECRET=$(openssl rand -base64 32 | tr -d '/+=' | cut -c1-32)
NEW_BFF_SECRET=$(openssl rand -base64 48 | tr -d '\n')
if [ -f "deployment/.env.development" ]; then
    sed -i "s|^JWT_SECRET=.*|JWT_SECRET=${NEW_JWT_SECRET}|" deployment/.env.development
    sed -i "s|^BFF_SESSION_SECRET=.*|BFF_SESSION_SECRET=${NEW_BFF_SECRET}|" deployment/.env.development
fi

echo "Done."
echo "Please run: go mod tidy (in api/) and pnpm install (in web/)"
