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
export function RbacManagementView({ snapshot, isLoading = false, title = 'Hak Akses & Role (RBAC)', subtitle = 'Daftar role dan izin akses per modul (Khusus Superuser — Read-Only)', roleLabels = {}, moduleLabels = {}, actionLabels = {}, actionDescriptions = {}, }) {
    const [activeTab, setActiveTab] = useState('by-role');
    const [selectedRoleName, setSelectedRoleName] = useState('');
    const [roleSearch, setRoleSearch] = useState('');
    const [moduleSearch, setModuleSearch] = useState('');
    const [collapsedModules, setCollapsedModules] = useState({});
    const [selectedAuditAction, setSelectedAuditAction] = useState('');
    const roles = useMemo(() => snapshot?.roles ?? [], [snapshot]);
    const modules = useMemo(() => snapshot?.modules ?? [], [snapshot]);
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
    const toggleModule = (modName) => {
        setCollapsedModules((prev) => ({ ...prev, [modName]: !prev[modName] }));
    };
    if (isLoading) {
        return (_jsxs("div", { className: "rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900", children: [_jsx("div", { className: "h-6 w-56 animate-pulse rounded bg-gray-200 dark:bg-gray-800" }), _jsx("div", { className: "mt-4 h-64 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800/60" })] }));
    }
    if (!snapshot) {
        return (_jsx("div", { className: "rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400", children: "Data kebijakan RBAC belum tersedia." }));
    }
    return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-xl font-semibold text-gray-900 dark:text-white", children: title }), _jsx("p", { className: "mt-1 text-sm text-gray-500 dark:text-gray-400", children: subtitle })] }), _jsxs("div", { className: "flex items-center gap-2 text-xs", children: [_jsxs("span", { className: "rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300", children: [roles.length, " Role"] }), _jsxs("span", { className: "rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300", children: [modules.length, " Modul"] }), _jsxs("span", { className: "rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300", children: ["Superuser Bypass: ", snapshot.superuserBypass ? 'ON' : 'OFF'] })] })] }), _jsxs("div", { className: "mt-4 flex gap-2 border-t border-gray-100 pt-4 dark:border-gray-800", children: [_jsx("button", { type: "button", onClick: () => setActiveTab('by-role'), className: `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${activeTab === 'by-role'
                                    ? 'bg-brand-500 text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'}`, children: "Lihat per Role" }), _jsx("button", { type: "button", onClick: () => setActiveTab('by-action'), className: `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${activeTab === 'by-action'
                                    ? 'bg-brand-500 text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'}`, children: "Audit per Aksi" })] })] }), activeTab === 'by-role' && activeRole && (_jsxs("div", { className: "grid grid-cols-1 gap-4 lg:grid-cols-12", children: [_jsx("div", { className: "lg:col-span-4 xl:col-span-3", children: _jsxs("div", { className: "rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "mb-3", children: [_jsx("label", { className: "sr-only", htmlFor: "rbac-role-search", children: "Cari role" }), _jsx("input", { id: "rbac-role-search", type: "text", value: roleSearch, onChange: (e) => setRoleSearch(e.target.value), placeholder: "Cari role...", className: "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white" })] }), _jsx("div", { className: "space-y-1.5", children: filteredRoles.map((role) => {
                                        const isSelected = role.name === activeRole.name;
                                        const permCount = countRolePermissions(role);
                                        const label = roleLabels[role.name] ?? formatIdentifier(role.name);
                                        return (_jsxs("button", { type: "button", onClick: () => setSelectedRoleName(role.name), className: `flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${isSelected
                                                ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                                                : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800/70'}`, children: [_jsxs("div", { children: [_jsx("div", { className: "font-medium", children: label }), _jsx("div", { className: "text-xs text-gray-400", children: role.name })] }), _jsxs("span", { className: "rounded-full bg-white px-2 py-0.5 text-xs font-medium text-gray-600 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700", children: [permCount, "/", totalActionsCount] })] }, role.name));
                                    }) })] }) }), _jsxs("div", { className: "space-y-3 lg:col-span-8 xl:col-span-9", children: [_jsx("div", { className: "rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900", children: _jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsxs("h2", { className: "text-base font-semibold text-gray-900 dark:text-white", children: [roleLabels[activeRole.name] ?? formatIdentifier(activeRole.name), ' ', _jsxs("span", { className: "text-xs font-normal text-gray-400", children: ["(", activeRole.name, ")"] })] }), _jsxs("p", { className: "text-xs text-gray-500 dark:text-gray-400", children: [countRolePermissions(activeRole), " dari ", totalActionsCount, " aksi diizinkan"] })] }), _jsx("input", { type: "text", value: moduleSearch, onChange: (e) => setModuleSearch(e.target.value), placeholder: "Cari modul atau aksi...", className: "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500 sm:w-64 dark:border-gray-700 dark:bg-gray-800 dark:text-white" })] }) }), filteredModules.map((mod) => {
                                const roleActions = activeRole.permissions[mod.name] ?? [];
                                const activeCount = mod.actions.filter((a) => roleActions.includes(a)).length;
                                const isCollapsed = Boolean(collapsedModules[mod.name]);
                                const modLabel = moduleLabels[mod.name] ?? formatIdentifier(mod.name);
                                return (_jsxs("div", { className: "overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("button", { type: "button", onClick: () => toggleModule(mod.name), className: "flex w-full items-center justify-between px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800/60", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-xs text-gray-400", children: isCollapsed ? '▶' : '▼' }), _jsx("span", { className: "text-sm font-semibold text-gray-900 dark:text-white", children: modLabel }), _jsxs("span", { className: "text-xs text-gray-400", children: ["(", mod.name, ")"] })] }), _jsxs("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${activeCount > 0
                                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                                        : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`, children: [activeCount, "/", mod.actions.length, " aktif"] })] }), !isCollapsed && (_jsx("div", { className: "divide-y divide-gray-100 border-t border-gray-100 dark:divide-gray-800 dark:border-gray-800", children: mod.actions.map((act) => {
                                                const allowed = roleActions.includes(act);
                                                const actLabel = actionLabels[act] ?? formatIdentifier(act);
                                                const desc = actionDescriptions[`${mod.name}.${act}`] ?? actionDescriptions[act];
                                                return (_jsxs("div", { className: "flex items-center justify-between px-4 py-2.5", children: [_jsxs("div", { children: [_jsxs("div", { className: "text-sm font-medium text-gray-800 dark:text-gray-200", children: [actLabel, ' ', _jsxs("span", { className: "text-xs font-normal text-gray-400", children: ["(", act, ")"] })] }), desc && _jsx("div", { className: "text-xs text-gray-500 dark:text-gray-400", children: desc })] }), _jsx("span", { className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${allowed
                                                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                                                : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'}`, children: allowed ? 'Diizinkan' : 'Ditolak' })] }, act));
                                            }) }))] }, mod.name));
                            })] })] })), activeTab === 'by-action' && activeAuditEntry && (_jsxs("div", { className: "rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900", children: [_jsxs("div", { className: "mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsx("label", { htmlFor: "rbac-audit-action", className: "block text-sm font-medium text-gray-700 dark:text-gray-300", children: "Pilih Aksi untuk Diaudit" }), _jsx("p", { className: "text-xs text-gray-500 dark:text-gray-400", children: "Menampilkan seluruh role yang memiliki izin terhadap aksi terpilih" })] }), _jsx("select", { id: "rbac-audit-action", value: activeAuditEntry.key, onChange: (e) => setSelectedAuditAction(e.target.value), className: "rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white", children: allActionEntries.map((entry) => (_jsxs("option", { value: entry.key, children: [entry.label, " (", entry.key, ")"] }, entry.key))) })] }), _jsx("div", { className: "divide-y divide-gray-100 rounded-xl border border-gray-100 dark:divide-gray-800 dark:border-gray-800", children: roles.map((role) => {
                            const allowed = (role.permissions[activeAuditEntry.moduleName] ?? []).includes(activeAuditEntry.actionName);
                            const label = roleLabels[role.name] ?? formatIdentifier(role.name);
                            return (_jsxs("div", { className: "flex items-center justify-between px-4 py-3", children: [_jsxs("div", { children: [_jsx("span", { className: "text-sm font-medium text-gray-900 dark:text-white", children: label }), _jsxs("span", { className: "ml-2 text-xs text-gray-400", children: ["(", role.name, ")"] })] }), _jsx("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${allowed
                                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                            : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'}`, children: allowed ? 'Diizinkan' : 'Ditolak' })] }, role.name));
                        }) })] }))] }));
}
export default RbacManagementView;
