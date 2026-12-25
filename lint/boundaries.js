import { readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'

export const ROOT = resolve(import.meta.dirname, '..')

const RANK = { 'packages/core': 0, 'packages/ui': 1, 'packages/auth': 2, 'packages/features': 3, 'packages/pages': 4, 'packages/shell': 4, 'packages/worker': 4 }

export const PUBLIC = JSON.parse(readFileSync(resolve(ROOT, 'lint/public.json'), 'utf8'))

const LISTED = new Set(['core', 'ui', 'auth', 'shell', 'pages', 'worker'].map((name) => `packages/${name}`))

export const moduleOf = (path) => path.replace(/\.tsx?$/, '').replace(/\/index$/, '')

export const unitOf = (path) => /^(apps|packages)\/[^/]+/.exec(path)?.[0] ?? null

export const resolved = (spec, filename) => {
  const app = /^@web\/app-(company|personal)\/(.*)$/.exec(spec)
  if (app) return `apps/${app[1]}/${app[2]}`
  if (spec.startsWith('@web/')) return `packages/${spec.slice(5)}`
  return spec.startsWith('.') ? relative(ROOT, resolve(dirname(filename), spec)) : null
}

const isTest = (path) => /\.(test|e2e)\.tsx?$/.test(path) || path.startsWith('packages/testing/')
const buildsTheMock = (path) => /\/mock-(loader|bootstrap)\.ts$/.test(path)
const servedToday = (from, to) => from.startsWith('packages/worker/') && /^apps\/personal\/pages\/(legal|home)\//.test(to)

const featureEntry = (to) => /^packages\/features\/[^/]+(\/index(\.ts)?|\/constants(\.ts)?|\/utils\/[^/]+)?$/.test(to)

const enters = (to) => {
  const unit = unitOf(to)
  if (to.endsWith('.css')) return true
  if (unit === 'packages/features') return featureEntry(to)
  return !LISTED.has(unit) || PUBLIC.includes(moduleOf(to))
}

const testProblem = (own, hit, from, to) => {
  if (own === hit || !hit?.startsWith('apps/') || from.startsWith('packages/testing/')) return null
  if (own?.startsWith('apps/')) return 'apps'
  return own && !servedToday(from, to) ? 'upward' : null
}

const problemOf = (from, to, typeOnly) => {
  const [own, hit] = [unitOf(from), unitOf(to)]
  if (isTest(from)) return testProblem(own, hit, from, to)
  const sameFeature = from.split('/').slice(0, 3).join('/') === to.split('/').slice(0, 3).join('/')
  if (hit === 'packages/features') {
    if (sameFeature) return null
    if (!featureEntry(to)) return 'deep'
  } else if (own === hit || !hit) return null
  if (hit === 'packages/testing') return typeOnly || buildsTheMock(from) ? null : 'testing'
  if (hit.startsWith('apps/')) {
    if (!own) return null
    if (own.startsWith('apps/')) return 'apps'
    return servedToday(from, to) ? null : 'upward'
  }
  if (own?.startsWith('packages/') && own !== hit && RANK[hit] >= RANK[own] && own !== 'packages/worker') return 'direction'
  return own !== hit && !enters(to) ? 'private' : null
}

export const layers = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      apps: 'apps/personal and apps/company never import from each other: {{spec}}',
      upward: 'A package never imports from an app: {{spec}}',
      direction: 'Imports only go down (pages and shell > features > auth > ui > core): {{spec}}',
      testing: 'packages/testing is for tests and the mock build: {{spec}}',
      deep: 'Import a feature through its index.ts: {{spec}}',
      private: 'Not a public module of that package (lint/public.json): {{spec}}',
    },
  },
  create(context) {
    const from = relative(ROOT, context.filename)
    const check = (source, typeOnly) => {
      const to = typeof source?.value === 'string' ? resolved(source.value, context.filename) : null
      const messageId = to && problemOf(from, to, typeOnly)
      if (messageId) context.report({ node: source, messageId, data: { spec: source.value } })
    }
    return {
      ImportDeclaration: (node) => check(node.source, node.importKind === 'type'),
      ExportAllDeclaration: (node) => check(node.source, node.exportKind === 'type'),
      ExportNamedDeclaration: (node) => node.source && check(node.source, node.exportKind === 'type'),
      ImportExpression: (node) => check(node.source, false),
    }
  },
}

const asUnderSrc = (filename) => {
  const path = relative(ROOT, filename)
  const moved = path
    .replace(/^packages\/features\//, 'src/features/')
    .replace(/^apps\/([^/]+)\/features\//, 'src/features/')
    .replace(/^(apps|packages)\//, 'src/shared/')
  return resolve(ROOT, moved)
}

export const wherever = (plugin) => ({
  ...plugin,
  rules: Object.fromEntries(
    Object.entries(plugin.rules).map(([name, rule]) => [
      name,
      { ...rule, create: (context) => rule.create(Object.create(context, { filename: { value: asUnderSrc(context.filename) } })) },
    ]),
  ),
})
