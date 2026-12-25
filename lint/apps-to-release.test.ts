import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { appsToRelease, plan } from '../scripts/apps-to-release.mjs'

const mark = (app: string) => ({ app, version: 'a1', pushFe: 'fe1' })
const after = (...files: string[]) => appsToRelease({ released: { company: mark('company'), personal: mark('personal') }, pushFe: 'fe1', changedSince: () => files })
const BOTH = ['company', 'personal']

describe('which app a change releases', () => {
  it.each([
    [['apps/company/pages/employer/plans-page.tsx'], ['company']],
    [['apps/personal/routes.tsx', 'apps/personal/main.tsx'], ['personal']],
    [['apps/personal/routes.tsx', 'README.md'], BOTH],
    [['apps/company/main.tsx', 'apps/personal/main.tsx'], BOTH],
    [['packages/ui/styles.css'], BOTH],
    [['package.json'], BOTH],
    [['src/app/render-first-view.tsx'], BOTH],
    [['public/_headers'], BOTH],
    [['.github/workflows/deploy-apps.yml'], BOTH],
    [['something-new.toml'], BOTH],
    [['README.md'], BOTH],
    [['e2e/flows/walk.e2e.ts'], BOTH],
    [['lint/public.json'], BOTH],
    [[], []],
  ])('%j', (files, apps) => {
    expect(after(...files)).toEqual(apps)
  })

  it('releases both when push-fe moved', () => {
    expect(appsToRelease({ released: { company: mark('company'), personal: mark('personal') }, pushFe: 'fe2', changedSince: () => [] })).toEqual(BOTH)
  })

  it('releases an app that shows no mark, and both when the old commit is unknown', () => {
    expect(appsToRelease({ released: { company: mark('company'), personal: null }, pushFe: 'fe1', changedSince: () => [] })).toEqual(['personal'])
    expect(appsToRelease({ released: { company: mark('company'), personal: mark('personal') }, pushFe: 'fe1', changedSince: () => null })).toEqual(BOTH)
  })
})

describe('what a run may touch', () => {
  const released = async () => ['company', 'personal']
  const name = (app: string, config: string) => (JSON.parse(readFileSync(`apps/${app}/${config}`, 'utf8')) as { name: string }).name

  it('gives a staging run only Workers named as staging, whatever the production switch says', async () => {
    for (const enabled of [true, false])
      for (const app of ['both', 'company', 'personal']) {
        const { apps, config } = await plan({ target: 'staging', app, enabled, released })
        expect(apps.length).toBeGreaterThan(0)
        for (const one of apps) expect(name(one, config)).toBe(`push-web-${one}-staging`)
      }
  })

  it('releases to production only when switched on, and nothing for another target', async () => {
    expect(await plan({ target: 'production', app: 'both', enabled: false, released })).toEqual({ apps: [], config: '' })
    expect(await plan({ target: '', app: 'both', enabled: true, released })).toEqual({ apps: [], config: '' })
    const { apps, config } = await plan({ target: 'production', app: 'company', enabled: true, released })
    expect([apps, name('company', config)]).toEqual([['company'], 'push-web-company'])
  })
})

describe('the build of a run', () => {
  const workflow = readFileSync('.github/workflows/deploy-apps.yml', 'utf8')

  it('switches Apple sign-in on by itself for staging alone', () => {
    expect(workflow).toContain("VITE_APPLE_SIGN_IN_LIVE: ${{ inputs.target == 'staging' && '1' || vars.VITE_APPLE_SIGN_IN_LIVE }}")
  })

  it('has no API address and stops for a target it does not know', () => {
    expect(workflow).toContain("|| inputs.target == 'staging' && 'https://push-be-staging.youngjoon568.workers.dev/api/v1' || '' }}")
    expect(workflow).toContain('*) echo "unknown target: $TARGET" >&2; exit 1 ;;')
  })
})
