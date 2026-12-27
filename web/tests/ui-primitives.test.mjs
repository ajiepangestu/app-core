import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { cn } from '../dist/components/ui/cn.js'
import Button from '../dist/components/ui/Button.js'
import Badge from '../dist/components/ui/Badge.js'
import Modal from '../dist/components/ui/Modal.js'
import ModalFooterActions from '../dist/components/ui/ModalFooterActions.js'
import ConfirmDialog from '../dist/components/ui/ConfirmDialog.js'
import DeleteModal from '../dist/components/ui/DeleteModal.js'
import TabNavigation from '../dist/components/ui/TabNavigation.js'
import { Table, TableBody, TableCell, TableFooter, TableHeader, TableRow } from '../dist/components/ui/Table.js'
import FormattedDate from '../dist/components/ui/FormattedDate.js'
import HashBadge, { pickHashTone } from '../dist/components/ui/HashBadge.js'
import ToastContainer from '../dist/components/ui/ToastContainer.js'
import ComponentCard from '../dist/components/common/ComponentCard.js'
import SummaryCard from '../dist/components/common/SummaryCard.js'
import SummaryPanel from '../dist/components/common/SummaryPanel.js'
import RoleIndicator from '../dist/components/common/RoleIndicator.js'

function renderTree(element) {
  let renderer
  TestRenderer.act(() => {
    renderer = TestRenderer.create(element)
  })
  return renderer.toJSON()
}

test('cn joins non-empty class strings', () => {
  assert.equal(cn('px-2', false, null, undefined, '', 'py-1'), 'px-2 py-1')
})

test('Button renders with brand token and custom className override', () => {
  const tree = renderTree(
    React.createElement(Button, { variant: 'primary', size: 'sm', className: 'custom-btn' }, 'Save'),
  )
  assert.equal(tree.type, 'button')
  assert.ok(tree.props.className.includes('bg-brand-500'))
  assert.ok(tree.props.className.includes('custom-btn'))
})

test('Badge renders tone, size, and fullWidth', () => {
  const tree = renderTree(
    React.createElement(Badge, { tone: 'info', size: 'md', fullWidth: true }, 'Active'),
  )
  assert.equal(tree.type, 'span')
  assert.ok(tree.props.className.includes('bg-brand-50'))
  assert.ok(tree.props.className.includes('flex w-full'))
})

test('RoleIndicator maps role using roleMap and falls back gracefully', () => {
  const mapped = renderTree(
    React.createElement(RoleIndicator, {
      role: 'admin',
      roleMap: { admin: { label: 'Administrator', tone: 'error' } },
    }),
  )
  assert.equal(mapped.children[0], 'Administrator')
  assert.ok(mapped.props.className.includes('bg-error-50'))

  const fallback = renderTree(
    React.createElement(RoleIndicator, { role: 'custom_role', roleMap: {} }),
  )
  assert.equal(fallback.children[0], 'custom_role')
})

test('SummaryPanel renders SummaryCard items', () => {
  const tree = renderTree(
    React.createElement(SummaryPanel, {
      items: [
        { label: 'Total', value: 10, tone: 'brand' },
        { label: 'Done', value: 4, tone: 'success' },
      ],
    }),
  )
  assert.equal(tree.type, 'div')
  assert.equal(tree.children.length, 2)
})

test('ComponentCard renders title, body, and optional footer', () => {
  const tree = renderTree(
    React.createElement(
      ComponentCard,
      { title: 'Overview', footerEnabled: true, footer: React.createElement('span', null, 'Footer') },
      React.createElement('p', null, 'Body'),
    ),
  )
  assert.equal(tree.type, 'div')
  assert.equal(tree.children.length, 3)
})

test('Table primitives render table structure', () => {
  const tree = renderTree(
    React.createElement(
      Table,
      { className: 'custom-table' },
      React.createElement(
        TableHeader,
        null,
        React.createElement(TableRow, null, React.createElement(TableCell, { isHeader: true }, 'Col')),
      ),
      React.createElement(
        TableBody,
        null,
        React.createElement(TableRow, null, React.createElement(TableCell, { colSpan: 1 }, 'Val')),
      ),
      React.createElement(
        TableFooter,
        null,
        React.createElement(TableRow, null, React.createElement(TableCell, null, 'End')),
      ),
    ),
  )
  assert.equal(tree.type, 'table')
  assert.ok(tree.props.className.includes('min-w-full'))
  assert.ok(tree.props.className.includes('custom-table'))
  assert.equal(tree.children.length, 3)
})

test('FormattedDate renders dash for empty input and grid for ISO date', () => {
  const emptyTree = renderTree(React.createElement(FormattedDate, { date: null }))
  assert.equal(emptyTree.type, 'span')
  assert.equal(emptyTree.children[0], '-')

  const dateTree = renderTree(React.createElement(FormattedDate, { date: '2026-12-01' }))
  assert.equal(dateTree.type, 'span')
  assert.ok(dateTree.props.className.includes('inline-grid'))
  assert.equal(dateTree.children.length, 3)
})

test('HashBadge and pickHashTone map known tones, fallback deterministically, and support circleWhenShort', () => {
  assert.equal(pickHashTone(null), 'neutral')
  assert.equal(pickHashTone('java', ['amber'], { JAVA: 'info' }), 'info')

  const circle = renderTree(
    React.createElement(HashBadge, {
      label: 'L',
      knownTones: { L: 'info' },
      circleWhenShort: true,
    }),
  )
  assert.equal(circle.type, 'span')
  assert.ok(circle.props.className.includes('aspect-square'))
  assert.ok(circle.props.className.includes('bg-brand-50'))
})

test('Modal, ConfirmDialog, DeleteModal, ModalFooterActions, TabNavigation, ToastContainer are exported', () => {
  assert.equal(typeof Modal, 'function')
  assert.equal(typeof ConfirmDialog, 'function')
  assert.equal(typeof DeleteModal, 'function')
  assert.equal(typeof ModalFooterActions, 'function')
  assert.equal(typeof TabNavigation, 'function')
  assert.equal(typeof SummaryCard, 'function')
  assert.equal(typeof ToastContainer, 'function')

  const closed = renderTree(
    React.createElement(Modal, { isOpen: false, onClose: () => {} }, 'Hidden'),
  )
  assert.equal(closed, null)
})
