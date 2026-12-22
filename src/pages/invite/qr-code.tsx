import { encode } from 'uqr'

const QUIET_ZONE = 4

const modulePath = (data: boolean[][]) => {
  let path = ''
  for (let y = 0; y < data.length; y += 1) {
    const row = data[y] ?? []
    for (let x = 0; x < row.length; x += 1) {
      if (row[x]) path += `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`
    }
  }
  return path
}

const QrCode = ({ value, label }: { value: string; label: string }) => {
  const { data, size } = encode(value, { ecc: 'M', border: 0 })
  const dimension = size + QUIET_ZONE * 2
  return (
    <span className="invite-qr" role="img" aria-label={label}>
      <svg
        viewBox={`0 0 ${dimension} ${dimension}`}
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
      >
        <rect width={dimension} height={dimension} fill="#ffffff" />
        <path d={modulePath(data)} fill="#000000" />
      </svg>
    </span>
  )
}

export default QrCode
