import test from 'node:test'
import assert from 'node:assert/strict'
import { createRbacPolicy } from '../dist/rbac.js'

const sampleConfig = {
  defaultFallbackRole: 'guest',
  superuserBypass: false,
  roles: {
    owner: {
      aliases: ['pemilik'],
      permissions: {
        stock_unit: ['view', 'create', 'edit', 'delete'],
        users: ['view', 'menu'],
      },
    },
    sales: {
      aliases: ['penjualan'],
      permissions: {
        stock_unit: ['view'],
      },
    },
    guest: {
      aliases: [],
      permissions: {},
    },
  },
}

test('createRbacPolicy resolves aliases and falls back to guest', () => {
  const policy = createRbacPolicy(sampleConfig)
  assert.equal(policy.resolveRole('Pemilik'), 'owner')
  assert.equal(policy.resolveRole('unknown'), 'guest')
  assert.equal(policy.resolveRole(null), 'guest')
})

test('createRbacPolicy enforces permissions and rejects superuserBypass', () => {
  const policy = createRbacPolicy(sampleConfig)
  assert.equal(policy.can('pemilik', 'stock_unit', 'delete'), true)
  assert.equal(policy.can('sales', 'stock_unit', 'delete'), false)
  assert.equal(policy.can('unknown', 'stock_unit', 'view'), false)

  assert.throws(() => createRbacPolicy({ superuserBypass: true, roles: {} }), /superuserBypass/)
})
