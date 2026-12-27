import React from 'react';
export type MasterItemLike = {
    id?: number | string;
};
export type MasterFieldErrorMap = Record<string, string | boolean | null | undefined>;
export interface GenericMasterModalFormRenderProps<FormState extends object, FieldDef = unknown> {
    formId: string;
    formData: FormState;
    setFormData: React.Dispatch<React.SetStateAction<FormState>>;
    showErrorMessage: MasterFieldErrorMap;
    setShowErrorMessage: React.Dispatch<React.SetStateAction<MasterFieldErrorMap>>;
    submitForm: (e: React.FormEvent<HTMLFormElement>) => Promise<void>;
    cancelForm: () => void;
    fields: FieldDef[];
}
export interface CreateGenericMasterModalConfig<FieldDef = unknown> {
    extractProblemFieldErrors: (error: unknown) => MasterFieldErrorMap;
    extractErrorMessage: (error: unknown) => string;
    reportError: (context: string, error: unknown) => void;
    renderForm: <FormState extends object>(props: GenericMasterModalFormRenderProps<FormState, FieldDef>) => React.ReactNode;
    renderFooter?: (params: {
        onClose: () => void;
        formId: string;
        isSubmitting: boolean;
    }) => React.ReactNode;
    compact?: boolean;
    bodyClassName?: string;
    errorClassName?: string;
    formId?: string;
}
export interface GenericMasterModalProps<Item extends MasterItemLike, FormState extends object, FieldDef = unknown> {
    isOpen: boolean;
    onClose: () => void;
    item?: Item | null;
    titleEntity: string;
    initialValues: (item?: Item | null) => FormState;
    fields: FieldDef[];
    onSave: (formData: FormState, isEdit: boolean, item?: Item | null) => Promise<void>;
    onSuccess?: () => void;
}
export declare function createGenericMasterModal<FieldDef = unknown>({ extractProblemFieldErrors, extractErrorMessage, reportError, renderForm, renderFooter, compact, bodyClassName, errorClassName, formId, }: CreateGenericMasterModalConfig<FieldDef>): <Item extends MasterItemLike, FormState extends object>({ isOpen, onClose, item, titleEntity, initialValues, fields, onSave, onSuccess, }: GenericMasterModalProps<Item, FormState, FieldDef>) => React.JSX.Element;
export default createGenericMasterModal;
