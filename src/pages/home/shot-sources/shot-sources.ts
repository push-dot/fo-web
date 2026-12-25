import { SHOT_DIR, SHOT_FALLBACK_WIDTH, SHOT_WIDTHS } from './constants'

export const shotSrc = (name: string, width: number = SHOT_FALLBACK_WIDTH) => `${SHOT_DIR}/${name}-${width}.webp`

export const shotSrcSet = (name: string) => SHOT_WIDTHS.map((width) => `${shotSrc(name, width)} ${width}w`).join(', ')
