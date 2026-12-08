/**
 * Standardized dropdown utilities for communication between frontend and Go backend.
 */
export interface FormOption {
    value: any;
    label: string;
    [key: string]: any;
}
/**
 * Extract primitive value (number, string, or null) from a dropdown option or raw value.
 */
export declare function getOptionValue<T = any>(val: any): T | null;
/**
 * Extract primitive number ID from dropdown option or raw value.
 * Returns valid number (e.g. 2 for "2" or 2), or null if empty/invalid.
 */
export declare function getNumericOptionValue(val: any): number | null;
/**
 * Convert backend DropdownItem ({ id, label }) to standard React Select Option ({ value, label }).
 */
export declare function toSelectOption(item: {
    id?: number | string;
    label?: string;
    name?: string;
    username?: string;
    [key: string]: any;
}): FormOption;
/**
 * Convert an array of backend DropdownItems or raw objects to standard FormOptions.
 */
export declare function toSelectOptions(items?: ReadonlyArray<{
    id?: number | string;
    label?: string;
    name?: string;
    username?: string;
}> | null): FormOption[];
/**
 * Loose stringified comparison between option value and form state value.
 * Ensures numeric 1 matches string '1'.
 */
export declare function isOptionMatch(optionVal: any, targetVal: any): boolean;
/**
 * Find matching FormOption from options array for target primitive value or object.
 */
export declare function findMatchingOption(options: FormOption[] | undefined, targetVal: any): FormOption | null;
/**
 * Resolves a selectable option for form hydration from either a nested relation object or a fallback ID.
 */
export declare function resolveOption<T extends {
    id?: number | string;
    name?: string;
    label?: string;
}>(entity?: T | null, fallbackId?: number | string | null, labelFormatter?: (item: T) => string): FormOption | null;
