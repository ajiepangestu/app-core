export interface RoleConfig {
  aliases?: string[]
  permissions: Record<string, string[]>
}

export interface RbacConfig {
  defaultFallbackRole?: string
  superuserBypass?: boolean
  roles: Record<string, RoleConfig>
}

export interface RbacPolicy {
  resolveRole: (rawRole?: string | null) => string
  can: (rawRole: string | null | undefined, module: string, action: string) => boolean
  getModuleActions: (rawRole: string | null | undefined, module: string) => string[]
}

export function createRbacPolicy(config: RbacConfig): RbacPolicy {
  if (config.superuserBypass) {
    throw new Error('rbac: superuserBypass must remain false; keep is_superuser isolated from business roles')
  }

  const fallback = (config.defaultFallbackRole || 'guest').trim().toLowerCase() || 'guest'
  const aliases = new Map<string, string>()
  const permissions = new Map<string, Map<string, Set<string>>>()

  for (const [rawName, roleCfg] of Object.entries(config.roles || {})) {
    const canonical = rawName.trim().toLowerCase()
    if (!canonical) continue

    aliases.set(canonical, canonical)
    for (const alias of roleCfg.aliases || []) {
      const normAlias = alias.trim().toLowerCase()
      if (normAlias) aliases.set(normAlias, canonical)
    }

    const modMap = new Map<string, Set<string>>()
    for (const [rawMod, actions] of Object.entries(roleCfg.permissions || {})) {
      const mod = rawMod.trim().toLowerCase()
      if (!mod) continue
      const actSet = new Set<string>()
      for (const act of actions || []) {
        const normAct = act.trim().toLowerCase()
        if (normAct) actSet.add(normAct)
      }
      modMap.set(mod, actSet)
    }
    permissions.set(canonical, modMap)
  }

  if (!permissions.has(fallback)) {
    permissions.set(fallback, new Map())
  }
  aliases.set(fallback, fallback)

  const resolveRole = (rawRole?: string | null): string => {
    const norm = (rawRole || '').trim().toLowerCase()
    return aliases.get(norm) ?? fallback
  }

  const can = (rawRole: string | null | undefined, module: string, action: string): boolean => {
    const canonical = resolveRole(rawRole)
    const modMap = permissions.get(canonical)
    if (!modMap) return false
    const actSet = modMap.get(module.trim().toLowerCase())
    if (!actSet) return false
    return actSet.has(action.trim().toLowerCase())
  }

  const getModuleActions = (rawRole: string | null | undefined, module: string): string[] => {
    const canonical = resolveRole(rawRole)
    const modMap = permissions.get(canonical)
    if (!modMap) return []
    const actSet = modMap.get(module.trim().toLowerCase())
    return actSet ? Array.from(actSet) : []
  }

  return { resolveRole, can, getModuleActions }
}
