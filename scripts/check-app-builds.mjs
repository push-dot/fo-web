import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..')

const DIALOGS = ['buy-dialog', 'cancel-dialog', 'subscribe-dialog'].map((name) => `packages/features/billing/components/${name}.tsx`)

const KEY = 'test_ck_markerOfTheBuildCheck'
const SDK = '@tosspayments/tosspayments-sdk'

const APPS = {
  company: { has: ['apps/company/', ...DIALOGS], lacks: ['apps/personal/', 'src/pages/'] },
  personal: { has: ['apps/personal/', 'src/pages/applications/'], lacks: ['apps/company/', 'src/pages/home/', 'src/pages/legal/', 'src/pages/support/', 'src/pages/invite/', ...DIALOGS] },
}

const CHECKOUT_TEXT = [KEY, 'js.tosspayments.com']

const scripts = (app) => readdirSync(join(ROOT, `dist-${app}`, 'assets')).filter((name) => name.endsWith('.js')).map((name) => readFileSync(join(ROOT, `dist-${app}`, 'assets', name), 'utf8'))

for (const app of Object.keys(APPS)) execFileSync('npx', ['vite', 'build', '--mode', app, '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, VITE_TOSS_CLIENT_KEY: KEY } })

const problems = Object.entries(APPS).flatMap(([app, { has, lacks }]) => {
  const modules = JSON.parse(readFileSync(join(ROOT, `dist-${app}.modules.json`), 'utf8'))
  const under = (prefix) => modules.filter((module) => module.startsWith(prefix))
  return [
    ...has.filter((prefix) => under(prefix).length === 0).map((prefix) => `${app}: ${prefix} is missing, so this check no longer proves anything`),
    ...lacks.flatMap(under).map((module) => `${app}: holds ${module}`),
    ...CHECKOUT_TEXT.filter((text) => scripts(app).some((source) => source.includes(text)) !== (app === 'company')).map((text) => (app === 'company' ? `company: ${text} is missing, so this check no longer proves anything` : `personal: a script holds ${text}`)),
    ...(modules.some((module) => module.includes(SDK)) !== (app === 'company') ? [app === 'company' ? `company: ${SDK} is missing` : `personal: holds ${SDK}`] : []),
  ]
})

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('each application holds only its own pages, and personal holds no checkout')
