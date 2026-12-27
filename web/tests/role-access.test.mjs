import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { createUseRoleAccess } from '../dist/hooks/useRoleAccess.js'

const rolePermissions = {
  admin: { users: { view: true, create: true, edit: true, delete: true } },
  sales: { users: { view: true, create: false, edit: false, delete: false } },
  guest: { users: { view: false, create: false, edit: false, delete: false } },
}

test('createUseRoleAccess resolves roles, aliases, and CRUD helpers', () => {
  let latest
  const useRoleAccess = createUseRoleAccess({
    useUserInfo: () => ({ currentUser: { role: 'administrator' }, isLoading: false }),
    rolePermissions,
    validRoles: ['admin', 'sales', 'guest'],
    guestRole: 'guest',
    roleAliases: { administrator: 'admin' },
  })

  function Probe() {
    latest = useRoleAccess()
    return null
  }

  TestRenderer.act(() => {
    TestRenderer.create(React.createElement(Probe))
  })

  assert.equal(latest.userRole, 'admin')
  assert.equal(latest.isReady, true)
  assert.equal(latest.canView('users'), true)
  assert.equal(latest.hasFullAccess('users'), true)
})

test('createUseRoleAccess falls back to guest when unauthenticated', () => {
  let latest
  const useRoleAccess = createUseRoleAccess({
    useUserInfo: () => ({ currentUser: null, isLoading: false }),
    rolePermissions,
    validRoles: ['admin', 'sales', 'guest'],
    guestRole: 'guest',
  })

  function Probe() {
    latest = useRoleAccess()
    return null
  }

  TestRenderer.act(() => {
    TestRenderer.create(React.createElement(Probe))
  })

  assert.equal(latest.userRole, 'guest')
  assert.equal(latest.canView('users'), false)
  assert.equal(latest.hasWriteAccess('users'), false)
})
