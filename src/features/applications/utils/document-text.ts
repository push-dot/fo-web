type Node = { type?: unknown; text?: unknown; content?: unknown }

const INLINE = ['text', 'hardBreak']

const read = (node: Node): string => {
  if (typeof node.text === 'string') return node.text
  if (node.type === 'hardBreak') return '\n'
  if (!Array.isArray(node.content)) return ''
  const children = node.content as Node[]
  const inline = children.every((child) => INLINE.includes(String(child.type)))
  return children.map(read).filter(Boolean).join(inline ? '' : '\n')
}

export const documentText = (content: string) => {
  try {
    const root = JSON.parse(content) as Node | null
    return root?.type === 'doc' ? read(root) : content
  } catch {
    return content
  }
}
