import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import AccessDenied from '../dist/components/auth/AccessDenied.js'
import SignOutMessage from '../dist/components/auth/SignOutMessage.js'
import Form from '../dist/components/form/Form.js'
import { useSlidingIndicator } from '../dist/hooks/useSlidingIndicator.js'
import Label from '../dist/components/form/Label.js'
import Checkbox from '../dist/components/form/Checkbox.js'
import CheckboxGroup from '../dist/components/form/CheckboxGroup.js'
import InputField from '../dist/components/form/InputField.js'
import TextAreaField from '../dist/components/form/TextAreaField.js'
import CurrencyInput from '../dist/components/form/CurrencyInput.js'
import TableFilterField from '../dist/components/tables/TableFilterField.js'
import ChildTableHeader from '../dist/components/tables/ChildTableHeader.js'
import ActiveFilterBar from '../dist/components/tables/ActiveFilterBar.js'
import DataTableFooter from '../dist/components/tables/DataTableFooter.js'
import { FormFooterProvider } from '../dist/context/FormFooterContext.js'
import { createGenericMasterModal } from '../dist/components/common/GenericMasterModal.js'
import { createSwrFocusInitializer } from '../dist/swrConfig.js'

function renderTree(element) {
  let renderer
  TestRenderer.act(() => {
    renderer = TestRenderer.create(element)
  })
  return renderer.toJSON()
}

test('AccessDenied renders default message and title', () => {
  const tree = renderTree(React.createElement(AccessDenied))
  assert.equal(tree.type, 'div')
  assert.ok(JSON.stringify(tree).includes('Akses Terbatas'))
})

test('SignOutMessage is exported and renders heading', () => {
  assert.equal(typeof SignOutMessage, 'function')
  const tree = renderTree(
    React.createElement(SignOutMessage, {
      onLogout: async () => {},
      onDone: () => {},
    }),
  )
  assert.ok(JSON.stringify(tree).includes('Keluar Sistem...'))
})

test('Form, Label, and TableFilterField render cleanly', () => {
  const formTree = renderTree(
    React.createElement(Form, { onSubmit: () => {}, id: 'test-form' }, React.createElement('span', null, 'Child')),
  )
  assert.equal(formTree.type, 'form')
  assert.equal(formTree.props.id, 'test-form')

  const labelTree = renderTree(React.createElement(Label, { htmlFor: 'field' }, 'Nama'))
  assert.equal(labelTree.type, 'label')
  assert.equal(labelTree.props.htmlFor, 'field')

  const filterTree = renderTree(
    React.createElement(TableFilterField, { label: 'Status' }, React.createElement('input')),
  )
  assert.equal(filterTree.type, 'div')
  assert.equal(filterTree.children[0].children[0], 'Status')

  const childHeaderTree = renderTree(
    React.createElement(
      'table',
      null,
      React.createElement(ChildTableHeader, { columns: [{ key: 'amount', label: 'Jumlah' }] }),
    ),
  )
  assert.equal(childHeaderTree.children[0].type, 'thead')
  assert.equal(typeof createSwrFocusInitializer(), 'function')

  const GenericMasterModal = createGenericMasterModal({
    extractProblemFieldErrors: () => ({}),
    extractErrorMessage: () => 'err',
    reportError: () => {},
    renderForm: ({ formId, fields }) =>
      React.createElement('form', { id: formId }, `fields:${fields.length}`),
  })
  const modalTree = renderTree(
    React.createElement(GenericMasterModal, {
      isOpen: true,
      onClose: () => {},
      titleEntity: 'Brand',
      initialValues: () => ({ name: '' }),
      fields: ['name'],
      onSave: async () => {},
    }),
  )
  assert.ok(JSON.stringify(modalTree).includes('Tambah Brand Baru'))
  assert.ok(JSON.stringify(modalTree).includes('fields:1'))

  const filterBarTree = renderTree(
    React.createElement(ActiveFilterBar, {
      items: [{ key: 'status', label: 'Status', value: 'Aktif', onRemove: () => {} }],
      onResetAll: () => {},
    }),
  )
  assert.ok(JSON.stringify(filterBarTree).includes('Filter Aktif:'))
  assert.ok(JSON.stringify(filterBarTree).includes('Reset Semua'))

  const footerTree = renderTree(
    React.createElement(DataTableFooter, { endIndex: 10, totalData: 25 }),
  )
  assert.ok(JSON.stringify(footerTree).includes('Menampilkan 10 dari 25 data'))

  const providerTree = renderTree(
    React.createElement(FormFooterProvider, null, React.createElement('span', null, 'ok')),
  )
  assert.equal(providerTree.type, 'span')

  const checkboxTree = renderTree(
    React.createElement(CheckboxGroup, {
      options: [{ value: 'a', label: 'A' }],
      value: ['a'],
      onChange: () => {},
    }),
  )
  assert.ok(JSON.stringify(checkboxTree).includes('A'))

  const inputTree = renderTree(
    React.createElement(InputField, { label: 'Harga', value: '100', onChange: () => {} }),
  )
  assert.ok(JSON.stringify(inputTree).includes('Harga'))

  const currencyTree = renderTree(
    React.createElement(CurrencyInput, { label: 'Total', value: '1.000', onChange: () => {} }),
  )
  assert.ok(JSON.stringify(currencyTree).includes('Total'))

  const textareaTree = renderTree(
    React.createElement(TextAreaField, { name: 'notes', label: 'Catatan', value: '', onChange: () => {} }),
  )
  assert.ok(JSON.stringify(textareaTree).includes('Catatan'))
  assert.equal(typeof Checkbox, 'function')
  assert.equal(typeof useSlidingIndicator, 'function')
})
