import { isWebRoute } from './web-route'

export type MdInline =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'bold'; children: MdInline[] }
  | { kind: 'link'; label: string; href: string }
  | { kind: 'route'; label: string; to: string }

export type MdItem = { depth: number; text: string }

export type MdBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; major: boolean; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'list'; ordered: boolean; start: number; items: MdItem[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'code'; text: string }

const FENCE = /^\s*```/
const HEADING = /^(#{1,6})\s+(.*)$/
const QUOTE = /^\s*>+\s?(.*)$/
const ITEM = /^(\s*)(?:([-*•])|(\d{1,9})[.)])\s+(.*)$/
const ROW = /^\s*\|.*\|\s*$/
const RULE = /^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/
const OPEN_ROW = /^\s*\|/
const OPEN_RULE = /^\s*\|[\s:|-]*$/
const MAX_DEPTH = 3

const ESCAPED_PIPE = '\u0000'

const cells = (line: string) =>
  line
    .trim()
    .replaceAll('\\|', ESCAPED_PIPE)
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim().replaceAll(ESCAPED_PIPE, '|'))

const tableAt = (lines: string[], at: number, live: boolean): { block: MdBlock; end: number } | null => {
  const head = lines[at] ?? ''
  const rule = lines[at + 1]
  const complete = ROW.test(head) && RULE.test(rule ?? '')
  const rest = lines.slice(at)
  const writing = live && OPEN_ROW.test(head) && rest.every((line) => OPEN_ROW.test(line)) && (rule === undefined || OPEN_RULE.test(rule) || RULE.test(rule))
  if (!complete && !writing) return null
  let end = at + 2
  const rows: string[][] = []
  const row = writing ? OPEN_ROW : ROW
  while (row.test(lines[end] ?? '')) rows.push(cells(lines[end++] ?? ''))
  return { block: { kind: 'table', head: cells(head), rows }, end }
}

const codeAt = (lines: string[], at: number) => {
  let end = at + 1
  while (end < lines.length && !FENCE.test(lines[end] ?? '')) end += 1
  const body = lines.slice(at + 1, end)
  if (end === lines.length && /^\s*`{1,2}$/.test(body.at(-1) ?? '')) body.pop()
  return { block: { kind: 'code', text: body.join('\n') } as MdBlock, end: end + 1 }
}

export const markdownBlocks = (text: string, live = false): MdBlock[] => {
  const blocks: MdBlock[] = []
  const lines = text.split('\n')
  let open = false
  for (let at = 0; at < lines.length; ) {
    const line = lines[at] ?? ''
    const fenced = FENCE.test(line) ? codeAt(lines, at) : tableAt(lines, at, live)
    if (fenced) {
      blocks.push(fenced.block)
      at = fenced.end
      open = false
      continue
    }
    at += 1
    const heading = HEADING.exec(line)
    const quote = heading ? null : QUOTE.exec(line)
    const item = heading || quote ? null : ITEM.exec(line)
    const last = open ? blocks.at(-1) : undefined
    open = true
    if (heading) {
      blocks.push({ kind: 'heading', major: (heading[1] ?? '').length < 3, text: heading[2] ?? '' })
    } else if (quote) {
      if (last?.kind === 'quote') last.text += `\n${quote[1] ?? ''}`
      else blocks.push({ kind: 'quote', text: quote[1] ?? '' })
    } else if (item) {
      const depth = Math.min(Math.floor((item[1] ?? '').length / 2), MAX_DEPTH)
      const entry = { depth, text: item[4] ?? '' }
      const ordered = item[3] !== undefined
      if (last?.kind === 'list' && (last.ordered === ordered || depth > 0)) last.items.push(entry)
      else blocks.push({ kind: 'list', ordered, start: ordered ? Number(item[3]) : 1, items: [entry] })
    } else if (!line.trim()) {
      open = false
    } else if (last?.kind === 'paragraph') {
      last.text += `\n${line}`
    } else {
      blocks.push({ kind: 'paragraph', text: line })
    }
  }
  return blocks
}

const INLINE = /(`[^`\n]+`|\*\*(?:[^*\n]|\*(?!\*))+\*\*|!?\[[^[\]\n]*\]\((?:[^()\s]|\([^()\s]*\))*\))/
const LINK = /^(!?)\[([^[\]]*)\]\((.*)\)$/
const SAFE_URL = /^(?:https?:\/\/|mailto:)/i

const link = (token: string): MdInline => {
  const [, image, label = '', href = ''] = LINK.exec(token) ?? []
  if (image) return { kind: 'text', text: label }
  if (SAFE_URL.test(href)) return { kind: 'link', label: label || href, href }
  if (isWebRoute(href)) return { kind: 'route', label: label || href, to: href }
  return { kind: 'text', text: label }
}

export const markdownInline = (text: string): MdInline[] =>
  text.split(INLINE).flatMap((token, index): MdInline[] => {
    if (!token) return []
    if (index % 2 === 0) return [{ kind: 'text', text: token }]
    if (token.startsWith('`')) return [{ kind: 'code', text: token.slice(1, -1) }]
    if (token.startsWith('**')) return [{ kind: 'bold', children: markdownInline(token.slice(2, -2)) }]
    return [link(token)]
  })

export const fencedBlocks = (text: string): string[] =>
  text.split(/\n{2,}/).reduce<string[]>((blocks, block) => {
    const last = blocks.at(-1)
    const inside = last !== undefined && (last.match(/^\s*```/gm)?.length ?? 0) % 2 === 1
    if (inside) return [...blocks.slice(0, -1), `${last}\n\n${block}`]
    return [...blocks, block]
  }, [])

const inlineText = (parts: MdInline[]): string =>
  parts.map((part) => (part.kind === 'bold' ? inlineText(part.children) : part.kind === 'link' || part.kind === 'route' ? part.label : part.text)).join('')

const spoken = (text: string) => inlineText(markdownInline(text))

export const plainText = (text: string): string =>
  markdownBlocks(text)
    .map((block) => {
      if (block.kind === 'code') return block.text
      if (block.kind === 'list') return block.items.map((item) => spoken(item.text)).join('\n')
      if (block.kind === 'table') return [block.head, ...block.rows].map((row) => row.map(spoken).filter(Boolean).join(', ')).join('\n')
      return spoken(block.text)
    })
    .join('\n')
