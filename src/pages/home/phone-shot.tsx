import { SHOT_HEIGHT, SHOT_WIDTH, type LandingShot } from './constants'
import { shotSrc, shotSrcSet } from './shot-sources'

type PhoneShotProps = LandingShot & {
  sizes: string
  eager?: boolean
  className?: string
}

const PhoneShot = ({ name, alt, sizes, eager = false, className }: PhoneShotProps) => (
  <div className={className ? `pb-phone ${className}` : 'pb-phone'}>
    <img
      srcSet={shotSrcSet(name)}
      sizes={sizes}
      src={shotSrc(name)}
      width={SHOT_WIDTH}
      height={SHOT_HEIGHT}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
    />
  </div>
)

export default PhoneShot
