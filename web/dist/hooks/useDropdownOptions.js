'use client';
import { useMemo } from 'react';
import { getApiData } from '../lib/apiResponse.js';
import { toSelectOptions } from '../utils/dropdown.js';
/**
 * Universal hook to fetch and transform backend dropdown options into standard FormOption[] ({ value, label }).
 */
export function useDropdownOptions(useDropdownHook, params, options) {
    const result = useDropdownHook(params, options);
    const rawData = useMemo(() => {
        const res = result.data;
        if (!res || res.status !== 200)
            return [];
        return getApiData(res, 200) || [];
    }, [result.data]);
    const optionsList = useMemo(() => {
        return toSelectOptions(rawData);
    }, [rawData]);
    return {
        options: optionsList,
        rawData,
        isLoading: result.isLoading ?? false,
        isValidating: result.isValidating ?? false,
        error: result.error,
        mutate: result.mutate,
    };
}
export default useDropdownOptions;
