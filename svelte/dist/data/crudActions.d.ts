import { type Actions, type RequestEvent } from '@sveltejs/kit';
export interface CrudActionsConfig<CreateInput = unknown, UpdateInput = unknown> {
    create?: (payload: CreateInput) => Promise<unknown>;
    update?: (id: number | string, payload: UpdateInput) => Promise<unknown>;
    remove?: (id: number | string) => Promise<unknown>;
    authorize?: (event: RequestEvent, actionName: 'create' | 'update' | 'remove') => boolean | Promise<boolean>;
}
export declare function createCrudActions<CreateInput = unknown, UpdateInput = unknown>(config: CrudActionsConfig<CreateInput, UpdateInput>): Actions;
