'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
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
export function RbacManagementView({ snapshot, isLoading = false, title = 'Hak Akses & Role (RBAC)', subtitle = 'Daftar role dan izin akses per modul (Khusus Superuser — Read-Only)', roleLabels = {}, moduleLabels = {}, actionLabels = {}, actionDescriptions = {}, onTogglePermission, onToggleModule, }) {
    const [activeTab, setActiveTab] = useState('by-role');
    const [selectedRoleName, setSelectedRoleName] = useState('');
    const [roleSearch, setRoleSearch] = useState('');
    const [moduleSearch, setModuleSearch] = useState('');
    const [collapsedModules, setCollapsedModules] = useState({});
    const [selectedAuditAction, setSelectedAuditAction] = useState('');
    const roles = useMemo(() => snapshot?.roles ?? [], [snapshot]);
    const modules = useMemo(() => snapshot?.modules ?? [], [snapshot]);
    const isEditable = Boolean(onTogglePermission);
    const totalActionsCount = useMemo(() => modules.reduce((sum, mod) => sum + mod.actions.length, 0), [modules]);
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
    const filteredModules = useMemo(() => {
        const query = moduleSearch.trim().toLowerCase();
        if (!query)
            return modules;
        return modules.filter((mod) => {
            const modLabel = (moduleLabels[mod.name] ?? formatIdentifier(mod.name)).toLowerCase();
            if (mod.name.toLowerCase().includes(query) || modLabel.includes(query))
                return true;
            return mod.actions.some((act) => {
                const actLabel = (actionLabels[act] ?? formatIdentifier(act)).toLowerCase();
                return act.toLowerCase().includes(query) || actLabel.includes(query);
            });
        });
    }, [actionLabels, moduleLabels, moduleSearch, modules]);
    const allActionEntries = useMemo(() => {
        const list = [];
        for (const mod of modules) {
            const modLabel = moduleLabels[mod.name] ?? formatIdentifier(mod.name);
            for (const act of mod.actions) {
                const actLabel = actionLabels[act] ?? formatIdentifier(act);
                list.push({
                    key: `${mod.name}.${act}`,
                    moduleName: mod.name,
                    actionName: act,
                    label: `${modLabel} — ${actLabel}`,
                });
            }
        }
        return list;
    }, [actionLabels, moduleLabels, modules]);
    const activeAuditEntry = useMemo(() => {
        if (allActionEntries.length === 0)
            return null;
        return allActionEntries.find((e) => e.key === selectedAuditAction) ?? allActionEntries[0];
    }, [allActionEntries, selectedAuditAction]);
    const toggleModuleCollapse = (modName) => {
        setCollapsedModules((prev) => ({ ...prev, [modName]: !prev[modName] }));
    };
    if (isLoading) {
        return (_jsxs("div", { className: "rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900", children: [_jsx("div", { className: "h-5 w-48 animate-pulse rounded bg-gray-200 dark:bg-gray-800" }), _jsx("div", { className: "mt-3 h-48 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800/60" })] }));
    }
    if (!snapshot) {
        return (_jsx("div", { className: "rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400", children: "Data kebijakan RBAC belum tersedia." }));
    }
    return (_jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-base font-semibold text-gray-900 dark:text-white", children: title }), _jsx("p", { className: "text-xs text-gray-500 dark:text-gray-400", children: subtitle })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-1.5 text-[11px]", children: [_jsxs("span", { className: "rounded-md bg-gray-100 px-2 py-0.5 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300", children: [roles.length, " Role"] }), _jsxs("span", { className: "rounded-md bg-gray-100 px-2 py-0.5 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300", children: [modules.length, " Modul"] }), _jsxs("span", { title: "Superuser tidak otomatis melewati izin bisnis; akses modul bisnis tetap mengikuti role.", className: "rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300", children: ["Superuser Bypass: ", snapshot.superuserBypass ? 'ON' : 'OFF'] })] })] }), _jsxs("div", { className: "mt-2.5 flex gap-1.5 border-t border-gray-100 pt-2.5 dark:border-gray-800", children: [_jsx("button", { type: "button", onClick: () => setActiveTab('by-role'), className: `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${activeTab === 'by-role'
                                    ? 'bg-brand-500 text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'}`, children: "Lihat per Role" }), _jsx("button", { type: "button", onClick: () => setActiveTab('by-action'), className: `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${activeTab === 'by-action'
                                    ? 'bg-brand-500 text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'}`, children: "Audit per Aksi" })] })] }), activeTab === 'by-role' && activeRole && (_jsxs("div", { className: "grid grid-cols-1 gap-3 lg:grid-cols-12", children: [_jsx("div", { className: "lg:col-span-4 xl:col-span-3", children: _jsxs("div", { className: "rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "mb-2", children: [_jsx("label", { className: "sr-only", htmlFor: "rbac-role-search", children: "Cari role" }), _jsx("input", { id: "rbac-role-search", type: "text", value: roleSearch, onChange: (e) => setRoleSearch(e.target.value), placeholder: "Cari role...", className: "w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white" })] }), _jsx("div", { className: "space-y-1", children: filteredRoles.map((role) => {
                                        const isSelected = role.name === activeRole.name;
                                        const permCount = countRolePermissions(role);
                                        const label = roleLabels[role.name] ?? formatIdentifier(role.name);
                                        return (_jsxs("button", { type: "button", onClick: () => setSelectedRoleName(role.name), className: `flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${isSelected
                                                ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                                                : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800/70'}`, children: [_jsxs("div", { className: "truncate pr-2", children: [_jsx("span", { className: "font-medium", children: label }), _jsxs("span", { className: "ml-1.5 text-[11px] text-gray-400", children: ["(", role.name, ")"] })] }), _jsxs("span", { className: "shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-gray-600 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700", children: [permCount, "/", totalActionsCount] })] }, role.name));
                                    }) })] }) }), _jsxs("div", { className: "space-y-2 lg:col-span-8 xl:col-span-9", children: [_jsx("div", { className: "rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 dark:border-gray-800 dark:bg-gray-900", children: _jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsxs("h2", { className: "text-sm font-semibold text-gray-900 dark:text-white", children: [roleLabels[activeRole.name] ?? formatIdentifier(activeRole.name), ' ', _jsxs("span", { className: "text-xs font-normal text-gray-400", children: ["(", activeRole.name, ")"] })] }), _jsxs("p", { className: "text-[11px] text-gray-500 dark:text-gray-400", children: [countRolePermissions(activeRole), " dari ", totalActionsCount, " aksi diizinkan"] })] }), _jsx("input", { type: "text", value: moduleSearch, onChange: (e) => setModuleSearch(e.target.value), placeholder: "Cari modul atau aksi...", className: "w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-brand-500 sm:w-56 dark:border-gray-700 dark:bg-gray-800 dark:text-white" })] }) }), _jsx("div", { className: "grid grid-cols-1 gap-2 xl:grid-cols-2", children: filteredModules.map((mod) => {
                                    const roleActions = activeRole.permissions[mod.name] ?? [];
                                    const activeCount = mod.actions.filter((a) => roleActions.includes(a)).length;
                                    const allSelected = mod.actions.length > 0 && activeCount === mod.actions.length;
                                    const someSelected = activeCount > 0 && activeCount < mod.actions.length;
                                    const isCollapsed = Boolean(collapsedModules[mod.name]);
                                    const modLabel = moduleLabels[mod.name] ?? formatIdentifier(mod.name);
                                    return (_jsxs("div", { className: "overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "flex items-center justify-between px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800/60", children: [_jsxs("button", { type: "button", onClick: () => toggleModuleCollapse(mod.name), className: "flex min-w-0 flex-1 items-center gap-1.5 text-left", children: [_jsx("span", { className: "text-[10px] text-gray-400", children: isCollapsed ? '▶' : '▼' }), _jsx("span", { className: "truncate text-xs font-semibold text-gray-900 dark:text-white", children: modLabel }), _jsxs("span", { className: "text-[11px] text-gray-400", children: ["(", mod.name, ")"] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("span", { className: "rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300", children: [activeCount, "/", mod.actions.length] }), _jsx(TriStateCheckbox, { ariaLabel: `Pilih semua aksi di modul ${modLabel}`, checked: allSelected, indeterminate: someSelected, disabled: !onToggleModule, onChange: (next) => onToggleModule?.(activeRole.name, mod.name, mod.actions, next) })] })] }), !isCollapsed && (_jsx("div", { className: "divide-y divide-gray-100 border-t border-gray-100 dark:divide-gray-800 dark:border-gray-800", children: mod.actions.map((act) => {
                                                    const allowed = roleActions.includes(act);
                                                    const actLabel = actionLabels[act] ?? formatIdentifier(act);
                                                    const desc = actionDescriptions[`${mod.name}.${act}`] ?? actionDescriptions[act];
                                                    return (_jsxs("label", { className: `flex items-center justify-between px-3 py-1.5 ${isEditable ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/40' : ''}`, children: [_jsxs("div", { className: "min-w-0 pr-2", children: [_jsxs("div", { className: "truncate text-xs font-medium text-gray-800 dark:text-gray-200", children: [actLabel, ' ', _jsxs("span", { className: "text-[11px] font-normal text-gray-400", children: ["(", act, ")"] })] }), desc && _jsx("div", { className: "text-[11px] text-gray-500 dark:text-gray-400", children: desc })] }), _jsx(TriStateCheckbox, { ariaLabel: `${modLabel} - ${actLabel}`, checked: allowed, disabled: !isEditable, onChange: (next) => onTogglePermission?.(activeRole.name, mod.name, act, next) })] }, act));
                                                }) }))] }, mod.name));
                                }) })] })] })), activeTab === 'by-action' && activeAuditEntry && (_jsxs("div", { className: "rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsx("label", { htmlFor: "rbac-audit-action", className: "block text-xs font-medium text-gray-700 dark:text-gray-300", children: "Pilih Aksi untuk Diaudit" }), _jsx("p", { className: "text-[11px] text-gray-500 dark:text-gray-400", children: "Menampilkan seluruh role yang memiliki izin terhadap aksi terpilih" })] }), _jsx("select", { id: "rbac-audit-action", value: activeAuditEntry.key, onChange: (e) => setSelectedAuditAction(e.target.value), className: "rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white", children: allActionEntries.map((entry) => (_jsxs("option", { value: entry.key, children: [entry.label, " (", entry.key, ")"] }, entry.key))) })] }), _jsx("div", { className: "divide-y divide-gray-100 rounded-lg border border-gray-100 dark:divide-gray-800 dark:border-gray-800", children: roles.map((role) => {
                            const allowed = (role.permissions[activeAuditEntry.moduleName] ?? []).includes(activeAuditEntry.actionName);
                            const label = roleLabels[role.name] ?? formatIdentifier(role.name);
                            return (_jsxs("label", { className: `flex items-center justify-between px-3 py-2 ${isEditable ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/40' : ''}`, children: [_jsxs("div", { children: [_jsx("span", { className: "text-xs font-medium text-gray-900 dark:text-white", children: label }), _jsxs("span", { className: "ml-1.5 text-[11px] text-gray-400", children: ["(", role.name, ")"] })] }), _jsx(TriStateCheckbox, { ariaLabel: `${label} - ${activeAuditEntry.key}`, checked: allowed, disabled: !isEditable, onChange: (next) => onTogglePermission?.(role.name, activeAuditEntry.moduleName, activeAuditEntry.actionName, next) })] }, role.name));
                        }) })] }))] }));
}
export default RbacManagementView;
