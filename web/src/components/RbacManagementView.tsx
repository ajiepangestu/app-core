'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { LoadingOverlay } from './LoadingOverlay.js'

export interface RbacRoleSnapshot {
  name: string
  permissions: Record<string, string[]>
  scopes?: Record<string, string[]>
}

export interface RbacModuleCatalog {
  name: string
  actions: string[]
  scopes?: string[]
}

export interface RbacSnapshot {
  defaultFallbackRole: string
  superuserBypass: boolean
  roles: RbacRoleSnapshot[]
  modules: RbacModuleCatalog[]
}

export interface RbacManagementViewProps {
  snapshot: RbacSnapshot | null
  isLoading?: boolean
  title?: string
  subtitle?: string
  roleLabels?: Record<string, string>
  moduleLabels?: Record<string, string>
  actionLabels?: Record<string, string>
  actionDescriptions?: Record<string, string>
  scopeLabels?: Record<string, string>
  scopeDescriptions?: Record<string, string>
  onTogglePermission?: (role: string, module: string, action: string, allowed: boolean) => void
  onToggleModule?: (role: string, module: string, actions: string[], allowed: boolean) => void
  onToggleScope?: (role: string, module: string, scope: string, enabled: boolean) => void
}

function formatIdentifier(value: string): string {
  return value
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function countRolePermissions(role: RbacRoleSnapshot): number {
  return Object.values(role.permissions).reduce((sum, actions) => sum + actions.length, 0)
}

function TriStateCheckbox({
  checked,
  indeterminate = false,
  disabled,
  ariaLabel,
  onChange,
}: {
  checked: boolean
  indeterminate?: boolean
  disabled: boolean
  ariaLabel: string
  onChange?: (next: boolean) => void
}) {
  return (
    <input
      type="checkbox"
      aria-label={ariaLabel}
      checked={checked}
      disabled={disabled}
      ref={(el) => {
        if (el) el.indeterminate = indeterminate
      }}
      onChange={(e) => onChange?.(e.target.checked)}
      className="h-4 w-4 shrink-0 rounded border-gray-300 text-brand-500 accent-brand-500 focus:ring-brand-500 disabled:cursor-default disabled:opacity-90 dark:border-gray-600 dark:bg-gray-800"
    />
  )
}

const CRUD_ACTIONS = ['view', 'create', 'edit', 'delete'] as const
const DEFAULT_CRUD_LABELS: Record<string, string> = {
  view: 'Lihat',
  create: 'Tambah',
  edit: 'Ubah',
  delete: 'Hapus',
}

export function RbacManagementView({
  snapshot,
  isLoading = false,
  roleLabels = {},
  moduleLabels = {},
  actionLabels = {},
  actionDescriptions = {},
  scopeLabels = {},
  scopeDescriptions = {},
  onTogglePermission,
  onToggleModule,
  onToggleScope,
}: RbacManagementViewProps) {
  const [showOverlay, setShowOverlay] = useState(false)

  useEffect(() => {
    if (!isLoading) {
      setShowOverlay(false)
      return
    }
    const timer = setTimeout(() => setShowOverlay(true), 150)
    return () => clearTimeout(timer)
  }, [isLoading])
  const [selectedRoleName, setSelectedRoleName] = useState<string>('')
  const [roleSearch, setRoleSearch] = useState('')
  const [moduleSearch, setModuleSearch] = useState('')

  const roles = useMemo(() => snapshot?.roles ?? [], [snapshot])
  const modules = useMemo(() => snapshot?.modules ?? [], [snapshot])
  const isEditable = Boolean(onTogglePermission)

  const totalActionsCount = useMemo(
    () => modules.reduce((sum, mod) => sum + mod.actions.length, 0),
    [modules],
  )

  const filteredRoles = useMemo(() => {
    const query = roleSearch.trim().toLowerCase()
    if (!query) return roles
    return roles.filter((role) => {
      const label = (roleLabels[role.name] ?? role.name).toLowerCase()
      return role.name.toLowerCase().includes(query) || label.includes(query)
    })
  }, [roleLabels, roleSearch, roles])

  const activeRole = useMemo(() => {
    if (roles.length === 0) return null
    return roles.find((r) => r.name === selectedRoleName) ?? roles[0]
  }, [roles, selectedRoleName])

  const filteredModules = useMemo(() => {
    const query = moduleSearch.trim().toLowerCase()
    if (!query) return modules
    return modules.filter((mod) => {
      const modLabel = (moduleLabels[mod.name] ?? formatIdentifier(mod.name)).toLowerCase()
      if (mod.name.toLowerCase().includes(query) || modLabel.includes(query)) return true
      const hasActionMatch = mod.actions.some((act) => {
        const actLabel = (actionLabels[act] ?? formatIdentifier(act)).toLowerCase()
        return act.toLowerCase().includes(query) || actLabel.includes(query)
      })
      if (hasActionMatch) return true
      return (mod.scopes ?? []).some((scope) => {
        const sLabel = (scopeLabels[scope] ?? formatIdentifier(scope)).toLowerCase()
        return scope.toLowerCase().includes(query) || sLabel.includes(query)
      })
    })
  }, [actionLabels, moduleLabels, moduleSearch, modules, scopeLabels])

  if (isLoading) {
    return (
      <div className="relative min-h-[240px] rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {showOverlay && (
          <LoadingOverlay className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-white/50 backdrop-blur-[1px] dark:bg-gray-950/50" />
        )}
      </div>
    )
  }

  if (!snapshot) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
        Data kebijakan RBAC belum tersedia.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {activeRole && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Role selector: compact horizontal pills on mobile/tablet, sidebar on desktop */}
          <div className="lg:col-span-4 xl:col-span-3">
            <div className="rounded-xl border border-gray-200 bg-white p-2.5 dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-2">
                <label className="sr-only" htmlFor="rbac-role-search">
                  Cari role
                </label>
                <input
                  id="rbac-role-search"
                  type="text"
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  placeholder="Cari role..."
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
                {filteredRoles.map((role) => {
                  const isSelected = role.name === activeRole.name
                  const permCount = countRolePermissions(role)
                  const label = roleLabels[role.name] ?? formatIdentifier(role.name)
                  return (
                    <button
                      key={role.name}
                      type="button"
                      onClick={() => setSelectedRoleName(role.name)}
                      className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors lg:w-full ${
                        isSelected
                          ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                          : 'bg-gray-50/70 text-gray-700 hover:bg-gray-100 lg:bg-transparent lg:hover:bg-gray-50 dark:bg-gray-800/50 dark:text-gray-300 dark:hover:bg-gray-800/70 lg:dark:bg-transparent'
                      }`}
                    >
                      <span className="truncate font-medium">{label}</span>
                      <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-600 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700">
                        {permCount}/{totalActionsCount}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 xl:col-span-9">
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <div className="flex flex-col gap-2 border-b border-gray-100 px-3 py-2 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                <div className="flex items-baseline justify-between gap-2 sm:block">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                    {roleLabels[activeRole.name] ?? formatIdentifier(activeRole.name)}
                  </h2>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {countRolePermissions(activeRole)} dari {totalActionsCount} izin aktif
                  </p>
                </div>
                <input
                  type="text"
                  value={moduleSearch}
                  onChange={(e) => setModuleSearch(e.target.value)}
                  placeholder="Cari modul..."
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-900 outline-none focus:border-brand-500 sm:w-52 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>

              {filteredModules.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-gray-500 dark:text-gray-400">
                  Tidak ada modul yang cocok.
                </div>
              ) : (
                <>
                  {/* Mobile compact card view */}
                  <div className="divide-y divide-gray-100 md:hidden dark:divide-gray-800">
                    {filteredModules.map((mod) => {
                      const roleActions = activeRole.permissions[mod.name] ?? []
                      const roleScopes = activeRole.scopes?.[mod.name] ?? []
                      const modScopes = mod.scopes ?? []
                      const extraActions = mod.actions.filter(
                        (a) => !(CRUD_ACTIONS as readonly string[]).includes(a),
                      )
                      const activeCount = mod.actions.filter((a) => roleActions.includes(a)).length
                      const allSelected = mod.actions.length > 0 && activeCount === mod.actions.length
                      const someSelected = activeCount > 0 && activeCount < mod.actions.length
                      const modLabel = moduleLabels[mod.name] ?? formatIdentifier(mod.name)

                      return (
                        <div key={mod.name} className="space-y-2 p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-gray-900 dark:text-white">
                                {modLabel}
                              </span>
                              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                {activeCount}/{mod.actions.length}
                              </span>
                            </div>
                            <label className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                              <span>Semua</span>
                              <TriStateCheckbox
                                ariaLabel={`Pilih semua aksi di modul ${modLabel}`}
                                checked={allSelected}
                                indeterminate={someSelected}
                                disabled={!onToggleModule}
                                onChange={(next) =>
                                  onToggleModule?.(activeRole.name, mod.name, mod.actions, next)
                                }
                              />
                            </label>
                          </div>

                          <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-gray-50/80 p-1.5 dark:bg-gray-800/40">
                            {CRUD_ACTIONS.map((crud) => {
                              const supported = mod.actions.includes(crud)
                              const crudLabel = actionLabels[crud] ?? DEFAULT_CRUD_LABELS[crud]
                              const allowed = roleActions.includes(crud)
                              return (
                                <div
                                  key={crud}
                                  className="flex flex-col items-center justify-center gap-1 py-0.5"
                                >
                                  <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                                    {crudLabel}
                                  </span>
                                  {supported ? (
                                    <TriStateCheckbox
                                      ariaLabel={`${modLabel} - ${crudLabel}`}
                                      checked={allowed}
                                      disabled={!isEditable}
                                      onChange={(next) =>
                                        onTogglePermission?.(activeRole.name, mod.name, crud, next)
                                      }
                                    />
                                  ) : (
                                    <span className="text-[11px] text-gray-300 dark:text-gray-700">—</span>
                                  )}
                                </div>
                              )
                            })}
                          </div>

                          {extraActions.length > 0 && (
                            <div className="rounded-lg border border-gray-100 bg-gray-50/60 px-2.5 py-1.5 dark:border-gray-800 dark:bg-gray-800/30">
                              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                                Izin Khusus
                              </div>
                              <div className="divide-y divide-gray-100 dark:divide-gray-800/70">
                                {extraActions.map((act) => {
                                  const allowed = roleActions.includes(act)
                                  const actLabel = actionLabels[act] ?? formatIdentifier(act)
                                  const desc =
                                    actionDescriptions[`${mod.name}.${act}`] ?? actionDescriptions[act]
                                  return (
                                    <label
                                      key={act}
                                      className={`flex items-center justify-between gap-2 py-1 text-[11px] text-gray-700 dark:text-gray-300 ${
                                        isEditable ? 'cursor-pointer' : ''
                                      }`}
                                    >
                                      <span className="leading-tight">
                                        <span className="font-medium">{actLabel}</span>
                                        {desc && (
                                          <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                                            {desc}
                                          </span>
                                        )}
                                      </span>
                                      <TriStateCheckbox
                                        ariaLabel={`${modLabel} - ${actLabel}`}
                                        checked={allowed}
                                        disabled={!isEditable}
                                        onChange={(next) =>
                                          onTogglePermission?.(activeRole.name, mod.name, act, next)
                                        }
                                      />
                                    </label>
                                  )
                                })}
                              </div>
                            </div>
                          )}

                          {modScopes.length > 0 && (
                            <div className="rounded-lg border border-amber-200/70 bg-amber-50/70 px-2.5 py-1.5 dark:border-amber-500/20 dark:bg-amber-500/10">
                              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                                Batasan Data (RLS)
                              </div>
                              <div className="divide-y divide-amber-200/50 dark:divide-amber-500/15">
                                {modScopes.map((scope) => {
                                  const enabled = roleScopes.includes(scope)
                                  const scopeLabel = scopeLabels[scope] ?? formatIdentifier(scope)
                                  const scopeDesc =
                                    scopeDescriptions[`${mod.name}.${scope}`] ??
                                    scopeDescriptions[scope]
                                  return (
                                    <label
                                      key={scope}
                                      className={`flex items-start justify-between gap-2 py-1 text-[11px] text-amber-900 dark:text-amber-200 ${
                                        onToggleScope ? 'cursor-pointer' : ''
                                      }`}
                                    >
                                      <span className="leading-tight">
                                        <span className="font-medium">{scopeLabel}</span>
                                        {scopeDesc && (
                                          <span className="block text-[10px] text-amber-700/80 dark:text-amber-300/75">
                                            {scopeDesc}
                                          </span>
                                        )}
                                      </span>
                                      <span className="mt-0.5 shrink-0">
                                        <TriStateCheckbox
                                          ariaLabel={`${modLabel} - RLS ${scopeLabel}`}
                                          checked={enabled}
                                          disabled={!onToggleScope}
                                          onChange={(next) =>
                                            onToggleScope?.(activeRole.name, mod.name, scope, next)
                                          }
                                        />
                                      </span>
                                    </label>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {/* Desktop compact table view with grouped sub-rows for extra actions & RLS */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-medium text-gray-500 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-400">
                          <th className="px-3 py-1.5 font-medium">Modul</th>
                          {CRUD_ACTIONS.map((crud) => (
                            <th key={crud} className="w-16 px-2 py-1.5 text-center font-medium">
                              {actionLabels[crud] ?? DEFAULT_CRUD_LABELS[crud]}
                            </th>
                          ))}
                          <th className="w-14 px-2 py-1.5 text-center font-medium">Semua</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredModules.map((mod, modIndex) => {
                          const roleActions = activeRole.permissions[mod.name] ?? []
                          const roleScopes = activeRole.scopes?.[mod.name] ?? []
                          const modScopes = mod.scopes ?? []
                          const extraActions = mod.actions.filter(
                            (a) => !(CRUD_ACTIONS as readonly string[]).includes(a),
                          )
                          const activeCount = mod.actions.filter((a) =>
                            roleActions.includes(a),
                          ).length
                          const allSelected =
                            mod.actions.length > 0 && activeCount === mod.actions.length
                          const someSelected = activeCount > 0 && activeCount < mod.actions.length
                          const modLabel = moduleLabels[mod.name] ?? formatIdentifier(mod.name)

                          return (
                            <React.Fragment key={mod.name}>
                              <tr
                                className={`hover:bg-gray-50/60 dark:hover:bg-gray-800/30 ${
                                  modIndex > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''
                                }`}
                              >
                                <td className="px-3 py-1.5 font-medium text-gray-900 dark:text-white">
                                  {modLabel}
                                </td>
                                {CRUD_ACTIONS.map((crud) => {
                                  const supported = mod.actions.includes(crud)
                                  if (!supported) {
                                    return (
                                      <td
                                        key={crud}
                                        className="px-2 py-1.5 text-center text-gray-300 dark:text-gray-700"
                                      >
                                        —
                                      </td>
                                    )
                                  }
                                  const allowed = roleActions.includes(crud)
                                  const crudLabel = actionLabels[crud] ?? DEFAULT_CRUD_LABELS[crud]
                                  return (
                                    <td key={crud} className="px-2 py-1.5 text-center">
                                      <div className="inline-flex items-center justify-center">
                                        <TriStateCheckbox
                                          ariaLabel={`${modLabel} - ${crudLabel}`}
                                          checked={allowed}
                                          disabled={!isEditable}
                                          onChange={(next) =>
                                            onTogglePermission?.(
                                              activeRole.name,
                                              mod.name,
                                              crud,
                                              next,
                                            )
                                          }
                                        />
                                      </div>
                                    </td>
                                  )
                                })}
                                <td className="px-2 py-1.5 text-center">
                                  <div className="inline-flex items-center justify-center">
                                    <TriStateCheckbox
                                      ariaLabel={`Pilih semua aksi di modul ${modLabel}`}
                                      checked={allSelected}
                                      indeterminate={someSelected}
                                      disabled={!onToggleModule}
                                      onChange={(next) =>
                                        onToggleModule?.(
                                          activeRole.name,
                                          mod.name,
                                          mod.actions,
                                          next,
                                        )
                                      }
                                    />
                                  </div>
                                </td>
                              </tr>

                              {extraActions.map((act) => {
                                const allowed = roleActions.includes(act)
                                const actLabel = actionLabels[act] ?? formatIdentifier(act)
                                const desc =
                                  actionDescriptions[`${mod.name}.${act}`] ??
                                  actionDescriptions[act]
                                return (
                                  <tr
                                    key={`${mod.name}-extra-${act}`}
                                    className="bg-gray-50/40 hover:bg-gray-50/80 dark:bg-gray-800/20 dark:hover:bg-gray-800/35"
                                  >
                                    <td colSpan={5} className="py-1 pl-6 pr-3">
                                      <div className="flex items-center gap-2 border-l-2 border-gray-200 pl-2.5 dark:border-gray-700">
                                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                          Khusus
                                        </span>
                                        <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                                          {actLabel}
                                        </span>
                                        {desc && (
                                          <span className="text-[10px] text-gray-400 dark:text-gray-500">
                                            — {desc}
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-2 py-1 text-center">
                                      <div className="inline-flex items-center justify-center">
                                        <TriStateCheckbox
                                          ariaLabel={`${modLabel} - ${actLabel}`}
                                          checked={allowed}
                                          disabled={!isEditable}
                                          onChange={(next) =>
                                            onTogglePermission?.(
                                              activeRole.name,
                                              mod.name,
                                              act,
                                              next,
                                            )
                                          }
                                        />
                                      </div>
                                    </td>
                                  </tr>
                                )
                              })}

                              {modScopes.map((scope) => {
                                const enabled = roleScopes.includes(scope)
                                const scopeLabel = scopeLabels[scope] ?? formatIdentifier(scope)
                                const scopeDesc =
                                  scopeDescriptions[`${mod.name}.${scope}`] ??
                                  scopeDescriptions[scope]
                                return (
                                  <tr
                                    key={`${mod.name}-scope-${scope}`}
                                    className="bg-amber-50/35 hover:bg-amber-50/60 dark:bg-amber-500/5 dark:hover:bg-amber-500/10"
                                  >
                                    <td colSpan={5} className="py-1 pl-6 pr-3">
                                      <div className="flex items-center gap-2 border-l-2 border-amber-300 pl-2.5 dark:border-amber-500/40">
                                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                          RLS
                                        </span>
                                        <span className="text-[11px] font-medium text-amber-900 dark:text-amber-200">
                                          {scopeLabel}
                                        </span>
                                        {scopeDesc && (
                                          <span className="text-[10px] text-amber-700/80 dark:text-amber-300/70">
                                            — {scopeDesc}
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-2 py-1 text-center">
                                      <div className="inline-flex items-center justify-center">
                                        <TriStateCheckbox
                                          ariaLabel={`${modLabel} - RLS ${scopeLabel}`}
                                          checked={enabled}
                                          disabled={!onToggleScope}
                                          onChange={(next) =>
                                            onToggleScope?.(
                                              activeRole.name,
                                              mod.name,
                                              scope,
                                              next,
                                            )
                                          }
                                        />
                                      </div>
                                    </td>
                                  </tr>
                                )
                              })}
                            </React.Fragment>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RbacManagementView
