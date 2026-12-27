export interface RoleUserLike {
    role?: string | null;
    group_names?: string[] | null;
}
export interface CreateUseRoleAccessConfig<Role extends string, Permissions extends Record<string, any>, User extends RoleUserLike = RoleUserLike> {
    useUserInfo: () => {
        currentUser: User | null | undefined;
        isLoading: boolean;
    };
    rolePermissions: Record<Role, Permissions>;
    validRoles: readonly Role[];
    guestRole: Role;
    roleAliases?: Record<string, Role>;
    requireMount?: boolean;
}
export declare function createUseRoleAccess<Role extends string, Permissions extends Record<string, any>, User extends RoleUserLike = RoleUserLike>({ useUserInfo, rolePermissions, validRoles, guestRole, roleAliases, requireMount, }: CreateUseRoleAccessConfig<Role, Permissions, User>): () => {
    userRole: Role;
    currentUser: User | null;
    permissions: Permissions;
    isReady: boolean;
    canView: (module: keyof Permissions) => boolean;
    canCreate: (module: keyof Permissions) => boolean;
    canEdit: (module: keyof Permissions) => boolean;
    canDelete: (module: keyof Permissions) => boolean;
    hasWriteAccess: (module: keyof Permissions) => boolean;
    hasFullAccess: (module: keyof Permissions) => boolean;
};
