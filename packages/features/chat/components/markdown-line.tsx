import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { markdownInline, type MdInline } from '../utils/markdown'

const spans = (parts: MdInline[]): ReactNode =>
  parts.map((part, index) =>
    part.kind === 'text' ? (
      part.text
    ) : part.kind === 'code' ? (
      <code key={index}>{part.text}</code>
    ) : part.kind === 'bold' ? (
      <strong key={index}>{spans(part.children)}</strong>
    ) : part.kind === 'route' ? (
      <Link key={index} className="ac w6" to={part.to}>
        {part.label}
      </Link>
    ) : (
      <a key={index} className="ac w6" href={part.href} target="_blank" rel="noopener noreferrer nofollow">
        {part.label}
      </a>
    ),
  )

const MarkdownLine = ({ text }: { text: string }) => <>{spans(markdownInline(text))}</>

export default MarkdownLine
