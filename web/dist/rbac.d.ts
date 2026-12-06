export interface RoleConfig {
    aliases?: string[];
    permissions: Record<string, string[]>;
}
export interface RbacConfig {
    defaultFallbackRole?: string;
    superuserBypass?: boolean;
    roles: Record<string, RoleConfig>;
}
export interface RbacPolicy {
    resolveRole: (rawRole?: string | null) => string;
    can: (rawRole: string | null | undefined, module: string, action: string) => boolean;
    getModuleActions: (rawRole: string | null | undefined, module: string) => string[];
}
export declare function createRbacPolicy(config: RbacConfig): RbacPolicy;
