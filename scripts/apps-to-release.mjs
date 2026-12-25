import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const APPS = ['company', 'personal']

export const touches = (app, file) => {
  const owner = /^apps\/([^/]+)\//.exec(file)?.[1]
  return !APPS.includes(owner) || owner === app
}

export const appsToRelease = ({ released, pushFe, changedSince }) =>
  APPS.filter((app) => {
    const last = released[app]
    if (!last?.version || last.pushFe !== pushFe) return true
    const files = changedSince(last.version)
    return files === null || files.some((file) => touches(app, file))
  })

export const plan = async ({ event, ref, enabled, released, ...given }) => {
  // A push has no inputs: develop puts both apps on staging, main releases whatever changed to production.
  const { target, app } = event === 'push' ? { target: ref === 'refs/heads/develop' ? 'staging' : 'production', app: 'both' } : given
  const chosen = APPS.filter((name) => app === 'both' || app === name)
  if (target === 'staging') return { target, apps: chosen, config: 'wrangler.staging.jsonc' }
  if (target !== 'production' || !enabled) return { target: '', apps: [], config: '' }
  return { target, apps: (await released()).filter((name) => chosen.includes(name)), config: 'wrangler.jsonc' }
}

const releaseOf = async (app, domain) => {
  try {
    const answer = await fetch(`https://${app}.${domain}/release.json?at=${Date.now()}`)
    const body = await answer.json()
    return body.app === app ? body : null
  } catch (error) {
    console.log(`${app}: no release mark (${error.message})`)
    return null
  }
}

const changedSince = (version) => {
  if (!/^[0-9a-f]{40}$/.test(version)) return null
  try {
    return execFileSync('git', ['diff', '--name-only', '--no-renames', version, 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean)
  } catch (error) {
    console.log(`cannot compare with ${version}: ${error.message.split('\n')[0]}`)
    return null
  }
}

const changedApps = async () => {
  const domain = process.env.APPS_DOMAIN ?? 'push.devcyjoon.tech'
  const released = Object.fromEntries(await Promise.all(APPS.map(async (name) => [name, await releaseOf(name, domain)])))
  return appsToRelease({ released, pushFe: process.env.PUSH_FE_SHA ?? '', changedSince })
}

const main = async () => {
  const { target, apps, config } = await plan({ event: process.env.EVENT, ref: process.env.GITHUB_REF, target: process.env.TARGET, app: process.env.APP_CHOICE ?? 'both', enabled: process.env.DEPLOY_APPS === 'true', released: changedApps })
  console.log(`to release: ${apps.join(', ') || 'nothing'} (${config || 'no config'})`)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `target=${target}\napps=${JSON.stringify(apps)}\nconfig=${config}\n`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
