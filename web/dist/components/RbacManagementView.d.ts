import React from 'react';
export interface RbacRoleSnapshot {
    name: string;
    permissions: Record<string, string[]>;
}
export interface RbacModuleCatalog {
    name: string;
    actions: string[];
}
export interface RbacSnapshot {
    defaultFallbackRole: string;
    superuserBypass: boolean;
    roles: RbacRoleSnapshot[];
    modules: RbacModuleCatalog[];
}
export interface RbacManagementViewProps {
    snapshot: RbacSnapshot | null;
    isLoading?: boolean;
    title?: string;
    subtitle?: string;
    roleLabels?: Record<string, string>;
    moduleLabels?: Record<string, string>;
    actionLabels?: Record<string, string>;
    actionDescriptions?: Record<string, string>;
    onTogglePermission?: (role: string, module: string, action: string, allowed: boolean) => void;
    onToggleModule?: (role: string, module: string, actions: string[], allowed: boolean) => void;
}
export declare function RbacManagementView({ snapshot, isLoading, title, subtitle, roleLabels, moduleLabels, actionLabels, actionDescriptions, onTogglePermission, onToggleModule, }: RbacManagementViewProps): React.JSX.Element;
export default RbacManagementView;
