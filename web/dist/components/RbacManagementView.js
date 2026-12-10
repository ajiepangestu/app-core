'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useEffect, useMemo, useState } from 'react';
import { LoadingOverlay } from './LoadingOverlay.js';
function formatIdentifier(value) {
    return value
        .split('_')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}
function countRolePermissions(role) {
    return Object.values(role.permissions).reduce((sum, actions) => sum + actions.length, 0);
}
function TriStateCheckbox({ checked, indeterminate = false, disabled, ariaLabel, onChange, }) {
    return (_jsx("input", { type: "checkbox", "aria-label": ariaLabel, checked: checked, disabled: disabled, ref: (el) => {
            if (el)
                el.indeterminate = indeterminate;
        }, onChange: (e) => onChange?.(e.target.checked), className: "h-4 w-4 shrink-0 rounded border-gray-300 text-brand-500 accent-brand-500 focus:ring-brand-500 disabled:cursor-default disabled:opacity-90 dark:border-gray-600 dark:bg-gray-800" }));
}
const CRUD_ACTIONS = ['view', 'create', 'edit', 'delete'];
const DEFAULT_CRUD_LABELS = {
    view: 'Lihat',
    create: 'Tambah',
    edit: 'Ubah',
    delete: 'Hapus',
};
export function RbacManagementView({ snapshot, isLoading = false, roleLabels = {}, moduleLabels = {}, actionLabels = {}, actionDescriptions = {}, scopeLabels = {}, scopeDescriptions = {}, onTogglePermission, onToggleModule, onToggleScope, }) {
    const [showOverlay, setShowOverlay] = useState(false);
    useEffect(() => {
        if (!isLoading) {
            setShowOverlay(false);
            return;
        }
        const timer = setTimeout(() => setShowOverlay(true), 150);
        return () => clearTimeout(timer);
    }, [isLoading]);
    const [selectedRoleName, setSelectedRoleName] = useState('');
    const [roleSearch, setRoleSearch] = useState('');
    const [moduleSearch, setModuleSearch] = useState('');
    const [activeTab, setActiveTab] = useState('permissions');
    const roles = useMemo(() => snapshot?.roles ?? [], [snapshot]);
    const modules = useMemo(() => snapshot?.modules ?? [], [snapshot]);
    const isEditable = Boolean(onTogglePermission);
    const totalActionsCount = useMemo(() => modules.reduce((sum, mod) => sum + mod.actions.length, 0), [modules]);
    const hasAnyScopes = useMemo(() => modules.some((mod) => (mod.scopes?.length ?? 0) > 0), [modules]);
    const filteredRoles = useMemo(() => {
        const query = roleSearch.trim().toLowerCase();
        if (!query)
            return roles;
        return roles.filter((role) => {
            const label = (roleLabels[role.name] ?? role.name).toLowerCase();
            return role.name.toLowerCase().includes(query) || label.includes(query);
        });
    }, [roleLabels, roleSearch, roles]);
    const activeRole = useMemo(() => {
        if (roles.length === 0)
            return null;
        return roles.find((r) => r.name === selectedRoleName) ?? roles[0];
    }, [roles, selectedRoleName]);
    const activeScopesCount = useMemo(() => {
        if (!activeRole?.scopes)
            return 0;
        return Object.values(activeRole.scopes).reduce((sum, scopes) => sum + scopes.length, 0);
    }, [activeRole]);
    const filteredModules = useMemo(() => {
        const query = moduleSearch.trim().toLowerCase();
        if (!query)
            return modules;
        return modules.filter((mod) => {
            const modLabel = (moduleLabels[mod.name] ?? formatIdentifier(mod.name)).toLowerCase();
            if (mod.name.toLowerCase().includes(query) || modLabel.includes(query))
                return true;
            const hasActionMatch = mod.actions.some((act) => {
                const actLabel = (actionLabels[act] ?? formatIdentifier(act)).toLowerCase();
                return act.toLowerCase().includes(query) || actLabel.includes(query);
            });
            if (hasActionMatch)
                return true;
            return (mod.scopes ?? []).some((scope) => {
                const sLabel = (scopeLabels[scope] ?? formatIdentifier(scope)).toLowerCase();
                return scope.toLowerCase().includes(query) || sLabel.includes(query);
            });
        });
    }, [actionLabels, moduleLabels, moduleSearch, modules, scopeLabels]);
    const modulesWithScopes = useMemo(() => filteredModules.filter((mod) => (mod.scopes?.length ?? 0) > 0), [filteredModules]);
    const currentTab = hasAnyScopes ? activeTab : 'permissions';
    if (isLoading) {
        return (_jsx("div", { className: "relative min-h-[240px] rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900", children: showOverlay && (_jsx(LoadingOverlay, { className: "absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-white/50 backdrop-blur-[1px] dark:bg-gray-950/50" })) }));
    }
    if (!snapshot) {
        return (_jsx("div", { className: "rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400", children: "Data kebijakan RBAC belum tersedia." }));
    }
    return (_jsx("div", { className: "space-y-3", children: activeRole && (_jsxs("div", { className: "grid grid-cols-1 gap-3 lg:grid-cols-12", children: [_jsx("div", { className: "min-w-0 lg:col-span-4 xl:col-span-3", children: _jsxs("div", { className: "min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white p-2.5 dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "mb-2", children: [_jsx("label", { className: "sr-only", htmlFor: "rbac-role-search", children: "Cari role" }), _jsx("input", { id: "rbac-role-search", type: "text", value: roleSearch, onChange: (e) => setRoleSearch(e.target.value), placeholder: "Cari role...", className: "w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white" })] }), _jsx("div", { className: "flex w-full max-w-full gap-1.5 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0", children: filteredRoles.map((role) => {
                                    const isSelected = role.name === activeRole.name;
                                    const permCount = countRolePermissions(role);
                                    const label = roleLabels[role.name] ?? formatIdentifier(role.name);
                                    return (_jsxs("button", { type: "button", onClick: () => setSelectedRoleName(role.name), className: `flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors lg:w-full ${isSelected
                                            ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                                            : 'bg-gray-50/70 text-gray-700 hover:bg-gray-100 lg:bg-transparent lg:hover:bg-gray-50 dark:bg-gray-800/50 dark:text-gray-300 dark:hover:bg-gray-800/70 lg:dark:bg-transparent'}`, children: [_jsx("span", { className: "truncate font-medium", children: label }), _jsxs("span", { className: "shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-600 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700", children: [permCount, "/", totalActionsCount] })] }, role.name));
                                }) })] }) }), _jsx("div", { className: "min-w-0 lg:col-span-8 xl:col-span-9", children: _jsxs("div", { className: "overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "border-b border-gray-100 px-3 py-2 dark:border-gray-800", children: [_jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { className: "flex items-baseline justify-between gap-2 sm:block", children: [_jsx("h2", { className: "text-sm font-semibold text-gray-900 dark:text-white", children: roleLabels[activeRole.name] ?? formatIdentifier(activeRole.name) }), _jsxs("p", { className: "text-[11px] text-gray-500 dark:text-gray-400", children: [countRolePermissions(activeRole), " dari ", totalActionsCount, " izin aktif", hasAnyScopes && activeScopesCount > 0
                                                                ? ` · ${activeScopesCount} batasan data`
                                                                : ''] })] }), _jsx("input", { type: "text", value: moduleSearch, onChange: (e) => setModuleSearch(e.target.value), placeholder: "Cari modul...", className: "w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-900 outline-none focus:border-brand-500 sm:w-52 dark:border-gray-700 dark:bg-gray-800 dark:text-white" })] }), hasAnyScopes && (_jsxs("div", { className: "mt-2 flex items-center gap-1 border-t border-gray-100 pt-2 dark:border-gray-800", children: [_jsx("button", { type: "button", onClick: () => setActiveTab('permissions'), className: `rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${currentTab === 'permissions'
                                                    ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                                                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'}`, children: "Hak Akses" }), _jsxs("button", { type: "button", onClick: () => setActiveTab('scopes'), className: `inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${currentTab === 'scopes'
                                                    ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                                                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'}`, children: [_jsx("span", { children: "Batasan Data" }), activeScopesCount > 0 && (_jsx("span", { className: "rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300", children: activeScopesCount }))] })] }))] }), currentTab === 'scopes' ? (modulesWithScopes.length === 0 ? (_jsx("div", { className: "px-3 py-6 text-center text-xs text-gray-500 dark:text-gray-400", children: "Tidak ada batasan data yang cocok." })) : (_jsx("div", { className: "divide-y divide-gray-100 dark:divide-gray-800", children: modulesWithScopes.map((mod) => {
                                    const modLabel = moduleLabels[mod.name] ?? formatIdentifier(mod.name);
                                    const roleScopes = activeRole.scopes?.[mod.name] ?? [];
                                    return (mod.scopes ?? []).map((scope) => {
                                        const enabled = roleScopes.includes(scope);
                                        const scopeLabel = scopeLabels[scope] ?? formatIdentifier(scope);
                                        const scopeDesc = scopeDescriptions[`${mod.name}.${scope}`] ?? scopeDescriptions[scope];
                                        return (_jsxs("label", { className: `flex items-start justify-between gap-3 px-3 py-2.5 transition-colors hover:bg-gray-50/70 dark:hover:bg-gray-800/30 ${onToggleScope ? 'cursor-pointer' : ''}`, children: [_jsxs("div", { className: "min-w-0 space-y-0.5", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [_jsx("span", { className: "rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300", children: modLabel }), _jsx("span", { className: "text-xs font-medium text-gray-900 dark:text-white", children: scopeLabel })] }), scopeDesc && (_jsx("p", { className: "text-[11px] leading-relaxed text-gray-500 dark:text-gray-400", children: scopeDesc }))] }), _jsx("span", { className: "mt-0.5 shrink-0", children: _jsx(TriStateCheckbox, { ariaLabel: `${modLabel} - RLS ${scopeLabel}`, checked: enabled, disabled: !onToggleScope, onChange: (next) => onToggleScope?.(activeRole.name, mod.name, scope, next) }) })] }, `${mod.name}-${scope}`));
                                    });
                                }) }))) : filteredModules.length === 0 ? (_jsx("div", { className: "px-3 py-6 text-center text-xs text-gray-500 dark:text-gray-400", children: "Tidak ada modul yang cocok." })) : (_jsxs(_Fragment, { children: [_jsx("div", { className: "divide-y divide-gray-100 md:hidden dark:divide-gray-800", children: filteredModules.map((mod) => {
                                            const roleActions = activeRole.permissions[mod.name] ?? [];
                                            const extraActions = mod.actions.filter((a) => !CRUD_ACTIONS.includes(a));
                                            const activeCount = mod.actions.filter((a) => roleActions.includes(a)).length;
                                            const allSelected = mod.actions.length > 0 && activeCount === mod.actions.length;
                                            const someSelected = activeCount > 0 && activeCount < mod.actions.length;
                                            const modLabel = moduleLabels[mod.name] ?? formatIdentifier(mod.name);
                                            return (_jsxs("div", { className: "space-y-2 p-2.5", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsxs("div", { className: "flex min-w-0 items-center gap-1.5", children: [_jsx("span", { className: "truncate text-xs font-semibold text-gray-900 dark:text-white", children: modLabel }), _jsxs("span", { className: "shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400", children: [activeCount, "/", mod.actions.length] })] }), _jsxs("label", { className: "inline-flex shrink-0 items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400", children: [_jsx("span", { children: "Semua" }), _jsx(TriStateCheckbox, { ariaLabel: `Pilih semua aksi di modul ${modLabel}`, checked: allSelected, indeterminate: someSelected, disabled: !onToggleModule, onChange: (next) => onToggleModule?.(activeRole.name, mod.name, mod.actions, next) })] })] }), _jsx("div", { className: "grid grid-cols-4 gap-1.5 rounded-lg bg-gray-50/80 p-1.5 dark:bg-gray-800/40", children: CRUD_ACTIONS.map((crud) => {
                                                            const supported = mod.actions.includes(crud);
                                                            const crudLabel = actionLabels[crud] ?? DEFAULT_CRUD_LABELS[crud];
                                                            const allowed = roleActions.includes(crud);
                                                            return (_jsxs("div", { className: "flex flex-col items-center justify-center gap-1 py-0.5", children: [_jsx("span", { className: "text-[10px] font-medium text-gray-500 dark:text-gray-400", children: crudLabel }), supported ? (_jsx(TriStateCheckbox, { ariaLabel: `${modLabel} - ${crudLabel}`, checked: allowed, disabled: !isEditable, onChange: (next) => onTogglePermission?.(activeRole.name, mod.name, crud, next) })) : (_jsx("span", { className: "text-[11px] text-gray-300 dark:text-gray-700", children: "\u2014" }))] }, crud));
                                                        }) }), extraActions.length > 0 && (_jsxs("div", { className: "rounded-lg border border-gray-100 bg-gray-50/60 px-2.5 py-1.5 dark:border-gray-800 dark:bg-gray-800/30", children: [_jsx("div", { className: "mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500", children: "Izin Khusus" }), _jsx("div", { className: "divide-y divide-gray-100 dark:divide-gray-800/70", children: extraActions.map((act) => {
                                                                    const allowed = roleActions.includes(act);
                                                                    const actLabel = actionLabels[act] ?? formatIdentifier(act);
                                                                    const desc = actionDescriptions[`${mod.name}.${act}`] ?? actionDescriptions[act];
                                                                    return (_jsxs("label", { className: `flex items-center justify-between gap-2 py-1 text-[11px] text-gray-700 dark:text-gray-300 ${isEditable ? 'cursor-pointer' : ''}`, children: [_jsxs("span", { className: "leading-tight", children: [_jsx("span", { className: "font-medium", children: actLabel }), desc && (_jsx("span", { className: "block text-[10px] text-gray-500 dark:text-gray-400", children: desc }))] }), _jsx(TriStateCheckbox, { ariaLabel: `${modLabel} - ${actLabel}`, checked: allowed, disabled: !isEditable, onChange: (next) => onTogglePermission?.(activeRole.name, mod.name, act, next) })] }, act));
                                                                }) })] }))] }, mod.name));
                                        }) }), _jsx("div", { className: "hidden overflow-x-auto md:block", children: _jsxs("table", { className: "w-full border-collapse text-left text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-gray-100 bg-gray-50/70 text-[11px] font-medium text-gray-500 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-400", children: [_jsx("th", { className: "px-3 py-1.5 font-medium", children: "Modul" }), CRUD_ACTIONS.map((crud) => (_jsx("th", { className: "w-16 px-2 py-1.5 text-center font-medium", children: actionLabels[crud] ?? DEFAULT_CRUD_LABELS[crud] }, crud))), _jsx("th", { className: "w-14 px-2 py-1.5 text-center font-medium", children: "Semua" })] }) }), _jsx("tbody", { children: filteredModules.map((mod, modIndex) => {
                                                        const roleActions = activeRole.permissions[mod.name] ?? [];
                                                        const extraActions = mod.actions.filter((a) => !CRUD_ACTIONS.includes(a));
                                                        const activeCount = mod.actions.filter((a) => roleActions.includes(a)).length;
                                                        const allSelected = mod.actions.length > 0 && activeCount === mod.actions.length;
                                                        const someSelected = activeCount > 0 && activeCount < mod.actions.length;
                                                        const modLabel = moduleLabels[mod.name] ?? formatIdentifier(mod.name);
                                                        return (_jsxs(React.Fragment, { children: [_jsxs("tr", { className: `hover:bg-gray-50/60 dark:hover:bg-gray-800/30 ${modIndex > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''}`, children: [_jsx("td", { className: "px-3 py-1.5 font-medium text-gray-900 dark:text-white", children: modLabel }), CRUD_ACTIONS.map((crud) => {
                                                                            const supported = mod.actions.includes(crud);
                                                                            if (!supported) {
                                                                                return (_jsx("td", { className: "px-2 py-1.5 text-center text-gray-300 dark:text-gray-700", children: "\u2014" }, crud));
                                                                            }
                                                                            const allowed = roleActions.includes(crud);
                                                                            const crudLabel = actionLabels[crud] ?? DEFAULT_CRUD_LABELS[crud];
                                                                            return (_jsx("td", { className: "px-2 py-1.5 text-center", children: _jsx("div", { className: "inline-flex items-center justify-center", children: _jsx(TriStateCheckbox, { ariaLabel: `${modLabel} - ${crudLabel}`, checked: allowed, disabled: !isEditable, onChange: (next) => onTogglePermission?.(activeRole.name, mod.name, crud, next) }) }) }, crud));
                                                                        }), _jsx("td", { className: "px-2 py-1.5 text-center", children: _jsx("div", { className: "inline-flex items-center justify-center", children: _jsx(TriStateCheckbox, { ariaLabel: `Pilih semua aksi di modul ${modLabel}`, checked: allSelected, indeterminate: someSelected, disabled: !onToggleModule, onChange: (next) => onToggleModule?.(activeRole.name, mod.name, mod.actions, next) }) }) })] }), extraActions.map((act) => {
                                                                    const allowed = roleActions.includes(act);
                                                                    const actLabel = actionLabels[act] ?? formatIdentifier(act);
                                                                    const desc = actionDescriptions[`${mod.name}.${act}`] ??
                                                                        actionDescriptions[act];
                                                                    return (_jsxs("tr", { className: "bg-gray-50/40 hover:bg-gray-50/80 dark:bg-gray-800/20 dark:hover:bg-gray-800/35", children: [_jsx("td", { colSpan: 5, className: "py-1 pl-6 pr-3", children: _jsxs("div", { className: "flex items-center gap-2 border-l-2 border-gray-200 pl-2.5 dark:border-gray-700", children: [_jsx("span", { className: "rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400", children: "Khusus" }), _jsx("span", { className: "text-[11px] font-medium text-gray-700 dark:text-gray-300", children: actLabel }), desc && (_jsxs("span", { className: "text-[10px] text-gray-400 dark:text-gray-500", children: ["\u2014 ", desc] }))] }) }), _jsx("td", { className: "px-2 py-1 text-center", children: _jsx("div", { className: "inline-flex items-center justify-center", children: _jsx(TriStateCheckbox, { ariaLabel: `${modLabel} - ${actLabel}`, checked: allowed, disabled: !isEditable, onChange: (next) => onTogglePermission?.(activeRole.name, mod.name, act, next) }) }) })] }, `${mod.name}-extra-${act}`));
                                                                })] }, mod.name));
                                                    }) })] }) })] }))] }) })] })) }));
}
export default RbacManagementView;
