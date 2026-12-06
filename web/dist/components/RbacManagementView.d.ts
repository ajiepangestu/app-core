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
}
export declare function RbacManagementView({ snapshot, isLoading, title, subtitle, roleLabels, moduleLabels, actionLabels, actionDescriptions, }: RbacManagementViewProps): React.JSX.Element;
export default RbacManagementView;
