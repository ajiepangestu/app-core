import type { ReactNode } from 'react';
export type SearchOptionValue = string | number;
export type SearchOption<Value extends SearchOptionValue = number, Item = unknown> = {
    value: Value;
    label: ReactNode;
    code?: string;
    item?: Item;
};
type SearchParams = {
    page_number?: number;
    limit?: number;
    search?: string;
};
type ListService<Item, Params extends SearchParams> = (params: Params, useLoading?: boolean) => Promise<{
    data: Item[];
}>;
type ParamsGetter<Params extends SearchParams> = () => Partial<Params>;
export declare function createOnSearch<Item, Params extends SearchParams, Value extends SearchOptionValue>(getListService: ListService<Item, Params>, getLabel: (item: Item) => ReactNode, getValue: (item: Item) => Value, getParams: ParamsGetter<Params>): (search: string, callback: (options: SearchOption<Value, Item>[]) => void) => void;
/**
 * Builds a react-select async loader for a paginated list endpoint.
 * The returned debounced loader is cancelled when its dependencies change or
 * when the component unmounts, preventing stale callbacks after navigation.
 */
export declare function useOnSearch<Item, Params extends SearchParams, Value extends SearchOptionValue>(getListService: ListService<Item, Params>, getLabel: (item: Item) => ReactNode, getValue: (item: Item) => Value, useDebounce?: boolean, getParams?: ParamsGetter<Params>): (inputValue: string, callback: (options: SearchOption<Value>[]) => void) => void;
export {};
