import React from 'react';
export type CheckboxGroupValue = string | number;
export type CheckboxGroupOption<Value extends CheckboxGroupValue = CheckboxGroupValue> = {
    value: Value;
    label: string;
};
export type CheckboxGroupProps<Value extends CheckboxGroupValue = CheckboxGroupValue> = {
    options?: CheckboxGroupOption<Value>[];
    value: Value[];
    onChange: (value: Value[]) => void;
    className?: string;
    loading?: boolean;
    error?: string | null;
};
export declare function CheckboxGroup<Value extends CheckboxGroupValue = CheckboxGroupValue>({ options, value, onChange, className, loading, error, }: CheckboxGroupProps<Value>): React.JSX.Element;
export default CheckboxGroup;
