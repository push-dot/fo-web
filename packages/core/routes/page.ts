import type { ComponentType } from 'react'

export const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default })
