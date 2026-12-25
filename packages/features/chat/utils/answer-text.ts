import { parsePostingDraft, type PostingDraft } from './employer-chat'
import { fencedBlocks, plainText } from './markdown'

export type QuestionLine = { check: boolean; text: string }

export type Question = { n: string; text: string; lines: QuestionLine[] }

export type AnswerPart =
  | { kind: 'para'; text: string }
  | { kind: 'questions'; items: Question[]; raw: string[] }
  | { kind: 'draft'; draft: PostingDraft }

const FENCE = /```posting-draft[ \t]*\r?\n[\s\S]*?```/
const NUMBERED = /^(\d{1,2})\.\s+(?!\d{1,2}\.)([\s\S]*)$/
const CHECK = /^확인할 점\s*·\s*/
const HEADING = /^#{1,6}\s[^\n]*$/

export const startsWithHeading = (text: string) => /^\s*#{1,6}\s/.test(text)

const question = (lines: string[]): Question => {
  const [first = '', ...rest] = lines
  const match = first.match(NUMBERED)
  return {
    n: match?.[1] ?? '',
    text: (match?.[2] ?? first).trim(),
    lines: rest.reduce<QuestionLine[]>((runs, line) => {
      const check = CHECK.test(line)
      const text = check ? line.replace(CHECK, '').trim() : line
      if (!text.trim()) return runs
      const last = runs.at(-1)
      return last?.check === check
        ? [...runs.slice(0, -1), { check, text: `${last.text}\n${text}` }]
        : [...runs, { check, text }]
    }, []),
  }
}

const questions = (block: string): Question[] | null => {
  const lines = block.split('\n')
  if (!NUMBERED.test(lines[0] ?? '')) return null
  return lines
    .reduce<string[][]>(
      (groups, line) =>
        NUMBERED.test(line)
          ? [...groups, [line]]
          : [...groups.slice(0, -1), [...(groups.at(-1) ?? []), line]],
      [],
    )
    .map(question)
}

const textParts = (text: string): AnswerPart[] => {
  const parts = fencedBlocks(text)
    .map((block) => block.trim())
    .filter(Boolean)
    .reduce<AnswerPart[]>((parts, block) => {
      const items = questions(block)
      const last = parts.at(-1)
      if (!items) return [...parts, { kind: 'para', text: block }]
      if (last?.kind === 'questions')
        return [
          ...parts.slice(0, -1),
          { kind: 'questions', items: [...last.items, ...items], raw: [...last.raw, block] },
        ]
      return [...parts, { kind: 'questions', items, raw: [block] }]
    }, [])
  return parts
    .map((part): AnswerPart =>
      part.kind === 'questions' && !part.items.some((item) => item.lines.some((line) => line.check))
        ? { kind: 'para', text: part.raw.join('\n\n') }
        : part,
    )
    .reduce<AnswerPart[]>((merged, part) => {
      const last = merged.at(-1)
      if (part.kind === 'para' && last?.kind === 'para') return [...merged.slice(0, -1), { kind: 'para', text: `${last.text}\n\n${part.text}` }]
      return [...merged, part]
    }, [])
}

export const splitLead = (parts: AnswerPart[]): AnswerPart[] => {
  const [first, ...rest] = parts
  if (first?.kind !== 'para') return parts
  const blocks = fencedBlocks(first.text)
  const after = blocks.findIndex((block) => !HEADING.test(block.trim())) + 1
  const lead = blocks.slice(0, after).join('\n\n')
  const more = blocks.slice(after)
  if (!after || !more.length) return parts
  return [{ kind: 'para', text: lead }, { kind: 'para', text: more.join('\n\n') }, ...rest]
}

export const answerParts = (text: string): AnswerPart[] => {
  const fence = text.match(FENCE)
  const draft = fence ? parsePostingDraft(fence[0]) : null
  if (!fence || !draft) return textParts(text)
  const at = fence.index ?? 0
  return [
    ...textParts(text.slice(0, at)),
    { kind: 'draft', draft },
    ...textParts(text.slice(at + fence[0].length)),
  ]
}

export const questionsText = (items: Question[]) =>
  items
    .map((item) =>
      [
        `${item.n}. ${item.text}`,
        ...item.lines.flatMap((line) =>
          line.check ? line.text.split('\n').map((check) => `확인할 점 · ${check}`) : [line.text],
        ),
      ].join('\n'),
    )
    .join('\n\n')

export const spokenText = (text: string) =>
  answerParts(text)
    .map((part) => (part.kind === 'para' ? plainText(part.text) : part.kind === 'questions' ? plainText(questionsText(part.items)) : ''))
    .filter(Boolean)
    .join('\n')
