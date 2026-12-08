import { error, type ServerLoadEvent } from '@sveltejs/kit'
import { ProblemError } from '../server/apiClient.js'

export interface ListLoadConfig<Params extends Record<string, unknown>, Item, Meta = unknown> {
  depends: string[]
  defaults?: {
    limit?: number
    page_number?: number
  }
  filterKeys?: string[]
  authorize?: (event: ServerLoadEvent) => boolean | Promise<boolean>
  fetchPage: (params: Params) => Promise<{ status: number; data: { data?: Item[]; meta?: Meta } }>
  fetchCount?: (params: Params) => Promise<{ status: number; data: { data?: { count?: number } } }>
}

export function createListLoad<Params extends Record<string, unknown>, Item, Meta = unknown>(
  config: ListLoadConfig<Params, Item, Meta>,
) {
  return async (event: ServerLoadEvent) => {
    for (const dep of config.depends) {
      event.depends(dep)
    }

    if (config.authorize) {
      const allowed = await config.authorize(event)
      if (!allowed) {
        error(403, 'Access denied')
      }
    }

    const sp = event.url.searchParams
    const pageNumber = Number(sp.get('page_number') || String(config.defaults?.page_number ?? 1))
    const limit = Number(sp.get('limit') || String(config.defaults?.limit ?? 20))
    const search = sp.get('search') || undefined
    const ordering = sp.get('ordering') || undefined

    const params: Record<string, unknown> = {
      page_number: Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1,
      limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
      ...(search ? { search } : {}),
      ...(ordering ? { ordering } : {}),
    }

    if (config.filterKeys) {
      for (const key of config.filterKeys) {
        const val = sp.get(key)
        if (val !== null && val !== '') {
          params[key] = val
        }
      }
    }

    try {
      const [pageRes, countRes] = await Promise.all([
        config.fetchPage(params as Params),
        config.fetchCount ? config.fetchCount(params as Params) : Promise.resolve(null),
      ])

      return {
        items: (pageRes.status === 200 ? pageRes.data.data : undefined) ?? ([] as Item[]),
        meta: pageRes.status === 200 ? pageRes.data.meta : undefined,
        totalCount: countRes && countRes.status === 200 ? countRes.data.data?.count : undefined,
        problem: null as Record<string, unknown> | null,
      }
    } catch (err) {
      if (err instanceof ProblemError) {
        return {
          items: [] as Item[],
          meta: undefined as Meta | undefined,
          totalCount: undefined as number | undefined,
          problem: err.problem,
        }
      }
      throw err
    }
  }
}
