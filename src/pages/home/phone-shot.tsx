import { SHOT_HEIGHT, SHOT_WIDTH, type LandingShot } from './constants'

type PhoneShotProps = LandingShot & {
  eager?: boolean
  className?: string
}

const PhoneShot = ({ src, alt, eager = false, className }: PhoneShotProps) => (
  <div className={className ? `pb-phone ${className}` : 'pb-phone'}>
    <img
      src={src}
      width={SHOT_WIDTH}
      height={SHOT_HEIGHT}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  </div>
)

export default PhoneShot
