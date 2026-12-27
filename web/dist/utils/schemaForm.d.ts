export interface SchemaFieldMeta {
    type: 'text' | 'number' | 'currency' | 'date' | 'checkbox' | 'textarea' | 'email' | 'select';
    label: string;
    placeholder?: string;
    required?: boolean;
    readOnly?: boolean;
}
export declare function buildFieldsFromSchemaKeys<FieldDef extends Record<string, any>>(keys: string[], getFieldMeta: (key: string) => SchemaFieldMeta, overrides?: Record<string, Partial<FieldDef>>): FieldDef[];
export declare function buildColumnsFromSchemaKeys<ColDef extends Record<string, any>>(keys: string[], getFieldMeta: (key: string) => SchemaFieldMeta, overrides?: Record<string, Partial<ColDef>>): ColDef[];
