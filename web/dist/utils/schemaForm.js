export function buildFieldsFromSchemaKeys(keys, getFieldMeta, overrides) {
    return keys.map((key) => {
        const meta = getFieldMeta(key);
        return {
            key,
            type: meta.type,
            label: meta.label,
            required: meta.required,
            disabled: meta.readOnly,
            readOnly: meta.readOnly,
            placeholder: meta.placeholder,
            ...(overrides?.[key] || {}),
        };
    });
}
export function buildColumnsFromSchemaKeys(keys, getFieldMeta, overrides) {
    return keys.map((key) => {
        const meta = getFieldMeta(key);
        return {
            key,
            label: meta.label,
            type: meta.type === 'checkbox' ? 'text' : meta.type,
            sortField: key,
            ...(overrides?.[key] || {}),
        };
    });
}
