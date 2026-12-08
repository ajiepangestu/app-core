import { fail } from '@sveltejs/kit';
import { ProblemError } from '../server/apiClient.js';
async function readActionPayload(request) {
    const formData = await request.formData();
    const rawPayload = formData.get('payload');
    if (typeof rawPayload === 'string' && rawPayload.trim()) {
        return JSON.parse(rawPayload);
    }
    const obj = {};
    for (const [key, value] of formData.entries()) {
        if (typeof value === 'string') {
            obj[key] = value;
        }
    }
    return obj;
}
export function createCrudActions(config) {
    const actions = {};
    if (config.create) {
        const createFn = config.create;
        actions.create = async (event) => {
            if (config.authorize && !(await config.authorize(event, 'create'))) {
                return fail(403, { problem: { status: 403, title: 'Forbidden', detail: 'Access denied' } });
            }
            try {
                const payload = (await readActionPayload(event.request));
                const result = await createFn(payload);
                return { success: true, action: 'create', result };
            }
            catch (err) {
                if (err instanceof ProblemError) {
                    return fail(err.status, { action: 'create', problem: err.problem });
                }
                throw err;
            }
        };
    }
    if (config.update) {
        const updateFn = config.update;
        actions.update = async (event) => {
            if (config.authorize && !(await config.authorize(event, 'update'))) {
                return fail(403, { problem: { status: 403, title: 'Forbidden', detail: 'Access denied' } });
            }
            try {
                const payload = await readActionPayload(event.request);
                const id = payload.id;
                if (id === undefined || id === null || id === '') {
                    return fail(400, { action: 'update', problem: { status: 400, title: 'Bad Request', detail: 'Missing id' } });
                }
                const { id: _ignored, ...rest } = payload;
                const result = await updateFn(id, rest);
                return { success: true, action: 'update', result };
            }
            catch (err) {
                if (err instanceof ProblemError) {
                    return fail(err.status, { action: 'update', problem: err.problem });
                }
                throw err;
            }
        };
    }
    if (config.remove) {
        const removeFn = config.remove;
        actions.remove = async (event) => {
            if (config.authorize && !(await config.authorize(event, 'remove'))) {
                return fail(403, { problem: { status: 403, title: 'Forbidden', detail: 'Access denied' } });
            }
            try {
                const payload = await readActionPayload(event.request);
                const id = payload.id;
                if (id === undefined || id === null || id === '') {
                    return fail(400, { action: 'remove', problem: { status: 400, title: 'Bad Request', detail: 'Missing id' } });
                }
                await removeFn(id);
                return { success: true, action: 'remove' };
            }
            catch (err) {
                if (err instanceof ProblemError) {
                    return fail(err.status, { action: 'remove', problem: err.problem });
                }
                throw err;
            }
        };
    }
    return actions;
}
