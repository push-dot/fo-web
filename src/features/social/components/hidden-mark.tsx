import { HIDDEN_COPY } from '../constants'

const HiddenMark = ({ item, kind }: { item: object; kind: keyof typeof HIDDEN_COPY }) =>
  (item as { hidden?: boolean }).hidden ? <span className="c1 t3 hidden-mark">{HIDDEN_COPY[kind]}</span> : null

export default HiddenMark
