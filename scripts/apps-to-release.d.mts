export declare const appsToRelease: (input: {
  released: Record<string, { app: string; version: string; pushFe: string } | null | undefined>
  pushFe: string
  changedSince: (version: string) => string[] | null
}) => string[]
export declare const plan: (input: { event: string; ref?: string; target: string; app: string; enabled: boolean; released: () => Promise<string[]> }) => Promise<{ target: string; apps: string[]; config: string }>
