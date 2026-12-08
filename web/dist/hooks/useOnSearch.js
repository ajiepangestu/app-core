import { debounce } from '../utils/debounce.js';
import { useEffect, useMemo } from 'react';
export function createOnSearch(getListService, getLabel, getValue, getParams) {
    return (search, callback) => {
        const params = {
            page_number: 1,
            limit: 30,
            ...(search ? { search } : {}),
            ...getParams(),
        };
        getListService(params, false)
            .then((response) => {
            callback(response.data.map((item) => ({
                value: getValue(item),
                label: getLabel(item),
                code: typeof item?.code === 'string' ? item.code : undefined,
                item,
            })));
        })
            .catch(() => callback([]));
    };
}
/**
 * Builds a react-select async loader for a paginated list endpoint.
 * The returned debounced loader is cancelled when its dependencies change or
 * when the component unmounts, preventing stale callbacks after navigation.
 */
export function useOnSearch(getListService, getLabel, getValue, useDebounce = true, getParams = () => ({})) {
    const searchState = useMemo(() => {
        const search = createOnSearch(getListService, getLabel, getValue, getParams);
        if (!useDebounce)
            return { loader: search, cancel: () => undefined };
        const debouncedLoader = debounce(search, 300);
        const wrapper = (inputValue, callback) => {
            if (!inputValue) {
                debouncedLoader.cancel();
                search(inputValue, callback);
            }
            else {
                debouncedLoader(inputValue, callback);
            }
        };
        return { loader: wrapper, cancel: () => debouncedLoader.cancel() };
    }, [getLabel, getListService, getParams, getValue, useDebounce]);
    useEffect(() => () => searchState.cancel(), [searchState]);
    return searchState.loader;
}
