import { type ServerLoadEvent } from '@sveltejs/kit';
export interface ListLoadConfig<Params extends Record<string, unknown>, Item, Meta = unknown> {
    depends: string[];
    defaults?: {
        limit?: number;
        page_number?: number;
    };
    filterKeys?: string[];
    authorize?: (event: ServerLoadEvent) => boolean | Promise<boolean>;
    fetchPage: (params: Params) => Promise<{
        status: number;
        data: {
            data?: Item[];
            meta?: Meta;
        };
    }>;
    fetchCount?: (params: Params) => Promise<{
        status: number;
        data: {
            data?: {
                count?: number;
            };
        };
    }>;
}
export declare function createListLoad<Params extends Record<string, unknown>, Item, Meta = unknown>(config: ListLoadConfig<Params, Item, Meta>): (event: ServerLoadEvent) => Promise<{
    items: Item[];
    meta: Meta | undefined;
    totalCount: number | undefined;
    problem: Record<string, unknown> | null;
}>;
