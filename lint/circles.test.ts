import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { ROOT, resolved } from './boundaries.js'
import { productFiles } from './product-files'

type Graph = Map<string, string[]>

const circles = (graph: Graph) => {
  const found: string[] = []
  const done = new Set<string>()
  const path: string[] = []
  const visit = (file: string) => {
    if (path.includes(file)) return void found.push([...path.slice(path.indexOf(file)), file].join(' > '))
    if (done.has(file)) return
    path.push(file)
    graph.get(file)?.forEach(visit)
    path.pop()
    done.add(file)
  }
  graph.forEach((_, file) => visit(file))
  return found
}

const loads = (statement: ts.Statement) => {
  if (ts.isImportDeclaration(statement)) return statement.importClause?.isTypeOnly ? null : statement.moduleSpecifier
  return ts.isExportDeclaration(statement) && !statement.isTypeOnly ? statement.moduleSpecifier : null
}

const product = () => {
  const files = productFiles()
    .map((file) => relative(ROOT, file))
    .filter((file) => /\.tsx?$/.test(file) && !/\.(test|e2e)\./.test(file) && !file.startsWith('packages/testing/'))
  const known = new Set(files)
  const fileOf = (path: string) => ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => path + end).find((file) => known.has(file))
  return new Map(
    files.map((file) => {
      const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest)
      const targets = source.statements.flatMap((statement) => {
        const spec = loads(statement)
        const path = spec && ts.isStringLiteral(spec) ? resolved(spec.text, `${ROOT}/${file}`) : null
        return (path && fileOf(path)) || []
      })
      return [file, targets]
    }),
  )
}

describe('imports', () => {
  it('finds a circle', () => {
    expect(circles(new Map([['a', ['b']], ['b', ['a']]]))).toEqual(['a > b > a'])
  })

  it('never go in a circle', () => {
    const graph = product()
    expect([...graph.values()].flat().length).toBeGreaterThan(500)
    expect(circles(graph)).toEqual([])
  })
})
