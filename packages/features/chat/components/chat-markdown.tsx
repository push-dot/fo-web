import { memo, useState } from 'react'
import { copyText } from '@web/core/utils/copy-text'
import { markdownBlocks, type MdBlock } from '../utils/markdown'
import MarkdownLine from './markdown-line'
import { CODE_LABEL, COPIED, COPY, COPY_FAILED, TABLE_LABEL } from '../utils/chat-copy'

const Code = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState<boolean | null>(null)
  return (
    <div className={text.includes('\n') ? 'chat-code' : 'chat-code one'}>
      <button type="button" className="chip" onClick={() => void copyText(text).then(setCopied)}>
        {copied === null ? COPY : copied ? COPIED : COPY_FAILED}
      </button>
      <pre tabIndex={0} aria-label={CODE_LABEL}>
        <code>{text}</code>
      </pre>
    </div>
  )
}

const View = ({ block }: { block: MdBlock }) => {
  switch (block.kind) {
    case 'heading':
      return block.major ? (
        <h3 className="h3">
          <MarkdownLine text={block.text} />
        </h3>
      ) : (
        <h4 className="w7">
          <MarkdownLine text={block.text} />
        </h4>
      )
    case 'quote':
      return (
        <blockquote className="t2">
          <MarkdownLine text={block.text} />
        </blockquote>
      )
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul'
      return (
        <List start={block.ordered ? block.start : undefined}>
          {block.items.map((item, index) => (
            <li key={index} data-depth={item.depth || undefined}>
              <MarkdownLine text={item.text} />
            </li>
          ))}
        </List>
      )
    }
    case 'table':
      return (
        <div className="chat-table" role="region" aria-label={TABLE_LABEL} tabIndex={0}>
          <table>
            <thead>
              <tr>
                {block.head.map((cell, index) => (
                  <th key={index}>
                    <MarkdownLine text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, at) => (
                <tr key={at}>
                  {block.head.map((_, index) => (
                    <td key={index}>
                      <MarkdownLine text={row[index] ?? ''} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'code':
      return <Code text={block.text} />
    default:
      return (
        <p>
          <MarkdownLine text={block.text} />
        </p>
      )
  }
}

const Block = memo(View, (prev, next) => JSON.stringify(prev.block) === JSON.stringify(next.block))

const ChatMarkdown = ({ text, live }: { text: string; live?: boolean }) => (
  <>
    {markdownBlocks(text, live).map((block, index) => (
      <Block key={`${index}-${block.kind}`} block={block} />
    ))}
  </>
)

export default ChatMarkdown
