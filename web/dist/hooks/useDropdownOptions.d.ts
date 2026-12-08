import { type FormOption } from '../utils/dropdown.js';
export interface UseDropdownOptionsResult<TItem = any> {
    options: FormOption[];
    rawData: TItem[];
    isLoading: boolean;
    isValidating: boolean;
    error: any;
    mutate: any;
}
export type DropdownOptionInput = {
    id?: number | string;
    label?: string;
    name?: string;
    username?: string;
};
/**
 * Universal hook to fetch and transform backend dropdown options into standard FormOption[] ({ value, label }).
 */
export declare function useDropdownOptions<TParams extends object = Record<string, unknown>, TItem extends DropdownOptionInput = DropdownOptionInput, TOptions = never>(useDropdownHook: (params?: TParams, options?: TOptions) => {
    data?: unknown;
    isLoading?: boolean;
    isValidating?: boolean;
    error?: unknown;
    mutate?: unknown;
}, params?: TParams, options?: TOptions): UseDropdownOptionsResult<TItem>;
export default useDropdownOptions;
