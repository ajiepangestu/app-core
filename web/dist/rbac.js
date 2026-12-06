export function createRbacPolicy(config) {
    if (config.superuserBypass) {
        throw new Error('rbac: superuserBypass must remain false; keep is_superuser isolated from business roles');
    }
    const fallback = (config.defaultFallbackRole || 'guest').trim().toLowerCase() || 'guest';
    const aliases = new Map();
    const permissions = new Map();
    for (const [rawName, roleCfg] of Object.entries(config.roles || {})) {
        const canonical = rawName.trim().toLowerCase();
        if (!canonical)
            continue;
        aliases.set(canonical, canonical);
        for (const alias of roleCfg.aliases || []) {
            const normAlias = alias.trim().toLowerCase();
            if (normAlias)
                aliases.set(normAlias, canonical);
        }
        const modMap = new Map();
        for (const [rawMod, actions] of Object.entries(roleCfg.permissions || {})) {
            const mod = rawMod.trim().toLowerCase();
            if (!mod)
                continue;
            const actSet = new Set();
            for (const act of actions || []) {
                const normAct = act.trim().toLowerCase();
                if (normAct)
                    actSet.add(normAct);
            }
            modMap.set(mod, actSet);
        }
        permissions.set(canonical, modMap);
    }
    if (!permissions.has(fallback)) {
        permissions.set(fallback, new Map());
    }
    aliases.set(fallback, fallback);
    const resolveRole = (rawRole) => {
        const norm = (rawRole || '').trim().toLowerCase();
        return aliases.get(norm) ?? fallback;
    };
    const can = (rawRole, module, action) => {
        const canonical = resolveRole(rawRole);
        const modMap = permissions.get(canonical);
        if (!modMap)
            return false;
        const actSet = modMap.get(module.trim().toLowerCase());
        if (!actSet)
            return false;
        return actSet.has(action.trim().toLowerCase());
    };
    const getModuleActions = (rawRole, module) => {
        const canonical = resolveRole(rawRole);
        const modMap = permissions.get(canonical);
        if (!modMap)
            return [];
        const actSet = modMap.get(module.trim().toLowerCase());
        return actSet ? Array.from(actSet) : [];
    };
    return { resolveRole, can, getModuleActions };
}
