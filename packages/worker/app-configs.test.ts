import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const config = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown> & { assets: Record<string, unknown>; services?: unknown; compatibility_flags?: unknown }
const shared = ({ name: _name, main: _main, assets: { directory: _directory, ...assets }, ...rest }: ReturnType<typeof config>) => ({ ...rest, assets })

it.each(['company', 'personal'])('the Worker of %s is set up as the combined one, apart from its name and files', (app) => {
  const own = config(`apps/${app}/wrangler.jsonc`)
  const { services: _services, compatibility_flags: flags, assets, ...rest } = shared(own)
  const { compatibility_flags: combinedFlags, assets: combined, ...combinedRest } = shared(config('wrangler.jsonc'))
  expect(rest).toEqual(combinedRest)
  expect(flags).toEqual([...(combinedFlags as string[]), 'enable_request_signal'])
  expect({ ...assets, run_worker_first: (assets.run_worker_first as string[]).filter((path) => path !== '/api/*') }).toEqual(combined)
  expect(assets.run_worker_first).toContain('/api/*')
  expect([own.name, own.main, own.assets.directory]).toEqual([`push-web-${app}`, '../../packages/worker/index.ts', `../../dist-${app}`])
})

it.each(['company', 'personal'])('the staging Worker of %s differs only in name and entry', (app) => {
  const [own, staging] = [config(`apps/${app}/wrangler.jsonc`), config(`apps/${app}/wrangler.staging.jsonc`)]
  const { services: _own, ...ownRest } = shared(own)
  const { services: _staging, ...stagingRest } = shared(staging)
  expect(stagingRest).toEqual(ownRest)
  expect(staging.assets).toEqual(own.assets)
  expect([staging.name, staging.main]).toEqual([`${String(own.name)}-staging`, '../../packages/worker/staging.ts'])
})

it.each(['company', 'personal'])('%s is bound to the gateway of its own stage', (app) => {
  const bound = (file: string) => config(`apps/${app}/${file}`).services
  expect(bound('wrangler.jsonc')).toEqual([{ binding: 'API', service: 'push-be' }])
  expect(bound('wrangler.staging.jsonc')).toEqual([{ binding: 'API', service: 'push-be-staging' }])
})

it('the combined Worker, which serves the landing, is bound to none', () => {
  expect(config('wrangler.jsonc').services).toBeUndefined()
})
