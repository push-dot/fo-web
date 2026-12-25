import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const config = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown> & { assets: Record<string, unknown> }
const shared = ({ name: _name, main: _main, assets: { directory: _directory, ...assets }, ...rest }: ReturnType<typeof config>) => ({ ...rest, assets })

it.each(['company', 'personal'])('the Worker of %s is set up as the combined one, apart from its name and files', (app) => {
  const own = config(`apps/${app}/wrangler.jsonc`)
  expect(shared(own)).toEqual(shared(config('wrangler.jsonc')))
  expect([own.name, own.main, own.assets.directory]).toEqual([`push-web-${app}`, '../../packages/worker/index.ts', `../../dist-${app}`])
})
