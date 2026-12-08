#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const targetDir = path.resolve(process.argv[2] || 'src')
if (!fs.existsSync(targetDir)) {
  console.error(`ERROR: Target directory not found: ${targetDir}`)
  process.exit(1)
}

const errors = []

function walk(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.svelte-kit', 'build', 'dist'].includes(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

const files = walk(targetDir)

for (const file of files) {
  const rel = path.relative(targetDir, file).replace(/\\/g, '/')
  if (rel.startsWith('lib/api/generated/')) continue

  const isSvelte = rel.endsWith('.svelte')
  const isSvelteTs = rel.endsWith('.svelte.ts')
  const isTs = rel.endsWith('.ts') && !isSvelteTs
  if (!isSvelte && !isSvelteTs && !isTs) continue

  const content = fs.readFileSync(file, 'utf8')
  const lines = content.split('\n')

  // 1. Line limits
  if (isSvelte && lines.length > 250 && !rel.startsWith('lib/components/')) {
    errors.push(`[size] ${rel} has ${lines.length} lines (max 250 for feature/route .svelte)`)
  } else if (isSvelteTs && lines.length > 300) {
    errors.push(`[size] ${rel} has ${lines.length} lines (max 300 for .svelte.ts)`)
  } else if (isTs && !rel.endsWith('schemaMetadata.ts') && lines.length > 400) {
    errors.push(`[size] ${rel} has ${lines.length} lines (max 400 for .ts)`)
  }

  // 2. Alias & relative parent imports
  if (/from\s+['"]\.\.\//.test(content) && !rel.startsWith('routes/')) {
    errors.push(`[import] ${rel} uses '../' parent relative import (use '$lib/...')`)
  }
  if (/from\s+['"]@\//.test(content)) {
    errors.push(`[import] ${rel} uses legacy '@/' alias (use '$lib/...')`)
  }

  // 3. Svelte 4 legacy syntax & unsafe HTML
  if (isSvelte) {
    if (/\bexport\s+let\b/.test(content)) errors.push(`[svelte5] ${rel} uses legacy 'export let' (use $props())`)
    if (/^\s*\$:/m.test(content)) errors.push(`[svelte5] ${rel} uses legacy '$:' (use $derived/$effect)`)
    if (/\bon:[a-z]+=/i.test(content)) errors.push(`[svelte5] ${rel} uses legacy 'on:' directive (use onclick={...})`)
    if (/<slot\b/.test(content)) errors.push(`[svelte5] ${rel} uses legacy '<slot>' (use {@render ...})`)
    if (/createEventDispatcher/.test(content)) errors.push(`[svelte5] ${rel} uses legacy createEventDispatcher`)
    if (/\{@html\b/.test(content)) errors.push(`[security] ${rel} uses forbidden '{@html}'`)
  }

  // 4. Server boundary: $lib/server and process.env only in server files
  const isServerFile =
    rel === 'hooks.server.ts' ||
    rel.startsWith('lib/server/') ||
    rel.endsWith('.server.ts') ||
    rel.endsWith('+server.ts')

  if (!isServerFile && /\$lib\/server\b/.test(content)) {
    errors.push(`[boundary] ${rel} imports '$lib/server' from non-server code`)
  }
  if (!isServerFile && /\bprocess\.env\b/.test(content)) {
    errors.push(`[boundary] ${rel} reads 'process.env' outside server env module`)
  }

  // 5. Thin routes rule
  if (rel.startsWith('routes/') && isSvelte) {
    const base = path.basename(rel)
    if (!base.startsWith('+')) {
      errors.push(`[routes] ${rel} is a non-route component inside routes/ (move to $lib/features)`)
    }
  }

  // 6. Feature 2-folder rule & generated client boundary
  if (rel.startsWith('lib/features/')) {
    const parts = rel.split('/')
    // lib/features/<domain>/<file-or-dir>
    if (parts.length >= 4) {
      const sub = parts[3]
      const allowedDirs = new Set(['components', 'state'])
      if (parts.length > 4 && !allowedDirs.has(sub)) {
        errors.push(`[feature] ${rel} uses disallowed subfolder '${sub}/' (only components/ and state/ allowed)`)
      }
    }
    if (!rel.endsWith('.server.ts') && /\$lib\/api\/generated/.test(content)) {
      const nonTypeSchemaImports = lines.filter(
        (l) => /\$lib\/api\/generated/.test(l) && !/^\s*import\s+type\b/.test(l),
      )
      if (nonTypeSchemaImports.length > 0) {
        errors.push(`[data-flow] ${rel} imports generated API runtime in client code (must stay in *.server.ts)`)
      }
    }
    if (/\bas\s+any\b/.test(content)) {
      errors.push(`[typing] ${rel} uses 'as any'`)
    }
  }
}

if (errors.length > 0) {
  console.error(`appcore-check failed with ${errors.length} issue(s):\n` + errors.map((e) => `  - ${e}`).join('\n'))
  process.exit(1)
}

console.log(`appcore-check passed (${files.length} files scanned).`)
