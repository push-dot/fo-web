import { searchCatalog as fetchCatalog } from '@web/core/api/operations'

export const searchCatalog = (...args: Parameters<typeof fetchCatalog>) => fetchCatalog(...args)
