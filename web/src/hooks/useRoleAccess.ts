'use client'

import { useMemo, useSyncExternalStore } from 'react'

export interface RoleUserLike {
  role?: string | null
  group_names?: string[] | null
}

export interface CreateUseRoleAccessConfig<
  Role extends string,
  Permissions extends Record<string, any>,
  User extends RoleUserLike = RoleUserLike,
> {
  useUserInfo: () => { currentUser: User | null | undefined; isLoading: boolean }
  rolePermissions: Record<Role, Permissions>
  validRoles: readonly Role[]
  guestRole: Role
  roleAliases?: Record<string, Role>
  requireMount?: boolean
}

const subscribeNoop = () => () => {}

export function createUseRoleAccess<
  Role extends string,
  Permissions extends Record<string, any>,
  User extends RoleUserLike = RoleUserLike,
>({
  useUserInfo,
  rolePermissions,
  validRoles,
  guestRole,
  roleAliases = {},
  requireMount = false,
}: CreateUseRoleAccessConfig<Role, Permissions, User>) {
  const validRoleSet = new Set<string>(validRoles)

  return function useBaseRoleAccess() {
    const { currentUser, isLoading } = useUserInfo()

    const isMounted = useSyncExternalStore(
      subscribeNoop,
      () => true,
      () => false,
    )
    const effectiveUser = requireMount && !isMounted ? null : (currentUser ?? null)

    const userRole: Role = useMemo(() => {
      const rawRole = (effectiveUser?.role || effectiveUser?.group_names?.[0] || '').toLowerCase()
      if (!rawRole) return guestRole
      if (roleAliases[rawRole]) return roleAliases[rawRole]
      if (validRoleSet.has(rawRole)) return rawRole as Role
      return guestRole
    }, [effectiveUser])

    const permissions: Permissions = useMemo(() => rolePermissions[userRole], [userRole])

    const canView = (module: keyof Permissions) => Boolean(permissions[module]?.view)
    const canCreate = (module: keyof Permissions) => Boolean(permissions[module]?.create)
    const canEdit = (module: keyof Permissions) => Boolean(permissions[module]?.edit)
    const canDelete = (module: keyof Permissions) => Boolean(permissions[module]?.delete)
    const hasWriteAccess = (module: keyof Permissions) =>
      Boolean(permissions[module]?.create || permissions[module]?.edit || permissions[module]?.delete)
    const hasFullAccess = (module: keyof Permissions) => {
      const mod = permissions[module]
      return Boolean(mod?.view && mod?.create && mod?.edit && mod?.delete)
    }

    return {
      userRole,
      currentUser: effectiveUser,
      permissions,
      isReady: requireMount ? isMounted && !isLoading : !isLoading,
      canView,
      canCreate,
      canEdit,
      canDelete,
      hasWriteAccess,
      hasFullAccess,
    }
  }
}
