export interface SchemaFieldMeta {
  type: 'text' | 'number' | 'currency' | 'date' | 'checkbox' | 'textarea' | 'email' | 'select'
  label: string
  placeholder?: string
  required?: boolean
  readOnly?: boolean
}

export function buildFieldsFromSchemaKeys<FieldDef extends Record<string, any>>(
  keys: string[],
  getFieldMeta: (key: string) => SchemaFieldMeta,
  overrides?: Record<string, Partial<FieldDef>>,
): FieldDef[] {
  return keys.map((key) => {
    const meta = getFieldMeta(key)
    return {
      key,
      type: meta.type,
      label: meta.label,
      required: meta.required,
      disabled: meta.readOnly,
      readOnly: meta.readOnly,
      placeholder: meta.placeholder,
      ...(overrides?.[key] || {}),
    } as unknown as FieldDef
  })
}

export function buildColumnsFromSchemaKeys<ColDef extends Record<string, any>>(
  keys: string[],
  getFieldMeta: (key: string) => SchemaFieldMeta,
  overrides?: Record<string, Partial<ColDef>>,
): ColDef[] {
  return keys.map((key) => {
    const meta = getFieldMeta(key)
    return {
      key,
      label: meta.label,
      type: meta.type === 'checkbox' ? 'text' : meta.type,
      sortField: key,
      ...(overrides?.[key] || {}),
    } as unknown as ColDef
  })
}
