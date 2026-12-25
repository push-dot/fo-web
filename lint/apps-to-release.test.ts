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
        const { apps, config } = await plan({ event: 'workflow_dispatch', target: 'staging', app, enabled, released })
        expect(apps.length).toBeGreaterThan(0)
        for (const one of apps) expect(name(one, config)).toBe(`push-web-${one}-staging`)
      }
  })

  it('releases to production only when switched on, and nothing for another target', async () => {
    expect(await plan({ event: 'workflow_dispatch', target: 'production', app: 'both', enabled: false, released })).toMatchObject({ apps: [], config: '' })
    expect(await plan({ event: 'workflow_dispatch', target: '', app: 'both', enabled: true, released })).toMatchObject({ apps: [], config: '' })
    const { apps, config } = await plan({ event: 'workflow_dispatch', target: 'production', app: 'company', enabled: true, released })
    expect([apps, name('company', config)]).toEqual([['company'], 'push-web-company'])
  })
})

describe('the build of a run', () => {
  const workflow = readFileSync('.github/workflows/deploy-apps.yml', 'utf8')

  it('switches Apple sign-in on by itself for staging alone', () => {
    expect(workflow).toContain("VITE_APPLE_SIGN_IN_LIVE: ${{ needs.which.outputs.target == 'staging' && '1' || vars.VITE_APPLE_SIGN_IN_LIVE }}")
  })

  it('has no API address and stops for a target it does not know', () => {
    expect(workflow).toContain("|| needs.which.outputs.target == 'staging' && 'https://push-be-staging.youngjoon568.workers.dev/api/v1' || '' }}")
    expect(workflow).toContain('*) echo "unknown target: $TARGET" >&2; exit 1 ;;')
  })
})

describe('the four ways a run starts', () => {
  const changed = async () => ['company', 'personal']
  const empty = { event: 'push', target: '', app: '' }

  it.each([
    ['a push without the variable', { ...empty, enabled: false }, { target: '', apps: [], config: '' }],
    ['a push with it', { ...empty, enabled: true }, { target: 'production', apps: ['company', 'personal'], config: 'wrangler.jsonc' }],
    ['staging by hand', { event: 'workflow_dispatch', target: 'staging', app: 'both', enabled: false }, { target: 'staging', apps: ['company', 'personal'], config: 'wrangler.staging.jsonc' }],
    ['one app to production by hand', { event: 'workflow_dispatch', target: 'production', app: 'personal', enabled: true }, { target: 'production', apps: ['personal'], config: 'wrangler.jsonc' }],
  ])('%s', async (_, run, planned) => {
    expect(await plan({ ...run, released: changed })).toEqual(planned)
  })

  it.each([true, false])('puts both apps on staging for a push to develop, production switch %s', async (enabled) => {
    const released = async () => {
      throw new Error('a staging run read the production release marks')
    }
    expect(await plan({ ...empty, ref: 'refs/heads/develop', enabled, released })).toEqual({ target: 'staging', apps: ['company', 'personal'], config: 'wrangler.staging.jsonc' })
  })

  it('releases a push to main to production and runs on both branches', async () => {
    expect(await plan({ ...empty, ref: 'refs/heads/main', enabled: true, released: changed })).toMatchObject({ target: 'production' })
    expect(file('deploy-apps')).toContain('branches: [main, develop]')
  })

  it('releases on a push only the app that changed', async () => {
    expect(await plan({ ...empty, enabled: true, released: async () => ['personal'] })).toMatchObject({ apps: ['personal'] })
  })

  const file = (name: string) => readFileSync(`.github/workflows/${name}.yml`, 'utf8')
  const group = (name: string) => /concurrency:\n {2}group: (.+)\n/.exec(file(name))?.[1]

  it('skips a push without the variable, goes company first, and never waits for the combined release', () => {
    expect(file('deploy-apps')).toContain("if: github.event_name != 'push' || github.ref == 'refs/heads/develop' || vars.DEPLOY_APPS == 'true'")
    expect(file('deploy-apps')).toMatch(/max-parallel: 1\n {6}fail-fast: true/)
    expect(group('deploy-apps')).toBe("deploy-push-web-apps-${{ inputs.target || github.ref == 'refs/heads/develop' && 'staging' || 'production' }}")
    expect(group('deploy')).toBe('deploy-push-fo-web')
    expect(file('deploy-apps')).not.toContain('needs.which.outputs.target ||')
  })
})
